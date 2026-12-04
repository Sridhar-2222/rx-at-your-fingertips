// v10: numbers with nothing waiting go to the front desk. v9 (owner, 22 Nov 2026: "take out what Meta may object to"): no medicine orders, prescriptions, shop contact or
// bills on WhatsApp at all — those are pointed to the app. v8 = v7 without in-chat medicine orders (WhatsApp Commerce Policy). v6 account actions on WhatsApp (Phase 1): link, order (patient pre-order), save photo/PDF to the vault, connect
// to my shop, unlink. v7 (owner, 9 Nov 2026: "build forward-to-save from our WhatsApp number"): a linked person
// forwards (or types) a message with links, or forwards any text, and it is saved to their Bharose AI Store → Saved
// (customer_vault.saved_items, text only) through wa_save_items; a number reply then sets the category. Pure logic: every database/media call goes through the Ops interface, which the Edge Function
// implements with the service-role wa_* functions (they act AS the linked person, using the app's own rules).
// Privacy: nothing here sends any photo to AI. Replies only go back to the same verified number and only echo what
// that person sent or their own shop names. Sensitive actions wait for YES or an explicit choice.
import type { Inbound, Lang } from "./bot.ts";
import { replyFor } from "./bot.ts";

export type Shop = { business_id: string; shop_name: string; phone: string | null };
export type OrderItem = { name: string; qty: number };
export type Pending =
  | { action: "pick_shop"; items: OrderItem[] }
  | { action: "order"; business_id: string; shop_name: string; items: OrderItem[]; request: string }
  | { action: "save_media"; media_id: string; mime: string }
  | { action: "item_category"; ids: string[] };
export type RecordKind = "prescription" | "report" | "other";

export type Ops = {
  whoami(n: string): Promise<{ linked: boolean; first_name: string }>;
  claimLink(n: string, code: string): Promise<"linked" | "bad_code" | "too_many" | "bad_number">;
  /** Shop name for a patient join code (the app's public code check), or null when the code is not active. */
  shopByCode(code: string): Promise<string | null>;
  unlink(n: string): Promise<boolean>;
  myShops(n: string): Promise<Shop[]>;
  submitPreorder(n: string, businessId: string, request: string, items: OrderItem[]): Promise<void>;
  getPending(n: string): Promise<Pending | null>;
  setPending(n: string, p: Pending): Promise<void>;
  clearPending(n: string): Promise<void>;
  saveMedia(n: string, mediaId: string, mime: string, kind: RecordKind): Promise<"saved" | "too_big" | "bad_type" | "not_configured">;
  newRequestId(): string;
  /** v7: saves links/notes to the linked person's Bharose AI Store → Saved; links already there are skipped. */
  saveItems(n: string, items: SavedInput[]): Promise<{ ids: string[]; duplicates: number }>;
  /** v7: sets the category of the person's own items (others' ids are ignored). Returns how many changed. */
  setItemCategory(n: string, ids: string[], category: string): Promise<number>;
};

