import { hasNativeOcr, nativeOcrText } from "./native-ocr";
import { parseInvoice, parseLabel } from "@/lib/label-reading";
import { enhanceForReading, readingScale } from "@/lib/photo-enhance";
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
  /** Product photos: reader confidence (0-100) of the best page used, and of the page the name came from. */
  confidence?: number;
  nameConfidence?: number;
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
const NATIVE_CONFIDENCE = 80;
/** Pack photos (curved, glossy) read with lower page confidence than paper; every value is still reviewed by a person. */
const MIN_PRODUCT_CONFIDENCE = 25;
/**
 * A product NAME is guessed from the first readable line only when the page was read at least this confidently.
 * On real strips (trial of 11 Nov 2026: 20 shop photos) every name guessed below this was wrong. Below it the
 * name is suggested only when the text contains a product the shop already stocks (nameFromKnownProducts);
 * otherwise the field is left for the person to type.
 * Batch, expiry and MRP keep the lower bar because they are only taken after their printed label.
 */
export const MIN_NAME_CONFIDENCE = 65;
/** Below this, the photo is also read turned sideways/upside down (strips are often photographed that way). */
const ROTATE_BELOW_CONFIDENCE = 55;
const STRENGTH_RE =
  /\b\d+(?:\.\d+)?\s?(?:mg|mcg|µg|g|ml|iu|%)\b(?:\s*\/\s*\d+(?:\.\d+)?\s?(?:mg|mcg|µg|g|ml|iu|%))?/i;

type PhotoRef = Pick<CapturePhoto, "side" | "name" | "type" | "path" | "size">;
/** What the reader is given for one photo: the downloaded photo itself, or a cleaned-up canvas of it. */
type Prepare = (blob: Blob) => Promise<Blob | HTMLCanvasElement>;

/** Runs Tesseract in the browser. Photo bytes are downloaded through the caller's authenticated storage session. */
export async function recognizeCapturePhotosLocally(
  photos: readonly PhotoRef[],
  loadPhoto: (photo: PhotoRef) => Promise<Blob>,
  onProgress?: (progress: LocalOcrProgress) => void,
  signal?: AbortSignal,
  prepare?: Prepare,
): Promise<RecognizedPage[]> {
  if (photos.length === 0 || photos.length > MAX_PHOTOS) throw new LocalOcrError("too_many_photos");
  if (photos.some((photo) => !supportsLocalOcr(photo.type)))
    throw new LocalOcrError("unsupported_format");
  if (photos.some((photo) => photo.size > MAX_PHOTO_BYTES)) throw new LocalOcrError("too_large");
  if (signal?.aborted) throw new LocalOcrError("cancelled");

  // Inside the Android app: Google ML Kit on the phone (fast, offline). Falls back to Tesseract per photo.
  if (hasNativeOcr()) {
    const pages: RecognizedPage[] = [];
    for (let index = 0; index < photos.length; index += 1) {
      if (signal?.aborted) throw new LocalOcrError("cancelled");
      const photo = photos[index]!;
      onProgress?.({ stage: "recognizing", page: index + 1, total: photos.length, percent: 0 });
      const blob = await loadPhoto(photo);
      const text = await nativeOcrText(blob);
      if (text === null) { pages.length = 0; break; }
      // ML Kit gives no page score; text it returns is treated as a normal-quality read.
      pages.push({ ...photo, text, confidence: text.trim() ? NATIVE_CONFIDENCE : 0 });
      onProgress?.({ stage: "recognizing", page: index + 1, total: photos.length, percent: 100 });
    }
    if (pages.length === photos.length) return pages;
  }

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

      const image = prepare ? await prepare(blob) : blob;
      if (signal?.aborted) throw new LocalOcrError("cancelled");
      const { data } = await worker.recognize(image, { rotateAuto: true });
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
    const nameOk = !!front && front.confidence >= MIN_NAME_CONFIDENCE;
    const strength = nameOk ? frontText.match(STRENGTH_RE)?.[0]?.replace(/\s+/g, " ").trim() ?? null : null;
    const productName = nameOk ? firstProductLine(frontText, strength) : null;

    const fields: ReadFields = {
      product_name: productName,
      strength,
      extracted_text: allText.trim() ? allText.trim().slice(0, 4000) : null,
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
      confidence: Math.max(0, ...readablePages.map((page) => page.confidence)),
      nameConfidence: productName ? front!.confidence : 0,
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

/** Browser only: the photo scaled for reading, with glare/uneven light flattened (photo-enhance.ts). Stays on the phone. */
export async function prepareEnhancedPhoto(blob: Blob): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(blob);
  try {
    const k = readingScale(bitmap.width, bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * k));
    canvas.height = Math.max(1, Math.round(bitmap.height * k));
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new LocalOcrError("unsupported_format");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const px = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const clean = enhanceForReading({ width: px.width, height: px.height, data: px.data });
    ctx.putImageData(new ImageData(new Uint8ClampedArray(clean.data), clean.width, clean.height), 0, 0);
    return canvas;
  } finally {
    bitmap.close();
  }
}

