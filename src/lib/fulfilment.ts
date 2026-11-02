import { documentUploadUi } from "./document-upload-content";
// Order fulfilment: pricing confirmed lines, bill totals and receiving goods into stock.
// Totals mirror public.order_bill_totals exactly (GST rounded per line, then summed) so the screen
// shows the same amount the database will bill.
import { rpcErrText } from "@/lib/orders";

type T = { en: string; te: string };
export const GST_SLABS = [0, 5, 12, 18, 28] as const;

const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export type PriceLine = { qty: number; rate: number; gst: number };
export function billTotals(lines: PriceLine[]): { subtotal: number; tax: number; total: number } {
  const subtotal = r2(lines.reduce((s, l) => s + l.qty * l.rate, 0));
  const tax = r2(lines.reduce((s, l) => s + r2((l.qty * l.rate * l.gst) / 100), 0));
  return { subtotal, tax, total: r2(subtotal + tax) };
}

export type PriceInput = { rate: string; gst: string; batch: string; expiry: string };
export type PriceErr = "rate" | "gst" | "batch" | "expiry";
export function validatePrice(p: PriceInput, today: string): PriceErr | null {
  const rate = p.rate.trim();
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(rate) || Number(rate) > 1_000_000) return "rate";
  if (!/^\d{1,2}$/.test(p.gst.trim()) || !(GST_SLABS as readonly number[]).includes(Number(p.gst)))
    return "gst";
  if (p.batch.trim().length > 60) return "batch";
  if (p.expiry && (!/^\d{4}-\d{2}-\d{2}$/.test(p.expiry) || p.expiry < today)) return "expiry";
  return null;
}

