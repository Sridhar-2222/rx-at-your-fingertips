// v14 (owner, 25 Nov 2026: "Yes make bot update"): product photos also show the Telugu name, unit price and details
// (colour, fabric, size, brand, note); the shop card shows both names and the about line; shop links carry the credit.
// v13 (owner, 25 Nov 2026, PLAN-NEXT "Next build 1"): BharoSearch shops in chat.
// Owner: SHOP → name → area → type → shop word → shop ready; a photo with "name price" adds a product (photo kept in
// Meta's media storage for 30 days, re-send before it ends); MYSHOP → requests, my products, my shop link.
// Customer: sends the shop word → sections → 5 photos at a time → number = "I want this" → the owner gets an alert.
// Pure logic: every database / Meta call goes through ShopOps (handler.ts wires it to the bs_wa_* functions).
// Rule 00: medicines are refused per PRODUCT (caption words here, photo check, and the database trigger) — never the
// person or the number. Nothing in this file offers medicines.
import type { Inbound, Lang, Out } from "./bot.ts";

export type Kind = "matching" | "sarees" | "kirana" | "furniture" | "hotel" | "tailor" | "other";
export type ShopMe = { id: string; word: string; name: string; kind: string; area: string | null; active: boolean };
export type ShopCard = { id: string; word: string; name: string; name_te?: string | null; about?: string | null; kind: string; area: string | null; owner_wa: string | null };
export type Product = { id: string; name: string; name_te?: string | null; price_paise: number | null; unit?: string | null; colour?: string | null; fabric?: string | null;
  size?: string | null; brand?: string | null; note?: string | null; wa_media_id: string | null; photo_path: string | null };
export type MyProduct = { id: string; section: string; name: string; price_paise: number | null; wa_media_expires: string | null; active: boolean };
export type Req = { id: string; product: string | null; customer_wa: string | null; phone: string | null; status: string; created_at: string };
/** keepPhoto: the photo is downloaded once, checked, and uploaded to Meta's media storage (30 days). */
export type Kept = { media_id: string; expires: string; check: "ok" | "medicine" | "unsure" };
export type KeepResult = Kept | "too_big" | "bad_type" | "not_configured";

/** Where the person is in the shop chat (wa_pending action 'shop', 15 minutes). */
export type ShopState =
  | { step: "name" }
  | { step: "area"; name: string }
  | { step: "kind"; name: string; area: string }
  | { step: "word"; name: string; area: string; kind: Kind; suggest: string }
  | { step: "owner" }
  | { step: "remove"; ids: string[] }
  | { step: "caption"; media_id: string; expires: string; check: Kept["check"] }
  | { step: "confirm"; media_id: string; expires: string; name: string; price: number | null; section: string }
  | { step: "browse"; shop: string; word: string; sections: string[] }
  | { step: "items"; shop: string; word: string; sections: string[]; section: string; offset: number; ids: string[] };

export type ShopOps = {
  /** The bot's own WhatsApp number (digits), for wa.me shop links. */
  botNumber: string;
  state(n: string): Promise<{ shop: ShopState | null; other: boolean }>;
  setState(n: string, s: ShopState): Promise<void>;
  clearState(n: string): Promise<void>;
  me(n: string): Promise<ShopMe | null>;
  create(n: string, name: string, area: string, kind: Kind, word: string): Promise<string>;
  keepPhoto(mediaId: string, mime: string, phoneNumberId: string | null): Promise<KeepResult>;
  addProduct(n: string, section: string, name: string, pricePaise: number | null, mediaId: string, expires: string): Promise<string>;
  myProducts(n: string): Promise<MyProduct[]>;
  hide(n: string, id: string): Promise<boolean>;
  myRequests(n: string): Promise<Req[]>;
  shopByWord(word: string): Promise<ShopCard | null>;
  sections(shop: string): Promise<{ section: string; items: number }[]>;
  products(shop: string, section: string, offset: number): Promise<Product[]>;
  request(customer: string, product: string): Promise<{ owner_wa: string | null; shop_name: string; product: string }>;
  /** Public link of a photo added in the app (bs-photos bucket). */
  photoUrl(path: string): string;
};

const T = (lang: Lang, te: string, en: string) => (lang === "te" ? te : en);
type P = { en: string; te: string };
const p = (en: string, te: string): P => ({ en, te });

