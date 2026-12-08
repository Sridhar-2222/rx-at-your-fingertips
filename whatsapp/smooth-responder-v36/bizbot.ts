// Business menu in chat (🟣 Dept 02, owner "keep all" on the 7 WhatsApp screens, 7 Dec 2026; canvas row
// "WhatsApp బాట్ · బిజినెస్"). Built on v101's Business door: instead of only a link, a linked business owner or worker gets
//   W2  shop name, today's three numbers, the signed-in Business Home button, and a menu list;
//   W3  catalogue: a photo with "name price" (or just "name price") → one catalogue item;
//   W4  open orders (codes and counts only) → "ready" for an accepted order;
//   W5  khata: money received today → the page;
//   W6  share: a message to forward, with the shop's join link (owner/admin only).
// A number with no linked account or no business still gets v101's one link (sign in / start a business there).
// Rules: every reply carries a way to the page; people appear only by code; no phone numbers; no emoji clutter; Telugu
// first. Rule 00: a health business (medical shop, hospital, clinic) never sees order lines here, only the page.
// Every action goes through wa_biz_* (migration 20261207120000), which acts as the linked person with the page's own checks.
import type { Inbound, Lang, Out } from "./bot.ts";

export type BizRow = { business_id: string; name: string; role: string; health: boolean };
export type BizSummary = {
  name: string; orders_today: number; waiting: number; new_customers: number;
  received_today_paise: number; received_today_count: number; items: number; join_code: string | null;
};
export type BizOrder = { id: string; number: number; status: string; lines: number; total_paise: number | null; customer_code: string };
/** b = the business chosen in chat; step "item" = waiting for a catalogue photo / "name price"; photo = a photo already sent. */
export type BizState = { b: string; health?: boolean; step?: "item"; photo?: string };
export type BizBotOps = {
  appBase: string;
  mine(n: string): Promise<BizRow[]>;
  summary(n: string, b: string): Promise<BizSummary>;
  addItem(n: string, b: string, name: string, pricePaise: number | null, photoPath: string | null): Promise<string>;
  orders(n: string, b: string): Promise<BizOrder[]>;
  ready(n: string, b: string, order: string): Promise<void>;
  /** Meta photo → catalog-media/<b>/<uuid>.jpg; null when it cannot be kept (type, size, not configured). */
  storePhoto?(b: string, mediaId: string): Promise<string | null>;
  /** One-time signed-in link (wa_go_create) to a page, or null. */
  link(n: string, path: string): Promise<string | null>;
  getState(n: string): Promise<BizState | null>;
  setState(n: string, s: BizState): Promise<void>;
  clearState(n: string): Promise<void>;
};

const T = (lang: Lang, te: string, en: string) => (lang === "te" ? te : en);
export const BIZ_PAGE = "/business-app";
export const BIZ_IDS = /^biz\.(menu|cat|catlink|ord|kh|sh|help|[por]\.[0-9a-f-]{36})$/;
const LEAVE = /^(hi|hello|hey|hai|namaste|0|menu|stop|cancel|నమస్తే|హాయ్|హలో|మెనూ|ఆపు)$/iu;
const rupees = (paise: number) => "₹" + (Math.round(paise) / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });

/** "కంది పప్పు 1 కిలో 160" / "Rice 25 kg ₹1,450" / "Oil 180rs" → name + price in paise. The LAST number is the price. */
export function parseItem(text: string): { name: string; paise: number | null } | null {
  const t = text.replace(/\s+/g, " ").trim();
  if (!t) return null;
  const m = t.match(/^(.*?)[\s:,-]*(?:₹|rs\.?|రూ\.?)?\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)\s*(?:₹|rs\.?|\/-|రూపాయలు|రూ\.?)?$/iu);
  if (!m || !m[1]!.trim()) return t.length <= 120 && /\p{L}/u.test(t) ? { name: t, paise: null } : null;
  const name = m[1]!.trim().replace(/[\s:,-]+$/, "");
  const price = Number(m[2]!.replace(/,/g, ""));
  if (!name || name.length > 120 || !/\p{L}/u.test(name) || !Number.isFinite(price) || price > 10_000_000) return null;
  return { name, paise: Math.round(price * 100) };
}

const STATUS: Record<string, [string, string]> = {
  requested: ["ధర ఇవ్వాలి", "needs a price"], quoted: ["ధర పంపారు", "price sent"],
  accepted: ["ఒప్పుకున్నారు", "accepted"], ready: ["సిద్ధం", "ready"],
};

