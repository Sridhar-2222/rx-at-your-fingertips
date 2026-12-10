// Shared upload rules (one place for "what may this screen take?"). Pure: no storage, no network.
// Reads the real type with uploadMime (extension fallback for WhatsApp files with empty/odd types) and
// always says WHY a file was refused, in English and Telugu, instead of silently greying it out.
import { uploadMime } from "./document-upload";

export type UploadRole = "bill" | "photo" | "document" | "resume" | "media" | "audio";
export type UploadRule = { types: (string | RegExp)[]; maxMB: number; label: { en: string; te: string } };

const IMG = /^image\/(jpeg|png|webp|heic|heif)$/;
const PDF = "application/pdf";
const OFFICE = /^application\/(msword|vnd\.openxmlformats-officedocument\.wordprocessingml\.document)$/;
export const UPLOAD_RULES: Record<UploadRole, UploadRule> = {
  bill: { types: [IMG, PDF], maxMB: 10, label: { en: "a photo or PDF", te: "ఫోటో లేదా PDF" } },
  photo: { types: [IMG], maxMB: 10, label: { en: "a photo", te: "ఫోటో" } },
  document: { types: [IMG, PDF, OFFICE], maxMB: 15, label: { en: "a photo, PDF or Word file", te: "ఫోటో, PDF లేదా Word ఫైల్" } },
  resume: { types: [PDF, OFFICE, IMG], maxMB: 10, label: { en: "a PDF, Word file or photo", te: "PDF, Word ఫైల్ లేదా ఫోటో" } },
  media: { types: [IMG, /^video\/(mp4|webm|quicktime|3gpp)$/], maxMB: 20, label: { en: "a photo or short video", te: "ఫోటో లేదా చిన్న వీడియో" } },
  audio: { types: [/^audio\/(mpeg|mp4|aac|ogg|webm|wav|x-m4a|3gpp)$/], maxMB: 10, label: { en: "an audio file", te: "ఆడియో ఫైల్" } },
};

export type UploadVerdict = { file: File; ok: true } | { file: File; ok: false; reason: "empty" | "type" | "size"; message: { en: string; te: string } };

export function checkUpload(file: File, role: UploadRole): UploadVerdict {
  const rule = UPLOAD_RULES[role];
  if (!file.size) return { file, ok: false, reason: "empty", message: { en: `${file.name || "This file"} is empty. Please choose it again.`, te: `${file.name || "ఈ ఫైల్"} ఖాళీగా ఉంది. మళ్ళీ ఎంచుకోండి.` } };
  const type = uploadMime(file);
  if (!rule.types.some((t) => (typeof t === "string" ? t === type : t.test(type))))
    return { file, ok: false, reason: "type", message: { en: `${file.name || "This file"} cannot be used here. Please choose ${rule.label.en}.`, te: `${file.name || "ఈ ఫైల్"} ఇక్కడ పనిచేయదు. దయచేసి ${rule.label.te} ఎంచుకోండి.` } };
  if (file.size > rule.maxMB * 1024 * 1024)
    return { file, ok: false, reason: "size", message: { en: `${file.name || "This file"} is bigger than ${rule.maxMB} MB. Please choose a smaller one.`, te: `${file.name || "ఈ ఫైల్"} ${rule.maxMB} MB కంటే పెద్దది. చిన్నది ఎంచుకోండి.` } };
  return { file, ok: true };
}

/** Splits a pick into usable files and refusals (each with a message). */
export function checkUploads(files: File[], role: UploadRole) {
  const verdicts = files.map((f) => checkUpload(f, role));
  return { good: verdicts.filter((v): v is Extract<UploadVerdict, { ok: true }> => v.ok).map((v) => v.file), bad: verdicts.filter((v): v is Extract<UploadVerdict, { ok: false }> => !v.ok) };
}

/** Runs `send` with up to `retries` extra tries for failures that may pass on a second go (network); reports progress per file. */
export async function uploadWithRetry<T>(send: () => Promise<T>, o: { retries?: number; wait?: (ms: number) => Promise<void>; onTry?: (n: number) => void } = {}): Promise<T> {
  const retries = o.retries ?? 2; const wait = o.wait ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  let last: unknown;
  for (let n = 0; n <= retries; n++) {
    o.onTry?.(n + 1);
    try { return await send(); } catch (e) { last = e; if (n < retries) await wait(500 * 2 ** n); }
  }
  throw last;
}
