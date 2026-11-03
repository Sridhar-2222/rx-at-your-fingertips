import { parseInvoice, parseLabel } from "@/lib/label-reading";
import type { CaptureKind, CapturePhoto, ReadFields } from "@/lib/chemist-capture";

export type LocalOcrProgress = {
  stage: "preparing" | "downloading" | "recognizing";
  page: number;
  total: number;
  percent: number;
};

export type RecognizedPage = Pick<CapturePhoto, "side" | "name" | "type" | "path" | "size"> & {
  text: string;
  confidence: number;
};

export type LocalOcrParse = {
  fields: ReadFields;
  unclear: string[];
  manualOnly: boolean;
  hasSuggestions: boolean;
};

export class LocalOcrError extends Error {
  constructor(readonly code: "unsupported_format" | "too_many_photos" | "too_large" | "cancelled") {
    super(code);
    this.name = "LocalOcrError";
  }
}

const SUPPORTED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

export function supportsLocalOcr(type: string): boolean {
  return SUPPORTED_MIME.has(type);
}
const MAX_PHOTOS = 10;
const MAX_PHOTO_BYTES = 20 * 1024 * 1024;
const MIN_PAGE_CONFIDENCE = 45;
/** Pack photos (curved, glossy) read with lower page confidence than paper; every value is still reviewed by a person. */
const MIN_PRODUCT_CONFIDENCE = 25;
const STRENGTH_RE =
  /\b\d+(?:\.\d+)?\s?(?:mg|mcg|µg|g|ml|iu|%)\b(?:\s*\/\s*\d+(?:\.\d+)?\s?(?:mg|mcg|µg|g|ml|iu|%))?/i;

/** Runs Tesseract in the browser. Photo bytes are downloaded through the caller's authenticated storage session. */
export async function recognizeCapturePhotosLocally(
  photos: readonly Pick<CapturePhoto, "side" | "name" | "type" | "path" | "size">[],
  loadPhoto: (
    photo: Pick<CapturePhoto, "side" | "name" | "type" | "path" | "size">,
  ) => Promise<Blob>,
  onProgress?: (progress: LocalOcrProgress) => void,
  signal?: AbortSignal,
): Promise<RecognizedPage[]> {
  if (photos.length === 0 || photos.length > MAX_PHOTOS) throw new LocalOcrError("too_many_photos");
  if (photos.some((photo) => !supportsLocalOcr(photo.type)))
    throw new LocalOcrError("unsupported_format");
  if (photos.some((photo) => photo.size > MAX_PHOTO_BYTES)) throw new LocalOcrError("too_large");
  if (signal?.aborted) throw new LocalOcrError("cancelled");

  const { createWorker } = await import("tesseract.js");
  let activePage = 1;
  const worker = await createWorker("eng", 1, {
    workerBlobURL: true,
    logger: (message) => {
      const percent = Math.round(Math.max(0, Math.min(1, message.progress || 0)) * 100);
      const stage = /recogniz/i.test(message.status) ? "recognizing" : "preparing";
      onProgress?.({ stage, page: activePage, total: photos.length, percent });
    },
  });

  try {
    const recognized: RecognizedPage[] = [];
    for (let index = 0; index < photos.length; index += 1) {
      if (signal?.aborted) throw new LocalOcrError("cancelled");
      activePage = index + 1;
      const photo = photos[index]!;
      onProgress?.({ stage: "downloading", page: activePage, total: photos.length, percent: 0 });
      const blob = await loadPhoto(photo);
      if (signal?.aborted) throw new LocalOcrError("cancelled");
      if (!supportsLocalOcr(blob.type) || blob.size <= 0)
        throw new LocalOcrError("unsupported_format");
      if (blob.size > MAX_PHOTO_BYTES) throw new LocalOcrError("too_large");

      const { data } = await worker.recognize(blob, { rotateAuto: true });
      recognized.push({ ...photo, text: data.text, confidence: data.confidence });
      onProgress?.({ stage: "recognizing", page: activePage, total: photos.length, percent: 100 });
    }
    return recognized;
  } finally {
    await worker.terminate();
  }
}

