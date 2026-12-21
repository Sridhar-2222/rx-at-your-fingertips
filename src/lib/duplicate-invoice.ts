// Duplicate purchase bill warning (owner "Join them", 21 Dec 2026; ChatGPT chemist-first step 12: "Warn when the same
// document, invoice or file appears again ... Never add quantities twice"). It only WARNS; saving stays the person's
// choice. Same supplier + same invoice number (case, spaces, punctuation, an "INV"/"Bill no" prefix and leading zeros
// ignored) in this shop's purchase photos.
export const invoiceKey = (supplier: string, invoice: string) => {
  const n = (s: string) => s.toLowerCase().replace(/[^a-z0-9\u0c00-\u0c7f]+/g, "");
  const sup = n(supplier), inv = n(invoice).replace(/^(invoice|inv|billno|bill|no)+/, "").replace(/(^|[^0-9])0+(?=\d)/g, "$1");
  return sup && inv ? `${sup}|${inv}` : "";
};
export type InvoiceDraft = { id: string; status: string; recorded_at: string | null; created_at: string; details: unknown };
const field = (d: unknown, k: string) => (d && typeof d === "object" && typeof (d as Record<string, unknown>)[k] === "string" ? String((d as Record<string, unknown>)[k]) : "");
/** Earlier purchase photos of this shop with the same supplier and invoice number (the open draft itself left out). */
export function sameInvoice(drafts: InvoiceDraft[], selfId: string, supplier: string, invoice: string): InvoiceDraft[] {
  const key = invoiceKey(supplier, invoice);
  if (!key) return [];
  return drafts.filter((x) => x.id !== selfId && invoiceKey(field(x.details, "supplier"), field(x.details, "invoice")) === key)
    .sort((a, b) => String(b.recorded_at ?? b.created_at).localeCompare(String(a.recorded_at ?? a.created_at)));
}
