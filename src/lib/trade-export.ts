export type ExportOrder = {
  id: string;
  created_at: string;
  status: string;
  note: string | null;
  order_items: readonly {
    product_name: string;
    requested_qty: number;
    confirmed_qty: number | null;
    confirmed_rate: number | null;
    gst_percent: number | null;
    batch: string | null;
    expiry_date: string | null;
  }[];
};
/** Quote every field; neutralise spreadsheet formulas, including leading whitespace. */
export function csvCell(value: unknown): string {
  const text = value == null ? "" : String(value);
  const safe = /^[\s\u0000-\u001f]*[=+@-]/u.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}
/** Exports only the selected order already loaded under existing party access rules. */
export function orderCsv(order: ExportOrder): string {
  const header = [
    "Order ID",
    "Created at",
    "Status",
    "Medicine",
    "Requested quantity",
    "Confirmed quantity",
    "Rate",
    "GST %",
    "Batch",
    "Expiry",
    "Order note",
  ];
  const rows = order.order_items.map((i) => [
    order.id,
    order.created_at,
    order.status,
    i.product_name,
    i.requested_qty,
    i.confirmed_qty,
    i.confirmed_rate,
    i.gst_percent,
    i.batch,
    i.expiry_date,
    order.note,
  ]);
  return "\uFEFF" + [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
export function orderExportName(id: string): string {
  return `fingertip-order-${id.replace(/[^a-zA-Z0-9-]/g, "").slice(0, 64) || "export"}.csv`;
}
export function downloadOrder(order: ExportOrder): void {
  const url = URL.createObjectURL(new Blob([orderCsv(order)], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = orderExportName(order.id);
  document.body.appendChild(a);
  try {
    a.click();
  } finally {
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
}
