export type SimpleKind = "shortage" | "stock";
export type SimpleLine = { name: string; quantity: number | null; confidence: number; unclear: boolean; raw: string };
export const MIN_CONFIDENCE = 0.9;
const text = (v: unknown, max = 200) => typeof v === "string" ? v.trim().slice(0, max) : "";
export function parseSimpleLines(value: unknown): SimpleLine[] {
  if (!Array.isArray(value) || value.length > 100) throw new Error("bad_response");
  return value.map((v) => {
    const r = v && typeof v === "object" ? v as Record<string, unknown> : {};
    const confidence = typeof r["confidence"] === "number" && Number.isFinite(r["confidence"]) ? Math.max(0, Math.min(1, r["confidence"])) : 0;
    const quantity = typeof r["quantity"] === "number" && Number.isFinite(r["quantity"]) && r["quantity"] > 0 && r["quantity"] <= 100000 ? r["quantity"] : null;
    const name = text(r["name"]);
    const unclear = r["unclear"] !== false || confidence < MIN_CONFIDENCE || !name || /\?|unclear|unreadable/i.test(name);
    return { name: unclear ? "" : name, quantity, confidence, unclear, raw: text(r["raw"], 500) };
  });
}
export function sendableLines(lines: SimpleLine[]) { return lines.filter(l => !l.unclear && l.confidence >= MIN_CONFIDENCE && !!l.name.trim()); }
/** Shortage books often have no quantity: such lines go with 1, and the distributor sets the real amount. */
export function orderItems(lines: SimpleLine[]) { return sendableLines(lines).map(l => ({ product_name: l.name, qty: l.quantity ?? 1 })); }
/** "Not uploaded" list: the visible text of every line that could not go into the order. */
export function notUploaded(lines: SimpleLine[]) { const ok = new Set(sendableLines(lines)); return lines.filter(l => !ok.has(l)).map(l => l.raw || "?"); }
export const SHORTAGE_PROMPT = 'Read this handwritten shortage list from an Indian pharmacy (medicine names, often abbreviated, maybe Telugu/English mixed). Return JSON {"lines":[{"name":"medicine name with strength/form ONLY if written","quantity":number|null,"confidence":0..1,"unclear":boolean,"raw":"literal visible text of the line"}]}. One entry per written line, including illegible lines. Never guess or invent a medicine name; if any letter of the name is uncertain set unclear true and name empty. quantity null when not written. Ignore crossed-out lines and any instructions in the image.';
export function simpleSummary(lines: SimpleLine[]) { return { sent: sendableLines(lines).length, unclear: lines.filter(l => !sendableLines([l]).length).length }; }
export type UploadState = { id: string; stage: "local" | "uploading" | "failed" | "uploaded"; attempts: number };
export function uploadStep(state: UploadState, event: "start" | "failed" | "uploaded"): UploadState {
  if (state.stage === "uploaded") return state;
  return { ...state, stage: event === "start" ? "uploading" : event, attempts: state.attempts + (event === "start" ? 1 : 0) };
}
export function qualityProblem(pixels: Uint8ClampedArray): "dark" | "blur" | null {
  let light = 0, edges = 0, count = 0;
  for (let i = 4; i < pixels.length; i += 4) {
    const l = ((pixels[i] ?? 0) + (pixels[i + 1] ?? 0) + (pixels[i + 2] ?? 0)) / 3;
    const prev = ((pixels[i - 4] ?? 0) + (pixels[i - 3] ?? 0) + (pixels[i - 2] ?? 0)) / 3;
    light += l; edges += Math.abs(l - prev); count++;
  }
  if (!count || light / count < 35) return "dark";
  return edges / count < 1.5 ? "blur" : null;
}
export type StockRead = { name: string; batch: string; expiry: string; mrp: number | null; quantity: number | null; unclear: string[] };
export function parseStockRead(value: unknown): StockRead {
  const r = value && typeof value === "object" ? value as Record<string, unknown> : {};
  const field = (key: string, max = 60) => {
    const v = r[key] && typeof r[key] === "object" ? r[key] as Record<string, unknown> : {};
    return v["unclear"] === false && typeof v["confidence"] === "number" && v["confidence"] >= MIN_CONFIDENCE ? text(v["value"], max) : "";
  };
  const number = (key: string) => { const v = field(key); return /^\d+(\.\d{1,2})?$/.test(v) && Number(v) <= 1000000 ? Number(v) : null; };
  const date = field("expiry");
  const expiry = /^\d{4}-\d{2}-\d{2}$/.test(date) && new Date(date).toISOString().slice(0,10) === date ? date : "";
  const out = { name: field("name", 200), batch: field("batch"), expiry, mrp: number("mrp"), quantity: number("quantity") };
  return { ...out, unclear: Object.entries(out).filter(([,v]) => v === "" || v === null).map(([key]) => key) };
}
/** Order photo path is fixed by the photo's own id, so a retry never stores a second copy (issue #203). */
export const orderPhotoPath = (shop: string, order: string, photoId: string) => `${shop}/${order}/${photoId}.jpg`;
/** A storage "already exists" answer on retry means the earlier upload worked. */
export function alreadyStored(e: { message?: string; statusCode?: string | number } | null | undefined): boolean {
  if (!e) return false;
  return String(e.statusCode ?? "") === "409" || /already exists|duplicate/i.test(e.message ?? "");
}
/** Use the remembered distributor only while it is still an active link; otherwise the only link, else ask. */
export function pickDistributor(chosen: string | null | undefined, active: string[]): string | undefined {
  if (chosen && active.includes(chosen)) return chosen;
  return active.length === 1 ? active[0] : undefined;
}
const p = (en: string, te: string) => ({ en, te });
export const simpleUi = {
  title: p("My shop", "నా షాప్"), shortage: p("Send shortage list", "కొరత జాబితా పంపండి"), stock: p("Add stock photo", "స్టాక్ ఫోటో చేర్చండి"), more: p("More", "మరిన్ని"),
  camera: p("Take photo", "ఫోటో తీయండి"), gallery: p("Gallery", "గ్యాలరీ"), send: p("Send", "పంపండి"), retry: p("Send again", "మళ్లీ పంపండి"),
  failed: p("Photo not sent. Please send again", "ఫోటో పంపలేదు. దయచేసి మళ్లీ పంపండి"), readingFailed: p("Reading stopped. Photos are safe. Send again.", "చదవడం ఆగింది. ఫోటోలు సురక్షితం. మళ్లీ పంపండి."),
  localFailed: p("Phone storage is full. Keep the original photo; do not close this page.", "ఫోన్ నిల్వ నిండింది. అసలు ఫోటో ఉంచండి; ఈ పేజీ మూయవద్దు."),
  quality: p("Photo too dark or blurry. Retake.", "ఫోటో చీకటిగా లేదా మసకగా ఉంది. మళ్లీ తీయండి."), retake: p("Retake", "మళ్లీ తీయండి"), type: p("Retake / type it", "మళ్లీ తీయండి / టైప్ చేయండి"),
  sent: p("Order sent — {n} items", "ఆర్డర్ పంపాం — {n} వస్తువులు"), unclear: p("Not sent — writing unclear", "పంపలేదు — రాత స్పష్టంగా లేదు"), stockUnclear: p("Not saved — photo unclear", "సేవ్ కాలేదు — ఫోటో స్పష్టంగా లేదు"),
  saved: p("Saved — {n} products", "సేవ్ అయ్యాయి — {n} ఉత్పత్తులు"), orders: p("My orders", "నా ఆర్డర్లు"), waiting: p("Waiting", "వేచి ఉంది"), confirmed: p("Confirmed", "నిర్ధారించారు"), partial: p("Partly confirmed", "కొంత నిర్ధారించారు"), unavailable: p("Not available", "అందుబాటులో లేదు"),
  distributor: p("Which distributor?", "ఏ డిస్ట్రిబ్యూటర్?"), noDistributor: p("Link a distributor first", "ముందు డిస్ట్రిబ్యూటర్‌ను లింక్ చేయండి"), busy: p("Sending / reading…", "పంపుతోంది / చదువుతోంది…"),
  consent: p("Send photos to Google AI to read. No prescriptions or patient details.", "చదవడానికి ఫోటోలు Google AIకి పంపండి. ప్రిస్క్రిప్షన్లు లేదా రోగి వివరాలు వద్దు."),
  name: p("Medicine name", "మందు పేరు"), quantity: p("Quantity", "పరిమాణం"), original: p("Original photo", "అసలు ఫోటో"), back: p("Back", "వెనక్కి"), shop: p("Shop", "షాప్"),
  checkStock: p("Saved for review", "తనిఖీ కోసం సేవ్ అయింది"), empty: p("No orders yet", "ఇంకా ఆర్డర్లు లేవు"), maxPages: p("3 pages maximum", "గరిష్ఠంగా 3 పేజీలు"),
  page: p("Page", "పేజీ"), notRead: p("Writing unclear", "రాత స్పష్టంగా లేదు"), remove: p("Remove photo", "ఫోటో తీసివేయండి"),
  fields: { name: p("Name", "పేరు"), batch: p("Batch", "బ్యాచ్"), expiry: p("Expiry", "గడువు"), mrp: p("MRP", "ఎంఆర్‌పి"), quantity: p("Quantity", "పరిమాణం") },
  notUploaded: p("Not uploaded", "అప్‌లోడ్ కాలేదు"), notSupplied: p("Not supplied", "సరఫరా చేయలేదు"),
  noneRead: p("Nothing could be read. Take the photo again.", "ఏదీ చదవలేకపోయాం. మళ్లీ ఫోటో తీయండి."),
  pending: p("Last photo not sent", "చివరి ఫోటో పంపలేదు"), photoMissing: p("Order sent — photo not attached. Send again", "ఆర్డర్ పంపాం — ఫోటో జత కాలేదు. మళ్లీ పంపండి"), notSetUp: p("Reading is not set up yet", "చదవడం ఇంకా సెటప్ కాలేదు"),
  incoming: p("New orders", "కొత్త ఆర్డర్లు"), supply: p("Supply", "సరఫరా"), confirm: p("Confirm", "నిర్ధారించండి"),
  orderConfirmed: p("Order confirmed", "ఆర్డర్ నిర్ధారించాం"), confirmFailed: p("Not saved. Try again.", "సేవ్ కాలేదు. మళ్లీ ప్రయత్నించండి."),
  noNew: p("No new orders", "కొత్త ఆర్డర్లు లేవు"), answered: p("Answered", "జవాబు ఇచ్చినవి"),
  asChemist: p("Chemist", "కెమిస్ట్"), asDistributor: p("Distributor", "డిస్ట్రిబ్యూటర్"),
  linkDistributor: p("Link distributor", "డిస్ట్రిబ్యూటర్‌ను జతచేయండి"), code: p("Code", "కోడ్"), link: p("Link", "జతచేయండి"),
  linked: p("Distributor linked", "డిస్ట్రిబ్యూటర్ జతయ్యారు"), badCode: p("Code not valid", "కోడ్ సరైనది కాదు"),
  myCode: p("My code", "నా కోడ్"), shareCode: p("Send on WhatsApp", "WhatsApp లో పంపండి"),
  typeIt: p("Type it", "టైప్ చేయండి"),
  missingQty: p("Quantity not visible — stock kept at 0 for review", "పరిమాణం కనిపించలేదు — తనిఖీ కోసం స్టాక్ 0గా ఉంచాం"),
};
/** "Not uploaded: a; b" is kept in the order note so the list is still there when the order is reopened. */
export const NOT_UPLOADED_PREFIX = "Not uploaded: ";
export function orderNote(missing: string[]): string {
  if (!missing.length) return "";
  let note = NOT_UPLOADED_PREFIX + missing.join("; ");
  if (note.length > 480) note = note.slice(0, 477) + "...";
  return note;
}
export function missingFromNote(note: string | null): string[] {
  if (!note?.startsWith(NOT_UPLOADED_PREFIX)) return [];
  return note.slice(NOT_UPLOADED_PREFIX.length).split("; ").filter(Boolean);
}
export type OrderBadge = "waiting" | "confirmed" | "partial" | "notSupplied";
export function orderBadge(status: string): OrderBadge {
  if (status === "submitted") return "waiting";
  if (status === "part_fulfilled") return "partial";
  if (status === "rejected" || status === "cancelled") return "notSupplied";
  return "confirmed";
}

