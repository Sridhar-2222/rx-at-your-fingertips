// Reads ONE chemist bill photo (sales bill, supplier purchase bill, or neither). Pure rules, no server here so it can
// be tested. Used by /api/read-bill. Owner rule (26 Nov 2026): bill photos go only to Google Gemini, and a photo that
// is not a bill is never counted. Nothing is stored. Customer names, phones and addresses are not read.

export const READ_BILL_PROMPT = `This is one photo from a chemist's shop. Decide what it is first.
kind = "sale" for a handwritten or printed pharmacy SALES bill / slip given to a customer.
kind = "purchase" for a SUPPLIER's purchase bill / GST invoice (the bill the shop received from a distributor or company).
kind = "not_a_bill" for anything else: a medicine or product label, a shelf or stock photo, a prescription, a person, a blank or unreadable page.
Ignore the customer's name, phone and address. For purchase bills, give the supplier (seller) name.
Read only what is clearly written. If a value is unclear, cut off or missing, use null and add the field name to "unclear". Never guess.
Bill date as YYYY-MM-DD. Amounts as plain numbers, no currency symbols.
Reply with JSON only: {"kind": "sale"|"purchase"|"not_a_bill", "bill_no": string|null, "bill_date": string|null, "supplier": string|null, "items": [{"name": string|null, "qty": number|null, "amount": number|null}], "total": number|null, "unclear": string[]}`;

export type BillKind = "sale" | "purchase" | "not_a_bill";
export type ReadBillResult = {
  kind: BillKind;
  bill_no: string | null;
  bill_date: string | null;
  supplier: string | null;
  items: { name: string | null; qty: number | null; amount: number | null }[];
  total: number | null;
  unclear: string[];
  unsure: boolean;
};

/** Pulls the first JSON object out of a model reply and keeps only the fields the app uses. Anything not labelled sale or purchase is not_a_bill. */
export function parseReadBill(text: string): ReadBillResult {
  const start = text.indexOf("{"), end = text.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("read_failed");
  const j = JSON.parse(text.slice(start, end + 1)) as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
  const str = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
  const date = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
  const items = Array.isArray(j["items"])
    ? (j["items"] as unknown[]).slice(0, 80).map((x) => {
        const r = (x ?? {}) as Record<string, unknown>;
        return { name: str(r["name"], 120), qty: num(r["qty"]), amount: num(r["amount"]) };
      })
    : [];
  const unclear = Array.isArray(j["unclear"]) ? (j["unclear"] as unknown[]).map(String).slice(0, 20) : [];
  const kind: BillKind = j["kind"] === "sale" || j["kind"] === "purchase" ? j["kind"] : "not_a_bill";
  return {
    kind,
    bill_no: str(j["bill_no"], 40),
    bill_date: date(j["bill_date"]),
    supplier: str(j["supplier"], 80),
    items,
    total: num(j["total"]),
    unclear,
    unsure: unclear.length > 0,
  };
}