// ---- v7 forward-to-save -------------------------------------------------------------------------------------------
export type SavedInput = { kind: "link" | "note"; url: string | null; title: string | null; note: string | null; source: string | null };
/** Same list and order as the app (src/lib/vault-save.ts CATEGORIES; a bun test keeps them equal). */
export const SAVE_CATEGORIES = ["Medicine information", "Bills & receipts", "Warranty", "Offers", "Recipes", "Learning", "Family", "Travel", "Work", "Home", "Other"] as const;
export const MAX_LINKS = 10;
const URL_RE = /https?:\/\/[^\s<>"'`]+/gi;
/** Every web link in a message, once each, trailing punctuation removed, at most MAX_LINKS. */
export function linksIn(text: string): string[] {
  const out: string[] = [];
  for (const raw of text.match(URL_RE) ?? []) {
    const u = raw.replace(/[).,!?;:*_~]+$/, "");
    if (u.length <= 2000 && !out.includes(u)) out.push(u);
    if (out.length === MAX_LINKS) break;
  }
  return out;
}
/** Which app or site a link came from (same rules as the app's sourceOf; a bun test keeps them equal). */
export function sourceOf(url: string | null | undefined): string | null {
  if (!url) return null;
  let host = "";
  try { host = new URL(url).hostname.replace(/^www\.|^m\./, "").toLowerCase(); } catch { return null; }
  const map: [RegExp, string][] = [
    [/(^|\.)instagram\.com$/, "Instagram"], [/(^|\.)(youtube\.com|youtu\.be)$/, "YouTube"], [/(^|\.)(facebook\.com|fb\.watch)$/, "Facebook"],
    [/(^|\.)(wa\.me|whatsapp\.com)$/, "WhatsApp"], [/(^|\.)(x\.com|twitter\.com)$/, "X"], [/(^|\.)(maps\.app\.goo\.gl|maps\.google\.com)$/, "Google Maps"],
    [/(^|\.)sharechat\.com$/, "ShareChat"], [/(^|\.)linkedin\.com$/, "LinkedIn"], [/(^|\.)amazon\.(in|com)$/, "Amazon"], [/(^|\.)flipkart\.com$/, "Flipkart"],
  ];
  for (const [re, name] of map) if (re.test(host)) return name;
  return host.slice(0, 40) || null;
}
/** What a message saves: each link (title = the words around it), else the text as a note. */
export function itemsFrom(text: string, asNote: boolean): SavedInput[] {
  const links = linksIn(text);
  const words = text.replace(URL_RE, " ").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  if (links.length) {
    const title = words.split("\n")[0]!.trim().slice(0, 200);
    const more = words.length > title.length ? words.slice(0, 2000) : null;
    return links.map((url) => ({ kind: "link", url, title: title || sourceOf(url), note: more ? `WhatsApp: ${more}`.slice(0, 2000) : "WhatsApp", source: sourceOf(url) }));
  }
  if (asNote && words) return [{ kind: "note", url: null, title: null, note: words.slice(0, 2000), source: "WhatsApp" }];
  return [];
}
const categoryMenu = (lang: Lang) => SAVE_CATEGORIES.map((c, i) => `${i + 1} – ${c}`).join("\n") + T(lang, "\n(సంఖ్య పంపకపోతే Other లో ఉంటుంది.)", "\n(No reply keeps it in Other.)");

/** Files the vault accepts from WhatsApp (subset of the patient-vault bucket types). */
export const VAULT_MIME = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif", "application/pdf"];

export type Cmd =
  | { t: "link"; code: string }
  | { t: "join"; code: string }
  | { t: "unlink" }
  | { t: "order"; items: OrderItem[] }
  | { t: "shop" }
  | { t: "yes" }
  | { t: "no" }
  | { t: "pick"; n: number }
  | { t: "note"; text: string }
  | { t: "help" }
  | { t: "other" };

