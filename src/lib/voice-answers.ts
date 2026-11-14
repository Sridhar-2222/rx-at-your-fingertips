// Voice answers (owner request 14 Nov 2026). Pure helpers: understand a spoken question and
// word the answer. Every number comes from SQL (voice_* RPCs, party_ledger_summary), never AI.

export type Period = { from: string; to: string; label: { en: string; te: string } };
export type VoiceQuestion =
  | { kind: "expiry" }
  | { kind: "stock"; product: string }
  | { kind: "totals"; period: Period }
  | { kind: "balance"; party: string }
  | { kind: "last_payment"; party: string }
  | { kind: "last_order"; party: string };

const ymd = (d: Date) => d.toISOString().slice(0, 10);
/** Today's date in India time (yyyy-mm-dd). */
export function indiaToday(now = new Date()): string {
  return ymd(new Date(now.getTime() + 330 * 60_000));
}
export function periodFor(text: string, now = new Date()): Period | null {
  const t = text.toLowerCase();
  const today = indiaToday(now);
  if (/yesterday|నిన్న|कल/.test(t)) {
    const y = ymd(new Date(Date.parse(today) - 86_400_000));
    return { from: y, to: y, label: { en: "yesterday", te: "నిన్న" } };
  }
  if (/this month|month|ఈ నెల|నెల|इस महीने|महीने/.test(t))
    return { from: today.slice(0, 8) + "01", to: today, label: { en: "this month", te: "ఈ నెల" } };
  if (/today|ఈ రోజు|ఈరోజు|आज/.test(t)) return { from: today, to: today, label: { en: "today", te: "ఈ రోజు" } };
  return null;
}

const strip = (s: string, words: RegExp) =>
  s.replace(words, " ").replace(/[?.,!]/g, " ").replace(/\s+/g, " ").trim();
const FILLER = /\b(what|whats|what's|is|the|of|for|how|much|many|show|tell|me|give|my|in|left|available|do|we|have|please)\b|ఎంత|ఎన్ని|చూపించు|చెప్పు|కి|యొక్క|क्या|कितना|का|की|के|बताओ|दिखाओ/gi;

/** Returns null when the text is not a question we answer (the button then looks for a page action). */
export function parseQuestion(text: string, now = new Date()): VoiceQuestion | null {
  const t = text.normalize("NFC").toLowerCase().trim();
  if (!t) return null;
  if (/last (payment|paid)|చివరి చెల్లింపు|आखिरी भुगतान/.test(t)) {
    const party = strip(t, /last (payment|paid)|చివరి చెల్లింపు|आखिरी भुगतान/gi);
    return { kind: "last_payment", party: strip(party, FILLER) };
  }
  if (/last order|చివరి ఆర్డర్|आखिरी ऑर्डर/.test(t)) {
    return { kind: "last_order", party: strip(strip(t, /last order|చివరి ఆర్డర్|आखिरी ऑर्डर/gi), FILLER) };
  }
  if (/\b(due|balance|outstanding|dues)\b|బాకీ|బకాయి|बकाया/.test(t)) {
    const party = strip(strip(t, /\b(due|dues|balance|outstanding|amount)\b|బాకీ|బకాయి|बकाया/gi), FILLER);
    return party.length >= 2 ? { kind: "balance", party } : null;
  }
  if (/\b(sales?|sold|purchases?|bought|total)\b|అమ్మకాలు|కొనుగోలు|बिक्री|खरीद/.test(t)) {
    const period = periodFor(t, now);
    if (period) return { kind: "totals", period };
  }
  if (/expiry|expire|expiring|గడువు|एक्सपायरी/.test(t)) return { kind: "expiry" };
  if (/\bstock\b|స్టాక్|స్టాకు|स्टॉक/.test(t)) {
    const product = strip(strip(t, /\bstock\b|స్టాక్|స్టాకు|स्टॉक/gi), FILLER);
    return product.length >= 2 ? { kind: "stock", product } : null;
  }
  return null;
}

/** Simple fuzzy match for party names: every spoken word must appear in the name (ignoring case/dots). */
export function matchParties<T extends { name: string }>(spoken: string, list: readonly T[]): T[] {
  const clean = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, " ").replace(/\s+/g, " ").trim();
  const words = clean(spoken).split(" ").filter((w) => w.length >= 2 && !["medicals", "medical", "pharmacy", "agencies"].includes(w));
  if (!words.length) return [];
  return list.filter((p) => words.every((w) => clean(p.name).includes(w)));
}

export const rupees = (n: number) =>
  "₹" + Math.round(n).toLocaleString("en-IN");

