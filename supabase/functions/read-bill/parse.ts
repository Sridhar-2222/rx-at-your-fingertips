// read-bill parsing (no server here, so it can be tested). Keeps only the fields the app uses.
export const PROMPT = `This is one photo of a handwritten Indian pharmacy sales bill. Ignore the customer's name, phone and address.
Read only what is clearly written. If a value is unclear, cut off or missing, use null and add the field name to "unclear". Never guess.
Bill date as YYYY-MM-DD. Amounts as plain numbers, no currency symbols.
Reply with JSON only: {"bill_no": string|null, "bill_date": string|null, "items": [{"name": string|null, "qty": number|null, "amount": number|null}], "total": number|null, "unclear": string[]}`;

/** Pulls the first JSON object out of a model reply and keeps only the fields the app uses. */
export function parseBill(text: string): Record<string, unknown> {
  const start = text.indexOf("{"), end = text.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("read_failed");
  const j = JSON.parse(text.slice(start, end + 1)) as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
  const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim().slice(0, 40) : null);
  const date = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
  const items = Array.isArray(j.items) ? j.items.slice(0, 80).map((x: any) => ({
    name: str(x?.name)?.slice(0, 120) ?? null, qty: num(x?.qty), amount: num(x?.amount),
  })) : [];
  const unclear = Array.isArray(j.unclear) ? j.unclear.map(String).slice(0, 20) : [];
  return { bill_no: str(j.bill_no), bill_date: date(j.bill_date), items, total: num(j.total), unclear };
}

