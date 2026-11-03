import { isIsoDate, istDay, todayIst } from "./iso-date";
export const SPECIAL_CATEGORIES = ["schedule_h", "schedule_h1", "schedule_x", "narcotic", "other"] as const;
export type SpecialCategory = (typeof SPECIAL_CATEGORIES)[number];
export type OpenPurchase = { id: string; business_id: string; product_name: string; category: string; invoice_no: string | null; supplier: string | null; bought_on: string; qty_bought: number; qty_billed: number; qty_returned: number; qty_unaccounted: number; last_reminded_at: string | null };
export function specialCategory(value: unknown): value is SpecialCategory { return typeof value === "string" && (SPECIAL_CATEGORIES as readonly string[]).includes(value); }
export function quantity(value: unknown, allowZero = false): number | null {
  if ((typeof value !== "string" && typeof value !== "number") || String(value).trim() === "" || !/^\d+(\.\d{1,3})?$/.test(String(value).trim())) return null;
  const n = Number(value); return Number.isFinite(n) && n <= 100000 && (allowZero ? n >= 0 : n > 0) ? n : null;
}
const units = (n: number) => Math.round(n * 1000);
export function validateWatch(name: string, category: unknown) { return name.trim().length > 0 && name.trim().length <= 120 && specialCategory(category); }
export function validatePurchase(values: { item: string; invoice: string; supplier: string; date: string; qty: string }, today = todayIst()) {
  const qty = quantity(values.qty);
  return !!values.item && !!values.invoice.trim() && values.invoice.trim().length <= 60 && !!values.supplier.trim() && values.supplier.trim().length <= 120 && isIsoDate(values.date) && values.date <= today && qty !== null;
}
/** Entries are incremental quantities explicitly confirmed by staff, never inferred from software. */
export function reconcilePurchase(row: Pick<OpenPurchase, "qty_bought" | "qty_billed" | "qty_returned">, kind: "billed" | "returned", entered: unknown) {
  const add = quantity(entered), bought = quantity(row.qty_bought), billed = quantity(row.qty_billed, true), returned = quantity(row.qty_returned, true);
  if (add === null || bought === null || billed === null || returned === null) return null;
  const b = units(billed) + (kind === "billed" ? units(add) : 0), r = units(returned) + (kind === "returned" ? units(add) : 0);
  if (b + r > units(bought)) return null;
  return { qty_billed: b / 1000, qty_returned: r / 1000, status: b + r === units(bought) ? "settled" as const : "open" as const };
}
export function remaining(row: Pick<OpenPurchase, "qty_bought" | "qty_billed" | "qty_returned">): number { return (units(row.qty_bought) - units(row.qty_billed) - units(row.qty_returned)) / 1000; }
export function reminderDue(rows: readonly OpenPurchase[], now = Date.now()): boolean {
  if (!rows.length) return false;
  const today = todayIst(now), weekday = new Date(`${today}T00:00:00Z`).getUTCDay();
  return weekday === 6 || weekday === 0 || rows.some((row) => isIsoDate(row.bought_on) && (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${row.bought_on}T00:00:00Z`)) / 86400000 > 7);
}
export function needsReminderStamp(last: string | null, now = Date.now()) { return istDay(last) !== todayIst(now); }
export const captureReference = (id: string) => `Purchase invoice capture: ${id}`;
export function captureId(note: string | null): string | null { return note?.match(/^Purchase invoice capture: ([0-9a-f-]{36})$/)?.[1] ?? null; }
const plain = (v: string | null) => (v ?? "—").replace(/[\r\n\t]/g, " ");
export function openListText(rows: readonly OpenPurchase[], lang: "en" | "te") {
  const title = lang === "en" ? "Special-drug purchases: reconcile purchases with bills" : "ప్రత్యేక వర్గ మందుల కొనుగోళ్లను బిల్లులతో సరిపోల్చండి";
  const manual = lang === "en" ? "Quantities entered/confirmed by the chemist; billing software is not connected." : "పరిమాణాలు కెమిస్ట్ నమోదు చేసి/నిర్ధారించినవి; బిల్లింగ్ సాఫ్ట్‌వేర్‌తో అనుసంధానం లేదు.";
  const lines = rows.map((row) => lang === "en"
    ? `${plain(row.product_name)} | ${plain(row.invoice_no)} | ${row.bought_on} | Bought ${row.qty_bought}, billed ${row.qty_billed}, returned ${row.qty_returned}, still unaccounted ${remaining(row)}`
    : `${plain(row.product_name)} | ${plain(row.invoice_no)} | ${row.bought_on} | కొన్నవి ${row.qty_bought}, బిల్లు చేసినవి ${row.qty_billed}, తిరిగి ఇచ్చినవి ${row.qty_returned}, ఇంకా సరిపోలనివి ${remaining(row)}`);
  return [title, manual, ...lines].join("\n");
}