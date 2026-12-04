// v33 (owner, 29 Nov 2026: "Yes, please go ahead" = port the prototype's real data into live v32).
// Shop menu items 3–6 answer with the shop's REAL figures; only item 3 falls back to the v32 SAMPLE (clearly marked)
// while the shop has no posted GST bills. Ported from the helper's branch claude/bot-menu-prototype (texts made te + en).
// Only totals, counts, dates and staff names — never a product or medicine name or a bill line (WhatsApp Commerce Policy).
import type { Lang } from "./bot.ts";
import { rupees, sampleProfit } from "./sample.ts";

const t = (lang: Lang, te: string, en: string) => (lang === "te" ? te : en);
const FOOT = { te: "0 = మెనూ", en: "0 = menu" };
const foot = (lang: Lang) => t(lang, FOOT.te, FOOT.en);

/** Posted GST bills of one month from the business's Vault books (paise). null = the business has no Vault book. */
export type MonthMoney = { salesPaise: number; salesN: number; buyPaise: number; buyN: number; notPosted: number };
export type Section = "purchase" | "sale" | "product";
export type EntryState = "open" | "check" | "back";
export type EntryRow = { section: Section; state: EntryState };
export type StaffRow = { name: string; role: string; purchase: number; sale: number; product: number };
export const MAX_WORKERS = 50; // same as the database CHECK (worker_n 1–50)

const MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTHS_TE = ["జనవరి", "ఫిబ్రవరి", "మార్చి", "ఏప్రిల్", "మే", "జూన్", "జూలై", "ఆగస్టు", "సెప్టెంబర్", "అక్టోబర్", "నవంబర్", "డిసెంబర్"];
const pad = (n: number) => String(n).padStart(2, "0");

/** This India month as [first day, first day of next month) plus its name. */
export function monthRange(now: Date): { from: string; to: string; m: number; y: number } {
  const d = new Date(now.getTime() + 330 * 60_000);
  const y = d.getUTCFullYear(), m = d.getUTCMonth();
  const nx = new Date(Date.UTC(y, m + 1, 1));
  return { from: `${y}-${pad(m + 1)}-01`, to: `${nx.getUTCFullYear()}-${pad(nx.getUTCMonth() + 1)}-01`, m, y };
}

// ---------- 3: profit & loss ----------
export function plText(lang: Lang, now: Date, money: MonthMoney | null): string {
  const r = monthRange(now);
  const posted = money ? money.salesN + money.buyN : 0;
  if (!money || posted === 0) {
    // No real totals yet: show the v32 sample (it starts with the SAMPLE line) and say when real ones come.
    const why = !money
      ? t(lang, "మీ షాప్‌కు ఇంకా GST పుస్తకం లేదు.", "Your shop has no GST books yet.")
      : t(lang, "ఈ నెల ఇంకా పోస్ట్ చేసిన GST బిల్లులు లేవు.", "No posted GST bills this month yet.");
    const extra = money?.notPosted ? [t(lang, `${money.notPosted} బిల్లులు ఇంకా పోస్ట్ కాలేదు.`, `${money.notPosted} bill(s) saved but not posted yet.`)] : [];
    return [sampleProfit(lang, now), why, ...extra,
      t(lang, "GST బిల్లులు పోస్ట్ చేసిన వెంటనే ఇక్కడ మీ అసలు లెక్కలు వస్తాయి.", "Your real totals show here as soon as GST bills are posted.")].join("\n");
  }
  const month = t(lang, `${MONTHS_TE[r.m]} ${r.y}`, `${MONTHS_EN[r.m]} ${r.y}`);
  const out = [
    t(lang, `📊 లాభం & నష్టం · ${month}`, `📊 Profit & loss · ${month}`),
    t(lang, `అమ్మకాలు: ${rupees(money.salesPaise / 100)} (${money.salesN} బిల్లులు)`, `Sales: ${rupees(money.salesPaise / 100)} (${money.salesN} bill${money.salesN === 1 ? "" : "s"})`),
    t(lang, `కొనుగోళ్లు: ${rupees(money.buyPaise / 100)} (${money.buyN} బిల్లులు)`, `Purchases: ${rupees(money.buyPaise / 100)} (${money.buyN} bill${money.buyN === 1 ? "" : "s"})`),
    t(lang, `అమ్మకాలు − కొనుగోళ్లు: ${rupees((money.salesPaise - money.buyPaise) / 100)}`, `Sales minus purchases: ${rupees((money.salesPaise - money.buyPaise) / 100)}`),
    t(lang, "GST ముందు. సుమారు లెక్క: షెల్ఫ్‌లో ఉన్న స్టాక్, ఖర్చులు లెక్కలో లేవు.", "Before GST. A rough figure: stock still on the shelf and expenses are not counted."),
  ];
  if (money.notPosted > 0) out.push(t(lang, `${money.notPosted} బిల్లులు ఇంకా పోస్ట్ కాలేదు, లెక్కలో లేవు.`, `${money.notPosted} bill(s) not posted yet and not counted.`));
  out.push(foot(lang));
  return out.join("\n");
}

// ---------- 4: clerk entries ----------
const SECTION: Record<Section, { te: string; en: string; open: string }> = {
  purchase: { te: "కొనుగోలు బిల్లులు", en: "Purchase bills", open: "1" },
  sale: { te: "అమ్మకం బిల్లులు", en: "Sales bills", open: "2" },
  product: { te: "ప్రోడక్ట్ ఫోటోలు", en: "Product photos", open: "" },
};

