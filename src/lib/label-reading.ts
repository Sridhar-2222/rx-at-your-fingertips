// Reading medicine strip/carton labels and distributor invoice lines from text.
// The text comes from a person typing/pasting it, or later from an approved OCR adapter (see rx-reading.ts).
// Same safety rules as prescription reading: only clear patterns are extracted, nothing is guessed, every value
// is a suggestion shown for review, and a low-confidence OCR field is emptied and flagged.
import { OCR_CONFIG, type OcrResult } from "@/lib/rx-reading";

type T = { en: string; te: string };

/** "02/2028", "02/28", "2-28", "FEB 2028", "Feb-28" -> last day of that month (ISO). Anything else -> null. */
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
export function parseExpiry(s: string): string | null {
  const t = s.trim().toLowerCase();
  let m = t.match(/^(0?[1-9]|1[0-2])\s?[/.-]\s?(\d{4}|\d{2})$/);
  let mon: number, yr: number;
  const iso = t.match(/^(\d{4})\s?[/.-]\s?(0?[1-9]|1[0-2])$/);
  if (iso) {
    yr = Number(iso[1]);
    mon = Number(iso[2]);
  } else if (m) {
    mon = Number(m[1]);
    yr = Number(m[2]);
  } else {
    m = t.match(/^([a-z]{3})[a-z]*[\s.\-']*(\d{4}|\d{2})$/);
    if (!m || !MONTHS.includes(m[1]!)) return null;
    mon = MONTHS.indexOf(m[1]!) + 1;
    yr = Number(m[2]);
  }
  if (yr < 100) yr += 2000;
  if (yr < 2000 || yr > 2099) return null;
  const last = new Date(Date.UTC(yr, mon, 0)).getUTCDate();
  return `${yr}-${String(mon).padStart(2, "0")}-${String(last).padStart(2, "0")}`;
}

const EXP_TOKEN =
  /\b(?:(?:0?[1-9]|1[0-2])\s?[/.-]\s?(?:\d{4}|\d{2})|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s.\-']*(?:\d{4}|\d{2}))\b/gi;

export type LabelFields = {
  product_name: string | null;
  batch: string | null;
  expiry_date: string | null;
  mrp: number | null;
  pack: string | null;
};
export type LabelField = keyof LabelFields;
export const LABEL_FIELDS: LabelField[] = ["product_name", "batch", "expiry_date", "mrp", "pack"];

/** Read a strip/carton label. Only labelled values (B.No., Exp., MRP) are taken; unlabelled numbers are ignored. */
export function parseLabel(text: string): LabelFields {
  const s = text.replace(/\s+/g, " ").trim();
  // Batch: "B.No.: X", "B.No. : X", "Batch No.: X", "Batch Number X", "BN X", "Lot X". Real batch codes always carry a digit.
  const batch =
    s
      .match(
        /\b(?:b\.?\s?no|bn|batch(?:\s?(?:no|number))?|lot(?:\s?(?:no|number))?)\b[\s.:#\-]*(?=[A-Z0-9\-/]*\d)([A-Z0-9][A-Z0-9\-/]{2,19})\b/i,
      )?.[1]
      ?.toUpperCase() ?? null;
  const expTxt =
    s.match(
      // "Exp.", "Expiry Date", and the run-together stamps "EXPIRYDATE", "EXP.DT." seen on real strips.
      /\b(?:exp(?:iry)?[\s.]*d(?:ate|t)\b|exp(?:iry)?\b|use before\b|best before\b)[\s.:\-]*(\d{4}\s?[/.-]\s?\d{1,2}\b|[A-Za-z]{3,9}[\s.\-']*\d{2,4}|\d{1,2}\s?[/.-]\s?\d{2,4})/i,
    )?.[1] ?? null;
  const mrpTxt =
    s.match(
      /\bm\.?\s?r\.?\s?p\.?\s*(?:rs\.?|₹|inr)?\s*[.:]?\s*(?:rs\.?|₹)?\s*(\d{1,6}(?:\.\d{1,2})?)(?![A-Za-z0-9])/i,
    )?.[1] ??
    // Stamps that print the price without the label next to it: "RS.146.89 FOR 10 TABS." (two decimals required).
    s.match(/\brs\.?\s*(\d{1,6}\.\d{2})\s*(?:for|per)\s+\d{1,4}\b/i)?.[1] ??
    null;
  const pack = packFromLabel(s);
  // Name: first chunk before any labelled field, must contain 3+ letters.
  const head = text
    .split(/\r?\n/)[0]!
    .split(/\b(?:b\.?\s?no|batch|lot|mfg|mfd|exp|m\.?\s?r\.?\s?p|price)\b/i)[0]!
    .replace(/[^\p{L}\p{N}\s\-+]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  const product_name = (head.match(/\p{L}/gu)?.length ?? 0) >= 3 ? head.slice(0, 120) : null;
  const mrp =
    mrpTxt !== null && Number(mrpTxt) > 0 && Number(mrpTxt) <= 1_000_000 ? Number(mrpTxt) : null;
  return {
    product_name,
    batch,
    expiry_date: expTxt ? parseExpiry(expTxt) : null,
    mrp,
    pack: pack ? pack.trim().slice(0, 60) : null,
  };
}

export type InvoiceLine = {
  raw_text: string;
  product_name: string | null;
  pack: string | null;
  batch: string | null;
  expiry_date: string | null;
  qty: number | null;
  free: number | null;
  mrp: number | null;
  rate: number | null;
  amount: number | null;
  unreadable: (keyof Omit<InvoiceLine, "raw_text" | "unreadable">)[];
};

/**
 * One invoice row, e.g. "10 2 DOLO 650 TAB 1x15 DL4521 02/28 33.60 24.10".
 * Expected order: qty [free] name [pack] batch expiry mrp rate. If the row does not fit that shape the
 * unclear parts are left empty for the person to fill - amounts are never invented.
 */
export function parseInvoiceLine(raw: string, options?: { pharmacyTable?: boolean }): InvoiceLine {
  const text = raw
    .replace(/[|,;\t]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const out: InvoiceLine = {
    raw_text: raw.trim().slice(0, 300),
    product_name: null,
    pack: null,
    batch: null,
    expiry_date: null,
    qty: null,
    free: null,
    mrp: null,
    rate: null,
    amount: null,
    unreadable: [],
  };
  let rest = text;
  const expM = [...rest.matchAll(EXP_TOKEN)].pop();
  if (expM) {
    out.expiry_date = parseExpiry(expM[0]);
    rest = rest.slice(0, expM.index) + " # " + rest.slice(expM.index! + expM[0].length);
  }
  const lead = rest.match(/^(\d{1,5})(?:\s+(\d{1,4}(?:\.\d+)?))?\s+(?=\D)/);
  if (lead) {
    out.qty = Number(lead[1]);
    out.free = lead[2] !== undefined ? Number(lead[2]) : null;
    rest = rest.slice(lead[0].length);
  }
  const packM = rest.match(/\b\d{1,3}\s?x\s?\d{1,4}\b|\b\d{1,4}\s?'s\b/i);
  if (packM) {
    out.pack = packM[0];
    rest = rest.replace(packM[0], " ");
  }
  const split = rest.split(" # ");
  let before = split[0] ?? "";
  const after = split[1] ?? "";
  const tail = (after || "").trim().split(/\s+/).filter(Boolean);
  let amounts = tail.filter((x) => /^\d{1,6}(\.\d{1,2})?$/.test(x)).map(Number);
  if (options?.pharmacyTable && !expM) {
    const endAmounts = before.match(/\s+(\d{1,6}(?:\.\d{1,2})?)\s+(\d{1,6}(?:\.\d{1,2})?)$/);
    if (endAmounts) {
      amounts = [Number(endAmounts[1]), Number(endAmounts[2])];
      before = before.slice(0, endAmounts.index).trim();
    }
  }
  if (options?.pharmacyTable && expM && amounts.length >= 4) {
    out.qty = amounts[0]! > 0 ? amounts[0]! : null;
    out.free = amounts[1]! >= 0 ? amounts[1]! : null;
    out.mrp = amounts[2]! > 0 ? amounts[2]! : null;
    out.rate = amounts[3]! > 0 ? amounts[3]! : null;
    out.amount = amounts[4]! > 0 ? amounts[4]! : null;
  } else if (options?.pharmacyTable && !expM && amounts.length >= 2) {
    out.rate = amounts[0]! > 0 ? amounts[0]! : null;
    out.amount = amounts[1]! > 0 ? amounts[1]! : null;
  } else if (amounts.length >= 2) {
    out.mrp = Math.max(amounts[0]!, amounts[1]!);
    out.rate = Math.min(amounts[0]!, amounts[1]!);
  }
  const words = (before ?? "").trim().split(/\s+/).filter(Boolean);
  const isBatch = (w: string) =>
    /^(?=.*\d)(?=.*[a-z])[a-z0-9\-/]{3,20}$/i.test(w) && !/^\d+(mg|ml|mcg|g)$/i.test(w);
  let bIdx = -1;
  if (options?.pharmacyTable) {
    const last = words.at(-1);
    if (last && /^\d{4,8}$/.test(last)) bIdx = words.length - 1;
  }
  if (bIdx < 0)
    for (let i = words.length - 1; i >= 0; i--)
      if (isBatch(words[i]!)) {
        bIdx = i;
        break;
      }
  if (bIdx > 0) {
    out.batch = words[bIdx]!.toUpperCase();
    words.splice(bIdx, 1);
  }
  let nameWords = words;
  if (options?.pharmacyTable) {
    if (nameWords.length > 1 && /^[A-Z]{2,4}$/.test(nameWords[0]!)) nameWords = nameWords.slice(1);
    while (nameWords.length > 1 && /^\d{1,3}'?s?$/i.test(nameWords.at(-1)!)) nameWords = nameWords.slice(0, -1);
  }
  const name = nameWords
    .join(" ")
    .replace(/[^\p{L}\p{N}\s\-+]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  out.product_name = (name.match(/\p{L}/gu)?.length ?? 0) >= 3 ? name.slice(0, 200) : null;
  out.unreadable = (["product_name", "batch", "expiry_date", "qty", "rate"] as const).filter(
    (k) => out[k] === null,
  );
  return out;
}

export function parseInvoice(text: string): InvoiceLine[] {
  // Summary rows (totals, taxes, discounts) are not medicines.
  const SUMMARY =
    /^\s*(?:sub\s?total|total|grand\s?total|net\s?(?:amount|payable)?|c?s?gst|igst|tax|discount|round\s?off|amount|balance|less|add)\b/i;
  const pharmacyTable = /(?:product\s+name.*(?:batch|rate|amount)|qty\s+free.*product\s+name|product\s+name.*pack.*exp)/i.test(text);
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && /\d/.test(l) && /\p{L}/u.test(l) && !SUMMARY.test(l))
    .slice(0, 100)
    .map((line) => parseInvoiceLine(line, { pharmacyTable }));
}

/** OCR lines whose confidence is below the threshold keep only their raw text; nothing is extracted from them. */
export function ocrToInvoiceLines(
  res: OcrResult,
  min = OCR_CONFIG.minFieldConfidence,
): InvoiceLine[] {
  return res.lines.slice(0, 100).map((ln) => {
    if (ln.confidence < min) {
      return {
        raw_text: ln.text.slice(0, 300),
        product_name: null,
        pack: null,
        batch: null,
        expiry_date: null,
        qty: null,
        free: null,
        mrp: null,
        rate: null,
        amount: null,
        unreadable: ["product_name", "batch", "expiry_date", "qty", "rate"],
      };
    }
    return parseInvoiceLine(ln.text);
  });
}

/** A line is ready to record only when the person has a name, a whole-number qty > 0 and a valid rate. */
export function invoiceLineReady(l: { product_name: string; qty: string; rate: string }): boolean {
  return (
    l.product_name.trim().length >= 2 &&
    /^\d{1,6}$/.test(l.qty.trim()) &&
    Number(l.qty) > 0 &&
    /^\d{1,7}(\.\d{1,2})?$/.test(l.rate.trim())
  );
}

const UNIT = "(?:tab(?:let)?s?|cap(?:sule)?s?|softgels?|sachets?|ampoules?|vials?)";
/**
 * Pack size, most trustworthy wording first. A bare weight such as "4 g" or "500 mg" is the strength or the
 * composition, not the pack, so grams count only after "net"/"pack"/"contents", and millilitres only as a
 * two-digit-or-more volume that is not a dose ("each 5 ml contains").
 */
export function packFromLabel(s: string): string | null {
  const tries: RegExp[] = [
    new RegExp(`\\b(?:for|per)\\s+\\d{1,4}\\s*${UNIT}\\b`, "i"),
    new RegExp(`\\b(?:strip|pack|bottle|box)\\s+of\\s+\\d{1,4}\\s*(?:${UNIT}|ml|g)?\\b`, "i"),
    // "1 x 10", "10x10", "3 x 15": a bare "N x M" is believed only in the shapes cartons really print,
    // because misread foil often produces stray pairs such as "2 x 5" or "3 X34".
    /\b(?:1\s?x\s?\d{1,3}|\d{1,2}\s?x\s?(?:10|14|15|20|30))\b/i,
    new RegExp(`\\b\\d{1,4}\\s?(?:'s|${UNIT})\\b`, "i"),
    /\b(?:net\s*(?:wt|weight|qty|quantity|contents?|vol(?:ume)?)?|pack(?:\s*size)?|contents?)[\s.:\-]*\d{1,4}\s?(?:ml|g|gm|gms|grams?)\b/i,
  ];
  for (const re of tries) {
    const m = s.match(re)?.[0];
    if (m) return m.replace(/^(?:for|per)\s+/i, "").trim();
  }
  const ml = [...s.matchAll(/\b(\d{2,4})\s?ml\b(?!\s*(?:contains?|provides?))/gi)].find(
    (m) => !/\b(?:each|per|every)\s*$/i.test(s.slice(Math.max(0, m.index! - 8), m.index!)),
  );
  return ml ? ml[0].trim() : null;
}

const normName = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
/** Stock rows with the same product name (ignoring case/punctuation). Empty names match nothing. */
export function sameProductName<E extends { product_name: string }>(
  name: string,
  entries: E[],
): E[] {
  const n = normName(name);
  return n ? entries.filter((e) => normName(e.product_name) === n) : [];
}

export const lrUi = {
  invTitle: { en: "Read a purchase invoice", te: "కొనుగోలు ఇన్వాయిస్ చదవండి" },
  invHelp: {
    en: "Type or paste the invoice rows, one medicine per line: qty, free, name, pack, batch, expiry, MRP, rate. Check every row before saving.",
    te: "ఇన్వాయిస్ వరుసలను టైప్ లేదా పేస్ట్ చేయండి, ఒక్కో వరుసకు ఒక మందు: పరిమాణం, ఉచితం, పేరు, ప్యాక్, బ్యాచ్, గడువు, MRP, రేటు. సేవ్ చేసే ముందు ప్రతి వరుస తనిఖీ చేయండి.",
  },
  supplier: { en: "Supplier", te: "సరఫరాదారు" },
  invoiceNo: { en: "Invoice number", te: "ఇన్వాయిస్ నంబర్" },
  read: { en: "Read rows", te: "వరుసలు చదవండి" },
  rows: { en: "Rows to check", te: "తనిఖీ చేయాల్సిన వరుసలు" },
  qty: { en: "Qty", te: "పరిమాణం" },
  free: { en: "Free", te: "ఉచితం" },
  rate: { en: "Rate ₹", te: "రేటు ₹" },
  mrp: { en: "MRP ₹", te: "MRP ₹" },
  batch: { en: "Batch", te: "బ్యాచ్" },
  expiry: { en: "Expiry", te: "గడువు" },
  name: { en: "Medicine", te: "మందు" },
  pack: { en: "Pack", te: "ప్యాక్" },
  unclear: { en: "Not clear — please fill", te: "స్పష్టంగా లేదు — దయచేసి నింపండి" },
  checked: { en: "I checked this row against the invoice", te: "ఈ వరుసను ఇన్వాయిస్‌తో సరిచూశాను" },
  addTo: { en: "Add to", te: "దీనికి జోడించండి" },
  newRow: { en: "New stock row (to check later)", te: "కొత్త స్టాక్ వరుస (తర్వాత తనిఖీ చేయాలి)" },
  save: { en: "Add checked rows as purchases", te: "తనిఖీ చేసిన వరుసలను కొనుగోళ్లుగా జోడించండి" },
  saved: { en: "purchases added", te: "కొనుగోళ్లు జోడించారు" },
  partial: {
    en: "Some rows were not saved. They are still below — fix and try again.",
    te: "కొన్ని వరుసలు సేవ్ కాలేదు. అవి కింద ఉన్నాయి — సరిచేసి మళ్ళీ ప్రయత్నించండి.",
  },
  notReady: {
    en: "Fill medicine, qty and rate, and tick the check box.",
    te: "మందు, పరిమాణం, రేటు నింపి, చెక్ బాక్స్ టిక్ చేయండి.",
  },
  labelTitle: { en: "Read from the strip or carton", te: "స్ట్రిప్ లేదా కార్టన్ నుండి చదవండి" },
  labelHelp: {
    en: "Type what is printed (name, B.No., Exp., MRP). The form below is filled for you to check.",
    te: "ముద్రించినది టైప్ చేయండి (పేరు, B.No., Exp., MRP). కింది ఫారం మీరు తనిఖీ చేయడానికి నింపబడుతుంది.",
  },
  fill: { en: "Fill the form", te: "ఫారం నింపండి" },
  filled: {
    en: "Filled. Check each field — nothing is verified until you confirm.",
    te: "నింపబడింది. ప్రతి వివరం తనిఖీ చేయండి — మీరు నిర్ధారించే వరకు ఏదీ ధృవీకరించబడదు.",
  },
  ocrOff: {
    en: "Automatic reading from photos is not connected yet.",
    te: "ఫోటోల నుండి ఆటోమేటిక్ చదవడం ఇంకా కనెక్ట్ కాలేదు.",
  },
} satisfies Record<string, T>;
