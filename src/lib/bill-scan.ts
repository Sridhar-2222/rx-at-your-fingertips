// Bill photos from the phone gallery → read-bill (Gemini) → bill-totals (owner decisions 26 Nov 2026: bill work split,
// Session B = gallery search, voice command, upload panel on /sales-bill and /purchase-invoice only).
// Pure rules here; the panel is components/bill-scan-panel.tsx. read-bill and bill-totals.ts are used, never changed.
// Nothing about bills or totals goes to WhatsApp (rule 00). Prescriptions are never sent (the reader rejects them as not_a_bill).
import { istDate, type Bill, type BillKind } from "./bill-totals";

export type ScanKind = "sale" | "purchase";
export type Range = { from: string; to: string };
export type Command = Range & { kind: ScanKind | null; days: number };

const p = (en: string, te: string) => ({ en, te });
export const MAX_PHOTOS = 60;       // one run; a month of daily bill photos
export const READ_AT_ONCE = 2;      // parallel read-bill calls
export const CONSENT_KEY = "rxf-bill-gemini";

const DAY = 86_400_000;
const IST = 330 * 60_000;
/** India-time YYYY-MM-DD for a millisecond time. */
export const istDay = (ms: number) => new Date(ms + IST).toISOString().slice(0, 10);
const addDays = (d: string, n: number) => new Date(Date.parse(d + "T00:00:00Z") + n * DAY).toISOString().slice(0, 10);

const WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, fifteen: 15, twenty: 20, thirty: 30, sixty: 60, ninety: 90,
  "ఒక": 1, "ఒకటి": 1, "రెండు": 2, "మూడు": 3, "నాలుగు": 4, "ఐదు": 5, "ఆరు": 6, "ఏడు": 7, "ఎనిమిది": 8, "తొమ్మిది": 9, "పది": 10,
  "పదిహేను": 15, "ఇరవై": 20, "ముప్పై": 30, "ముప్పయి": 30, "అరవై": 60, "తొంభై": 90,
};

/** The page's own kind, unless the person said the other one. */
function kindIn(s: string): ScanKind | null {
  if (/purchase|bought|supplier|కొనుగోలు|కొన్న|ఖరీదు/i.test(s)) return "purchase";
  if (/\bsales?\b|\bsold\b|అమ్మకా|అమ్మిన|అమ్మకం/i.test(s)) return "sale";
  return null;
}

/** "30 days sales total", "last 7 days", "this month", "yesterday", "ముప్పై రోజుల అమ్మకాలు మొత్తం", "ఈ నెల కొనుగోలు".
 *  today = India-time YYYY-MM-DD. Returns null when no period was said. Periods end today (inclusive). */
export function parseCommand(said: string, today: string): Command | null {
  const s = String(said ?? "").toLowerCase().replace(/\s+/g, " ").trim();
  if (!s) return null;
  const kind = kindIn(s);
  const out = (from: string, to: string): Command => ({ from, to, kind, days: Math.round((Date.parse(to) - Date.parse(from)) / DAY) + 1 });
  if (/yesterday|నిన్న/.test(s)) return out(addDays(today, -1), addDays(today, -1));
  if (/\btoday\b|ఈ ?రోజు|ఇవాళ/.test(s)) return out(today, today);
  if (/last month|previous month|గత నెల|పోయిన నెల/.test(s)) {
    const first = today.slice(0, 8) + "01";
    const end = addDays(first, -1);
    return out(end.slice(0, 8) + "01", end);
  }
  if (/this month|ఈ నెల/.test(s)) return out(today.slice(0, 8) + "01", today);
  if (/this week|ఈ వారం/.test(s)) return out(addDays(today, -6), today);
  const m = /(\d{1,3}|[a-z]+|[ఀ-౿]+) ?(days?|రోజుల|రోజులు|రోజు)/.exec(s);
  if (m) {
    const n = /^\d+$/.test(m[1]!) ? Number(m[1]) : WORDS[m[1]!];
    if (n && n >= 1 && n <= 92) return out(addDays(today, -(n - 1)), today);
  }
  if (/\bweek\b|వారం/.test(s)) return out(addDays(today, -6), today);
  if (/\bmonth\b|నెల/.test(s)) return out(addDays(today, -29), today);
  return null;
}

/** Gallery search: photos whose time on the phone falls in the range (India days), newest first, at most MAX_PHOTOS. */
export function inRange<T extends { lastModified: number; type: string }>(files: readonly T[], r: Range): { picked: T[]; skipped: number; tooMany: number } {
  const fit = files.filter((f) => /^image\/(jpeg|png|webp|heic|heif)$/i.test(f.type) || f.type === "")
    .filter((f) => { const d = istDay(f.lastModified); return d >= r.from && d <= r.to; })
    .sort((a, b) => b.lastModified - a.lastModified);
  return { picked: fit.slice(0, MAX_PHOTOS), skipped: files.length - fit.length, tooMany: Math.max(0, fit.length - MAX_PHOTOS) };
}