/** Same templates as the app (src/lib/bs-shop.ts TEMPLATES): sections and welcome per business type. */
export const KINDS: { kind: Kind; icon: string; name: P; sections: P[]; welcome: P }[] = [
  { kind: "sarees", icon: "🥻", name: p("Sarees", "చీరలు"), sections: [p("Silk", "పట్టు"), p("Cotton", "కాటన్"), p("Bridal", "పెళ్లి"), p("Party wear", "పార్టీ వేర్"), p("Kids", "పిల్లలు")], welcome: p("Pick a section to see our sarees.", "చీరలు చూడటానికి ఒక విభాగం ఎంచుకోండి.") },
  { kind: "kirana", icon: "🛒", name: p("Kirana", "కిరాణా"), sections: [p("Rice & atta", "బియ్యం, పిండి"), p("Oil", "నూనె"), p("Pulses", "పప్పులు"), p("Snacks", "స్నాక్స్"), p("Household", "ఇంటి సామాన్లు")], welcome: p("Daily needs at fair prices.", "రోజువారీ సామాన్లు, సరైన ధరలు.") },
  { kind: "furniture", icon: "🪑", name: p("Furniture", "ఫర్నిచర్"), sections: [p("Beds", "మంచాలు"), p("Sofas", "సోఫాలు"), p("Tables", "టేబుళ్లు"), p("Chairs", "కుర్చీలు"), p("Cupboards", "బీరువాలు")], welcome: p("Furniture for every home.", "ప్రతి ఇంటికి ఫర్నిచర్.") },
  { kind: "hotel", icon: "🏨", name: p("Hotel", "హోటల్"), sections: [p("Rooms", "గదులు"), p("Menu", "మెనూ")], welcome: p("Rooms and food, book in one tap.", "గదులు, భోజనం — ఒక్క తాకుతో.") },
  { kind: "tailor", icon: "✂️", name: p("Tailor", "టైలర్"), sections: [p("Blouses", "బ్లౌజులు"), p("Dresses", "డ్రెస్‌లు"), p("Alterations", "ఆల్టరేషన్లు")], welcome: p("Stitching with care.", "జాగ్రత్తగా కుట్టు.") },
  { kind: "matching", icon: "🧵", name: p("Matching centre", "మ్యాచింగ్ సెంటర్"), sections: [p("Blouse pieces", "బ్లౌజ్ పీసులు"), p("Falls", "ఫాల్స్"), p("Linings", "లైనింగ్స్"), p("Sarees", "చీరలు"), p("Laces & borders", "లేసులు, బార్డర్లు")], welcome: p("Find the perfect match for your saree.", "మీ చీరకు సరిపోయే మ్యాచింగ్ చూడండి.") },
  { kind: "other", icon: "🏪", name: p("Other shop", "ఇతర షాప్"), sections: [p("Products", "వస్తువులు"), p("Services", "సేవలు")], welcome: p("Welcome to our shop.", "మా షాప్‌కు స్వాగతం.") },
];
const kindOf = (k: string) => KINDS.find((x) => x.kind === k) ?? KINDS[KINDS.length - 1]!;

/** Same words the database refuses (bs_no_medicine), checked first so the owner gets a clear message at once. */
const MED = /(tablet|capsule|syrup|injection|ointment|medicine|antibiotic|paracetamol|dolo|\b\d+ ?mg\b|\bmg\b|prescription|\brx\b|drug)|(మాత్ర|మందు|సిరప్|ఇంజెక్షన్|టాబ్లెట్)/i;
export const looksLikeMedicine = (s: string) => MED.test(s);

/** Words people already send to the bot; never a shop word (same list as bs_reserved_word in the database). */
const RESERVED = new Set(["MENU", "HELLO", "HEY", "STOP", "START", "SEVA", "JOIN", "DEMO", "HDEMO", "HOTEL", "SHOP", "MYSHOP",
  "SAVE", "LINK", "ORDER", "UNLINK", "YES", "ENGLISH", "TELUGU", "HELP", "MORE", "SUBSCRIBE", "UNSUBSCRIBE", "NAMASTE", "SEARCH",
  "FIND", "AMBULANCE", "PATIENT", "FAMILY", "CHEMIST", "PHARMACY", "DOCTOR", "CLINIC", "HOSPITAL", "BUSINESS", "KIRANA", "STORE",
  "DISTRIBUTOR", "WHOLESALE", "FREE", "BUSY", "CANCEL", "BACK", "DONE", "JOBS", "JOB", "VAULT", "TEST", "PAGES"]);