async function pageLink(n: string, ops: BizBotOps): Promise<string> {
  const link = await ops.link(n, BIZ_PAGE).catch(() => null);
  return link ?? ops.appBase.replace(/\/+$/, "") + BIZ_PAGE;
}
function pageOut(lang: Lang, text: string, url: string, button?: string): Out {
  return { text, cta: { button: button ?? T(lang, "బిజినెస్ హోమ్ తెరవండి", "Open Business Home"), url } };
}
export function menuList(lang: Lang): Out {
  return {
    text: T(lang, "మెనూ · ఇక్కడే చేయగలిగేవి", "Menu · what you can do here"),
    list: {
      button: T(lang, "మెనూ", "Menu"),
      rows: [
        { id: "biz.cat", title: T(lang, "క్యాటలాగ్", "Catalogue"), description: T(lang, "ఫోటో, పేరు, ధర పంపితే చేరుతుంది", "Send photo, name, price") },
        { id: "biz.ord", title: T(lang, "ఆర్డర్లు", "Orders"), description: T(lang, "కొత్తవి, వేచి ఉన్నవి", "New and waiting") },
        { id: "biz.kh", title: T(lang, "కస్టమర్లు · ఖాతా", "Customers · Khata"), description: T(lang, "నేడు వచ్చిన డబ్బు", "Money received today") },
        { id: "biz.sh", title: T(lang, "షేర్ చేయండి", "Share"), description: T(lang, "కస్టమర్లకు ఫార్వర్డ్ సందేశం", "A message to forward") },
        { id: "biz.help", title: T(lang, "సహాయం", "Help"), description: T(lang, "ఒక్కో బటన్ ఏం చేస్తుంది", "What each button does") },
      ],
    },
  };
}

/** W2 for one business. */
async function menuFor(n: string, lang: Lang, b: BizRow, ops: BizBotOps): Promise<Out[]> {
  await ops.setState(n, { b: b.business_id, health: b.health });
  const s = await ops.summary(n, b.business_id);
  const today = T(lang,
    `నేడు: ${s.orders_today} ఆర్డర్లు · ${s.waiting} వేచి ఉన్నాయి · ${s.new_customers} కొత్త కస్టమర్లు`,
    `Today: ${s.orders_today} orders · ${s.waiting} waiting · ${s.new_customers} new customers`);
  const text = `${s.name || b.name}\n${today}\n` + T(lang, "(లింక్ 10 నిమిషాలు, ఒక్కసారే)", "(The link works once, for 10 minutes)");
  return [pageOut(lang, text, await pageLink(n, ops)), menuList(lang)];
}

/** The Business door (card button "బిజినెస్", Hi-list row, "Hi Business"). null = no business here: the caller sends v101's link. */
export async function bizOpen(n: string, lang: Lang, ops: BizBotOps): Promise<Out[] | null> {
  const mine = await ops.mine(n);
  if (!mine.length) return null;
  if (mine.length === 1) return menuFor(n, lang, mine[0]!, ops);
  return [{
    text: T(lang, "ఏ బిజినెస్?", "Which business?"),
    list: { button: T(lang, "ఎంచుకోండి", "Choose"), rows: mine.slice(0, 9).map((b) => ({ id: `biz.p.${b.business_id}`, title: b.name.slice(0, 24) })) },
  }];
}

