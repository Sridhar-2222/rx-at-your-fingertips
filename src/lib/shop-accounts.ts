// Shop accounts, staff advances, attendance, daily summary and bulk customer reminders: pure logic + {en, te} text.
// Database rules live in supabase/AGENTS.md (shop_account_entries etc.). Nothing here talks to the network.
type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export const ACCOUNT_COLUMNS = ["sales", "purchases", "salaries", "advances", "fixed", "maintenance", "variable", "misc"] as const;
export type AccountColumn = (typeof ACCOUNT_COLUMNS)[number];
export const isAccountColumn = (v: unknown): v is AccountColumn => typeof v === "string" && (ACCOUNT_COLUMNS as readonly string[]).includes(v);

export const columnLabel: Record<AccountColumn, T> = {
  sales: p("Sales", "అమ్మకాలు"),
  purchases: p("Purchases", "కొనుగోళ్లు"),
  salaries: p("Salaries", "జీతాలు"),
  advances: p("Staff advances", "సిబ్బంది అడ్వాన్సులు"),
  fixed: p("Fixed cost", "స్థిర ఖర్చు"),
  maintenance: p("Maintenance", "మరమ్మతులు"),
  variable: p("Variable expenses", "మారే ఖర్చులు"),
  misc: p("Sudden / miscellaneous", "అకస్మాత్తు / ఇతర"),
};
export const columnExample: Record<AccountColumn, T> = {
  sales: p("e.g. Counter sales", "ఉదా. కౌంటర్ అమ్మకాలు"),
  purchases: p("e.g. Distributor bill 123", "ఉదా. డిస్ట్రిబ్యూటర్ బిల్లు 123"),
  salaries: p("e.g. Staff salary – Oct", "ఉదా. సిబ్బంది జీతం – అక్టో"),
  advances: p("e.g. Advance to Ravi", "ఉదా. రవికి అడ్వాన్స్"),
  fixed: p("e.g. Shop rent", "ఉదా. షాప్ అద్దె"),
  maintenance: p("e.g. Fridge repair", "ఉదా. ఫ్రిజ్ రిపేర్"),
  variable: p("e.g. Electricity", "ఉదా. కరెంట్"),
  misc: p("e.g. Emergency purchase", "ఉదా. అత్యవసర కొనుగోలు"),
};

export type EntryLike = { column_key: string; amount: number | string; entry_date: string; voided_at?: string | null; bill_path?: string | null; bill_attached?: boolean; staff_user_id?: string | null };
const live = <E extends { voided_at?: string | null }>(rows: readonly E[]) => rows.filter((r) => !r.voided_at);
const paise = (v: number | string) => Math.round(Number(v) * 100);

/** Totals per column (voided entries left out), computed in paise so rupees never drift. */
export function columnTotals(rows: readonly EntryLike[]): Record<AccountColumn, number> {
  const out = Object.fromEntries(ACCOUNT_COLUMNS.map((c) => [c, 0])) as Record<AccountColumn, number>;
  for (const r of live(rows)) if (isAccountColumn(r.column_key)) out[r.column_key] += paise(r.amount);
  for (const c of ACCOUNT_COLUMNS) out[c] /= 100;
  return out;
}
/** Profit = Sales − every other column except Staff advances (advances are money outstanding, shown separately). */
export function profit(t: Record<AccountColumn, number>): number {
  const cost = ACCOUNT_COLUMNS.filter((c) => c !== "sales" && c !== "advances").reduce((s, c) => s + paise(t[c]), 0);
  return (paise(t.sales) - cost) / 100;
}
export const monthRows = <E extends EntryLike>(rows: readonly E[], month: string) => rows.filter((r) => r.entry_date.startsWith(month + "-"));

export type RecoveryLike = { staff_user_id: string; amount: number | string; method: string; voided_at?: string | null };
export type AdvanceBalance = { staff: string; given: number; recovered: number; balance: number };
/** Balance per staff = advances given − recovered (salary deduction or cash). */
export function advanceBalances(entries: readonly EntryLike[], recoveries: readonly RecoveryLike[]): AdvanceBalance[] {
  const m = new Map<string, { g: number; r: number }>();
  const get = (s: string) => m.get(s) ?? (m.set(s, { g: 0, r: 0 }), m.get(s)!);
  for (const e of live(entries)) if (e.column_key === "advances" && e.staff_user_id) get(e.staff_user_id).g += paise(e.amount);
  for (const r of live(recoveries)) get(r.staff_user_id).r += paise(r.amount);
  return [...m].map(([staff, v]) => ({ staff, given: v.g / 100, recovered: v.r / 100, balance: (v.g - v.r) / 100 })).sort((a, b) => a.staff.localeCompare(b.staff));
}