const PRODUCT_FIELDS = ["pack", "batch", "expiry_date", "mrp"] as const;
const sameName = (a: string | null | undefined, b: string | null | undefined) =>
  !!a && !!b && a.toLowerCase().replace(/[^a-z0-9]/g, "") === b.toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * Product photos: values read from the cleaned photo win; the original photo only fills fields left empty.
 * Name and strength are kept together from one reading so a name is never paired with another reading's strength.
 */
export function mergeProductParses(primary: LocalOcrParse, fallback: LocalOcrParse): LocalOcrParse {
  const p = primary.fields, f = fallback.fields;
  const useFallbackName = !p.product_name && !!f.product_name;
  const fields: ReadFields = {
    product_name: (useFallbackName ? f.product_name : p.product_name) ?? null,
    strength: useFallbackName
      ? f.strength ?? null
      : p.strength ?? (sameName(p.product_name, f.product_name) ? f.strength ?? null : null),
    extracted_text: p.extracted_text || f.extracted_text || null,
  };
  for (const k of PRODUCT_FIELDS) (fields as Record<string, unknown>)[k] = p[k] ?? f[k] ?? null;
  const unclear: string[] = [];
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
    confidence: Math.max(primary.confidence ?? 0, fallback.confidence ?? 0),
    nameConfidence: (useFallbackName ? fallback.nameConfidence : primary.nameConfidence) ?? 0,
    hasSuggestions: Boolean(fields.product_name || fields.pack || fields.batch || fields.expiry_date || fields.mrp != null),
  };
}

/**
 * Combines readings of the same photos at different rotations. The name (with its strength) comes from the
 * rotation that read its page most confidently; each other field from the most confident rotation that found it.
 */
export function combineRotatedParses(parses: readonly LocalOcrParse[]): LocalOcrParse {
  const byConf = [...parses].sort((a, b) => (b.confidence ?? 0) - (a.confidence ?? 0));
  const named = [...parses].filter((x) => x.fields.product_name).sort((a, b) => (b.nameConfidence ?? 0) - (a.nameConfidence ?? 0))[0];
  const fields: ReadFields = {
    product_name: named?.fields.product_name ?? null,
    strength: named?.fields.strength ?? null,
    extracted_text: byConf.map((x) => x.fields.extracted_text).find(Boolean) ?? null,
  };
  for (const k of PRODUCT_FIELDS) (fields as Record<string, unknown>)[k] = byConf.map((x) => x.fields[k]).find((v) => v != null && v !== "") ?? null;
  const unclear: string[] = [];
  if (!fields.product_name) unclear.push("product name");
  if (!fields.pack) unclear.push("pack");
  if (!fields.batch) unclear.push("batch");
  if (!fields.expiry_date) unclear.push("expiry");
  if (fields.mrp == null) unclear.push("MRP");
  fields.unclear = unclear;
  return {
    fields, unclear, manualOnly: false,
    confidence: byConf[0]?.confidence ?? 0,
    nameConfidence: named?.nameConfidence ?? 0,
    hasSuggestions: Boolean(fields.product_name || fields.pack || fields.batch || fields.expiry_date || fields.mrp != null),
  };
}

