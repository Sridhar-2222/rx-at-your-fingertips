// Expiry report in three groups (owner "Join them", 21 Dec 2026; shape from Sridhar's AppSheet 4SAI-SHOP33
// EXPIRY_REPORT tab: Expired / 0-3 months / 3-6 months, each with products, pieces, value at MRP, verified vs
// needs review, and an "as of" date). Medicine expiry comes ONLY from the shop's stock rows (shop_stock_entries);
// paper reminders stay in Bharose Store. Read only: nothing here changes stock.
export type StockRow = { product_name: string; batch: string | null; expiry_date: string | null; quantity: number | string; mrp: number | string | null; review_status: string | null; verified_at: string | null };
export type GroupKey = "expired" | "m3" | "m6";
export type Group = { key: GroupKey; rows: StockRow[]; items: number; pieces: number; value: number; noMrp: number; verified: number; review: number };

/** Same day N calendar months later, kept inside the month (31 Aug + 6 = 28/29 Feb; 21 Dec + 3 = 21 Mar next year). */
export function addMonths(isoDay: string, n: number): string {
  const [y, m, d] = isoDay.slice(0, 10).split("-").map(Number) as [number, number, number];
  const total = y * 12 + (m - 1) + n, ny = Math.floor(total / 12), nm = total % 12;
  const last = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate();
  return `${ny}-${String(nm + 1).padStart(2, "0")}-${String(Math.min(d, last)).padStart(2, "0")}`;
}
/** Expired = before today; 0-3 months = up to the same day 3 months on; 3-6 months = up to the same day 6 months on.
 *  Plain calendar dates (India date in), no day-length rounding. */
export function groupOf(expiry: string | null, todayIso: string): GroupKey | null {
  if (!expiry || !/^\d{4}-\d{2}-\d{2}$/.test(expiry.slice(0, 10)) || Number.isNaN(Date.parse(expiry.slice(0, 10) + "T00:00:00Z"))) return null;
  const e = expiry.slice(0, 10), t0 = todayIso.slice(0, 10);
  return e < t0 ? "expired" : e <= addMonths(t0, 3) ? "m3" : e <= addMonths(t0, 6) ? "m6" : null;
}
/** Last expiry date the report asks the database for (same as the end of the 3-6 months group). */
export const reportEnd = (todayIso: string) => addMonths(todayIso, 6);
export const isVerified = (r: StockRow) => r.review_status === "verified" || !!r.verified_at;
const num = (v: number | string | null) => { const n = typeof v === "string" ? Number(v) : v; return n == null || !Number.isFinite(n) ? null : n; };

export function buildGroups(rows: StockRow[], todayIso: string): Group[] {
  const out: Record<GroupKey, Group> = {
    expired: { key: "expired", rows: [], items: 0, pieces: 0, value: 0, noMrp: 0, verified: 0, review: 0 },
    m3: { key: "m3", rows: [], items: 0, pieces: 0, value: 0, noMrp: 0, verified: 0, review: 0 },
    m6: { key: "m6", rows: [], items: 0, pieces: 0, value: 0, noMrp: 0, verified: 0, review: 0 },
  };
  for (const r of rows) {
    const q = num(r.quantity);
    if (q == null || q <= 0) continue; // nothing on the shelf: not an expiry risk
    const g = groupOf(r.expiry_date, todayIso);
    if (!g) continue;
    const o = out[g], mrp = num(r.mrp);
    o.rows.push(r); o.items += 1; o.pieces += q;
    if (mrp == null) o.noMrp += 1; else o.value += Math.round(q * mrp * 100) / 100;
    if (isVerified(r)) o.verified += 1; else o.review += 1;
  }
  for (const g of Object.values(out)) g.rows.sort((a, b) => String(a.expiry_date).localeCompare(String(b.expiry_date)) || a.product_name.localeCompare(b.product_name));
  return [out.expired, out.m3, out.m6];
}