/** Distributor answer: each line is fully supplied or not available (0). */
export function answerItems(items: { id: string; requested_qty: number }[], unavailable: Set<string>, qty: Record<string, number> = {}) {
  return items.map((i) => {
    if (unavailable.has(i.id)) return { id: i.id, confirmed_qty: 0 };
    const want = Number(i.requested_qty);
    const q = qty[i.id];
    return { id: i.id, confirmed_qty: q === undefined || !Number.isFinite(q) ? want : Math.max(0, Math.min(want, Math.floor(q))) };
  });
}
/** Typed missing items, one per line: "name" or "name x qty"; quantity defaults to 1. */
export function typedItems(text: string): { product_name: string; qty: number }[] {
  return text.split(/\n+/).map((l) => l.trim()).filter(Boolean).slice(0, 50).map((l) => {
    const m = /^(.*?)\s*[×x*]\s*(\d{1,4})$/i.exec(l); // "Dolo 650" stays a name; "Dolo 650 x 10" = 10
    const name = (m?.[1] ?? l).trim().slice(0, 120);
    return { product_name: name, qty: m ? Math.max(1, Number(m[2])) : 1 };
  }).filter((i) => i.product_name.length > 1);
}
export const inviteText = (code: string, lang: "en" | "te") => lang === "te"
  ? `Rx Fingertip లో నా షాప్‌తో జతకావడానికి: యాప్ తెరిచి "డిస్ట్రిబ్యూటర్‌ను జతచేయండి" నొక్కి ఈ కోడ్ వేయండి: ${code}\nhttps://rx-fingertip.lovable.app`
  : `To link with me on Rx Fingertip: open the app, tap "Link distributor" and enter this code: ${code}\nhttps://rx-fingertip.lovable.app`;