/** read-bill's answer → a Bill for bill-totals (photo time used only when the bill has no date). */
export function toBill(answer: unknown, photoMs: number): Bill | null {
  type Raw = { kind?: unknown; bill_no?: unknown; bill_date?: unknown; items?: unknown; total?: unknown; unsure?: unknown; supplier?: unknown };
  type RawItem = { name?: unknown; qty?: unknown; amount?: unknown } | null;
  const a = answer as { ok?: boolean; bill?: Raw } | null;
  if (!a?.ok || !a.bill) return null;
  const b = a.bill;
  const kind: BillKind = b.kind === "purchase" || b.kind === "not_a_bill" ? b.kind : "sale";
  const num = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? x : null);
  const str = (x: unknown) => (typeof x === "string" && x.trim() ? x.trim().slice(0, 40) : null);
  const date = typeof b.bill_date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(b.bill_date) ? b.bill_date : null;
  const items = Array.isArray(b.items) ? (b.items as RawItem[]).slice(0, 60).map((i) => ({ name: str(i?.name), qty: num(i?.qty), amount: num(i?.amount) })) : [];
  return { kind, bill_no: str(b.bill_no), bill_date: date, photo_taken: new Date(photoMs).toISOString(), items, total: num(b.total), unsure: b.unsure === true,
    ...(kind === "purchase" && typeof b.supplier === "string" && b.supplier.trim() ? { supplier: b.supplier.trim().slice(0, 80) } : {}) };
}

/** Bills for this page's total: the asked kind, plus photos that are not bills (counted, never totalled).
 *  The other kind is left out and counted, because sales and purchases are different money. */
export function forKind(bills: readonly Bill[], kind: ScanKind): { use: Bill[]; otherKind: number } {
  const use: Bill[] = []; let otherKind = 0;
  for (const b of bills) {
    const k = b.kind ?? "sale";
    if (k === "not_a_bill" || k === kind) use.push(b); else otherKind++;
  }
  return { use, otherKind };
}

/** Default range when nothing was said: the last 30 days. */
export const lastDays = (today: string, n: number): Range => ({ from: addDays(today, -(n - 1)), to: today });
export const todayIst = () => istDay(Date.now());
export { istDate };

export const scanUi = {
  title: { sale: p("Total my sales bills", "నా అమ్మకపు బిల్లుల మొత్తం"), purchase: p("Total my purchase bills", "నా కొనుగోలు బిల్లుల మొత్తం") },
  say: p("🎤 Say: \"30 days total\"", "🎤 చెప్పండి: \"30 రోజుల మొత్తం\""),
  listening: p("Listening…", "వింటోంది…"),
  from: p("From", "నుండి"),
  to: p("To", "వరకు"),
  gallery: p("🖼️ Pick bill photos", "🖼️ బిల్లు ఫోటోలు ఎంచుకోండి"),
  consent: p("Bill photos are sent to Google Gemini to read them. Nothing is saved. Photograph bills only, not personal documents or customers' personal details.", "బిల్లు ఫోటోలు చదవడానికి Google Geminiకి పంపబడతాయి. ఏదీ సేవ్ చేయబడదు. బిల్లులను మాత్రమే ఫోటో తీయండి; వ్యక్తిగత పత్రాలు లేదా కస్టమర్ల వ్యక్తిగత వివరాలు వద్దు."),
  agree: p("OK", "సరే"),
  found: p("photos in these dates", "ఫోటోలు ఈ తేదీల్లో"),
  outside: p("outside the dates, left out", "తేదీల బయట, వదిలేశాం"),
  tooMany: p("more photos than one run takes; pick fewer days", "ఒకసారికి ఎక్కువ ఫోటోలు; తక్కువ రోజులు ఎంచుకోండి"),
  read: p("Read and total", "చదివి మొత్తం చెప్పు"),
  reading: p("Reading", "చదువుతోంది"),
  stop: p("Stop", "ఆపు"),
  readAloud: p("🔊 Read aloud", "🔊 వినిపించు"),
  failed: p("could not be read", "చదవలేకపోయాం"),
  notBills: p("not bills (left out)", "బిల్లులు కావు (వదిలేశాం)"),
  otherKind: { sale: p("purchase bills (left out)", "కొనుగోలు బిల్లులు (వదిలేశాం)"), purchase: p("sales bills (left out)", "అమ్మకపు బిల్లులు (వదిలేశాం)") },
  check: p("Check these", "ఇవి చూడండి"),
  noDate: p("no date", "తేదీ లేదు"),
  heard: p("Heard", "విన్నది"),
  notUnderstood: p("Say a period, like \"7 days\" or \"this month\"", "\"7 రోజులు\" లేదా \"ఈ నెల\" లాగా చెప్పండి"),
  signIn: p("Sign in again", "మళ్లీ సైన్ ఇన్ చేయండి"),
  busy: p("Reader busy, try again in a minute", "రీడర్ బిజీ, ఒక నిమిషం తర్వాత ప్రయత్నించండి"),
  notReady: p("Bill reader not set up yet", "బిల్లు రీడర్ ఇంకా సెట్ కాలేదు"),
};

export const REASON_TEXT: Record<string, { en: string; te: string }> = {
  no_total: p("no total", "మొత్తం లేదు"),
  no_date: p("no date on bill", "బిల్లుపై తేదీ లేదు"),
  items_mismatch: p("items do not add up", "ఐటమ్‌ల మొత్తం సరిపోలలేదు"),
  unsure: p("not clear", "స్పష్టంగా లేదు"),
  duplicate: p("same bill twice", "ఒకే బిల్లు రెండుసార్లు"),
};
