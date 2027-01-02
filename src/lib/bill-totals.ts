// Totals for handwritten sales bills read from photos (read-bill edge function). Pure code, no model:
// the model only reads each bill; this file checks the bills, drops duplicates, groups by day and totals.
// Money is kept in whole paise so the totals cannot drift from rounding. Dates are India time (YYYY-MM-DD).
// Nothing here is audited: every bill that is unsure, does not add up, or has no date/total is listed for a check.

export type BillItem = { name: string | null; qty: number | null; amount: number | null };
export type BillKind = "sale" | "purchase" | "not_a_bill";
export type Bill = {
  kind?: BillKind;                // missing = sale (older readings). not_a_bill is skipped and counted in notBills
  bill_no: string | null;
  bill_date: string | null;       // the date written on the bill
  photo_taken?: string | null;    // ISO time the photo was taken; used only when the bill has no date
  items: BillItem[];
  total: number | null;           // rupees, as written on the bill
  unsure?: boolean;               // the reader flagged something unclear
  supplier?: string | null;       // purchase bills only: the seller named on the bill
};
export type Reason = "no_total" | "no_date" | "items_mismatch" | "unsure" | "duplicate";
export type Flag = { index: number; bill_no: string | null; date: string | null; reason: Reason; amount: number | null };
export type DayTotals = {
  from: string; to: string;
  total: number;                  // rupees, all counted bills in the range
  count: number;                  // bills counted
  byDay: Record<string, number>;  // rupees per day with bills
  needsCheck: Flag[];             // counted bills the owner should look at (still in total) and skipped duplicates
  amountUnderCheck: number;       // rupees of counted bills that need a check
  daysWithNoBills: string[];
  duplicates: number;
  outsideRange: number;           // bills dated outside from..to, not counted
  byKind: { sale: number; purchase: number }; // rupees per kind (sales and purchases are different money)
  notBills: number;               // photos the reader said are not bills (product labels, shelves, etc.), not counted
};

const IST_MS = 330 * 60_000;
const TOLERANCE_PAISE = 100; // one rupee: handwritten rounding

/** India-time YYYY-MM-DD for an ISO timestamp, or null. */
export function istDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return null;
  return new Date(t + IST_MS).toISOString().slice(0, 10);
}

const toPaise = (rupees: number) => Math.round(rupees * 100);

/** Every YYYY-MM-DD from a to b, inclusive. */
export function daysBetween(from: string, to: string): string[] {
  const out: string[] = [];
  const end = Date.parse(to + "T00:00:00Z");
  for (let t = Date.parse(from + "T00:00:00Z"); t <= end; t += 86_400_000) out.push(new Date(t).toISOString().slice(0, 10));
  return out;
}

/** Totals for bills in from..to (both inclusive, YYYY-MM-DD). */
export function totalBills(bills: Bill[], from: string, to: string): DayTotals {
  const seen = new Set<string>();
  const dayPaise = new Map<string, number>();
  const needsCheck: Flag[] = [];
  let totalPaise = 0, count = 0, underCheckPaise = 0, duplicates = 0, outside = 0, notBills = 0;
  const kindPaise = { sale: 0, purchase: 0 };

  bills.forEach((b, index) => {
    if (b.kind === "not_a_bill") { notBills++; return; }
    const kind: "sale" | "purchase" = b.kind === "purchase" ? "purchase" : "sale";
    const date = b.bill_date ?? istDate(b.photo_taken ?? null);
    if (!date) {
      needsCheck.push({ index, bill_no: b.bill_no, date: null, reason: "no_date", amount: b.total });
      return;
    }
    if (!b.bill_date) needsCheck.push({ index, bill_no: b.bill_no, date, reason: "no_date", amount: b.total });
    if (date < from || date > to) { outside++; return; }

    // Same bill photographed twice: the bill number and date identify it. Without a number it cannot be matched safely.
    if (b.bill_no) {
      const key = `${b.bill_no}|${date}`;
      if (seen.has(key)) { duplicates++; needsCheck.push({ index, bill_no: b.bill_no, date, reason: "duplicate", amount: null }); return; }
      seen.add(key);
    }

    // The bill's total as written; if missing, the sum of its items.
    const itemAmounts = b.items.map((i) => i.amount).filter((x): x is number => typeof x === "number");
    const itemSum = itemAmounts.reduce((s, x) => s + toPaise(x), 0);
    const writtenPaise = b.total == null ? null : toPaise(b.total);
    const paise = writtenPaise ?? (itemAmounts.length ? itemSum : null);
    if (paise == null) {
      needsCheck.push({ index, bill_no: b.bill_no, date, reason: "no_total", amount: null });
      return;
    }

    count++;
    totalPaise += paise;
    kindPaise[kind] += paise;
    dayPaise.set(date, (dayPaise.get(date) ?? 0) + paise);

    const reasons: Reason[] = [];
    if (writtenPaise != null && itemAmounts.length && b.items.every((i) => typeof i.amount === "number")
      && Math.abs(itemSum - writtenPaise) > TOLERANCE_PAISE) reasons.push("items_mismatch");
    if (b.unsure) reasons.push("unsure");
    for (const reason of reasons) needsCheck.push({ index, bill_no: b.bill_no, date, reason, amount: paise / 100 });
    if (reasons.length) underCheckPaise += paise;
  });

  const byDay: Record<string, number> = {};
  for (const [d, p] of [...dayPaise.entries()].sort(([a], [b]) => (a < b ? -1 : 1))) byDay[d] = p / 100;
  const daysWithNoBills = daysBetween(from, to).filter((d) => !dayPaise.has(d));

  return {
    from, to,
    total: totalPaise / 100,
    count,
    byDay,
    needsCheck,
    amountUnderCheck: underCheckPaise / 100,
    daysWithNoBills,
    duplicates,
    outsideRange: outside,
    byKind: { sale: kindPaise.sale / 100, purchase: kindPaise.purchase / 100 },
    notBills,
  };
}

const rupees = (n: number, lang: "te" | "en") => {
  const s = n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
  return lang === "te" ? `₹${s}` : `Rs ${s}`;
};

/** What the app reads aloud (or shows): total, count, bills to check, days without bills. */
export function spokenSummary(r: DayTotals, lang: "te" | "en"): string {
  const checkDates = [...new Set(r.needsCheck.filter((f) => f.reason !== "duplicate").map((f) => f.date ?? "?"))];
  if (lang === "te") {
    const parts = [`${r.from} నుండి ${r.to} వరకు మొత్తం ${rupees(r.total, "te")}. ${r.count} బిల్లులు.`];
    if (checkDates.length) parts.push(`${r.needsCheck.length} గుర్తులు తనిఖీ చేయాలి. తేదీలు: ${checkDates.join(", ")}.`);
    if (r.daysWithNoBills.length) parts.push(`${r.daysWithNoBills.length} రోజులకు బిల్లులు లేవు.`);
    return parts.join(" ");
  }
  const parts = [`From ${r.from} to ${r.to}, total ${rupees(r.total, "en")}. ${r.count} bills.`];
  if (checkDates.length) parts.push(`${r.needsCheck.length} need a check. Dates: ${checkDates.join(", ")}.`);
  if (r.daysWithNoBills.length) parts.push(`${r.daysWithNoBills.length} days have no bills.`);
  return parts.join(" ");
}