const squash = (x: string) => x.toLowerCase().replace(/[^a-z0-9]/g, "");
/**
 * The known product whose name appears in the text that was read (ignoring case, spaces and punctuation).
 * Names shorter than 5 letters/digits are ignored; the longest match wins, so "Acivir 400 DT" beats "Acivir".
 */
export function nameFromKnownProducts(text: string | null | undefined, known: readonly string[]): string | null {
  const hay = squash(text ?? "");
  let best: string | null = null;
  for (const name of known) {
    const k = squash(name);
    if (k.length >= 5 && hay.includes(k) && (!best || k.length > squash(best).length)) best = name.trim();
  }
  return best;
}

/** Browser only: the cleaned photo turned by 90, 180 or 270 degrees. */
export function rotateCanvas(src: HTMLCanvasElement, degrees: 90 | 180 | 270): HTMLCanvasElement {
  const swap = degrees !== 180;
  const out = document.createElement("canvas");
  out.width = swap ? src.height : src.width;
  out.height = swap ? src.width : src.height;
  const ctx = out.getContext("2d");
  if (!ctx) throw new LocalOcrError("unsupported_format");
  ctx.translate(out.width / 2, out.height / 2);
  ctx.rotate((degrees * Math.PI) / 180);
  ctx.drawImage(src, -src.width / 2, -src.height / 2);
  return out;
}

/**
 * Chemist product photos, all on the phone: read the glare-corrected photo first; only if a field is still empty,
 * also read the original photo and use it to fill just those fields. Each photo is downloaded once.
 */
export async function readProductPhotosLocally(
  photos: readonly PhotoRef[],
  loadPhoto: (photo: PhotoRef) => Promise<Blob>,
  onProgress?: (progress: LocalOcrProgress) => void,
  signal?: AbortSignal,
  prepare: Prepare = prepareEnhancedPhoto,
  /** Product names the shop already stocks; used to name a pack whose text was read but not confidently. */
  knownNames: readonly string[] = [],
): Promise<LocalOcrParse> {
  const cache = new Map<string, Promise<Blob>>();
  const load = (photo: PhotoRef) => {
    let hit = cache.get(photo.path);
    if (!hit) { hit = loadPhoto(photo); cache.set(photo.path, hit); }
    return hit;
  };
  const cleaned = mapLocalOcrToCapture("product", await recognizeCapturePhotosLocally(photos, load, onProgress, signal, prepare));
  const settled = (x: LocalOcrParse) => x.unclear.length === 0 && (x.confidence ?? 0) >= ROTATE_BELOW_CONFIDENCE;
  const texts: (string | null | undefined)[] = [cleaned.fields.extracted_text];
  const withKnownName = (x: LocalOcrParse): LocalOcrParse => {
    if (x.fields.product_name || knownNames.length === 0) return x;
    const name = nameFromKnownProducts(texts.filter(Boolean).join("\n"), knownNames);
    if (!name) return x;
    const unclear = x.unclear.filter((u) => u !== "product name");
    return { ...x, fields: { ...x.fields, product_name: name, unclear }, unclear, hasSuggestions: true };
  };
  if (settled(cleaned)) return cleaned;
  const original = mapLocalOcrToCapture("product", await recognizeCapturePhotosLocally(photos, load, onProgress, signal));
  texts.push(original.fields.extracted_text);
  let best = mergeProductParses(cleaned, original);
  if (prepare !== prepareEnhancedPhoto) return withKnownName(best); // rotation needs the cleaned canvas (browser only)
  // Strips are often photographed sideways or upside down, and the stamped batch/expiry block frequently runs in
  // a different direction from the brand name. Read the other three rotations until every field is settled.
  const tried = [best];
  for (const degrees of [270, 90, 180] as const) {
    if (settled(best)) break;
    const turned: Prepare = async (blob) => rotateCanvas(await prepareEnhancedPhoto(blob), degrees);
    const next = mapLocalOcrToCapture("product", await recognizeCapturePhotosLocally(photos, load, onProgress, signal, turned));
    tried.push(next); texts.push(next.fields.extracted_text);
    best = combineRotatedParses(tried);
  }
  return withKnownName(best);
}
