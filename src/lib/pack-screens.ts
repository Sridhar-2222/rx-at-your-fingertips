// New Pharmacy Pack screens (owner, 21 Dec 2026: "Today you haven't prepared new screens"): Stock Box, Shortage & orders,
// Purchase bills, Accounts, in the Store Box test page style. Pure rules here; screens in routes/_authenticated/pack-*.tsx.
// They read and write the SAME tables as the old screens (shop_stock_entries, shortage_items, chemist_capture_drafts,
// stock_movements); no database change. Medicine orders never go through WhatsApp (hard rule, 21 Nov 2026).
import { invoiceKey } from "./duplicate-invoice";

export type StockLine = {
  id: string; product_name: string; pack: string | null; batch: string | null; expiry_date: string | null;
  mrp: number | null; quantity: number; review_status: string;
};
export type StockFilter = "all" | "review" | "low";
export const LOW_AT = 5;

const words = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim().split(/\s+/).filter(Boolean);
// Question words in English and Telugu that are not part of a product name.
const STOP = new Set(["how", "many", "much", "is", "are", "there", "do", "we", "have", "in", "stock", "of", "the", "left", "qty", "quantity",
  "ఎన్ని", "ఎంత", "ఉన్నాయి", "ఉంది", "స్టాక్", "లో", "మిగిలింది", "మన", "దగ్గర"]);

export function filterStock(rows: StockLine[], f: StockFilter, search = ""): StockLine[] {
  const w = words(search);
  return rows.filter((r) => (f === "all" || (f === "review" ? r.review_status !== "verified" : r.quantity <= LOW_AT))
    && w.every((x) => words(r.product_name).some((y) => y.startsWith(x))));
}

export type StockAnswer = { name: string; total: number; lines: StockLine[] };
/** "How many Dolo 650?" / "డోలో ఎన్ని?" → matching stock lines and their total, or null when no product word is given. */
export function answerStock(rows: StockLine[], question: string): StockAnswer | null {
  const w = words(question).filter((x) => !STOP.has(x));
  if (!w.length) return null;
  const lines = rows.filter((r) => { const n = words(r.product_name); return w.every((x) => n.some((y) => y.startsWith(x))); });
  return { name: w.join(" "), total: lines.reduce((a, r) => a + (Number(r.quantity) || 0), 0), lines };
}

export type ShortageItem = { id: string; product_name: string; qty: number; note: string | null; status: string; updated_at: string };
export const SHORT_STEPS = ["open", "ordered", "done"] as const;

/** Plain order list the chemist reads out or shows the supplier. It is never sent by WhatsApp from the app. */
export function orderText(items: ShortageItem[], shop: string, today: string): string {
  const open = items.filter((i) => i.status === "open");
  if (!open.length) return "";
  return [`Order · ${shop} · ${today}`, ...open.map((i, n) => `${n + 1}. ${i.product_name} × ${i.qty}`)].join("\n");
}

export type BillDraft = { id: string; status: string; recorded_at: string | null; created_at: string; details: unknown };
export type Bill = { id: string; supplier: string; invoice: string; date: string; lines: number; total: number; recorded: boolean; dup: number };
const str = (d: unknown, k: string) => (d && typeof d === "object" && typeof (d as Record<string, unknown>)[k] === "string" ? String((d as Record<string, unknown>)[k]) : "");
const num = (v: unknown) => { const n = Number(String(v ?? "").replace(/,/g, "")); return Number.isFinite(n) ? n : 0; };

/** Purchase bills from the shop's purchase-invoice drafts, newest first, each with how many OTHER bills share its supplier + invoice number. */
export function billsFrom(drafts: BillDraft[]): Bill[] {
  const out = drafts.map((d) => {
    const lines = Array.isArray((d.details as { lines?: unknown })?.lines) ? ((d.details as { lines: Record<string, unknown>[] }).lines) : [];
    const used = lines.filter((l) => String(l?.["product_name"] ?? "").trim() || String(l?.["entry_id"] ?? "").trim());
    return {
      id: d.id, supplier: str(d.details, "supplier").trim(), invoice: str(d.details, "invoice").trim(),
      date: str(d.details, "date") || (d.recorded_at ?? d.created_at).slice(0, 10), lines: used.length,
      total: Math.round(used.reduce((a, l) => a + num(l["quantity"]) * num(l["rate"]), 0) * 100) / 100,
      recorded: d.status === "recorded" || !!d.recorded_at, dup: 0,
    };
  });
  const count = new Map<string, number>();
  for (const b of out) { const k = invoiceKey(b.supplier, b.invoice); if (k) count.set(k, (count.get(k) ?? 0) + 1); }
  for (const b of out) { const k = invoiceKey(b.supplier, b.invoice); b.dup = k ? (count.get(k) ?? 1) - 1 : 0; }
  return out.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export type Movement = { kind: string; qty: number; rate: number | null; party: string | null; invoice_ref: string | null; moved_on: string };
export type Accounts = {
  month: string; bought: number; sold: number; bills: number; noRate: number;
  bySupplier: { party: string; amount: number; bills: number }[];
};
/** This month's purchases and sales from recorded stock movements (qty × rate). Movements without a rate are counted, not valued. */
export function accountsFor(moves: Movement[], month: string): Accounts {
  const m = moves.filter((x) => x.moved_on.slice(0, 7) === month);
  const by = new Map<string, { amount: number; inv: Set<string> }>();
  let bought = 0, sold = 0, noRate = 0;
  for (const x of m) {
    if (x.rate == null) { if (x.kind === "purchase" || x.kind === "sale") noRate++; continue; }
    const v = Number(x.qty) * Number(x.rate);
    if (x.kind === "purchase") {
      bought += v;
      const p = (x.party ?? "").trim() || "—";
      const e = by.get(p) ?? { amount: 0, inv: new Set<string>() };
      e.amount += v; if (x.invoice_ref) e.inv.add(x.invoice_ref); by.set(p, e);
    } else if (x.kind === "sale") sold += v;
  }
  const r2 = (n: number) => Math.round(n * 100) / 100;
  const bySupplier = [...by.entries()].map(([party, e]) => ({ party, amount: r2(e.amount), bills: e.inv.size })).sort((a, b) => b.amount - a.amount);
  return { month, bought: r2(bought), sold: r2(sold), bills: bySupplier.reduce((a, s) => a + s.bills, 0), noRate, bySupplier };
}

export const rupees = (n: number) => "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
