// Date-range report: deterministic, CONFIRMED records only, money in integer paise.
// Three SEPARATE measures that can overlap and must never be added together:
//  1. Linked distributor invoices: the bill's GRAND total (tax/discount included) as issued in the app.
//  2. Recorded capture lines: quantity × rate typed on purchase/sale captures (line values only, no tax/discount).
//  3. Stock movements: quantity × rate of each recorded movement.
// Balances: only TODAY's recorded balance is shown. No historical balance is computed (backdated entries and
// imported opening stock make "last qty_after up to a date" unreliable).
import { isIsoDate, istDay, validRange } from "@/lib/iso-date";
export { isIsoDate, validRange } from "@/lib/iso-date";

export type CaptureLine = { quantity?: unknown; rate?: unknown };
export type RecordedCapture = { id: string; operation: string; status: string; recorded_at: string | null; date: string | null; lines: CaptureLine[] | null };
export type Movement = { id: string; entry_id: string; kind: string; qty: number; rate: number | null; moved_on: string };
export type EntryInfo = { id: string; product_name: string; batch: string | null; quantity: number };
export type LinkedBill = { id: string; bill_number: string; grand_total: number; issued_at: string };

export type ItemRow = { entry_id: string; name: string; batch: string | null; qty_in: number; qty_out: number; qty_adjust: number; value_in_paise: number; value_out_paise: number; unknown_rate: number; zero_rate: number; balance_today: number | null; moved: boolean };
export type DateReport = {
  from: string; to: string;
  linked_invoices: { count: number; grand_total_paise: number };
  captures: { purchase_count: number; purchase_line_value_paise: number; sale_count: number; sale_line_value_paise: number; priced_lines: number; zero_rate_lines: number; lines_without_rate: number; bad_lines: number };
  movements: { movement_count: number; purchase_value_paise: number; sale_value_paise: number; unknown_rate_count: number; zero_rate_count: number };
  items: ItemRow[];
  entries_total: number; entries_without_movement: number;
};

export class ReportError extends Error {
  constructor(readonly code: "bad_range" | "bad_row" | "unsafe_total") { super(code); this.name = "ReportError"; }
}
export const MAX_QTY = 10_000_000;
export const MAX_RATE_PAISE = 10_000_000_000; // ₹10 crore per unit / per bill

/** Rupees (string or number) → integer paise; null when blank/missing. Throws on NaN/Infinity/negative/huge. */
export function toPaise(v: unknown): number | null {
  if (v == null || String(v).trim() === "") return null;
  const n = Number(String(v).trim());
  if (!Number.isFinite(n) || n < 0) throw new ReportError("bad_row");
  const p = Math.round(n * 100);
  if (!Number.isSafeInteger(p) || p > MAX_RATE_PAISE) throw new ReportError("bad_row");
  return p;
}
function qtyOf(v: unknown): number {
  const n = typeof v === "number" ? v : Number(String(v ?? "").trim());
  if (!Number.isFinite(n) || Math.abs(n) > MAX_QTY) throw new ReportError("bad_row");
  return n;
}
/** Adds paise, refusing anything that is not an exact safe integer. */
function add(a: number, b: number): number {
  const s = a + b;
  if (!Number.isSafeInteger(s)) throw new ReportError("unsafe_total");
  return s;
}
const lineValue = (qty: number, ratePaise: number) => {
  const v = Math.round(qty * ratePaise);
  if (!Number.isSafeInteger(v)) throw new ReportError("unsafe_total");
  return v;
};
const inRange = (d: string | null, from: string, to: string) => !!d && d >= from && d <= to;

/** The day a capture counts on: its typed invoice/bill date, else the India day it was recorded. */
export function captureDay(c: RecordedCapture): string | null {
  if (isIsoDate(c.date)) return c.date;
  return istDay(c.recorded_at);
}

