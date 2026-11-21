// GST sale invoice made simple (owner, 22 Nov 2026: "go ahead" with GST bills after stock). Rules only, no AI.

/** The next bill number after the last one: the last run of digits goes up by one, keeping its zeros. */
export function nextNumber(last: string | null | undefined): string {
  const s = String(last ?? "").trim();
  if (!s) return "1";
  const m = s.match(/^(.*?)(\d+)(\D*)$/);
  if (!m) return `${s}-1`;
  const [, head, digits, tail] = m;
  const n = String(BigInt(digits!) + BigInt(1)).padStart(digits!.length, "0");
  return `${head}${n}${tail}`;
}

/** Rate before tax from a tax-inclusive MRP, as rupees text with at most 2 decimals ("" when unknown). */
export function rateFromMrp(mrp: number | null | undefined, gst: number): string {
  if (mrp == null || !Number.isFinite(mrp) || mrp <= 0) return "";
  const r = Math.round((mrp * 100) / (1 + gst / 100)) / 100;
  return r.toFixed(2).replace(/\.00$/, "");
}