/** Received quantity: a whole or 3-decimal number between 0 and what the distributor confirmed. */
export function validReceived(v: string, confirmed: number): boolean {
  const s = v.trim();
  return /^\d{1,7}(\.\d{1,3})?$/.test(s) && Number(s) <= confirmed;
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
/** Existing stock rows of the shop that look like the same product (same name, ignoring case/punctuation). */
export function sameProduct<E extends { product_name: string }>(name: string, entries: E[]): E[] {
  const n = norm(name);
  return n ? entries.filter((e) => norm(e.product_name) === n) : [];
}

/** Explicit new-row choice in the receive form (distinct from "nothing chosen yet"). */
export const NEW_ROW = "new";
/**
 * Stock row for a received line: never guessed from a name match (#62). Same-name rows need an explicit choice;
 * returns undefined until chosen, null for a new row, or the chosen row id (only if it is one of the matches).
 */
export function receiveTarget(choice: string | undefined, matches: { id: string }[]): string | null | undefined {
  if (choice === NEW_ROW) return null;
  if (choice) return matches.some((m) => m.id === choice) ? choice : undefined;
  return matches.length ? undefined : null;
}

Object.assign(rpcErrText, {
  order_not_ready: { en: "Confirm the order first.", te: "ముందుగా ఆర్డర్ నిర్ధారించండి." },
  lines_not_priced: {
    en: "Enter a rate for every confirmed medicine.",
    te: "నిర్ధారించిన ప్రతి మందుకు రేటు నమోదు చేయండి.",
  },
  bad_rate: { en: "Check the rates.", te: "రేట్లు తనిఖీ చేయండి." },
  bad_gst: { en: "GST must be 0, 5, 12, 18 or 28%.", te: "GST 0, 5, 12, 18 లేదా 28% ఉండాలి." },
  order_not_billed: {
    en: "Wait for the distributor's bill before receiving.",
    te: "స్వీకరించే ముందు డిస్ట్రిబ్యూటర్ బిల్ కోసం వేచి ఉండండి.",
  },
  already_received: {
    en: "This order was already received.",
    te: "ఈ ఆర్డర్ ఇప్పటికే స్వీకరించారు.",
  },
  missing_items: {
    en: "Enter the received quantity for every medicine.",
    te: "ప్రతి మందుకు అందిన పరిమాణం నమోదు చేయండి.",
  },
  bad_entry: { en: "Pick a stock row from this shop.", te: "ఈ షాప్ స్టాక్ వరుసను ఎంచుకోండి." },
} satisfies Record<string, T>);

export const fuUi = {
  priceTitle: { en: "Price and bill", te: "ధర మరియు బిల్" },
  rate: { en: "Rate per unit (₹)", te: "యూనిట్ ధర (₹)" },
  gst: { en: "GST %", te: "GST %" },
  batch: { en: "Batch (optional)", te: "బ్యాచ్ (ఐచ్ఛికం)" },
  expiry: { en: "Expiry (optional)", te: "గడువు (ఐచ్ఛికం)" },
  badRate: { en: "Enter a rate like 25 or 25.50.", te: "25 లేదా 25.50 లాగా రేటు నమోదు చేయండి." },
  badExpiry: { en: "Expiry must be today or later.", te: "గడువు ఈరోజు లేదా తర్వాత ఉండాలి." },
  badBatch: { en: "Batch is too long.", te: "బ్యాచ్ చాలా పొడవుగా ఉంది." },
  subtotal: { en: "Subtotal", te: "ఉప మొత్తం" },
  tax: { en: "GST", te: "GST" },
  total: { en: "Bill total", te: "బిల్ మొత్తం" },
  computedNote: {
    en: "The bill total is worked out from the confirmed quantities and rates. It cannot be typed.",
    te: "బిల్ మొత్తం నిర్ధారించిన పరిమాణాలు, రేట్ల నుండి లెక్కిస్తారు. టైప్ చేయలేరు.",
  },
  billNumber: { en: "Bill number", te: "బిల్ నంబర్" },
  billFile: documentUploadUi.invoice,
  saveBill: { en: "Save prices and bill", te: "ధరలు, బిల్ సేవ్ చేయండి" },
  receiveTitle: { en: "Receive goods into stock", te: "సరుకును స్టాక్‌లోకి స్వీకరించండి" },
  receivedQty: { en: "Received", te: "అందింది" },
  of: { en: "of", te: "లో" },
  addTo: { en: "Add to", te: "దీనికి జోడించండి" },
  newRow: { en: "New stock row (to check later)", te: "కొత్త స్టాక్ వరుస (తర్వాత తనిఖీ చేయాలి)" },
  rowWith: { en: "Existing row, now", te: "ఉన్న వరుస, ఇప్పుడు" },
  chooseRow: { en: "Choose batch or new row…", te: "బ్యాచ్ లేదా కొత్త వరుస ఎంచుకోండి…" },
  needRow: {
    en: "Same medicine name found in stock. Choose the matching batch or a new row.",
    te: "స్టాక్‌లో అదే మందు పేరు ఉంది. సరిపోయే బ్యాచ్ లేదా కొత్త వరుస ఎంచుకోండి.",
  },
  badReceived: {
    en: "Received must be between 0 and the confirmed quantity.",
    te: "అందినది 0 మరియు నిర్ధారించిన పరిమాణం మధ్య ఉండాలి.",
  },
  note: { en: "Note (optional)", te: "గమనిక (ఐచ్ఛికం)" },
  receive: { en: "Mark as received", te: "అందినట్లు గుర్తించండి" },
  received: { en: "Received into stock", te: "స్టాక్‌లోకి స్వీకరించారు" },
  deliveredOn: { en: "Chemist confirmed delivery", te: "కెమిస్ట్ డెలివరీ నిర్ధారించారు" },
  short: { en: "short", te: "తక్కువ" },
  saveFailed: {
    en: "Not saved. Check your connection and try again.",
    te: "సేవ్ కాలేదు. కనెక్షన్ చూసి మళ్ళీ ప్రయత్నించండి.",
  },
} satisfies Record<string, T>;
