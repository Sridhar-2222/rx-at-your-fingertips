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
  title: { en: "Stock records & expiry", te: "స్టాక్ రికార్డులు & గడువు" },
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
  empty: { en: "No stock data to check", te: "తనిఖీ చేయడానికి స్టాక్ డేటా లేదు" },
  noMatch: { en: "No entries match.", te: "సరిపోలే ఎంట్రీలు లేవు." },
  noShop: { en: "You are not a member of a pharmacy yet. Ask your owner or admin to add you.", te: "మీరు ఇంకా ఏ ఫార్మసీలో సభ్యులు కాదు. మీ యజమాని లేదా అడ్మిన్‌ను జోడించమని అడగండి." },
  saveFailed: { en: "Could not save. Check the fields and try again.", te: "సేవ్ కాలేదు. వివరాలు తనిఖీ చేసి మళ్ళీ ప్రయత్నించండి." },
  loadFailed: { en: "Could not load stock.", te: "స్టాక్ లోడ్ కాలేదు." },
  qty: { en: "Qty", te: "పరిమాణం" },
  exp: { en: "Exp", te: "గడువు" },
  expired: { en: "Expired", te: "గడువు ముగిసింది" },
  openStock: { en: "Open stock records", te: "స్టాక్ రికార్డులు తెరవండి" },

} satisfies Record<string, T>;

// ---- Photos, review, expiry and weekly checks ----
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];
/** Largest camera original accepted (it is shrunk on the phone before upload). */
export const PHOTO_MAX_BYTES = 40 * 1024 * 1024;
/** Largest file sent to storage after shrinking (storage buckets allow 20 MB). */
export const UPLOAD_MAX_BYTES = 20 * 1024 * 1024;
export type PhotoErr = "type" | "size";
export function checkPhoto(f: { type: string; size: number }): PhotoErr | null {
  if (!PHOTO_TYPES.includes(f.type)) return "type";
  if (f.size <= 0 || f.size > PHOTO_MAX_BYTES) return "size";
  return null;
}
/** Storage path: first folder MUST be the shop id (storage rules check it). */
export function photoPath(businessId: string, side: "front" | "back", type: string, id: string): string {
  const ext = type === "image/png" ? "png" : type === "image/webp" ? "webp" : type.startsWith("image/hei") ? "heic" : "jpg";
  return `${businessId}/${id}-${side}.${ext}`;
}

export function daysUntil(date: string, today: string): number {
  return Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000);
}
export type ExpiryBand = "expired" | "d30" | "d60" | "d90" | "later";
export function expiryBand(date: string, today: string): ExpiryBand {
  const d = daysUntil(date, today);
  if (d < 0) return "expired";
  if (d <= 30) return "d30";
  if (d <= 60) return "d60";
  if (d <= 90) return "d90";
  return "later";
}
/** Monday of the week containing `today` (YYYY-MM-DD, UTC). */
export function weekStart(today: string): string {
  const d = new Date(today + "T00:00:00Z");
  const dow = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - dow);
  return d.toISOString().slice(0, 10);
}
export type CheckResult = "matched" | "short" | "extra" | "expiring_soon";
export function checkResult(expected: number, counted: number, expiry: string | null, today: string): CheckResult {
  if (counted < expected) return "short";
  if (counted > expected) return "extra";
  if (expiry && daysUntil(expiry, today) <= 30) return "expiring_soon";
  return "matched";
}

export const photoErrText: Record<PhotoErr, T> = {
  type: { en: "Use a JPG, PNG, WEBP or HEIC photo", te: "JPG, PNG, WEBP లేదా HEIC ఫోటో వాడండి" },
  size: { en: "Photo is too large (over 40 MB). Take it again at normal camera size.", te: "ఫోటో చాలా పెద్దది (40 MB పైగా). సాధారణ కెమెరా సైజులో మళ్ళీ తీయండి." },
};
export const bandText: Record<ExpiryBand, T> = {
  expired: { en: "Expired", te: "గడువు ముగిసింది" },
  d30: { en: "Within 30 days", te: "30 రోజుల్లో" },
  d60: { en: "31–60 days", te: "31–60 రోజులు" },
  d90: { en: "61–90 days", te: "61–90 రోజులు" },
  later: { en: "Later", te: "తర్వాత" },
};
export const resultText: Record<CheckResult, T> = {
  matched: { en: "Matched", te: "సరిపోయింది" },
  short: { en: "Short", te: "తక్కువ" },
  extra: { en: "Extra", te: "ఎక్కువ" },
  expiring_soon: { en: "Expiring soon", te: "త్వరలో గడువు" },
};
export const ss2 = {
  tabStock: { en: "Stock", te: "స్టాక్" },
  tabExpiry: { en: "Expiry", te: "గడువు" },
  tabCheck: { en: "Weekly check", te: "వారపు తనిఖీ" },
  front: { en: "Front photo", te: "ముందు ఫోటో" },
  back: { en: "Back photo (batch / expiry side)", te: "వెనుక ఫోటో (బ్యాచ్ / గడువు వైపు)" },
  takePhoto: { en: "Take or choose photo", te: "ఫోటో తీయండి లేదా ఎంచుకోండి" },
  replace: { en: "Replace photo", te: "ఫోటో మార్చండి" },
  uploading: { en: "Uploading photo…", te: "ఫోటో అప్‌లోడ్ అవుతోంది…" },
  uploadFailed: { en: "Photo upload failed. Entry not saved.", te: "ఫోటో అప్‌లోడ్ కాలేదు. ఎంట్రీ సేవ్ కాలేదు." },
  confirm: { en: "I checked these details against the pack", te: "ఈ వివరాలను ప్యాక్‌తో సరిచూశాను" },
  needsReview: { en: "Needs checking", te: "తనిఖీ కావాలి" },
  verified: { en: "Checked", te: "తనిఖీ అయింది" },
  onlyReview: { en: "Show only needs checking", te: "తనిఖీ కావాల్సినవి మాత్రమే" },
  ocrBlocked: { en: "This manual form does not read photos. Use Product photos for on-device label suggestions; verify every field yourself.", te: "ఈ మాన్యువల్ ఫారం ఫోటోలు చదవదు. పరికరంలో లేబుల్ సూచనల కోసం ఉత్పత్తి ఫోటోలు వాడండి; ప్రతి వివరాన్ని మీరే నిర్ధారించండి." },
  noExpiry: { en: "No entries with an expiry date in the next 90 days.", te: "రాబోయే 90 రోజుల్లో గడువు ఉన్న ఎంట్రీలు లేవు." },
  addWithPhotos: { en: "Add a product with photos", te: "ఫోటోలతో ఉత్పత్తి జోడించండి" },
  week: { en: "Week starting", te: "వారం ప్రారంభం" },
  expected: { en: "Expected", te: "ఉండాల్సినది" },
  counted: { en: "Counted", te: "లెక్కించినది" },
  record: { en: "Record count", te: "లెక్క నమోదు" },
  done: { en: "Done this week", te: "ఈ వారం పూర్తి" },
  progress: { en: "checked this week", te: "ఈ వారం తనిఖీ అయ్యాయి" },
  updateQty: { en: "Also set stock quantity to the counted number", te: "స్టాక్ పరిమాణాన్ని లెక్కించిన సంఖ్యకు మార్చండి" },
  checkFailed: { en: "Could not save the count.", te: "లెక్క సేవ్ కాలేదు." },
} satisfies Record<string, T>;