export type ExpiryRow = { segment: string; sort_order: number; products: number; pcs: number; mrp_value: number; unknown_value_rows: number };
const SEG_TE: Record<string, string> = {
  "Expired": "గడువు ముగిసినవి", "0-3 months": "0–3 నెలలు", "3-6 months": "3–6 నెలలు",
  "6-12 months": "6–12 నెలలు", "1-2 years": "1–2 సంవత్సరాలు", "Over 2 years": "2 సంవత్సరాలకు పైగా", "Unknown expiry": "గడువు తెలియదు",
};
export function expiryAnswer(rows: readonly ExpiryRow[], te: boolean): string {
  if (!rows.length) return te ? "ఈ షాపులో స్టాక్ నమోదు లేదు." : "No stock recorded for this shop.";
  const total = rows.reduce((a, r) => ({ p: a.p + Number(r.pcs), v: a.v + Number(r.mrp_value) }), { p: 0, v: 0 });
  const parts = rows.map((r) =>
    te ? `${SEG_TE[r.segment] ?? r.segment}: ${r.products} ఉత్పత్తులు, ${r.pcs} పీసులు, ${rupees(Number(r.mrp_value))}`
       : `${r.segment}: ${r.products} products, ${r.pcs} pcs, ${rupees(Number(r.mrp_value))}`);
  const unknown = rows.reduce((a, r) => a + Number(r.unknown_value_rows), 0);
  const tail = unknown ? (te ? ` ${unknown} వరుసలకు MRP లేదు, విలువలో లేవు.` : ` ${unknown} rows have no MRP and are not in the value.`) : "";
  return parts.join(". ") + (te ? `. మొత్తం ${total.p} పీసులు, ${rupees(total.v)} MRP విలువ.` : `. Total ${total.p} pcs, ${rupees(total.v)} MRP value.`) + tail;
}

export type StockRow = { product_name: string; batch: string | null; expiry_date: string | null; quantity: number | null; bin: string | null };
export function stockAnswer(product: string, rows: readonly StockRow[], te: boolean): string {
  if (!rows.length) return te ? `"${product}" స్టాక్‌లో కనిపించలేదు.` : `"${product}" not found in stock.`;
  const qty = rows.reduce((a, r) => a + Number(r.quantity ?? 0), 0);
  const names = new Set(rows.map((r) => r.product_name));
  const lines = rows.slice(0, 4).map((r) => `${r.product_name} ${r.batch ?? ""} ${r.expiry_date ? r.expiry_date.slice(0, 7) : "?"}: ${r.quantity ?? 0}${r.bin ? ` (bin ${r.bin})` : ""}`);
  const head = names.size > 1
    ? (te ? `${names.size} ఉత్పత్తులు సరిపోయాయి.` : `${names.size} products match.`)
    : (te ? `మొత్తం ${qty} పీసులు.` : `Total ${qty} pcs.`);
  return `${head} ${lines.join("; ")}`;
}

export type TotalRow = { kind: string; lines: number; pcs: number; value: number; unknown_rate_lines: number };
export function totalsAnswer(period: Period, rows: readonly TotalRow[], te: boolean): string {
  const get = (k: string) => rows.find((r) => r.kind === k);
  const s = get("sale"), p = get("purchase");
  const fmt = (r: TotalRow | undefined, en: string, tel: string) =>
    r ? (te ? `${tel} ${rupees(Number(r.value))} (${r.lines} వరుసలు)` : `${en} ${rupees(Number(r.value))} (${r.lines} lines)`)
      : (te ? `${tel} లేవు` : `no ${en.toLowerCase()}`);
  const unknown = (s?.unknown_rate_lines ?? 0) + (p?.unknown_rate_lines ?? 0);
  const tail = unknown ? (te ? ` ${unknown} వరుసలకు రేటు లేదు.` : ` ${unknown} lines have no rate and are not in the value.`) : "";
  return `${te ? period.label.te : period.label.en.charAt(0).toUpperCase() + period.label.en.slice(1)}: ${fmt(s, "Sales", "అమ్మకాలు")}, ${fmt(p, "Purchases", "కొనుగోళ్లు")}.${tail}`;
}

export function balanceAnswer(name: string, outstanding: number, te: boolean): string {
  if (outstanding > 0) return te ? `${name}: బాకీ ${rupees(outstanding)}.` : `${name} has ${rupees(outstanding)} due.`;
  if (outstanding < 0) return te ? `${name}: ${rupees(-outstanding)} ముందుగా చెల్లించారు.` : `${name} has ${rupees(-outstanding)} paid in advance.`;
  return te ? `${name}: బాకీ లేదు.` : `${name} has nothing due.`;
}