export function parseAmount(v: string): number | null {
  const s = v.trim().replace(/,/g, "");
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(s)) return null;
  const n = Number(s);
  return n > 0 ? n : null;
}

// ---------- Attendance ----------
export type Activity = { user_id: string; day: string; bills: number; first_at: string; last_at: string };
export type Mark = { staff_user_id: string; day: string; mark: "present" | "absent" | "leave"; reason: string; created_at: string };
export type DayStatus = { status: "present" | "absent" | "leave" | "none"; source: "bills" | "manual" | "none"; bills: number; first_at: string | null; last_at: string | null; reason?: string };
/** Present if they entered at least one bill that day; the latest manual mark by owner/admin overrides. */
export function attendanceFor(staff: string, day: string, acts: readonly Activity[], marks: readonly Mark[]): DayStatus {
  const a = acts.find((x) => x.user_id === staff && x.day === day);
  const base: DayStatus = a && a.bills > 0 ? { status: "present", source: "bills", bills: a.bills, first_at: a.first_at, last_at: a.last_at } : { status: "none", source: "none", bills: 0, first_at: null, last_at: null };
  const m = marks.filter((x) => x.staff_user_id === staff && x.day === day).sort((x, y) => y.created_at.localeCompare(x.created_at))[0];
  return m ? { ...base, status: m.mark, source: "manual", reason: m.reason } : base;
}
export function monthDays(month: string, today: string): string[] {
  const [y, mo] = month.split("-").map(Number);
  const n = new Date(Date.UTC(y!, mo!, 0)).getUTCDate();
  return Array.from({ length: n }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`).filter((d) => d <= today);
}
export const attendanceLabel = { present: p("Present", "హాజరు"), absent: p("Absent", "గైర్హాజరు"), leave: p("Leave", "సెలవు"), none: p("No bill", "బిల్లు లేదు") };
export const attendanceShort = { present: "P", absent: "A", leave: "L", none: "–" } as const;

// ---------- Daily summary ----------
export type SummaryInput = { day: string; entries: readonly EntryLike[]; recoveries: readonly (RecoveryLike & { recovered_on: string })[]; billCount: number; present: number; absent: number; lowStock: number; expiringSoon: number };
export function dailySummary(i: SummaryInput) {
  const day = live(i.entries).filter((e) => e.entry_date === i.day);
  const t = columnTotals(day);
  const purchases = day.filter((e) => e.column_key === "purchases");
  const withBill = purchases.filter((e) => !!e.bill_path || !!e.bill_attached).length;
  const rec = live(i.recoveries).filter((r) => r.recovered_on === i.day);
  const recCash = rec.filter((r) => r.method === "cash").reduce((s, r) => s + paise(r.amount), 0);
  const recAll = rec.reduce((s, r) => s + paise(r.amount), 0);
  const out = ACCOUNT_COLUMNS.filter((c) => c !== "sales").reduce((s, c) => s + paise(t[c]), 0);
  return {
    day: i.day, sales: t.sales, billCount: i.billCount, purchases: t.purchases, purchaseBills: purchases.length, purchaseWithBill: withBill, purchaseMissing: purchases.length - withBill,
    expenses: Object.fromEntries(ACCOUNT_COLUMNS.filter((c) => c !== "sales" && c !== "advances").map((c) => [c, t[c]])) as Record<AccountColumn, number>,
    advancesGiven: t.advances, advancesRecovered: recAll / 100,
    // Estimate only: assumes every entry was paid/received in cash on that day.
    cashInHand: (paise(t.sales) + recCash - out) / 100,
    present: i.present, absent: i.absent, lowStock: i.lowStock, expiringSoon: i.expiringSoon,
  };
}
export type DailySummary = ReturnType<typeof dailySummary>;
const rs = (n: number) => `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
export function summaryText(s: DailySummary, shop: string, lang: "en" | "te"): string {
  const L = (x: T) => x[lang];
  const lines = [
    `${shop} — ${L(p("Daily summary", "రోజువారీ సారాంశం"))} ${s.day}`,
    `${L(columnLabel.sales)}: ${rs(s.sales)} · ${L(p("bills entered", "నమోదైన బిల్లులు"))} ${s.billCount}`,
    `${L(columnLabel.purchases)}: ${rs(s.purchases)} (${L(p("bill attached", "బిల్లు ఉంది"))} ${s.purchaseWithBill}, ${L(p("missing", "లేదు"))} ${s.purchaseMissing})`,
    ...ACCOUNT_COLUMNS.filter((c) => c !== "sales" && c !== "purchases" && c !== "advances" && s.expenses[c] > 0).map((c) => `${L(columnLabel[c])}: ${rs(s.expenses[c])}`),
    `${L(p("Advances given / recovered", "అడ్వాన్సులు ఇచ్చినవి / తిరిగి వచ్చినవి"))}: ${rs(s.advancesGiven)} / ${rs(s.advancesRecovered)}`,
    `${L(p("Cash in hand (estimate)", "చేతిలో నగదు (అంచనా)"))}: ${rs(s.cashInHand)}`,
    `${L(p("Staff present / absent", "సిబ్బంది హాజరు / గైర్హాజరు"))}: ${s.present} / ${s.absent}`,
    `${L(p("Out of stock / expired or expiring in 30 days", "స్టాక్ లేదు / గడువు ముగిసినవి లేదా 30 రోజుల్లో"))}: ${s.lowStock} / ${s.expiringSoon}`,
  ];
  return lines.join("\n");
}

// ---------- Phones and WhatsApp ----------
/** Indian mobile → "91XXXXXXXXXX", or null. Accepts +91, 0 or spaces/dashes. */
export function normalizePhone(v: string): string | null {
  let d = v.replace(/[\s\-().]/g, "");
  if (d.startsWith("+")) d = d.slice(1);
  if (!/^\d+$/.test(d)) return null;
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  if (d.length === 10) d = "91" + d;
  return /^91[6-9]\d{9}$/.test(d) ? d : null;
}
export function waLink(phone: string, text: string): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}
export const waShareLink = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;
/** "Name, phone" or "Name phone" per line. Bad lines are returned so the person can see and skip them. */
export function parseCustomerList(text: string): { ok: { name: string; phone: string }[]; bad: string[] } {
  const ok: { name: string; phone: string }[] = [], bad: string[] = [], seen = new Set<string>();
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim(); if (!line) continue;
    const m = /^(.*?)[\s,;:\t]+([+\d][\d\s\-]{8,16})$/.exec(line);
    const phone = m ? normalizePhone(m[2]!) : null, name = m?.[1]?.trim().replace(/[,;:]$/, "").trim() ?? "";
    if (!phone || !name || name.length > 80) { bad.push(line); continue; }
    if (seen.has(phone)) continue; seen.add(phone); ok.push({ name, phone });
  }
  return { ok, bad };
}
export type Offer = { text: string; kind: "percent" | "rupees"; value: number; validUntil: string };
export function discountMessage(o: Offer, shop: string, name: string, lang: "en" | "te"): string {
  const off = o.kind === "percent" ? `${o.value}%` : `₹${o.value}`;
  return lang === "te"
    ? `నమస్తే ${name}, ${shop} నుండి: ${o.text} — ${off} తగ్గింపు, ${o.validUntil} వరకు.`
    : `Hello ${name}, from ${shop}: ${o.text} — ${off} off, valid until ${o.validUntil}.`;
}
export function videoMessage(title: string, link: string, shop: string, name: string, lang: "en" | "te"): string {
  return lang === "te" ? `నమస్తే ${name}, ${shop} నుండి: దయచేసి చూడండి: ${title}\n${link}` : `Hello ${name}, from ${shop}: Please watch: ${title}\n${link}`;
}
export function validOffer(o: Offer, today: string): boolean {
  if (!o.text.trim() || o.text.length > 200 || !/^\d{4}-\d{2}-\d{2}$/.test(o.validUntil) || o.validUntil < today) return false;
  if (!Number.isFinite(o.value) || o.value <= 0) return false;
  return o.kind === "percent" ? o.value <= 100 : o.value <= 100000;
}