export function buildDateReport(from: string, to: string, captures: RecordedCapture[], moves: Movement[], entries: EntryInfo[], bills: LinkedBill[] = []): DateReport {
  if (!validRange(from, to)) throw new ReportError("bad_range");

  const li = { count: 0, grand_total_paise: 0 };
  for (const b of bills) {
    if (!inRange(istDay(b.issued_at), from, to)) continue;
    const g = toPaise(b.grand_total);
    if (g == null) throw new ReportError("bad_row");
    li.count += 1; li.grand_total_paise = add(li.grand_total_paise, g);
  }

  const cap = { purchase_count: 0, purchase_line_value_paise: 0, sale_count: 0, sale_line_value_paise: 0, priced_lines: 0, zero_rate_lines: 0, lines_without_rate: 0, bad_lines: 0 };
  for (const c of captures) {
    if (c.status !== "recorded" || (c.operation !== "purchase" && c.operation !== "sale")) continue;
    if (!inRange(captureDay(c), from, to)) continue;
    let total = 0;
    for (const l of Array.isArray(c.lines) ? c.lines : []) {
      let q: number;
      try { q = qtyOf(l?.quantity); } catch { cap.bad_lines += 1; continue; }
      if (q <= 0) { cap.bad_lines += 1; continue; }
      let r: number | null;
      try { r = toPaise(l?.rate); } catch { cap.bad_lines += 1; continue; }
      if (r == null) { cap.lines_without_rate += 1; continue; }
      if (r === 0) cap.zero_rate_lines += 1; else cap.priced_lines += 1;
      total = add(total, lineValue(q, r));
    }
    if (c.operation === "purchase") { cap.purchase_count += 1; cap.purchase_line_value_paise = add(cap.purchase_line_value_paise, total); }
    else { cap.sale_count += 1; cap.sale_line_value_paise = add(cap.sale_line_value_paise, total); }
  }

  const mv = { movement_count: 0, purchase_value_paise: 0, sale_value_paise: 0, unknown_rate_count: 0, zero_rate_count: 0 };
  const info = new Map(entries.map((e) => [e.id, e]));
  const rows = new Map<string, ItemRow>();
  const blank = (id: string, e?: EntryInfo): ItemRow => ({ entry_id: id, name: e?.product_name ?? "—", batch: e?.batch ?? null, qty_in: 0, qty_out: 0, qty_adjust: 0, value_in_paise: 0, value_out_paise: 0, unknown_rate: 0, zero_rate: 0, balance_today: e ? qtyOf(e.quantity) : null, moved: false });
  for (const m of moves) {
    if (!inRange(isIsoDate(m.moved_on) ? m.moved_on : null, from, to)) continue;
    mv.movement_count += 1;
    let r = rows.get(m.entry_id);
    if (!r) { r = blank(m.entry_id, info.get(m.entry_id)); rows.set(m.entry_id, r); }
    r.moved = true;
    const qty = qtyOf(m.qty);
    if (m.kind === "adjust") { r.qty_adjust += qty; continue; }
    if (m.kind !== "purchase" && m.kind !== "sale") continue;
    if (m.kind === "purchase") r.qty_in += qty; else r.qty_out += qty;
    const rate = toPaise(m.rate);
    if (rate == null) { r.unknown_rate += 1; mv.unknown_rate_count += 1; continue; }
    if (rate === 0) { r.zero_rate += 1; mv.zero_rate_count += 1; }
    const v = lineValue(qty, rate);
    if (m.kind === "purchase") { r.value_in_paise = add(r.value_in_paise, v); mv.purchase_value_paise = add(mv.purchase_value_paise, v); }
    else { r.value_out_paise = add(r.value_out_paise, v); mv.sale_value_paise = add(mv.sale_value_paise, v); }
  }
  // Current entries with no recorded movement in the period (not a dead-stock claim).
  let idle = 0;
  for (const e of entries) if (!rows.has(e.id)) { rows.set(e.id, blank(e.id, e)); idle += 1; }
  const items = [...rows.values()].sort((a, b) => Number(b.moved) - Number(a.moved) || a.name.localeCompare(b.name) || a.entry_id.localeCompare(b.entry_id));
  return { from, to, linked_invoices: li, captures: cap, movements: mv, items, entries_total: entries.length, entries_without_movement: idle };
}

// ---------- Optional explanation payload (numbers + generic ids only) ----------
export const MAX_EXPLAIN_ITEMS = 100;
export type ExplainItem = { id: string; qty_in: number; qty_out: number; value_in_paise: number; value_out_paise: number; unknown_rate: number };
export type ExplainInput = {
  lang: "en" | "te"; from: string; to: string;
  linked_invoices: DateReport["linked_invoices"];
  captures: DateReport["captures"];
  movements: DateReport["movements"];
  items_total: number; items_sent: number;
  items: ExplainItem[];
};
export function explainPayload(r: DateReport, lang: "en" | "te"): ExplainInput {
  const moved = r.items.filter((x) => x.moved);
  const sent = moved.slice(0, MAX_EXPLAIN_ITEMS);
  return {
    lang, from: r.from, to: r.to,
    linked_invoices: { ...r.linked_invoices }, captures: { ...r.captures }, movements: { ...r.movements },
    items_total: moved.length, items_sent: sent.length,
    items: sent.map((x, i) => ({ id: `I${i + 1}`, qty_in: x.qty_in, qty_out: x.qty_out, value_in_paise: x.value_in_paise, value_out_paise: x.value_out_paise, unknown_rate: x.unknown_rate })),
  };
}
export const rupees = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Short fingerprint of exactly what the report showed; an explanation is only shown for the same snapshot. */
export function reportSnapshot(r: DateReport): string {
  const s = JSON.stringify(explainPayload(r, "en")) + "|" + r.entries_total;
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16);
}
export const reportKey = (biz: string, from: string, to: string, lang: string, snapshot: string) => `${biz}|${from}|${to}|${lang}|${snapshot}`;
