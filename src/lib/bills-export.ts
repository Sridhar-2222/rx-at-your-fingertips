// All distributor bills in one Excel/CSV file for the computer (owner, 23 Nov 2026: "retrieving billed invoices from
// distributor and connecting it to system desktop"). One row per billed item with the bill details repeated, so the
// file opens in Excel and can be loaded into billing software. Reads only bills this shop is a party to (existing RLS).
import { csvCell } from "@/lib/trade-export";

export type ExportBillItem = {
  product_name: string;
  confirmed_qty: number | null;
  requested_qty: number;
  confirmed_rate: number | null;
  gst_percent: number | null;
  batch: string | null;
  expiry_date: string | null;
};
export type ExportBill = {
  id: string;
  order_id: string;
  distributor_id: string;
  chemist_id: string;
  bill_number: string;
  issued_at: string;
  subtotal: number;
  tax_total: number;
  grand_total: number;
  file_path: string | null;
};
export type Period = "this_month" | "last_month" | "all";

/** India-time month boundaries as UTC ISO strings; "all" has no bounds. */
export function periodRange(period: Period, now = new Date()): { from: string | null; to: string | null } {
  if (period === "all") return { from: null, to: null };
  const ist = new Date(now.getTime() + 330 * 60_000);
  let y = ist.getUTCFullYear(), m = ist.getUTCMonth();
  if (period === "last_month") { m -= 1; if (m < 0) { m = 11; y -= 1; } }
  const start = (yy: number, mm: number) => new Date(Date.UTC(yy, mm, 1) - 330 * 60_000).toISOString();
  return { from: start(y, m), to: start(m === 11 ? y + 1 : y, (m + 1) % 12) };
}

const istDate = (iso: string) => {
  const d = new Date(new Date(iso).getTime() + 330 * 60_000);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
};
const money = (n: number | null | undefined) => (n == null || !Number.isFinite(Number(n)) ? "" : Number(n).toFixed(2));

export const BILL_HEADER = [
  "Bill date", "Bill number", "Party", "Medicine", "Batch", "Expiry", "Quantity", "Rate", "GST %",
  "Line amount (before GST)", "Bill subtotal", "Bill GST", "Bill total", "Bill file attached", "Order ID",
];

/** One row per item; a bill whose items cannot be read still gets one row with its totals. Sorted by date, bill no. */
export function billsCsv(
  bills: ExportBill[],
  itemsByOrder: Record<string, ExportBillItem[]>,
  partyName: (b: ExportBill) => string,
): string {
  const rows: unknown[][] = [];
  const sorted = [...bills].sort((a, b) => a.issued_at.localeCompare(b.issued_at) || a.bill_number.localeCompare(b.bill_number));
  for (const b of sorted) {
    const head = [istDate(b.issued_at), b.bill_number, partyName(b)];
    const tail = [money(b.subtotal), money(b.tax_total), money(b.grand_total), b.file_path ? "Yes" : "No", b.order_id];
    const items = itemsByOrder[b.order_id] ?? [];
    if (!items.length) { rows.push([...head, "", "", "", "", "", "", "", ...tail]); continue; }
    for (const i of items) {
      const qty = i.confirmed_qty ?? i.requested_qty;
      const line = i.confirmed_rate != null && qty != null ? Number(qty) * Number(i.confirmed_rate) : null;
      rows.push([...head, i.product_name, i.batch, i.expiry_date, qty, money(i.confirmed_rate), i.gst_percent, money(line), ...tail]);
    }
  }
  return "﻿" + [BILL_HEADER, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

export function billsFileName(period: Period, now = new Date()): string {
  const r = periodRange(period, now);
  const tag = r.from ? istDate(r.from) .slice(0, 7) : "all";
  return `fingertip-bills-${tag}.csv`;
}

const p = (en: string, te: string) => ({ en, te });
export const billsExportUi = {
  title: p("⬇️ All bills for the computer", "⬇️ కంప్యూటర్ కోసం అన్ని బిల్లులు"),
  this_month: p("This month", "ఈ నెల"),
  last_month: p("Last month", "గత నెల"),
  all: p("All", "అన్నీ"),
  download: p("Download Excel / CSV", "Excel / CSV డౌన్‌లోడ్"),
  preparing: p("Preparing…", "సిద్ధం చేస్తోంది…"),
  none: p("No bills in this period.", "ఈ కాలంలో బిల్లులు లేవు."),
  done: p("Downloaded {n} bills", "{n} బిల్లులు డౌన్‌లోడ్ అయ్యాయి"),
  failed: p("Download failed. Try again.", "డౌన్‌లోడ్ కాలేదు. మళ్ళీ ప్రయత్నించండి."),
  computer: p("On a computer: open rx-fingertip.lovable.app, sign in with the same email, Orders → Dues.", "కంప్యూటర్‌లో: rx-fingertip.lovable.app తెరిచి, అదే ఈమెయిల్‌తో సైన్ ఇన్ చేసి, Orders → Dues."),
};
