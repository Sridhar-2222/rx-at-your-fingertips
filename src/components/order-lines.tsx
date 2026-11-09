import { Trash2 } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { orderUi as u, parseQty, parseRupees, rupees, total, type Line } from "@/lib/biz-orders";

export type Row = { name: string; qty: string; unit: string; price: string };
export const emptyRow = (): Row => ({ name: "", qty: "1", unit: "", price: "" });
export const rowsFrom = (lines: Line[]): Row[] =>
  lines.map((l) => ({ name: l.name, qty: String(l.qty), unit: l.unit ?? "", price: l.price_paise != null ? String(l.price_paise / 100) : "" }));

/** Typed rows → lines, or null when something is missing or not a number (blank rows are skipped). */
export function linesFrom(rows: Row[], priced: boolean): Line[] | null {
  const out: Line[] = [];
  for (const r of rows) {
    if (!r.name.trim() && !r.price.trim()) continue;
    const qty = parseQty(r.qty);
    const price = priced ? parseRupees(r.price) : null;
    if (!r.name.trim() || qty == null || (priced && price == null)) return null;
    out.push({ name: r.name.trim().slice(0, 120), qty, ...(r.unit.trim() ? { unit: r.unit.trim().slice(0, 20) } : {}), ...(priced ? { price_paise: price! } : {}) });
  }
  return out.length ? out : null;
}

const cell = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-2";

/** Item rows: name, quantity, unit, and (for a quote) price each; total shown live. */
export function LinesEditor({ rows, setRows, priced }: { rows: Row[]; setRows: (r: Row[]) => void; priced: boolean }) {
  const { t } = useLang();
  const set = (i: number, k: keyof Row, v: string) => setRows(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const lines = linesFrom(rows, priced);
  return (
    <div className="space-y-2">
      <ol className="space-y-2">
        {rows.map((r, i) => (
          <li key={i} className="space-y-2 rounded-xl border-2 border-primary/15 p-2">
            <div className="flex gap-2">
              <label className="min-w-0 flex-1 text-sm font-semibold">{t(u.item)} {i + 1}
                <input value={r.name} onChange={(e) => set(i, "name", e.target.value)} maxLength={120} className={cell} />
              </label>
              {rows.length > 1 && (
                <button type="button" aria-label={`${t(u.removeLine)} ${i + 1}`} onClick={() => setRows(rows.filter((_, j) => j !== i))} className="mt-6 grid h-12 w-12 shrink-0 place-items-center rounded-lg border"><Trash2 aria-hidden className="h-4 w-4" /></button>
              )}
            </div>
            <div className={`grid gap-2 ${priced ? "grid-cols-3" : "grid-cols-2"}`}>
              <label className="text-sm font-semibold">{t(u.qty)}
                <input value={r.qty} onChange={(e) => set(i, "qty", e.target.value)} inputMode="decimal" maxLength={10} className={cell} />
              </label>
              <label className="text-sm font-semibold">{t(u.unit)}
                <input value={r.unit} onChange={(e) => set(i, "unit", e.target.value)} maxLength={20} placeholder="kg, box…" className={cell} />
              </label>
              {priced && (
                <label className="text-sm font-semibold">{t(u.price)}
                  <input value={r.price} onChange={(e) => set(i, "price", e.target.value)} inputMode="decimal" maxLength={12} className={cell} />
                </label>
              )}
            </div>
          </li>
        ))}
      </ol>
      {rows.length < 50 && (
        <button type="button" onClick={() => setRows([...rows, emptyRow()])} className="min-h-12 w-full rounded-lg border-2 border-dashed border-primary/40 font-semibold text-primary">{t(u.addLine)}</button>
      )}
      {priced && <p className="text-right text-lg font-bold">{t(u.total)}: {lines ? rupees(total(lines)) : "—"}</p>}
    </div>
  );
}
