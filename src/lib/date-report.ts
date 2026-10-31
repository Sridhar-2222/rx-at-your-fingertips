// Date-range report: deterministic, from CONFIRMED records only, money in integer paise.
// Invoice totals (recorded purchase/sale captures) and stock-movement value (qty × rate) are kept separate.
import type { ExplainInput } from "@/lib/gemma-core";

export type RecordedCapture = { id: string; operation: string; status: string; recorded_at: string | null; details: { date?: string; invoice?: string; lines?: { quantity?: string; rate?: string }[] } };
export type Movement = { entry_id: string; kind: string; qty: number; rate: number | null; moved_on: string; created_at: string; qty_after: number };
export type EntryInfo = { id: string; product_name: string; batch: string | null; quantity: number };

export type ItemRow = { entry_id: string; name: string; batch: string | null; qty_in: number; qty_out: number; qty_adjust: number; value_in_paise: number; value_out_paise: number; unknown_rate: number; balance_at_end: number | null; balance_today: number | null };
export type DateReport = {
  from: string; to: string;
  invoices: { purchase_count: number; purchase_total_paise: number; sale_count: number; sale_total_paise: number; lines_without_rate: number };
  movements: { purchase_value_paise: number; sale_value_paise: number; unknown_rate_count: number; movement_count: number };
  items: ItemRow[];
};

export const isIsoDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));
export function validRange(from: string, to: string): boolean {
  if (!isIsoDate(from) || !isIsoDate(to) || from > to) return false;
  return (Date.parse(to) - Date.parse(from)) / 86_400_000 <= 366;
}
/** Rupees (string or number) → paise, or null when not a valid non-negative amount. */
export function toPaise(v: unknown): number | null {
  if (v == null || String(v).trim() === "") return null;
  const n = Number(String(v).trim());
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100);
}
const lineValue = (qty: number, ratePaise: number) => Math.round(qty * ratePaise);
const inRange = (d: string, from: string, to: string) => d >= from && d <= to;
/** The day an invoice counts on: its typed invoice date, else the day it was recorded. */
export function captureDay(c: RecordedCapture): string | null {
  const d = c.details?.date ?? "";
  if (isIsoDate(d)) return d;
  return c.recorded_at ? c.recorded_at.slice(0, 10) : null;
}

export function buildDateReport(from: string, to: string, captures: RecordedCapture[], moves: Movement[], entries: EntryInfo[], allMovesUpToEnd: Movement[] = moves): DateReport {
  const inv = { purchase_count: 0, purchase_total_paise: 0, sale_count: 0, sale_total_paise: 0, lines_without_rate: 0 };
  for (const c of captures) {
    if (c.status !== "recorded" || (c.operation !== "purchase" && c.operation !== "sale")) continue;
    const day = captureDay(c);
    if (!day || !inRange(day, from, to)) continue;
    let total = 0;
    for (const l of c.details.lines ?? []) {
      const q = Number(l.quantity);
      const r = toPaise(l.rate);
      if (!Number.isFinite(q) || q <= 0) continue;
      if (r == null) { inv.lines_without_rate += 1; continue; }
      total += lineValue(q, r);
    }
    if (c.operation === "purchase") { inv.purchase_count += 1; inv.purchase_total_paise += total; }
    else { inv.sale_count += 1; inv.sale_total_paise += total; }
  }
  const mv = { purchase_value_paise: 0, sale_value_paise: 0, unknown_rate_count: 0, movement_count: 0 };
  const info = new Map(entries.map((e) => [e.id, e]));
  const rows = new Map<string, ItemRow>();
  const row = (id: string) => {
    let r = rows.get(id);
    if (!r) { const e = info.get(id); r = { entry_id: id, name: e?.product_name ?? "—", batch: e?.batch ?? null, qty_in: 0, qty_out: 0, qty_adjust: 0, value_in_paise: 0, value_out_paise: 0, unknown_rate: 0, balance_at_end: null, balance_today: e ? Number(e.quantity) : null }; rows.set(id, r); }
    return r;
  };
  for (const m of moves) {
    if (!inRange(m.moved_on, from, to)) continue;
    mv.movement_count += 1;
    const r = row(m.entry_id);
    const qty = Number(m.qty);
    if (m.kind === "adjust") { r.qty_adjust += qty; continue; }
    const rate = m.rate == null ? null : toPaise(m.rate);
    if (m.kind === "purchase") r.qty_in += qty; else if (m.kind === "sale") r.qty_out += qty; else continue;
    if (rate == null) { r.unknown_rate += 1; mv.unknown_rate_count += 1; continue; }
    const v = lineValue(qty, rate);
    if (m.kind === "purchase") { r.value_in_paise += v; mv.purchase_value_paise += v; } else { r.value_out_paise += v; mv.sale_value_paise += v; }
  }
  // Historical balance = qty_after of the last movement on or before the end date.
  const last = new Map<string, Movement>();
  for (const m of allMovesUpToEnd) {
    if (m.moved_on > to || !rows.has(m.entry_id)) continue;
    const p = last.get(m.entry_id);
    if (!p || m.moved_on > p.moved_on || (m.moved_on === p.moved_on && m.created_at > p.created_at)) last.set(m.entry_id, m);
  }
  for (const [id, m] of last) row(id).balance_at_end = Number(m.qty_after);
  const items = [...rows.values()].sort((a, b) => a.name.localeCompare(b.name) || a.entry_id.localeCompare(b.entry_id));
  return { from, to, invoices: inv, movements: mv, items };
}

/** Minimised payload for the optional explanation: numbers + generic ids only (no names, batches, ids). */
export function explainPayload(r: DateReport, lang: "en" | "te"): ExplainInput {
  return {
    lang, from: r.from, to: r.to, invoices: { ...r.invoices }, movements: { ...r.movements },
    items: r.items.slice(0, 100).map((x, i) => ({ id: `I${i + 1}`, qty_in: x.qty_in, qty_out: x.qty_out, value_in_paise: x.value_in_paise, value_out_paise: x.value_out_paise, unknown_rate: x.unknown_rate })),
  };
}
export const rupees = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const reportKey = (biz: string, from: string, to: string) => `${biz}|${from}|${to}`;
