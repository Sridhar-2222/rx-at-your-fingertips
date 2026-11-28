// Special-category drugs found in read purchase bills (owner, 28 Nov 2026).
// The bill stays on the phone. Only lines that match the chemist's own special-drug watch list are saved
// online (drug, quantity, date, invoice number) so the open list and the weekly count can see them.
import type { Bill } from "./bill-totals";

export type WatchName = { id: string; product_name: string; active: boolean };
export type SpecialLine = { item_id: string; bill_no: string | null; bought_on: string; qty: number; key: string };

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** A bill line matches a watch item when one name contains the other (at least 4 letters), ignoring case and punctuation. */
export function matchItem(name: string | null, watch: readonly WatchName[]): WatchName | null {
  const n = norm(name ?? "");
  if (n.length < 4) return null;
  return watch.find((w) => {
    if (!w.active) return false;
    const m = norm(w.product_name);
    return m.length >= 4 && (n.includes(m) || m.includes(n));
  }) ?? null;
}

export function specialLines(bills: readonly Bill[], watch: readonly WatchName[]): SpecialLine[] {
  const out = new Map<string, SpecialLine>();
  for (const b of bills) {
    if (b.kind === "sale" || b.kind === "not_a_bill") continue;
    const date = b.bill_date ?? (b.photo_taken ? b.photo_taken.slice(0, 10) : null);
    if (!date) continue;
    for (const it of b.items) {
      const w = matchItem(it.name, watch);
      if (!w || !it.qty || it.qty <= 0 || it.qty > 100000) continue;
      const key = `${b.bill_no ?? "-"}|${date}|${w.id}`;
      const old = out.get(key);
      out.set(key, { item_id: w.id, bill_no: b.bill_no, bought_on: date, qty: (old?.qty ?? 0) + it.qty, key });
    }
  }
  return [...out.values()];
}

/** Same bill read twice gives the same id, so saving twice never makes a second purchase. */
export async function lineId(biz: string, line: SpecialLine): Promise<string> {
  const data = new TextEncoder().encode(`${biz}|${line.key}`);
  const h = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", data))).map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}