/** Maps only explicit text patterns to review suggestions. Handwritten sales bills stay manual-only. */
export function mapLocalOcrToCapture(
  kind: CaptureKind,
  pages: readonly RecognizedPage[],
): LocalOcrParse {
  if (kind === "sale") {
    return { fields: {}, unclear: [], manualOnly: true, hasSuggestions: false };
  }

  const minConfidence = kind === "product" ? MIN_PRODUCT_CONFIDENCE : MIN_PAGE_CONFIDENCE;
  const readablePages = pages.filter(
    (page) => page.confidence >= minConfidence && page.text.trim().length > 0,
  );
  const allText = readablePages.map((page) => page.text).join("\n");
  const unclear: string[] = [];

  if (kind === "product") {
    const front = readablePages.find((page) => page.side === "front");
    const back = readablePages.find((page) => page.side === "back");
    const frontFields = front ? parseLabel(front.text) : emptyLabelFields();
    const backFields = back ? parseLabel(back.text) : emptyLabelFields();
    const frontText = front?.text ?? "";
    const strength = frontText.match(STRENGTH_RE)?.[0]?.replace(/\s+/g, " ").trim() ?? null;
    const productName = firstProductLine(frontText, strength);

    const fields: ReadFields = {
      product_name: productName,
      strength,
      pack: backFields.pack ?? frontFields.pack,
      batch: backFields.batch ?? frontFields.batch,
      expiry_date: backFields.expiry_date ?? frontFields.expiry_date,
      mrp: backFields.mrp ?? frontFields.mrp,
    };
    if (!fields.product_name) unclear.push("product name");
    if (!fields.pack) unclear.push("pack");
    if (!fields.batch) unclear.push("batch");
    if (!fields.expiry_date) unclear.push("expiry");
    if (fields.mrp == null) unclear.push("MRP");
    fields.unclear = unclear;

    return {
      fields,
      unclear,
      manualOnly: false,
      hasSuggestions: Boolean(
        fields.product_name ||
        fields.pack ||
        fields.batch ||
        fields.expiry_date ||
        fields.mrp != null,
      ),
    };
  }

  const rowText = allText
    .split(/\r?\n/)
    .filter(
      (line) =>
        !/^\s*(?:supplier|from|sold\s+by|distributor|invoice|bill\s*(?:no|number|date)|date|dt)\b/i.test(
          line,
        ),
    )
    .join("\n");
  const invoiceLines = parseInvoice(rowText).slice(0, 60);
  const supplier = labelledLineValue(
    allText,
    /^\s*(?:supplier|from|sold\s+by|distributor)\s*[:-]?\s*(.{2,100})\s*$/i,
  );
  const invoice = labelledValue(
    allText,
    /\b(?:invoice|bill)\s*(?:no\.?|number|#)\s*[:#.-]?\s*([A-Z0-9][A-Z0-9/-]{1,29})\b/i,
  );
  const date = invoiceDate(allText);
  const lines = invoiceLines.map((line) => ({
    product_name: line.product_name,
    pack: line.pack,
    batch: line.batch,
    expiry_date: line.expiry_date,
    mrp: line.mrp,
    quantity: line.qty,
    rate: line.rate,
  }));

  if (!supplier) unclear.push("supplier");
  if (!invoice) unclear.push("invoice number");
  if (!date) unclear.push("invoice date");
  if (lines.length === 0) unclear.push("invoice items");
  invoiceLines.forEach((line, index) => {
    line.unreadable.forEach((field) =>
      unclear.push(`line ${index + 1}: ${field.replaceAll("_", " ")}`),
    );
  });

  const fields: ReadFields = { supplier, invoice, date, lines, unclear };
  return {
    fields,
    unclear: [...new Set(unclear)].slice(0, 30),
    manualOnly: false,
    hasSuggestions: Boolean(
      supplier ||
      invoice ||
      date ||
      lines.some((line) => line.product_name || line.quantity != null || line.rate != null),
    ),
  };
}

function emptyLabelFields() {
  return { product_name: null, batch: null, expiry_date: null, mrp: null, pack: null };
}

function firstProductLine(text: string, strength: string | null): string | null {
  const noise =
    /^(?:rx\b|batch\b|b\.?\s*no\b|mfg\b|mfd\b|exp\b|expiry\b|mrp\b|price\b|manufactured\b|marketed\b|composition\b|contents\b|schedule\b|warning\b|not for sale\b|keep out\b|store below\b|dosage form\b|licen[cs]e\b|no\s+clear\s+text\b|no\s+text\b|unreadable\b|unknown\b)/i;
  for (const raw of text.split(/\r?\n/)) {
    let line = raw
      .replace(/^[\s•*\-\d.)]+/, "")
      .replace(/[^\p{L}\p{N}\s+&()-]/gu, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (strength) line = line.replace(strength, " ").replace(/\s+/g, " ").trim();
    const letters = (line.match(/\p{L}/gu) ?? []).length;
    const hasReadableWord = line
      .split(/\s+/)
      .some((word) => (word.match(/\p{L}/gu) ?? []).length >= 3);
    if (
      line.length >= 3 &&
      line.length <= 90 &&
      letters >= 3 &&
      hasReadableWord &&
      !noise.test(line)
    )
      return line;
  }
  return null;
}

function labelledValue(text: string, pattern: RegExp): string | null {
  const match = text.match(pattern)?.[1]?.trim();
  return match ? match.slice(0, 100) : null;
}

function labelledLineValue(text: string, pattern: RegExp): string | null {
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(pattern)?.[1]?.trim();
    if (match) return match.slice(0, 100);
  }
  return null;
}

function invoiceDate(text: string): string | null {
  const raw = labelledValue(
    text,
    /\b(?:invoice\s+)?(?:date|dt)\s*[:#.-]?\s*(\d{4}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{1,2}[\s-][A-Za-z]{3,9}[\s-]\d{4})\b/i,
  );
  if (!raw) return null;
  const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) return validIso(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  const named = raw.match(/^(\d{1,2})[\s-]([A-Za-z]{3,9})[\s-](\d{4})$/);
  if (named) {
    const monthNames = [
      "jan",
      "feb",
      "mar",
      "apr",
      "may",
      "jun",
      "jul",
      "aug",
      "sep",
      "oct",
      "nov",
      "dec",
    ];
    const month = monthNames.indexOf(named[2]!.slice(0, 3).toLowerCase()) + 1;
    return validIso(Number(named[3]), month, Number(named[1]));
  }
  const numeric = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if (!numeric) return null;
  const first = Number(numeric[1]);
  const second = Number(numeric[2]);
  const year = Number(numeric[3]) < 100 ? Number(numeric[3]) + 2000 : Number(numeric[3]);
  // Indian DD/MM/YYYY is accepted only when the order is unambiguous.
  if (first > 12 && second <= 12) return validIso(year, second, first);
  if (second > 12 && first <= 12) return validIso(year, first, second);
  return null;
}

function validIso(year: number, month: number, day: number): string | null {
  if (year < 2000 || year > 2099 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  )
    return null;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}