export const cleanWord = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
export const goodWord = (w: string) => /^[A-Z0-9]{3,12}$/.test(w) && !/^\d+$/.test(w) && !RESERVED.has(w);
/** A word a customer might send for a shop: one word, 3–12 letters/digits, not a bot word. */
export const maybeShopWord = (text: string) => goodWord(text.trim().toUpperCase()) && /^[A-Za-z0-9]+$/.test(text.trim());

export function suggestWord(name: string): string {
  const first = cleanWord(name.split(/\s+/).find((w) => cleanWord(w).length >= 3 && !/^(SRI|SHRI|THE|NEW)$/i.test(cleanWord(w))) ?? "");
  if (goodWord(first)) return first;
  const all = cleanWord(name);
  return goodWord(all) ? all : "";
}

export const isShopCmd = (s: string) => /^(shop|my ?shop|నా షాప్|షాప్|🛍️?)$/i.test(s.trim());
const isBack = (s: string) => /^(0|menu|hi|hello|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు|cancel)$/i.test(s);
const isMore = (s: string) => /^(m|more|ఇంకా|మరిన్ని)$/i.test(s);

export function cleanText(s: string, max: number): string | null {
  const t = s.replace(/\s+/g, " ").trim();
  if (t.length < 2 || t.length > max || /^\d+$/.test(t) || /https?:\/\//i.test(t)) return null;
  return t;
}

/** "Pochampally silk 4800" / "Kanchi silk ₹9,500" / "Red blouse piece 350 rupees" → name + price in paise (null = no price). */
export function parseCaption(s: string): { name: string; price: number | null } {
  const text = s.replace(/₹\s*/g, " ₹").replace(/\s+/g, " ").trim();
  const withRupee = /₹(\d[\d,]*(?:\.\d{1,2})?)|(\d[\d,]*(?:\.\d{1,2})?)\s*(?:rs\.?|rupees?|రూపాయలు|రూపాయి)/i.exec(text);
  const nums = [...text.matchAll(/\d[\d,]*(?:\.\d{1,2})?/g)];
  const priceText = withRupee ? (withRupee[1] ?? withRupee[2] ?? "") : nums.length ? nums[nums.length - 1]![0] : "";
  let name = text;
  if (withRupee) name = name.replace(withRupee[0], " ");
  else if (priceText) {
    const at = name.lastIndexOf(priceText);
    name = name.slice(0, at) + " " + name.slice(at + priceText.length);
  }
  name = name.replace(/\b(rs\.?|rupees?|price)\b/gi, " ").replace(/(రూపాయలు|రూపాయి|ధర)/g, " ").replace(/₹/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
  const digits = priceText.replace(/,/g, "");
  const price = /^\d{1,9}(\.\d{1,2})?$/.test(digits) ? Math.round(Number(digits) * 100) : null;
  return { name, price };
}

/** The template section named in the caption ("Pochampally silk" → Silk), else the type's first section. */
export function pickSection(kind: string, caption: string): string {
  const k = kindOf(kind);
  const low = caption.toLowerCase();
  const hit = k.sections.find((s) => new RegExp(`\\b${s.en.toLowerCase().replace(/[^a-z ]/g, "").split(" ")[0]}`).test(low) || caption.includes(s.te));
  return (hit ?? k.sections[0]!).en;
}

/** Same order and labels as the app's product page (src/lib/bs-shop.ts FIELD_LABEL). */
const DETAIL: [keyof Product, P][] = [["colour", p("Colour", "రంగు")], ["fabric", p("Fabric", "బట్ట")], ["size", p("Size", "సైజు")], ["brand", p("Brand", "బ్రాండ్")]];
export const CREDIT = p("Made with Fingertip · BharoSearch", "Fingertip · భరోసెర్చ్ తో తయారైంది");
/** Both names when they differ: the reader's language first. */
export function bothNames(x: { name: string; name_te?: string | null }, lang: Lang): string {
  const tel = x.name_te?.trim();
  if (!tel || tel === x.name.trim()) return tel || x.name;
  return lang === "te" ? `${tel} (${x.name})` : `${x.name} (${tel})`;
}
/** Photo caption: "1. Kanchi silk (కంచి పట్టు) · ₹9,500 / metre" then the filled details on one line (max 1000 chars). */
export function productCaption(n: number, x: Product, lang: Lang): string {
  const price = x.price_paise != null ? ` · ${rupees(x.price_paise)}${x.unit?.trim() ? ` / ${x.unit.trim()}` : ""}` : "";
  const details = DETAIL.map(([k, l]) => { const v = String(x[k] ?? "").trim(); return v ? `${lang === "te" ? l.te : l.en}: ${v}` : ""; }).filter(Boolean);
  if (x.note?.trim()) details.push(x.note.trim());
  return (`${n}. ${bothNames(x, lang)}${price}` + (details.length ? `\n${details.join(" · ")}` : "")).slice(0, 1000);
}

export const rupees = (paise: number | null) => (paise == null ? "" : "₹" + (paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 }));
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** India date "24 Dec". */
export function dayText(iso: string): string {
  const d = new Date(new Date(iso).getTime() + 330 * 60_000);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}
const DAY = 86_400_000;
/** Photos that ended or end within 5 days (active products only). */
export function endingSoon(list: MyProduct[], now = Date.now()): MyProduct[] {
  return list.filter((x) => x.active && x.wa_media_expires && new Date(x.wa_media_expires).getTime() - now < 5 * DAY);
}

function ownerMenu(lang: Lang, me: ShopMe, soon: number): string {
  const warn = soon ? `\n${T(lang, `⚠️ ${soon} ఫోటోల సమయం అయిపోతోంది — 2 పంపి చూడండి, మళ్ళీ పంపండి.`, `⚠️ ${soon} photo(s) end soon — send 2 to see them, then send them again.`)}` : "";
  const off = !me.active ? `\n${T(lang, "⛔ మీ షాప్ ఇప్పుడు ఆఫ్‌లో ఉంది.", "⛔ Your shop is switched off right now.")}` : "";
  return `🛍️ ${me.name} · ${me.word}${off}${warn}\n${T(lang,
    "1 – 📥 కస్టమర్ అభ్యర్థనలు\n2 – 🧾 నా వస్తువులు\n3 – 🔗 నా షాప్ లింక్\n➕ కొత్త వస్తువు: ఫోటోతో పేరు, ధర పంపండి (ఉదా: పోచంపల్లి పట్టు 4800)\n0 – మెనూ",
    "1 – 📥 Customer requests\n2 – 🧾 My products\n3 – 🔗 My shop link\n➕ New product: send a photo with name and price (e.g. Pochampally silk 4800)\n0 – Menu")}`;
}

const waLink = (bot: string, word: string) => `https://wa.me/${bot}?text=${encodeURIComponent(word)}`;
function linkText(lang: Lang, word: string, bot: string, base: string): string {
  return T(lang,
    `🔗 కస్టమర్లు ఈ నంబర్‌కు ${word} పంపితే మీ షాప్ చూస్తారు.\nఈ లింక్ పంచండి: ${waLink(bot, word)}\nషాప్ పేజీ (QR పోస్టర్ ఇక్కడ): ${base}/shop/${word}`,
    `🔗 Customers send ${word} to this number to see your shop.\nShare this link: ${waLink(bot, word)}\nShop page (QR poster there): ${base}/shop/${word}`) + `\n— ${lang === "te" ? CREDIT.te : CREDIT.en}`;
}
function kindsText(lang: Lang): string {
  return `${T(lang, "మీ షాప్ రకం? సంఖ్య పంపండి:", "What kind of shop? Reply a number:")}\n${KINDS.map((k, i) => `${i + 1} – ${k.icon} ${lang === "te" ? k.name.te : k.name.en}`).join("\n")}`;
}
function wordText(lang: Lang, suggest: string): string {
  const use = suggest ? T(lang, `1 – ${suggest} వాడండి\n`, `1 – Use ${suggest}\n`) : "";
  return T(lang,
    `కస్టమర్లు మీ షాప్ చూడటానికి ఒక పదం పంపుతారు.\n${use}లేదా మీ పదం టైప్ చేయండి (3–12 ఇంగ్లీష్ అక్షరాలు/అంకెలు, ఉదా: LAKSHMI).`,
    `Customers send one word to see your shop.\n${use}Or type your own word (3–12 English letters/digits, e.g. LAKSHMI).`);
}
const medRefused = (lang: Lang) => T(lang,
  "ఈ వస్తువు ఇక్కడ చేర్చలేము (వాట్సాప్‌లో మందులు కాదు). వేరే వస్తువు ఫోటో పంపండి.",
  "This product can't be added here (no medicines on WhatsApp). Send a photo of another product.");

/** Replies to one message, or undefined when this is not for the shop chat (the other bot parts answer it). */
export async function handleShops(m: Inbound, lang: Lang, appUrl: string, sh: ShopOps): Promise<string | Out[] | undefined> {
  const base = appUrl.replace(/\/$/, "");

  // ---- Owner sends a photo: add a product ----
  if (m.media) {
    if (!/^image\/(jpeg|png)$/.test(m.media.mime)) return undefined;
    const me = await sh.me(m.from);
    if (!me) return undefined; // not a shop owner: the Vault / app-link replies answer it
    if (!me.active) return T(lang, "మీ షాప్ ఇప్పుడు ఆఫ్‌లో ఉంది. వస్తువులు చేర్చలేము.", "Your shop is switched off, so products can't be added.");
    const caption = (m.media.caption ?? "").trim();
    if (looksLikeMedicine(caption)) return medRefused(lang);
    const kept = await sh.keepPhoto(m.media.id, m.media.mime, m.phoneNumberId);
    if (kept === "too_big") return T(lang, "ఫోటో 5 MB కంటే పెద్దది. చిన్న ఫోటో పంపండి.", "The photo is over 5 MB. Send a smaller photo.");
    if (kept === "bad_type") return T(lang, "JPG లేదా PNG ఫోటో మాత్రమే.", "Only JPG or PNG photos.");
    if (kept === "not_configured") return T(lang, "ఫోటోలు చేర్చడం త్వరలో. ఇప్పటికి ఈ పేజీలో చేర్చండి: ", "Adding photos on WhatsApp opens soon. For now add them on this page: ") + `${base}/shop/${me.word}`;
    if (kept.check === "medicine") return medRefused(lang);
    const { name, price } = parseCaption(caption);
    if (!cleanText(name, 80)) {
      await sh.setState(m.from, { step: "caption", media_id: kept.media_id, expires: kept.expires, check: kept.check });
      return T(lang, "ఫోటో అందింది ✅ ఇప్పుడు పేరు, ధర పంపండి (ఉదా: పోచంపల్లి పట్టు 4800).", "Photo received ✅ Now send the name and price (e.g. Pochampally silk 4800).");
    }
    return addOrConfirm(me, kept.media_id, kept.expires, kept.check, name, price, pickSection(me.kind, caption));
  }

  const text = m.text.trim();
  if (isShopCmd(text)) {
    const me = await sh.me(m.from);
    if (me) return showOwner(me);
    await sh.setState(m.from, { step: "name" });
    return T(lang,
      "🛍️ మీ ఉచిత వాట్సాప్ షాప్ చేద్దాం ✅\nమీ షాప్ పేరు పంపండి (ఉదా: లక్ష్మి సిల్క్స్). ఆపడానికి 0.",
      "🛍️ Let's make your free WhatsApp shop ✅\nSend your shop name (e.g. Lakshmi Silks). Send 0 to stop.");
  }

  const { shop: st, other } = await sh.state(m.from);
  if (!st) {
    if (other || !maybeShopWord(text)) return undefined;
    const card = await sh.shopByWord(text);
    return card ? showShop(card) : undefined;
  }
  if (isBack(text) || m.forwarded || /https?:\/\//i.test(text)) { await sh.clearState(m.from); return undefined; }
  const n = /^\d{1,3}$/.test(text) ? Number(text) : null;

  async function showOwner(me: ShopMe): Promise<string> {
    await sh.setState(m.from, { step: "owner" });
    return ownerMenu(lang, me, endingSoon(await sh.myProducts(m.from)).length);
  }

  async function addOrConfirm(me: ShopMe, media_id: string, expires: string, check: Kept["check"], name: string, price: number | null, section: string): Promise<string> {
    if (looksLikeMedicine(name)) { await sh.clearState(m.from); return medRefused(lang); }
    if (check === "unsure") {
      await sh.setState(m.from, { step: "confirm", media_id, expires, name, price, section });
      return T(lang,
        `"${name}" — ఇది మందు లేదా ఆరోగ్య ఉత్పత్తా?\n1 – కాదు, చేర్చండి\n2 – అవును, చేర్చవద్దు`,
        `"${name}" — is this a medicine or health product?\n1 – No, add it\n2 – Yes, don't add it`);
    }
    try { await sh.addProduct(m.from, section, name, price, media_id, expires); } catch (e) {
      const msg = String((e as Error).message);
      await sh.clearState(m.from);
      if (msg.includes("medicine_not_allowed")) return medRefused(lang);
      if (msg.includes("too_many_products")) return T(lang, "300 వస్తువుల పరిమితి దాటింది. MYSHOP → 2 లో పాతవి తీసివేయండి.", "Your shop has 300 products. Remove old ones: MYSHOP → 2.");
      if (msg.includes("no_shop")) return T(lang, "మీ షాప్ ఆఫ్‌లో ఉంది.", "Your shop is switched off.");
      throw e;
    }
    await sh.setState(m.from, { step: "owner" });
    const sec = kindOf(me.kind).sections.find((s) => s.en === section);
    return T(lang,
      `✅ చేర్చాం: ${name}${price != null ? ` ${rupees(price)}` : ""} (${sec?.te ?? section})\n${dayText(expires)} వరకు కనిపిస్తుంది — అంతకు ముందు మళ్ళీ పంపండి.\nఇంకో ఫోటో పంపండి, లేదా MYSHOP.`,
      `✅ Added: ${name}${price != null ? ` ${rupees(price)}` : ""} (${section})\nShown until ${dayText(expires)} — send it again before then.\nSend another photo, or MYSHOP.`);
  }

  async function showShop(card: ShopCard): Promise<string | Out[]> {
    const secs = (await sh.sections(card.id)).map((s) => s.section);
    const k = kindOf(card.kind);
    const head = `${k.icon} ${bothNames(card, lang)}${card.area ? ` · ${card.area}` : ""}${card.about?.trim() ? `\n${card.about.trim()}` : ""}`;
    if (!secs.length) {
      await sh.clearState(m.from);
      return `${head}\n${T(lang, "ఇంకా వస్తువులు లేవు. త్వరలో చూడండి.", "No products yet. Please check again soon.")}`;
    }
    if (secs.length === 1) return showItems(card.id, card.word, secs, secs[0]!, 0, [], head);
    await sh.setState(m.from, { step: "browse", shop: card.id, word: card.word, sections: secs });
    const label = (s: string) => { const t = k.sections.find((x) => x.en === s); return lang === "te" && t ? t.te : s; };
    return `${head}\n${lang === "te" ? k.welcome.te : k.welcome.en}\n${T(lang, "సంఖ్య పంపండి:", "Reply a number:")}\n${secs.map((s, i) => `${i + 1} – ${label(s)}`).join("\n")}\n${T(lang, "0 – మెనూ", "0 – Menu")}`;
  }

  async function showItems(shop: string, word: string, sections: string[], section: string, offset: number, ids: string[], head?: string): Promise<string | Out[]> {
    const list = await sh.products(shop, section, offset);
    if (!list.length) {
      return offset
        ? T(lang, `ఇంతే. కావలసిన సంఖ్య పంపండి, లేదా ${word} – విభాగాలు.`, `That's all. Reply the number you want, or ${word} for sections.`)
        : T(lang, "ఈ విభాగంలో ఇప్పుడు ఏమీ లేదు.", "Nothing in this section right now.");
    }
    const all = [...ids, ...list.map((x) => x.id)];
    await sh.setState(m.from, { step: "items", shop, word, sections, section, offset: offset + list.length, ids: all });
    const out: Out[] = head ? [{ text: head }] : [];
    list.forEach((x, i) => {
      const caption = productCaption(ids.length + i + 1, x, lang);
      if (x.wa_media_id) out.push({ image: { id: x.wa_media_id, caption } });
      else if (x.photo_path) out.push({ image: { link: sh.photoUrl(x.photo_path), caption } });
      else out.push({ text: caption });
    });
    out.push({ text: T(lang,
      `కావాలంటే ఆ సంఖ్య పంపండి (ఉదా: ${ids.length + 1}).${list.length === 5 ? "\nM – ఇంకా చూడండి" : ""}${sections.length > 1 ? `\n${word} – విభాగాలు` : ""}\n0 – మెనూ`,
      `Want one? Reply its number (e.g. ${ids.length + 1}).${list.length === 5 ? "\nM – see more" : ""}${sections.length > 1 ? `\n${word} – sections` : ""}\n0 – Menu`) });
    return out;
  }

  switch (st.step) {
    case "name": {
      const name = cleanText(text, 60);
      if (!name) return T(lang, "షాప్ పేరు 2 నుండి 60 అక్షరాలు పంపండి. ఆపడానికి 0.", "Send a shop name of 2 to 60 letters. 0 to stop.");
      await sh.setState(m.from, { step: "area", name });
      return T(lang, `${name} ✅\nమీ ఏరియా / ఊరు పేరు పంపండి (ఉదా: కరీంనగర్).`, `${name} ✅\nSend your area / town (e.g. Karimnagar).`);
    }
    case "area": {
      const area = cleanText(text, 60);
      if (!area) return T(lang, "ఏరియా పేరు పంపండి (2 నుండి 60 అక్షరాలు).", "Send your area name (2 to 60 letters).");
      await sh.setState(m.from, { step: "kind", name: st.name, area });
      return kindsText(lang);
    }
    case "kind": {
      const k = n ? KINDS[n - 1] : undefined;
      if (!k) return kindsText(lang);
      const suggest = suggestWord(st.name);
      await sh.setState(m.from, { step: "word", name: st.name, area: st.area, kind: k.kind, suggest });
      return wordText(lang, suggest);
    }
    case "word": {
      const w = n === 1 && st.suggest ? st.suggest : cleanWord(text);
      if (!goodWord(w) || (n !== null && n !== 1)) return wordText(lang, st.suggest);
      let word: string;
      try { word = await sh.create(m.from, st.name, st.area, st.kind, w); } catch (e) {
        const msg = String((e as Error).message);
        if (msg.includes("word_taken")) return T(lang, `${w} ఇప్పటికే వేరే షాప్‌ది. వేరే పదం టైప్ చేయండి.`, `${w} is already another shop's word. Type another word.`);
        if (msg.includes("word_reserved") || msg.includes("bad_word")) return wordText(lang, "");
        if (msg.includes("already_owner")) { const me = await sh.me(m.from); if (me) return showOwner(me); }
        throw e;
      }
      await sh.setState(m.from, { step: "owner" });
      return T(lang,
        `🎉 మీ షాప్ ${word} సిద్ధం!\n`,
        `🎉 Your shop ${word} is ready!\n`) + linkText(lang, word, sh.botNumber, base) + "\n" + T(lang,
        "➕ వస్తువు చేర్చడానికి: ఫోటోతో పేరు, ధర పంపండి (ఉదా: పోచంపల్లి పట్టు 4800).\nMYSHOP – మీ మెనూ",
        "➕ To add a product: send a photo with name and price (e.g. Pochampally silk 4800).\nMYSHOP – your menu");
    }
    case "owner": {
      const me = await sh.me(m.from);
      if (!me) { await sh.clearState(m.from); return undefined; }
      if (n === 1) {
        const reqs = await sh.myRequests(m.from);
        if (!reqs.length) return T(lang, "ఇంకా అభ్యర్థనలు లేవు. మీ షాప్ లింక్ పంచండి (3).", "No requests yet. Share your shop link (3).");
        return `📥 ${T(lang, "కస్టమర్ అభ్యర్థనలు", "Customer requests")}\n${reqs.map((r, i) => {
          const who = r.customer_wa ? `+${r.customer_wa}` : (r.phone ?? T(lang, "ఆన్‌లైన్ కస్టమర్", "online customer"));
          return `${i + 1}. ${r.product ?? "—"} · ${who} · ${dayText(r.created_at)}${r.customer_wa ? `\n   💬 https://wa.me/${r.customer_wa}` : ""}`;
        }).join("\n")}\n${T(lang, "అన్నీ ఈ పేజీలో", "All on this page")}: ${base}/shop/${me.word}?tab=edit\n0 – ${T(lang, "మెనూ", "Menu")}`;
      }
      if (n === 2) {
        const list = (await sh.myProducts(m.from)).filter((x) => x.active).slice(0, 20);
        if (!list.length) return T(lang, "ఇంకా వస్తువులు లేవు. ఫోటోతో పేరు, ధర పంపండి.", "No products yet. Send a photo with name and price.");
        await sh.setState(m.from, { step: "remove", ids: list.map((x) => x.id) });
        const now = Date.now();
        return `🧾 ${T(lang, "నా వస్తువులు", "My products")}\n${list.map((x, i) => {
          const ends = x.wa_media_expires ? new Date(x.wa_media_expires).getTime() : null;
          const when = ends == null ? "" : ends <= now ? T(lang, " · ⛔ ఫోటో ముగిసింది – మళ్ళీ పంపండి", " · ⛔ photo ended – send again") : ` · ${T(lang, "వరకు", "until")} ${dayText(x.wa_media_expires!)}`;
          return `${i + 1}. ${x.name}${x.price_paise != null ? ` ${rupees(x.price_paise)}` : ""}${when}`;
        }).join("\n")}\n${T(lang, "షాప్ నుండి తీసివేయడానికి ఆ సంఖ్య పంపండి. 0 – మెనూ", "Send a number to take it off the shop. 0 – Menu")}`;
      }
      if (n === 3) return linkText(lang, me.word, sh.botNumber, base);
      return showOwner(me);
    }
    case "remove": {
      const id = n ? st.ids[n - 1] : undefined;
      if (!id) return T(lang, "తీసివేయడానికి సంఖ్య పంపండి, లేదా 0.", "Send a number to remove, or 0.");
      await sh.hide(m.from, id);
      const me = await sh.me(m.from);
      return T(lang, "తీసివేశాం ✅\n", "Taken off ✅\n") + (me ? await showOwner(me) : "");
    }
    case "caption": {
      const me = await sh.me(m.from);
      if (!me) { await sh.clearState(m.from); return undefined; }
      if (looksLikeMedicine(text)) { await sh.clearState(m.from); return medRefused(lang); }
      const { name, price } = parseCaption(text);
      if (!cleanText(name, 80)) return T(lang, "పేరు, ధర పంపండి (ఉదా: పోచంపల్లి పట్టు 4800). ఆపడానికి 0.", "Send the name and price (e.g. Pochampally silk 4800). 0 to stop.");
      return addOrConfirm(me, st.media_id, st.expires, st.check, name, price, pickSection(me.kind, text));
    }
    case "confirm": {
      const me = await sh.me(m.from);
      if (!me) { await sh.clearState(m.from); return undefined; }
      if (n === 2) { await sh.setState(m.from, { step: "owner" }); return T(lang, "సరే, చేర్చలేదు.", "OK, not added."); }
      if (n !== 1) return T(lang, "1 – కాదు, చేర్చండి · 2 – అవును, చేర్చవద్దు", "1 – No, add it · 2 – Yes, don't add it");
      return addOrConfirm(me, st.media_id, st.expires, "ok", st.name, st.price, st.section);
    }
    case "browse": {
      const section = n ? st.sections[n - 1] : undefined;
      if (section) return showItems(st.shop, st.word, st.sections, section, 0, []);
      if (maybeShopWord(text)) { const card = await sh.shopByWord(text); if (card) return showShop(card); }
      return T(lang, "విభాగం సంఖ్య పంపండి, లేదా 0 – మెనూ.", "Reply a section number, or 0 for the menu.");
    }
    case "items": {
      if (isMore(text)) return showItems(st.shop, st.word, st.sections, st.section, st.offset, st.ids);
      const want = /^(?:i\s*want\s*|want\s*|కావాలి\s*)?(\d{1,3})(?:\s*కావాలి)?$/i.exec(text);
      const id = want ? st.ids[Number(want[1]) - 1] : undefined;
      if (id) {
        let r: Awaited<ReturnType<ShopOps["request"]>>;
        try { r = await sh.request(m.from, id); } catch (e) {
          const msg = String((e as Error).message);
          if (msg.includes("too_many_requests")) return T(lang, "మీ అభ్యర్థనలు చాలా ఉన్నాయి. షాప్ కాల్ కోసం వేచి ఉండండి.", "You have many open requests. Please wait for the shop to call.");
          if (msg.includes("not_found")) return T(lang, "ఈ వస్తువు ఇప్పుడు లేదు.", "This product is no longer available.");
          throw e;
        }
        const out: Out[] = [{ text: T(lang,
          `✅ ${r.shop_name} కు పంపాం: ${r.product}\nవారు ఈ నంబర్‌కు కాల్ / మెసేజ్ చేస్తారు.\nఇంకోటి కావాలంటే సంఖ్య పంపండి. 0 – మెనూ`,
          `✅ Sent to ${r.shop_name}: ${r.product}\nThey will call or message this number.\nWant another? Reply its number. 0 – Menu`) }];
        if (r.owner_wa && r.owner_wa !== m.from) {
          out.push({ to: r.owner_wa, text: `🛍️ ${T(lang, "కొత్త అభ్యర్థన", "New request")} – ${r.product}\n${T(lang, "కస్టమర్", "Customer")}: +${m.from}\n💬 https://wa.me/${m.from}\nMYSHOP → 1` });
        }
        return out;
      }
      // The shop word again = back to its sections; another shop's word opens that shop.
      if (maybeShopWord(text)) { const card = await sh.shopByWord(text); if (card) return showShop(card); }
      return T(lang, `కావలసిన వస్తువు సంఖ్య పంపండి, M – ఇంకా, లేదా 0 – మెనూ.`, `Reply the number you want, M for more, or 0 for the menu.`);
    }
  }
}
