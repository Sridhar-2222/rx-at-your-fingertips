// Chemist "bring my shop in" from a list (Rx Desk AI, 5 Dec 2026): an Excel/CSV sheet, a printed list pasted as text,
// or the person's own Meta AI reply to a photo of a handwritten stock register → stock rows the person checks before
// "Add all". Nothing is guessed: a column that is not there stays empty. The distributor import (/stock-import) is
// separate and unchanged.
import { expiryFrom, parseComposition, type Ingredient } from "./rxd-ai";

export type StockLine = {
  name: string; qty: number | null; mrp: number | null; rate: number | null; batch: string | null; expiry: string | null;
  rack: string | null; manufacturer: string | null; distributor: string | null; ingredients: Ingredient[];
};
export const MAX_STOCK_LINES = 500;
export type Col = keyof Omit<StockLine, "ingredients"> | "composition";

const HEADS: [RegExp, Col][] = [
  [/^(s\.?\s*no\.?|sl\.?\s*no\.?|#|sr\.?\s*no\.?)$/i, "name"], // placeholder, removed below
  [/^(product|item|medicine|drug|brand)?\s*(name|description)?$|^(product|item|medicine|drug|brand)s?$/i, "name"],
  [/^(qty|quantity|stock|closing|closing stock|balance|units?|pcs)$/i, "qty"],
  [/^m\.?r\.?p\.?(\s*\(?rs\)?\.?)?$|^mrp\s*rate$/i, "mrp"],
  [/^(rate|purchase rate|p\.?\s*rate|cost|ptr|purchase price|net rate)$/i, "rate"],
  [/^(batch|batch no\.?|b\.?\s*no\.?|lot)$/i, "batch"],
  [/^(exp|expiry|exp\.?\s*date|expiry date|exp\.?dt\.?)$/i, "expiry"],
  [/^(rack|shelf|bin|location|place)$/i, "rack"],
  [/^(mfg|mfr|manufacturer|company|make|mfg\.?\s*by)$/i, "manufacturer"],
  [/^(distributor|supplier|party|vendor)$/i, "distributor"],
  [/^(composition|salt|contents?|generic|generic name)$/i, "composition"],
];
const SERIAL = /^(s\.?\s*no\.?|sl\.?\s*no\.?|#|sr\.?\s*no\.?)$/i;
const tidy = (s: unknown) => String(s ?? "").replace(/\s+/g, " ").trim();
const num = (s: string) => { const m = s.replace(/[₹,]|rs\.?/gi, "").match(/^\d+(\.\d+)?$/); return m ? Number(m[0]) : null; };

/** Which column holds what, from a header row; null when the row is not a header. */
export function headerMap(row: string[]): (Col | null)[] | null {
  const cells = row.map(tidy);
  const map = cells.map((c) => (SERIAL.test(c) ? null : HEADS.slice(1).find(([re]) => re.test(c))?.[1] ?? null));
  return map.includes("name") && map.filter(Boolean).length >= 2 ? map : null;
}

/** Without a header the order is: name | qty | MRP | batch | expiry | rack | composition (what the Meta AI prompt asks for). */
export const DEFAULT_ORDER: Col[] = ["name", "qty", "mrp", "batch", "expiry", "rack", "composition"];

function lineFrom(cells: string[], map: (Col | null)[]): StockLine | null {
  const get = (c: Col) => { const i = map.indexOf(c); return i >= 0 ? tidy(cells[i]) : ""; };
  const name = get("name").replace(/^\(?\d{1,4}[).]\s+/, "").slice(0, 120);
  if (name.length < 2 || num(name) != null || /^(total|grand total|sub ?total)$/i.test(name)) return null;
  const qtyRaw = get("qty").replace(/\s*(strips?|tabs?|nos?|pcs?|boxes?|bottles?)\.?$/i, "");
  const qty = num(qtyRaw);
  const exp = get("expiry");
  const comp = get("composition");
  const clean = (s: string) => (s && s !== "?" && s !== "-" ? s : null);
  return {
    name,
    qty: qty != null && qty <= 100000 ? qty : null,
    mrp: num(get("mrp")),
    rate: num(get("rate")),
    batch: clean(get("batch"))?.toUpperCase().slice(0, 30) ?? null,
    expiry: exp ? expiryFrom(exp) : null,
    rack: clean(get("rack"))?.slice(0, 40) ?? null,
    manufacturer: clean(get("manufacturer"))?.slice(0, 120) ?? null,
    distributor: clean(get("distributor"))?.slice(0, 120) ?? null,
    ingredients: comp && comp !== "?" ? parseComposition(comp).list : [],
  };
}

/** Sheet rows (Excel or CSV) → lines. The first header row found decides the columns. */
export function stockRowsToLines(rows: unknown[][]): StockLine[] {
  let map: (Col | null)[] | null = null;
  const out: StockLine[] = [];
  for (const r of rows) {
    const cells = (r ?? []).map(tidy);
    if (!cells.some(Boolean)) continue;
    if (!map) { const h = headerMap(cells); if (h) { map = h; continue; } }
    const l = lineFrom(cells, map ?? DEFAULT_ORDER);
    if (l) out.push(l);
    if (out.length >= MAX_STOCK_LINES) break;
  }
  return out;
}

/** Pasted text / .txt / CSV / Meta AI reply: cells split by | or tab or comma (commas inside brackets kept). */
export function parseStockText(text: string): StockLine[] {
  const rows = text.split(/\r?\n/)
    .map((l) => l.replace(/```/g, "").trim())
    .filter((l) => l && !/^(here|sure|i |note:|---|\|?\s*-{3})/i.test(l))
    .map((l) => l.replace(/^\||\|$/g, "").split(/\s*\|\s*|\t|,(?![^(]*\))/));
  return stockRowsToLines(rows);
}

export const STOCK_META_PROMPT = [
  "This is a photo of my pharmacy stock register. Copy every line exactly as written, one product per line, in this format:",
  "name | quantity | MRP | batch | expiry (MM/YY) | rack | composition",
  "Write ? for anything you cannot read clearly. Do not guess or add anything that is not written. No other text.",
].join("\n");
