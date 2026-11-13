// Pilot photos (owner request 9 Nov 2026): the chemist only takes photos. Each photo is one product; it is kept on
// the phone, uploaded and read in the background with no screens of guidance. Reading order: first the free cloud
// reader (Google Gemma), and if that gives no product name, the phone's own OCR (Tesseract) as the second reader.
// When neither reads a name the photo is "poor" and is listed for a retake when the person ends the session.
// Nothing reaches stock until a person confirms on Check & confirm (unchanged rule).
import type { ReadFields } from "./chemist-capture";
import type { AiMark } from "./photo-check";
import type { GemmaErrorCode } from "./gemma-core";

const p = (en: string, te: string) => ({ en, te });

/** Photos of this session (draft ids), kept on the phone so a closed app keeps its list. */
export const PILOT_SESSION_KEY = "rxf-pilot-session";
/** Uploads at the same time (a budget phone on mobile data). */
export const PILOT_UPLOAD_AT_ONCE = 2;
/** The error recorded when neither reader could read the photo. */
export const POOR_PHOTO = "poor_photo";

/** The mark for a pilot photo: the Take photo tap is the consent (the pilot page says so on its one line). */
export function pilotMark(now = new Date()): AiMark {
  return { status: "queued", consent_at: now.toISOString(), reader: "gemma", pilot: true };
}

/** A reading counts only when it found the product's name. */
export function readEnough(f: ReadFields | null | undefined): boolean {
  return !!String(f?.product_name ?? "").trim();
}

/** Fields from the second reader fill only what the first left empty. */
export function mergeReadings(first: ReadFields | null | undefined, second: ReadFields | null | undefined): ReadFields {
  const out: Record<string, unknown> = { ...(first ?? {}) };
  for (const [k, v] of Object.entries(second ?? {})) {
    const cur = out[k];
    if ((cur == null || String(cur).trim() === "") && v != null && String(v).trim() !== "") out[k] = v;
  }
  return out as ReadFields;
}

/** Busy, slow or over the free per-minute limit: wait and ask the cloud again; anything else goes to the second reader. */
export function waitForCloud(code: GemmaErrorCode): boolean {
  return code === "timeout" || code === "provider_error" || code === "quota";
}
/** When the cloud could not answer and this phone cannot read either, the photo waits this long and is tried again. */
export const CLOUD_DOWN_WAIT_MS = 5 * 60_000;

/**
 * The phone's own OCR is heavy: skip it on phones that report under 3 GB of memory (it crashed some budget phones).
 * Phones that do not report memory are allowed.
 */
export function phoneCanRead(memoryGb: number | undefined): boolean {
  return memoryGb === undefined || memoryGb >= 3;
}

export type PilotState = "saving" | "reading" | "read" | "redo";

/** Where one pilot photo stands, from its draft details (null = not uploaded yet). */
export function pilotState(details: Record<string, unknown> | null | undefined): PilotState {
  if (!details) return "saving";
  const ai = details["ai"] as AiMark | undefined;
  if (ai?.status === "done") return readEnough(details as ReadFields) ? "read" : "redo";
  if (ai?.status === "failed") return (ai.attempts ?? 1) >= 3 || ai.error === POOR_PHOTO ? "redo" : "reading";
  if (String(details["product_name"] ?? "").trim()) return "read";
  return "reading";
}

export type PilotCount = Record<PilotState, number>;
export function countStates(states: PilotState[]): PilotCount {
  const c: PilotCount = { saving: 0, reading: 0, read: 0, redo: 0 };
  for (const s of states) c[s]++;
  return c;
}

/** Which reader read each photo (platform owner's view only). */
export function readerCounts(marks: (AiMark | undefined)[]): Record<string, number> {
  const c: Record<string, number> = {};
  for (const m of marks) {
    if (!m || m.status === "queued") continue;
    const k = m.status === "done" ? (m.via ?? m.reader ?? "gemma") : m.error === POOR_PHOTO ? "not_read" : `failed:${m.error ?? "?"}`;
    c[k] = (c[k] ?? 0) + 1;
  }
  return c;
}

export const pilotUi = {
  title: p("Quick photos", "త్వరిత ఫోటోలు"),
  take: p("Take photo", "ఫోటో తీయండి"),
  gallery: p("Gallery", "గ్యాలరీ"),
  consent: p("One photo = one product. Photos are read automatically (Google Gemma, then this phone).", "ఒక ఫోటో = ఒక ఉత్పత్తి. ఫోటోలు ఆటోమేటిక్‌గా చదవబడతాయి (Google Gemma, తర్వాత ఈ ఫోన్)."),
  taken: p("Photos this session", "ఈ సెషన్ ఫోటోలు"),
  end: p("End session", "సెషన్ ముగించండి"),
  newSession: p("New session", "కొత్త సెషన్"),
  read: p("Read", "చదివినవి"),
  reading: p("Still reading", "ఇంకా చదువుతోంది"),
  saving: p("Uploading", "అప్‌లోడ్ అవుతోంది"),
  redo: p("Not uploaded — take again", "అప్‌లోడ్ కాలేదు — మళ్లీ తీయండి"),
  back: p("Back", "వెనక్కి"),
  retake: p("Retake", "మళ్లీ తీయండి"),
  allRead: p("All photos read.", "అన్ని ఫోటోలు చదవబడ్డాయి."),
  carryOn: p("The rest finish by themselves.", "మిగిలినవి వాటంతట అవే పూర్తవుతాయి."),
  confirm: p("Check & confirm", "తనిఖీ & నిర్ధారణ"),
  readers: p("Readers (owner only)", "రీడర్లు (యజమానికి మాత్రమే)"),
};

/** Upload path of one kept photo. The photo id (not the product id) names the file, so a retry after a lost answer
 *  reuses the same object and a retake gets a new one (#203). */
export const pilotPhotoPath = (biz: string, captureId: string, photoId: string, ext: string) => `${biz}/${captureId}/${photoId}.${ext}`;
/** "New session" keeps photos still saving or being read, so none drop out of sight before they finish (#203). */
export const keepOnNewSession = <T extends { state: PilotState }>(items: T[]): T[] => items.filter((x) => x.state === "saving" || x.state === "reading");
