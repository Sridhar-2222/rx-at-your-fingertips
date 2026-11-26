// Totals for bills read from photos by the read-bill function. Rules only, no AI.
// Money is added in paise so 240.5 + 0.1 never drifts; results are rupees with at most 2 decimals.
// A bill is never dropped or corrected silently: anything doubtful goes into needsCheck with a reason.
import { isIsoDate, istDay, nextDay, todayIst } from "./iso-date";

export type BillItem = { name: string; qty: number | null; amount: number | null };
/** One `bill` from read-bill's reply, plus the photo time that was sent with it (used when the bill has no date). */
export type ReadBill = {
  bill_no: string | null;
  bill_date: string | null;
  items: BillItem[];
  total: number | null;
  unsure: boolean;
  photo_taken?: string | null;
};

export type CheckReason =
  | "unsure" // the reader said it was not sure
  | "no_total" // no total on the bill
  | "items_differ" // items add up to a different amount than the total (more than ₹1 apart)
  | "no_date" // no bill date and no photo time
  | "date_from_photo" // no bill date; the photo's day was used
  | "future_date" // bill date is after today
  | "duplicate"; // same bill number and day as an earlier bill

export type NeedsCheck = { index: number; bill_no: string | null; day: string | null; reasons: CheckReason[] };

export type BillTotals = {
  total: number;
  count: number;
  byDay: Record<string, number>;
  needsCheck: NeedsCheck[];
  daysWithNoBills: string[];
};

const MAX_GAP_DAYS = 366;
const paise = (r: number | null | undefined) =>
  r == null || !Number.isFinite(r) ? null : Math.round(r * 100);
const rupees = (p: number) => p / 100;

/** The amount that counts for a bill: its total, else the sum of its items, else nothing. */
function billPaise(b: ReadBill): number | null {
  const t = paise(b.total);
  if (t != null) return t;
  const amounts = (b.items ?? []).map((i) => paise(i.amount));
  if (!amounts.length || amounts.some((a) => a == null)) return null;
  return amounts.reduce<number>((s, a) => s + (a as number), 0);
}

/**
 * Adds up bills. `from`/`to` (YYYY-MM-DD, India days) set the period for daysWithNoBills;
 * without them the period runs from the first to the last bill day found.
 */
export function totalBills(
  bills: ReadBill[],
  opts: { from?: string; to?: string; now?: number } = {},
): BillTotals {
  const today = todayIst(opts.now);
  const byDayP: Record<string, number> = {};
  const needsCheck: NeedsCheck[] = [];
  const seen = new Set<string>();
  let totalP = 0;

  bills.forEach((b, index) => {
    const reasons: CheckReason[] = [];
    if (b.unsure) reasons.push("unsure");

    let day: string | null = isIsoDate(b.bill_date) ? b.bill_date : null;
    if (!day) {
      day = istDay(b.photo_taken ?? null);
      reasons.push(day ? "date_from_photo" : "no_date");
    }
    if (day && day > today) reasons.push("future_date");

    const amountP = billPaise(b);
    if (paise(b.total) == null) reasons.push("no_total");
    else {
      const items = (b.items ?? []).map((i) => paise(i.amount));
      if (items.length && items.every((a) => a != null)) {
        const sum = items.reduce<number>((s, a) => s + (a as number), 0);
        const t = paise(b.total) as number;
        // Allow ₹1 or 0.5% of the total for rounding of tax and round-off.
        if (Math.abs(sum - t) > Math.max(100, Math.round(t * 0.005))) reasons.push("items_differ");
      }
    }

    const no = b.bill_no?.trim();
    if (no && day) {
      const key = `${no.toLowerCase()}|${day}`;
      if (seen.has(key)) reasons.push("duplicate");
      seen.add(key);
    }

    // Duplicates are listed but not added twice; everything else counts.
    if (!reasons.includes("duplicate") && amountP != null) {
      totalP += amountP;
      if (day) byDayP[day] = (byDayP[day] ?? 0) + amountP;
    }
    if (reasons.length) needsCheck.push({ index, bill_no: b.bill_no ?? null, day, reasons });
  });

  const byDay: Record<string, number> = {};
  for (const d of Object.keys(byDayP).sort()) byDay[d] = rupees(byDayP[d]!);

  const days = Object.keys(byDay);
  const from = isIsoDate(opts.from) ? opts.from : days[0];
  const to = isIsoDate(opts.to) ? opts.to : days[days.length - 1];
  const daysWithNoBills: string[] = [];
  if (from && to && from <= to) {
    for (let d = from, n = 0; d <= to && n <= MAX_GAP_DAYS; d = nextDay(d), n++) {
      if (!(d in byDay)) daysWithNoBills.push(d);
    }
  }

  const count = bills.length - needsCheck.filter((c) => c.reasons.includes("duplicate")).length;
  return { total: rupees(totalP), count, byDay, needsCheck, daysWithNoBills };
}

const money = (r: number) => (Number.isInteger(r) ? String(r) : r.toFixed(2));

/** One short sentence set to read aloud. No bill numbers or item names, only counts and rupees. */
export function spokenSummary(r: BillTotals, lang: "te" | "en"): string {
  const check = r.needsCheck.length;
  const gaps = r.daysWithNoBills.length;
  if (lang === "te") {
    if (!r.count) return "బిల్లులు ఏవీ లేవు.";
    const parts = [`${r.count} బిల్లులు, మొత్తం ${money(r.total)} రూపాయలు.`];
    if (check) parts.push(`${check} బిల్లులు ఒకసారి చూడండి.`);
    if (gaps) parts.push(`${gaps} రోజులు బిల్లులు లేవు.`);
    return parts.join(" ");
  }
  if (!r.count) return "No bills yet.";
  const parts = [`${r.count} ${r.count === 1 ? "bill" : "bills"}, total ${money(r.total)} rupees.`];
  if (check) parts.push(`Please check ${check} ${check === 1 ? "bill" : "bills"}.`);
  if (gaps) parts.push(`${gaps} ${gaps === 1 ? "day has" : "days have"} no bills.`);
  return parts.join(" ");
}

/**
 * Turns a purchase bill read by /api/vault-bill-read (BillRead, paise) into the ReadBill shape used above.
 * Items are priced as qty × rate (before tax); the bill total is the grand total. Unclear fields make the bill unsure.
 */
export function fromBillRead(b: {
  number: string;
  date: string;
  items: { qty: number; ratePaise: number; gstRate?: number | null }[];
  totalPaise: number;
  unclear: string[];
}): ReadBill {
  return {
    bill_no: b.number.trim() || null,
    bill_date: b.date || null,
    items: b.items.map((i) => ({
      name: "",
      qty: i.qty,
      // Rate is before tax; the bill total includes GST, so the line is priced with its GST too.
      amount: Math.round((i.qty * i.ratePaise * (1 + (i.gstRate ?? 0) / 100))) / 100,
    })),
    total: b.totalPaise > 0 ? b.totalPaise / 100 : null,
    unsure: b.unclear.length > 0,
  };
}
