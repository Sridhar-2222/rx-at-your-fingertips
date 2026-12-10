// NOTE: every check in this file is a USER-EXPERIENCE check only (clear message early). It is NOT security: the server/storage side must re-check
// signature/type/size, ownership (RLS), private bucket, safe file names, no active content, and must not log file contents.
// Before widening accepted types (HEIC, PDF), check the real downstream reader (OCR/Gemma) can open them.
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

/** True only for failures a second try can fix (network down, timeout, 5xx, 429). Validation, auth, permission and quota errors are NOT retried. */
export function isTransientUploadError(e: unknown): boolean {
  if (e instanceof DOMException && e.name === "AbortError") return false;
  const x = e as { status?: number; statusCode?: number; name?: string; message?: string } | null;
  const status = x?.status ?? x?.statusCode;
  if (typeof status === "number") return status === 408 || status === 425 || status === 429 || status >= 500;
  if (x?.name === "TypeError" || x?.name === "TimeoutError") return true; // fetch network failure / timeout
  return /network|failed to fetch|timeout|timed out|offline|ECONNRESET/i.test(String(x?.message ?? ""));
}

/**
 * Runs `send` and retries ONLY transient failures, honours cancellation, and never starts a second write while one may still be running.
 * `send` receives the attempt number and the AbortSignal; it must use an idempotent key (same storage path / content id on every try)
 * so a retry after an ambiguous failure cannot create a second stored copy. onTry reports ATTEMPTS, not bytes uploaded (progress is separate).
 */
export async function uploadWithRetry<T>(
  send: (attempt: number, signal?: AbortSignal) => Promise<T>,
  o: { retries?: number; signal?: AbortSignal; wait?: (ms: number) => Promise<void>; onTry?: (n: number) => void; isTransient?: (e: unknown) => boolean } = {},
): Promise<T> {
  const retries = o.retries ?? 2; const wait = o.wait ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const transient = o.isTransient ?? isTransientUploadError;
  let last: unknown;
  for (let n = 0; n <= retries; n++) {
    if (o.signal?.aborted) throw new DOMException("cancelled", "AbortError");
    o.onTry?.(n + 1);
    try { return await send(n + 1, o.signal); }
    catch (e) {
      last = e;
      if (o.signal?.aborted || !transient(e) || n === retries) throw e;
      await wait(500 * 2 ** n);
    }
  }
  throw last;
}