export function entriesText(lang: Lang, rows: EntryRow[]): string {
  const out = [t(lang, "🧾 క్లర్క్ ఎంట్రీలు (విభాగాల వారీగా)", "🧾 Clerk entries (by section)")];
  let total = 0;
  for (const sec of ["purchase", "sale", "product"] as Section[]) {
    const mine = rows.filter((r) => r.section === sec);
    const c = (s: EntryState) => mine.filter((r) => r.state === s).length;
    const check = c("check"), open = c("open"), back = c("back");
    total += mine.length;
    const name = t(lang, SECTION[sec].te, SECTION[sec].en);
    if (!mine.length) { out.push(t(lang, `${name}: ఏమీ పెండింగ్ లేదు ✅`, `${name}: nothing waiting ✅`)); continue; }
    const parts = [
      check && t(lang, `${check} మీ చెక్ కోసం`, `${check} waiting for your check`),
      open && t(lang, `${open} పూర్తి కాలేదు`, `${open} not finished`),
      back && t(lang, `${back} తిరిగి పంపారు`, `${back} sent back`),
    ].filter(Boolean);
    out.push(`${name}: ${parts.join(" · ")}`);
  }
  out.push(total
    ? t(lang, "చూడటానికి: 1 = కొనుగోలు బిల్లులు, 2 = అమ్మకం బిల్లులు (పేజీ తెరుచుకుంటుంది). 0 = మెనూ", "To open them: 1 = purchase bills, 2 = sales bills (opens the page). 0 = menu")
    : foot(lang));
  return out.join("\n");
}

// ---------- 5: control admin (worker login codes) ----------
export function adminText(lang: Lang, workers: number[]): string {
  const list = workers.length
    ? [...workers].sort((a, b) => a - b).map((n) => t(lang, `సిబ్బంది ${n}`, `Worker ${n}`)).join(", ")
    : t(lang, "ఇంకా ఎవరూ లేరు", "none yet");
  return [
    t(lang, "🔐 అడ్మిన్ నియంత్రణ", "🔐 Control admin"),
    t(lang, `లాగిన్ కోడ్ ఉన్న సిబ్బంది: ${list}`, `Workers with a login code: ${list}`),
    t(lang, "కొత్త సిబ్బంది లాగిన్: ADD పంపండి.", "New worker login: send ADD."),
    workers.length ? t(lang, `ఒకరిని ఆపడానికి: REMOVE ${workers[0]} లాగా పంపండి.`, `To stop one: send REMOVE ${workers[0]} (their number).`) : "",
    foot(lang),
  ].filter(Boolean).join("\n");
}

export function addedText(lang: Lang, business: string, n: number, code: string): string {
  return [
    t(lang, `✅ సిబ్బంది ${n} కి కొత్త లాగిన్:`, `✅ New login for Worker ${n}:`),
    `${business} ${code}`,
    t(lang, "ఇది మీ సిబ్బందికి ఇవ్వండి. వారు ఈ నంబర్‌కు ఇదే పంపి లాగిన్ అవుతారు.", "Give this to your worker. They send it to this number to log in."),
    t(lang, `ఇది ఒక్కసారే చూపిస్తాం. పోతే REMOVE ${n} తర్వాత ADD పంపండి.`, `It is shown only once. If it is lost, send REMOVE ${n} and then ADD.`),
    foot(lang),
  ].join("\n");
}

/** ADD / REMOVE n (also Telugu చేర్చు / తొలగించు n). Only for a linked owner inside a session. */
export function parseAdmin(text: string): { kind: "add" } | { kind: "remove"; n: number } | null {
  const s = text.trim().toLowerCase();
  if (s === "add" || s === "add worker" || s === "చేర్చు") return { kind: "add" };
  const m = s.match(/^(?:remove|delete|stop|తొలగించు)\s*(?:worker\s*)?(\d{1,2})$/);
  return m ? { kind: "remove", n: Number(m[1]) } : null;
}

/** Six random digits (100000–999999); fits wa_biz_login's code rule ^[0-9]{2,}(-[0-9]+)?$ */
export function randomCode(): string {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return String(100000 + (a[0] % 900000));
}

export async function sha256Hex(s: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function firstFree(taken: number[]): number | null {
  for (let i = 1; i <= MAX_WORKERS; i++) if (!taken.includes(i)) return i;
  return null;
}

// ---------- 6: staff activity ----------
export function staffText(lang: Lang, rows: StaffRow[]): string {
  const out = [t(lang, "👥 సిబ్బంది పనులు · గత 7 రోజులు (పేజీలో ఎంట్రీలు)", "👥 Staff activity · last 7 days (entries on the pages)")];
  const busy = rows.filter((r) => r.purchase + r.sale + r.product > 0)
    .sort((a, b) => (b.purchase + b.sale + b.product) - (a.purchase + a.sale + a.product));
  if (!busy.length) out.push(t(lang, "గత 7 రోజుల్లో ఎంట్రీలు లేవు.", "No entries in the last 7 days."));
  for (const r of busy) {
    const total = r.purchase + r.sale + r.product;
    const parts = [
      r.purchase && t(lang, `${r.purchase} కొనుగోలు`, `${r.purchase} purchase`),
      r.sale && t(lang, `${r.sale} అమ్మకం`, `${r.sale} sales`),
      r.product && t(lang, `${r.product} ఫోటో`, `${r.product} photo`),
    ].filter(Boolean);
    out.push(`${r.name}: ${total} — ${parts.join(", ")}`);
  }
  out.push(t(lang, "WhatsApp లాగిన్‌తో చేసినవి ఇంకా లెక్కలో లేవు.", "Work done through a WhatsApp login is not counted yet."));
  out.push(foot(lang));
  return out.join("\n");
}