/** Menu taps and the catalogue step. undefined = not ours (the rest of the bot answers). */
export async function handleBizBot(m: Inbound, lang: Lang, ops: BizBotOps): Promise<Out[] | undefined> {
  const text = (m.text ?? "").trim();
  const tap = BIZ_IDS.test(text);
  if (!tap && !m.media && !text) return undefined;
  const st = await ops.getState(m.from).catch(() => null);
  if (!tap && st?.step !== "item") return undefined;
  // Leaving the catalogue step: Hi / 0 / menu, or a typed word with no price and no photo waiting (another part of the bot).
  if (!tap && !m.media && (LEAVE.test(text) || (!st!.photo && parseItem(text)?.paise == null))) {
    await ops.setState(m.from, { b: st!.b, health: st!.health }).catch(() => {});
    return undefined;
  }
  // A tap with no business chosen yet (old menu, expired step): open the door again.
  if (tap && !text.startsWith("biz.p.") && !st?.b) return (await bizOpen(m.from, lang, ops)) ?? undefined;

  if (text.startsWith("biz.p.")) {
    const id = text.slice(6);
    const b = (await ops.mine(m.from)).find((x) => x.business_id === id);
    return b ? menuFor(m.from, lang, b, ops) : (await bizOpen(m.from, lang, ops)) ?? undefined;
  }
  const b = st!.b; // a tap always has a business here (checked above)
  if (text === "biz.menu") return [menuList(lang)];
  if (text === "biz.cat") {
    await ops.setState(m.from, { b, health: st!.health, step: "item" });
    return [{ text: T(lang,
      "వస్తువు ఫోటో పంపండి\nకింద పేరు, ధర రాయండి: కంది పప్పు 1 కిలో 160\n(ఫోటో లేకపోయినా పేరు, ధర పంపవచ్చు)",
      "Send the item photo\nWrite name and price below it: Toor dal 1 kg 160\n(Name and price alone also work)") }];
  }
  if (text === "biz.catlink") return [pageOut(lang, T(lang, "మీ క్యాటలాగ్ బిజినెస్ హోమ్‌లో", "Your catalogue is in Business Home"), await pageLink(m.from, ops), T(lang, "క్యాటలాగ్ చూడండి", "See catalogue"))];

  // W3: the catalogue step (photo with caption, caption later, or text alone).
  if (!tap && st?.step === "item") {
    let photo = st.photo ?? null;
    if (m.media) {
      if (!/^image\/(jpeg|png|webp)$/.test(m.media.mime)) return [{ text: T(lang, "ఫోటో మాత్రమే (JPG/PNG). మళ్లీ పంపండి.", "Photos only (JPG/PNG). Please send again.") }];
      photo = ops.storePhoto ? await ops.storePhoto(b, m.media.id).catch(() => null) : null;
      if (!photo) return [{ text: T(lang, "ఫోటో తీసుకోలేకపోయాం. పేరు, ధర మాత్రమే పంపండి.", "Could not keep the photo. Send only name and price.") }];
    }
    const said = (m.media?.caption ?? (m.media ? "" : text)).trim();
    if (!said) {
      await ops.setState(m.from, { b, health: st.health, step: "item", photo: photo ?? undefined });
      return [{ text: T(lang, "ఫోటో అందింది. పేరు, ధర రాయండి: కంది పప్పు 1 కిలో 160", "Photo received. Write name and price: Toor dal 1 kg 160") }];
    }
    const it = parseItem(said);
    if (!it) return [{ text: T(lang, "అర్థం కాలేదు. ఇలా రాయండి: కంది పప్పు 1 కిలో 160", "Not clear. Write like: Toor dal 1 kg 160") }];
    try {
      await ops.addItem(m.from, b, it.name, it.paise, photo);
    } catch (e) {
      const code = String((e as Error)?.message ?? e);
      if (/too_many_items/.test(code)) return [{ text: T(lang, "క్యాటలాగ్‌లో 500 వస్తువులు నిండాయి.", "The catalogue is full (500 items).") }];
      throw e;
    }
    await ops.setState(m.from, { b, health: st.health });
    const s = await ops.summary(m.from, b).catch(() => null);
    return [{
      text: T(lang, "క్యాటలాగ్‌లో చేర్చాం", "Added to the catalogue") + `\n${it.name}${it.paise != null ? " · " + rupees(it.paise) : ""}`
        + (s ? T(lang, `\nమొత్తం ${s.items} వస్తువులు`, `\n${s.items} items in all`) : ""),
      buttons: [{ id: "biz.cat", title: T(lang, "ఇంకొకటి చేర్చండి", "Add another") }, { id: "biz.catlink", title: T(lang, "క్యాటలాగ్ చూడండి", "See catalogue") }],
    }];
  }

  // W4: orders. Health businesses: only the page (rule 00).
  if (text === "biz.ord") {
    const url = await pageLink(m.from, ops);
    if (st!.health) return [pageOut(lang, T(lang, "మెడికల్ / హెల్త్ షాపుల ఆర్డర్లు పేజీలో మాత్రమే.", "Health shop orders are on the page only."), url, T(lang, "ఆర్డర్లు చూడండి", "See orders"))];
    const list = await ops.orders(m.from, b);
    if (!list.length) return [pageOut(lang, T(lang, "ఇప్పుడు తెరిచి ఉన్న ఆర్డర్లు లేవు.", "No open orders now."), url, T(lang, "ఆర్డర్లు చూడండి", "See orders"))];
    const lines = list.slice(0, 6).map((o) => `#${o.number} · ` + T(lang, `${o.lines} వస్తువులు`, `${o.lines} items`)
      + (o.total_paise != null ? ` · ${rupees(o.total_paise)}` : "") + ` · ${o.customer_code} · ` + T(lang, ...(STATUS[o.status] ?? [o.status, o.status])));
    const out: Out[] = [pageOut(lang, T(lang, "తెరిచి ఉన్న ఆర్డర్లు", "Open orders") + "\n" + lines.join("\n"), url, T(lang, "ఆర్డర్ చూడండి · ధర ఇవ్వండి", "Open · give price"))];
    const acc = list.filter((o) => o.status === "accepted").slice(0, 3);
    if (acc.length) out.push({ text: T(lang, "ఒప్పుకున్నవి సిద్ధమా?", "Accepted orders ready?"),
      buttons: acc.map((o) => ({ id: `biz.r.${o.id}`, title: T(lang, `#${o.number} సిద్ధం`, `#${o.number} ready`) })) });
    return out;
  }
  if (text.startsWith("biz.r.")) {
    if (st!.health) return [pageOut(lang, T(lang, "ఇది పేజీలో చేయండి.", "Please do this on the page."), await pageLink(m.from, ops))];
    const order = text.slice(6);
    const no = (await ops.orders(m.from, b).catch(() => [])).find((o) => o.id === order)?.number;
    try { await ops.ready(m.from, b, order); } catch {
      return [pageOut(lang, T(lang, "ఇది ఇప్పుడు కుదరలేదు. పేజీలో చూడండి.", "Could not do that now. Please check the page."), await pageLink(m.from, ops), T(lang, "ఆర్డర్లు చూడండి", "See orders"))];
    }
    return [{ text: T(lang, `ఆర్డర్ ${no ? "#" + no : ""} సిద్ధం\nకస్టమర్ తమ పేజీలో చూస్తారు.`, `Order ${no ? "#" + no : ""} ready\nThe customer sees it on their page.`),
      buttons: [{ id: "biz.ord", title: T(lang, "ఆర్డర్లు", "Orders") }, { id: "biz.menu", title: T(lang, "మెనూ", "Menu") }] }];
  }
  if (text.startsWith("biz.o.")) return [pageOut(lang, T(lang, "ఈ ఆర్డర్ పేజీలో చూడండి.", "See this order on the page."), await pageLink(m.from, ops), T(lang, "ఆర్డర్ చూడండి", "See order"))];

  // W5: khata today.
  if (text === "biz.kh") {
    const s = await ops.summary(m.from, b);
    const t = T(lang, `ఖాతా · నేడు\nవచ్చింది ${rupees(s.received_today_paise)} (${s.received_today_count} ఎంట్రీలు)\nకొత్త కస్టమర్లు ${s.new_customers}`,
      `Khata · today\nReceived ${rupees(s.received_today_paise)} (${s.received_today_count} entries)\nNew customers ${s.new_customers}`);
    return [pageOut(lang, t, await pageLink(m.from, ops), T(lang, "ఖాతా తెరవండి", "Open khata"))];
  }

  // W6: share (owner/admin only: the join code is theirs to give).
  if (text === "biz.sh") {
    const s = await ops.summary(m.from, b);
    if (!s.join_code) return [{ text: T(lang, "షేర్ లింక్ యజమాని మాత్రమే ఇవ్వగలరు.", "Only the owner can give the share link.") }];
    const join = `${ops.appBase.replace(/\/+$/, "")}/customer-app/join/${s.join_code}`;
    const body = st!.health
      ? T(lang, `${s.name}\nమా షాప్‌లో చేరండి. మీరు ఒప్పుకుంటేనే చేరతారు.`, `${s.name}\nJoin our shop. You join only if you agree.`)
      : T(lang, `${s.name}\nమా క్యాటలాగ్ చూడండి, ఇంటి నుంచే ఆర్డర్ చేయండి.\nమీరు ఒప్పుకుంటేనే చేరతారు.`, `${s.name}\nSee our catalogue and order from home.\nYou join only if you agree.`);
    return [
      { text: T(lang, "కింది సందేశాన్ని మీ కస్టమర్లకు ఫార్వర్డ్ చేయండి", "Forward the message below to your customers") },
      { text: body, cta: { button: T(lang, "షాప్‌లో చేరండి", "Join the shop"), url: join } },
    ];
  }
  if (text === "biz.help") {
    return [{ text: T(lang,
      "క్యాటలాగ్: ఫోటో + పేరు, ధర పంపితే చేరుతుంది\nఆర్డర్లు: కొత్తవి చూసి, సిద్ధం అని గుర్తించండి\nఖాతా: నేడు వచ్చిన డబ్బు\nషేర్: కస్టమర్లకు ఫార్వర్డ్ సందేశం\nమిగతావి బిజినెస్ హోమ్‌లో",
      "Catalogue: send photo + name, price\nOrders: see new ones, mark ready\nKhata: money received today\nShare: a message to forward\nEverything else: Business Home"),
      buttons: [{ id: "biz.menu", title: T(lang, "మెనూ", "Menu") }] }];
  }
  return undefined;
}
