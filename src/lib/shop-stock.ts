// Shop stock entry: bilingual text + validation. Saved in public.shop_stock_entries (RLS: shop members only).
type T = { en: string; te: string };

export type StockForm = { product_name: string; pack: string; batch: string; expiry_date: string; mrp: string; quantity: string; bin: string; note: string };
export const emptyForm: StockForm = { product_name: "", pack: "", batch: "", expiry_date: "", mrp: "", quantity: "", bin: "", note: "" };

export type FieldErr = "required" | "number" | "negative" | "too_long" | "date";
export type StockRow = { product_name: string; pack: string | null; batch: string | null; expiry_date: string | null; mrp: number | null; quantity: number; bin: string | null; note: string | null };

const MAX: Partial<Record<keyof StockForm, number>> = { product_name: 200, pack: 60, batch: 60, bin: 60, note: 500 };

export function validateStock(f: StockForm): { ok: true; row: StockRow } | { ok: false; errors: Partial<Record<keyof StockForm, FieldErr>> } {
  const e: Partial<Record<keyof StockForm, FieldErr>> = {};
  const s = (k: keyof StockForm) => f[k].trim();
  if (!s("product_name")) e.product_name = "required";
  for (const k of Object.keys(MAX) as (keyof StockForm)[]) if (s(k).length > MAX[k]!) e[k] = "too_long";
  const num = (k: "mrp" | "quantity", required: boolean) => {
    const v = s(k);
    if (!v) { if (required) e[k] = "required"; return null; }
    const n = Number(v);
    if (!Number.isFinite(n) || n > 1_000_000) { e[k] = "number"; return null; }
    if (n < 0) { e[k] = "negative"; return null; }
    return Math.round(n * 100) / 100;
  };
  const quantity = num("quantity", true);
  const mrp = num("mrp", false);
  const exp = s("expiry_date");
  if (exp && (!/^\d{4}-\d{2}-\d{2}$/.test(exp) || Number.isNaN(Date.parse(exp)))) e.expiry_date = "date";
  if (Object.keys(e).length) return { ok: false, errors: e };
  const o = (k: keyof StockForm) => s(k) || null;
  return { ok: true, row: { product_name: s("product_name"), pack: o("pack"), batch: o("batch"), expiry_date: exp || null, mrp, quantity: quantity!, bin: o("bin"), note: o("note") } };
}

export const fieldErrText: Record<FieldErr, T> = {
  required: { en: "Required", te: "తప్పనిసరి" },
  number: { en: "Enter a valid number", te: "సరైన సంఖ్య ఇవ్వండి" },
  negative: { en: "Cannot be negative", te: "ప్రతికూలం కాకూడదు" },
  too_long: { en: "Too long", te: "చాలా పొడవుగా ఉంది" },
  date: { en: "Enter a valid date", te: "సరైన తేదీ ఇవ్వండి" },
};

export const ssUi = {
  title: { en: "Shop stock", te: "షాప్ స్టాక్" },
  add: { en: "Add stock entry", te: "స్టాక్ ఎంట్రీ జోడించండి" },
  edit: { en: "Edit stock entry", te: "స్టాక్ ఎంట్రీ మార్చండి" },
  product_name: { en: "Medicine name *", te: "మందు పేరు *" },
  pack: { en: "Pack (e.g. 10 tabs)", te: "ప్యాక్ (ఉదా. 10 మాత్రలు)" },
  batch: { en: "Batch", te: "బ్యాచ్" },
  expiry_date: { en: "Expiry date", te: "గడువు తేదీ" },
  mrp: { en: "MRP (₹)", te: "MRP (₹)" },
  quantity: { en: "Quantity *", te: "పరిమాణం *" },
  bin: { en: "Bin / rack", te: "బిన్ / ర్యాక్" },
  note: { en: "Note", te: "గమనిక" },
  save: { en: "Save", te: "సేవ్ చేయండి" },
  saving: { en: "Saving…", te: "సేవ్ అవుతోంది…" },
  saved: { en: "Saved", te: "సేవ్ అయింది" },
  cancel: { en: "Cancel", te: "రద్దు" },
  search: { en: "Search name, batch or bin", te: "పేరు, బ్యాచ్ లేదా బిన్ వెతకండి" },
  empty: { en: "No stock entries yet.", te: "ఇంకా స్టాక్ ఎంట్రీలు లేవు." },
  noMatch: { en: "No entries match.", te: "సరిపోలే ఎంట్రీలు లేవు." },
  noShop: { en: "You are not a member of a pharmacy yet. Ask your owner or admin to add you.", te: "మీరు ఇంకా ఏ ఫార్మసీలో సభ్యులు కాదు. మీ యజమాని లేదా అడ్మిన్‌ను జోడించమని అడగండి." },
  saveFailed: { en: "Could not save. Check the fields and try again.", te: "సేవ్ కాలేదు. వివరాలు తనిఖీ చేసి మళ్ళీ ప్రయత్నించండి." },
  loadFailed: { en: "Could not load stock.", te: "స్టాక్ లోడ్ కాలేదు." },
  qty: { en: "Qty", te: "పరిమాణం" },
  exp: { en: "Exp", te: "గడువు" },
  expired: { en: "Expired", te: "గడువు ముగిసింది" },
  openStock: { en: "Open shop stock", te: "షాప్ స్టాక్ తెరవండి" },
  photoLater: { en: "Photos and label reading are not built yet.", te: "ఫోటోలు మరియు లేబుల్ చదవడం ఇంకా నిర్మించలేదు." },
} satisfies Record<string, T>;