export function commandOf(text: string): Cmd {
  const s = text.trim();
  const low = s.toLowerCase();
  const link = /^(?:link|లింక్)\s*[:#-]?\s*(\d{6})$/i.exec(s);
  if (link) return { t: "link", code: link[1]! };
  // Shop join code from a chemist's poster or WhatsApp share: 8 letters/digits (with both), e.g. UETJ-9F6X.
  const join = /^(?:join|code|shop code|చేరండి|కోడ్)?\s*[:#-]?\s*([a-z0-9]{4})[\s-]?([a-z0-9]{4})$/i.exec(s);
  if (join && /\d/.test(join[1]! + join[2]!) && /[a-z]/i.test(join[1]! + join[2]!)) return { t: "join", code: (join[1]! + join[2]!).toUpperCase() };
  if (/^(unlink|అన్‌లింక్)$/i.test(low)) return { t: "unlink" };
  if (/^(yes|y|ok|confirm|అవును|సరే)$/i.test(low)) return { t: "yes" };
  if (/^(no|n|cancel|వద్దు|రద్దు)$/i.test(low)) return { t: "no" };
  if (/^(shop|my shop|connect|associate|chemist shop|షాప్)$/i.test(low)) return { t: "shop" };
  if (/^(help|menu|hi|hello|namaste|నమస్తే|హాయ్)$/i.test(low)) return { t: "help" };
  if (/^\d{1,2}$/.test(s)) return { t: "pick", n: Number(s) };
  const note = /^(?:save|note|keep|సేవ్|నోట్)\s*[:\-]?\s+([\s\S]+)$/i.exec(s);
  if (note) return { t: "note", text: note[1]!.trim() };
  const order = /^(?:order|medicine|medicines|need|ఆర్డర్|మందులు)\s*[:\-]?\s*([\s\S]+)$/i.exec(s);
  if (order) return { t: "order", items: parseItems(order[1]!) };
  return { t: "other" };
}

/** "Dolo 650 x2, Pan 40 - 3\nCrocin" → [{Dolo 650,2},{Pan 40,3},{Crocin,1}]. At most 20 items, names ≤ 120. */
export function parseItems(text: string): OrderItem[] {
  const out: OrderItem[] = [];
  for (const raw of text.split(/[,;\n]+/)) {
    let s = raw.replace(/^\s*(?:[-•*]|\d+[.)])\s+/, "").trim();
    if (!s) continue;
    let qty = 1;
    const tail = /^(.*?)\s*(?:[x×*]\s*(\d{1,4})|-\s*(\d{1,4})|\(\s*(\d{1,4})\s*\))\s*(?:strips?|tabs?|tablets?|nos?|pcs?|bottles?)?\s*$/i.exec(s);
    const head = /^(\d{1,4})\s*(?:[x×*]|strips?|tabs?|tablets?|nos?|pcs?|bottles?)\s+(.+)$/i.exec(s);
    if (tail && (tail[2] ?? tail[3] ?? tail[4])) { s = tail[1]!.trim(); qty = Number(tail[2] ?? tail[3] ?? tail[4]); }
    else if (head) { qty = Number(head[1]); s = head[2]!.trim(); }
    if (!s || s.length > 120 || qty < 1 || qty > 1000) continue;
    out.push({ name: s, qty });
    if (out.length === 20) break;
  }
  return out;
}

const T = (lang: Lang, te: string, en: string) => (lang === "te" ? te : en);
/** v8 (owner, 21 Nov 2026): WhatsApp's Commerce Policy prohibits buying/selling medicines in a chat, so the bot never
 * takes, confirms or updates a medicine order. It only points to the app's order page. */
export function orderInApp(lang: Lang, appUrl: string): string {
  void appUrl; // v36: no page links
  return T(lang, "ఇది ఇప్పుడు చాట్‌లో లేదు. మెనూ కోసం 0.", "This is not in the chat now. Send 0 for the menu.");
}

/** v9: documents (prescriptions, reports, bills) are added in the app, not sent on WhatsApp. */
export function docsInApp(lang: Lang, appUrl: string): string {
  void appUrl; // v36: no page links
  return T(lang, "ఫోటో లేదా PDF ను మళ్ళీ పంపండి — మీ ఉచిత Bharose AI Store లో దాచుకోవచ్చు (చూడడానికి MY PAPERS).", "Send the photo or PDF again to keep it in your free Bharose AI Store (MY PAPERS to see them).");
}

export function linkHelp(lang: Lang, appUrl: string): string {
  return T(lang,
    `ముందు మీ వాట్సాప్‌ను మీ ఖాతాతో లింక్ చేయండి: ${appUrl}/whatsapp-link తెరిచి, చూపిన కోడ్‌ను LINK 123456 లా ఇక్కడ పంపండి.`,
    `First link this WhatsApp to your account: open ${appUrl}/whatsapp-link and send the code shown there here, like LINK 123456.`);
}

// v27 (owner, 28 Nov 2026): linked numbers saw only the two lines below and missed every newer service.
// They now get the same menu as everyone (name instead of the welcome line), then their two linked-only lines.
export function linkedMenu(lang: Lang, name: string): string {
  const hi = name ? T(lang, `నమస్తే ${name} 🙏`, `Hi ${name} 🙏`) : T(lang, "నమస్తే 🙏", "Hi 🙏");
  const menu = (replyFor("menu", lang, "") ?? "").split("\n").slice(1).join("\n");
  return `${hi}\n${menu}\n` + T(lang,
    "• ఏ లింక్ లేదా సందేశాన్నైనా ఇక్కడ ఫార్వర్డ్ చేయండి – Bharose AI Store → Saved లో సేవ్\n• UNLINK – ఈ నంబర్ లింక్ తీసివేయండి",
    "• Forward any link or message here – saved to Bharose AI Store → Saved\n• UNLINK – remove this number's link");
}


/**
 * Handles one message. Returns the reply text, or undefined when this is not an account action
 * (the base bot then shows its menu). Unlinked numbers asking for account actions get link instructions only;
 * their photos are NOT downloaded or stored.
 */
export async function handleOps(m: Inbound, lang: Lang, appUrl: string, ops: Ops): Promise<string | null | undefined> {
  const base = appUrl.replace(/\/$/, "");
  const cmd: Cmd = m.media ? { t: "other" } : commandOf(m.text);
  if (cmd.t === "link") {
    const r = await ops.claimLink(m.from, cmd.code);
    if (r === "linked") {
      const me = await ops.whoami(m.from);
      return T(lang, "లింక్ అయింది ✅\n", "Linked ✅\n") + linkedMenu(lang, me.first_name);
    }
    if (r === "too_many") return T(lang, "చాలా తప్పు ప్రయత్నాలు. ఒక గంట తర్వాత లింక్ పేజీలో కొత్త కోడ్ తీసుకోండి.", "Too many wrong tries. Get a new code on the link page after an hour.");
    return T(lang, "కోడ్ సరిగా లేదు లేదా గడువు ముగిసింది. లింక్ పేజీలో కొత్త కోడ్ తీసుకోండి.", "That code is wrong or expired. Get a new code on the link page.");
  }

  if (cmd.t === "join") {
    // Joining needs the person's own sign-in, so WhatsApp only checks the code and sends the app link.
    const shop = await ops.shopByCode(cmd.code);
    if (!shop) return T(lang, "ఈ షాప్ కోడ్ కనబడలేదు. షాప్‌ను సరైన కోడ్ అడగండి.", "That shop code was not found. Ask the shop for the right code.");
    return T(lang,
      `${shop}: షాప్‌లో చేరడం ఇప్పుడు చాట్‌లో లేదు. మెనూ కోసం 0.`,
      `${shop}: joining a shop is not in the chat now. Send 0 for the menu.`);
  }

  const me = await ops.whoami(m.from);
  if (!me.linked) {
    if (cmd.t === "order") return orderInApp(lang, base);
    if (m.media) return docsInApp(lang, base);
    if (cmd.t === "shop" || cmd.t === "unlink" || cmd.t === "yes" || cmd.t === "note" || (cmd.t === "other" && (m.forwarded || linksIn(m.text).length))) return linkHelp(lang, base);
    return undefined;
  }

  if (cmd.t === "unlink") {
    await ops.unlink(m.from);
    return T(lang, "ఈ నంబర్ లింక్ తీసివేశాం. మళ్ళీ కావాలంటే లింక్ పేజీలో లింక్ చేయండి.", "This number is no longer linked. You can link it again on the link page.");
  }

  // v7: forward-to-save. Links in any ordinary message, SAVE <text>, or forwarded text → Bharose AI Store → Saved.
  if (!m.media && (cmd.t === "note" || (cmd.t === "other" && (linksIn(m.text).length > 0 || m.forwarded)))) {
    const items = cmd.t === "note" ? itemsFrom(cmd.text, true) : itemsFrom(m.text, Boolean(m.forwarded));
    if (!items.length) return linkedMenu(lang, me.first_name);
    let r: { ids: string[]; duplicates: number };
    try { r = await ops.saveItems(m.from, items); } catch (e) {
      if (String((e as Error).message).includes("saved_limit")) return T(lang, "మీ Bharose AI Store లో 10 000 అంశాలు నిండాయి. ఇక చేర్చలేము.", "Your Bharose AI Store is full (10 000 saved items). Nothing more can be added.");
      throw e;
    }
    if (!r.ids.length) return T(lang, "ఇది ఇప్పటికే మీ Bharose AI Store లో ఉంది.", "Already in your Bharose AI Store.");
    await ops.setPending(m.from, { action: "item_category", ids: r.ids });
    const first = items.find((x) => x.kind === "note") ? T(lang, "నోట్", "Note") : (items[0]!.title ?? items[0]!.url ?? "").slice(0, 80);
    const head = r.ids.length === 1 ? T(lang, `Bharose AI Store లో సేవ్ అయింది ✅ ${first}`, `Saved to Bharose AI Store ✅ ${first}`) : T(lang, `${r.ids.length} లింకులు Bharose AI Store లో సేవ్ అయ్యాయి ✅`, `${r.ids.length} links saved to Bharose AI Store ✅`);
    const dup = r.duplicates ? T(lang, ` (${r.duplicates} ఇప్పటికే ఉన్నాయి)`, ` (${r.duplicates} already there)`) : "";
    return `${head}${dup}\n${T(lang, "విభాగం? సంఖ్య పంపండి:", "Category? Reply a number:")}\n${categoryMenu(lang)}`;
  }

  // v9: photos and PDFs (prescriptions, reports, bills) are never taken on WhatsApp; they are added in the app.
  if (m.media) return docsInApp(lang, base);

  const pending = await ops.getPending(m.from);

  if (cmd.t === "no") {
    if (!pending) return T(lang, "రద్దు చేయడానికి ఏమీ లేదు.", "Nothing to cancel.");
    await ops.clearPending(m.from);
    return T(lang, "రద్దు చేశాం.", "Cancelled.");
  }

  if (cmd.t === "pick" && pending?.action === "save_media") {
    // v9: a photo left waiting from v8 is not saved from WhatsApp any more.
    await ops.clearPending(m.from);
    return docsInApp(lang, base);
  }

  if (cmd.t === "pick" && pending?.action === "item_category") {
    const category = SAVE_CATEGORIES[cmd.n - 1];
    if (!category) return T(lang, `1 నుండి ${SAVE_CATEGORIES.length} వరకు సంఖ్య పంపండి.`, `Reply a number from 1 to ${SAVE_CATEGORIES.length}.`);
    await ops.setItemCategory(m.from, pending.ids, category);
    await ops.clearPending(m.from);
    return T(lang, `విభాగం: ${category} ✅`, `Category: ${category} ✅`);
  }

  // v8: orders left over from v7 are never sent from WhatsApp; the person is pointed to the app.
  if ((cmd.t === "pick" && pending?.action === "pick_shop") || (cmd.t === "yes" && pending?.action === "order")) {
    await ops.clearPending(m.from);
    return orderInApp(lang, base);
  }

  if (cmd.t === "yes") return T(lang, "నిర్ధారించడానికి ఏమీ లేదు.", "Nothing waiting for YES.");

  if (cmd.t === "order") return orderInApp(lang, base);

  // v9: no chemist-shop contact over WhatsApp; shops are in the app.
  if (cmd.t === "shop") return T(lang, "ఇది ఇప్పుడు చాట్‌లో లేదు. మెనూ కోసం 0.", "This is not in the chat now. Send 0 for the menu.");

  // v10: a number with nothing waiting is the front-desk menu choice — the base bot answers it.
  if (cmd.t === "pick") return undefined;
  // v63: Hi / help / anything else → undefined, so the base bot answers with the native list (homemenu.ts), linked numbers too.
  if (cmd.t === "help" || cmd.t === "other") return undefined;
  return undefined;
}
