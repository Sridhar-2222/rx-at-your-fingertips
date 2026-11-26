// Reading a supplier's GST bill photo for the Vault (owner decision 9 Nov 2026: "Use the best one... free of cost").
// The free Google Gemma reader that already reads Photo Desk labels reads the bill; this file holds the question
// asked and the strict clean-up of the answer. The answer only FILLS the purchase form: the person checks every field
// against the paper, and the database posts a photo-read bill only with the "I checked" confirmation (post_invoice
// p_confirm, customer_vault 0003).

export type BillItem = { description: string; hsn: string; qty: number; ratePaise: number; gstRate: number | null };
export type BillRead = {
  supplier: string;
  gstin: string;
  number: string;
  date: string; // YYYY-MM-DD or ""
  items: BillItem[];
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  totalPaise: number;
  /** Fields the reader could not read clearly: shown in red for checking. */
  unclear: string[];
};

export const BILL_MAX_ITEMS = 40;
const GST_RATES = [0, 0.1, 0.25, 1.5, 3, 5, 6, 12, 18, 28, 40];

export function billPrompt(): string {
  return [
    "You are reading ONE purchase bill or supplier invoice photographed by the buyer. It may be printed or handwritten, GST or non-GST.",
    "Only read a purchase bill or invoice page. If the photo is a medicine or product label, a shelf, a person, a sales slip, a prescription or anything else that is not a supplier bill, return {}.",
    "Return ONLY a JSON object, no prose, with these keys:",
    'supplier (seller business name), supplier_gstin (15 characters, the SELLER\'s GSTIN, not the buyer\'s), number (invoice number), date (YYYY-MM-DD),',
    "items (array, at most 40, each: description, hsn, qty, rate = price per unit BEFORE tax in rupees, gst_rate = GST percent),",
    "cgst, sgst, igst (tax amounts in rupees for the whole bill), total (grand total in rupees, after tax and round-off),",
    "unclear (array of the key names you could not read clearly).",
    'Write numbers as plain numbers without commas or the rupee sign. Use "" or 0 for anything you cannot read, and list it in unclear.',
    "Never guess or invent a value. If the photo is not a bill, return {}.",
  ].join(" ");
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : typeof v === "number" ? String(v) : "");
/** Rupees (number or text like "1,234.50" / "₹ 99") → paise; anything else → 0. */
export function toPaise(v: unknown): number {
  const n = typeof v === "number" ? v : Number(String(v ?? "").replace(/[₹,\s]|rs\.?/gi, ""));
  return Number.isFinite(n) && n > 0 && n < 1e9 ? Math.round(n * 100) : 0;
}
function toQty(v: unknown): number {
  const n = typeof v === "number" ? v : Number(String(v ?? "").replace(/[,\s]/g, ""));
  return Number.isFinite(n) && n > 0 && n < 1e6 ? Math.round(n * 1000) / 1000 : 0;
}
function toRate(v: unknown): number | null {
  const n = typeof v === "number" ? v : Number(String(v ?? "").replace(/[%\s]/g, ""));
  return Number.isFinite(n) && GST_RATES.includes(n) ? n : null;
}
function toDate(v: unknown): string {
  const s = str(v, 20);
  let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) {
    const d = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/.exec(s);
    if (d) m = ["", d[3]!.length === 2 ? `20${d[3]}` : d[3]!, d[2]!.padStart(2, "0"), d[1]!.padStart(2, "0")] as unknown as RegExpExecArray;
  }
  if (!m) return "";
  const iso = `${m[1]}-${m[2]}-${m[3]}`;
  const t = Date.parse(iso);
  return Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== iso ? "" : iso;
}
/** A GSTIN is kept only when it has the right shape (the form and the database check its check digit again). */
function toGstin(v: unknown): string {
  const g = str(v, 20).toUpperCase().replace(/\s/g, "");
  return /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(g) ? g : "";
}

const KEYS = ["supplier", "supplier_gstin", "number", "date", "items", "cgst", "sgst", "igst", "total"];

/** Cleans the reader's answer; nothing it could not read becomes a made-up value. */
export function toBillRead(raw: Record<string, unknown>): BillRead {
  const items = (Array.isArray(raw["items"]) ? raw["items"] : []).slice(0, BILL_MAX_ITEMS).map((x) => {
    const o = (x ?? {}) as Record<string, unknown>;
    return { description: str(o["description"], 200), hsn: str(o["hsn"], 10).replace(/\D/g, ""), qty: toQty(o["qty"]), ratePaise: toPaise(o["rate"]), gstRate: toRate(o["gst_rate"]) };
  }).filter((i) => i.description || i.ratePaise > 0);
  const out: BillRead = {
    supplier: str(raw["supplier"], 120),
    gstin: toGstin(raw["supplier_gstin"]),
    number: str(raw["number"], 40),
    date: toDate(raw["date"]),
    items,
    cgstPaise: toPaise(raw["cgst"]),
    sgstPaise: toPaise(raw["sgst"]),
    igstPaise: toPaise(raw["igst"]),
    totalPaise: toPaise(raw["total"]),
    unclear: [],
  };
  const said = new Set((Array.isArray(raw["unclear"]) ? raw["unclear"] : []).map((k) => String(k)).filter((k) => KEYS.includes(k)));
  // Also flag anything that came back empty, so the person knows to look at it.
  if (!out.supplier) said.add("supplier");
  if (!out.number) said.add("number");
  if (!out.date) said.add("date");
  if (!out.items.length) said.add("items");
  if (!out.totalPaise) said.add("total");
  if (raw["supplier_gstin"] && !out.gstin) said.add("supplier_gstin");
  out.unclear = [...said].sort();
  return out;
}

/** True when the answer has enough to be worth showing (otherwise: "could not read, type it in"). */
export function billUseful(b: BillRead): boolean {
  return !!(b.supplier || b.number || b.totalPaise || b.items.length);
}

// ---- Free option 2: the phone's own AI app (Meta AI, Gemini, ChatGPT, Claude…), owner 9 Nov 2026 ----------------
// The app makes no AI call here: the photo and this instruction go to the AI app the person picks from the phone's
// Share list, and the person pastes the app's answer back. It is cleaned by the same toBillRead (nothing invented).

/** The instruction sent with the photo to the person's own AI app. */
export function phoneAppPrompt(): string {
  return `${billPrompt()} Reply with ONLY the JSON object, nothing before or after it.`;
}

/** Finds the JSON object in a pasted AI-app answer (code fences and extra words around it are ignored). */
export function readAppReply(text: string): BillRead | null {
  const body = text.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1] ?? text;
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const v = JSON.parse(body.slice(start, end + 1).replace(/[“”]/g, '"')) as unknown;
    if (!v || typeof v !== "object" || Array.isArray(v)) return null;
    const bill = toBillRead(v as Record<string, unknown>);
    return billUseful(bill) ? bill : null;
  } catch {
    return null;
  }
}
