// Background label reader (owner request 7 Nov 2026): reads queued product drafts one at a time while the app is
// open on ANY screen, starting as soon as each product finishes uploading. It uses the same server route as before
// (/api/gemma-read, or /api/claude-read when the person chose Claude Haiku; called as the signed-in person: RLS + can_access_chemist_capture, never service role), so the
// rules are unchanged: only drafts the person chose for AI, only label photos, only empty fields are filled, and
// nothing reaches stock until a person taps Confirm. One reader per person + shop; it stops when either changes
// or the person signs out. Closing the app pauses it; it carries on when Batch photos or Check & confirm is opened.
import { hasNativeOcr } from "./native-ocr";
import { supabase } from "@/integrations/supabase/client";
import { applyReading, blankDetails, readStillCurrent, type CaptureDetails, type CapturePhoto, type ReadFields } from "./chemist-capture";
import { postGemma, type GemmaResult } from "./gemma-content";
import { agreedFields, missingReaders, type AutoReader, type Reading, type Readings } from "./reader-compare";
import type { GemmaErrorCode } from "./gemma-core";
import { READ_LANES, READ_PAUSE_MS, READER_ROUTE, nextReader, readPaths, readQueue, stepAfterError, MAX_AUTO_ATTEMPTS, type AiMark, type AiStatus, type Reader } from "./photo-check";
import { CLAUDE_MAX_PHOTOS } from "./claude-read-core";
import { loadProductDrafts } from "./product-drafts";
import { CLOUD_DOWN_WAIT_MS, POOR_PHOTO, mergeReadings, phoneCanRead, readEnough, waitForCloud } from "./photo-pilot";

export type ReaderEvent = { id: string; status: AiStatus; mark?: AiMark; fields?: ReadFields; readings?: Readings };
export type ReaderState = { user: string | null; biz: string | null; active: boolean; left: number; paused: GemmaErrorCode | null };

type Draft = { id: string; photos: CapturePhoto[]; details: Record<string, unknown> };

let gen = 0;
let runningGen = -1;
let scope = { user: null as string | null, biz: null as string | null };
let state: ReaderState = { user: null, biz: null, active: false, left: 0, paused: null };
const waits = new Map<string, number>();
const busyTries = new Map<string, number>();
const events = new Set<(e: ReaderEvent) => void>();
const states = new Set<(s: ReaderState) => void>();
let wake: (() => void) | null = null;

function setState(s: Partial<ReaderState>) {
  state = { ...state, ...s };
  for (const f of states) f(state);
}
function emit(e: ReaderEvent) { for (const f of events) f(e); }

/** Sleep that a new start (e.g. "Try AI again" or a fresh upload) can cut short. */
function sleep(ms: number) {
  return new Promise<void>((ok) => {
    const mine = () => { clearTimeout(t); if (wake === mine) wake = null; ok(); };
    const t = setTimeout(mine, ms);
    wake = mine;
  });
}

export function onReaderEvent(f: (e: ReaderEvent) => void) { events.add(f); return () => { events.delete(f); }; }
export function onReaderState(f: (s: ReaderState) => void) { states.add(f); f(state); return () => { states.delete(f); }; }
export function readerState() { return state; }

/** Starts (or nudges) the reader for this person and shop. Safe to call often. */
export function startReading(user: string, biz: string) {
  if (scope.user !== user || scope.biz !== biz) {
    gen++;
    wake?.(); // ends the old shop's sleep so it exits at once
    scope = { user, biz };
    waits.clear();
    busyTries.clear();
    setState({ user, biz, active: false, left: 0, paused: null });
  } else if (state.paused) {
    setState({ paused: null });
  }
  if (runningGen === gen) { wake?.(); return; }
  const g = gen;
  runningGen = g;
  void loop(g, user, biz).finally(() => { if (runningGen === g) runningGen = -1; });
}

/** Stops reading at once (sign-out, other account). Drafts keep their queued mark and are read later. */
export function stopReading() {
  gen++;
  scope = { user: null, biz: null };
  wake?.();
  setState({ user: null, biz: null, active: false, left: 0, paused: null });
}

async function loadQueue(user: string, biz: string): Promise<Draft[] | null> {
  try {
    const data = await loadProductDrafts(supabase, biz, user);
    return readQueue(data.map((d) => ({ id: d.id, photos: (d.photos as unknown as CapturePhoto[]) ?? [], details: (d.details as Record<string, unknown>) ?? {} })));
  } catch {
    return null;
  }
}

/** Saves onto the draft as it is NOW in the database, so typing done meanwhile is kept (only empty fields fill).
 *  With `paths`, a reading of photos that were since retaken is dropped ("stale") instead of saved. */
async function saveOnLatest(id: string, biz: string, change: (d: CaptureDetails & { ai?: AiMark }) => CaptureDetails & { ai?: AiMark }, paths?: string[]): Promise<boolean | "stale"> {
  try {
    const { data, error } = await supabase.from("chemist_capture_drafts").select("photos, details, status").eq("id", id).maybeSingle();
    if (error) return false;
    if (!data || data.status !== "draft") return true; // confirmed or removed meanwhile: nothing to save
    if (!readStillCurrent(paths, data.photos as unknown as CapturePhoto[])) return "stale"; // retaken meanwhile
    const details = change({ ...blankDetails(), ...(data.details as object) });
    const res = await supabase.rpc("save_chemist_capture", {
      p_id: id, p_business: biz, p_operation: "product", p_photos: data.photos as never, p_details: JSON.parse(JSON.stringify(details)),
    });
    return !res.error;
  } catch {
    return false;
  }
}
/** When a save did not reach the database, wait before that product comes round again (no repeat reads). */
const SAVE_RETRY_MS = 60_000;

async function loop(g: number, user: string, biz: string) {
  let emptyLoadFails = 0;
  while (g === gen) {
    const queue = await loadQueue(user, biz);
    if (g !== gen) return;
    if (!queue) {
      // No internet: try again in a while, quietly.
      if (++emptyLoadFails > 5) { setState({ active: false }); return; }
      await sleep(30_000);
      continue;
    }
    emptyLoadFails = 0;
    setState({ active: queue.length > 0, left: queue.length });
    if (!queue.length) return;
    const now = Date.now();
    const due = queue.filter((d) => (waits.get(d.id) ?? 0) <= now);
    if (!due.length) {
      await sleep(Math.max(1_000, Math.min(...queue.map((d) => waits.get(d.id) ?? now)) - now + 100));
      continue;
    }
    const { data: s } = await supabase.auth.getSession();
    if (g !== gen) return;
    if (s.session?.user.id !== user) { stopReading(); return; }
    // Gemma: one product, then a pause. Claude: up to 3 Claude products together, then a short pause.
    const reader = nextReader(due[0]!.details);
    const batch = due.filter((d) => nextReader(d.details) === reader).slice(0, READ_LANES[reader]);
    const outcomes = await Promise.all(batch.map((d) => readOne(g, d, biz, reader)));
    if (g !== gen) return;
    const stop = outcomes.find((o): o is GemmaErrorCode => o !== "ok");
    if (stop) { setState({ paused: stop }); return; }
    await sleep(READ_PAUSE_MS[reader]);
  }
}

/** Reads one draft and saves the outcome. Returns "ok", or the error code that must pause all reading. */
async function readOne(g: number, d: Draft, biz: string, reader: AutoReader): Promise<"ok" | GemmaErrorCode> {
    const paths = readPaths(d.photos).slice(0, reader === "gemma" ? undefined : CLAUDE_MAX_PHOTOS);
    const mark = d.details["ai"] as AiMark | undefined;
    if (!paths.length) {
      // No label photo to send (e.g. only a PDF): keep it aside for typing.
      const m: AiMark = { ...(mark ?? { status: "failed" }), status: "failed", error: "bad_response", attempts: MAX_AUTO_ATTEMPTS, at: new Date().toISOString() };
      if (!(await saveOnLatest(d.id, biz, (x) => ({ ...x, ai: m })))) waits.set(d.id, Date.now() + SAVE_RETRY_MS);
      emit({ id: d.id, status: "failed", mark: m });
      return "ok";
    }

    emit({ id: d.id, status: "reading" });
    const started = Date.now();
    const res = reader === "phone_ocr" ? await readOnPhone(d, paths) : await postGemma<{ fields: ReadFields }>(READER_ROUTE[reader], { draft: d.id, paths, consent: true });
    if (g !== gen) return "ok";
    if (mark?.compare) return compareOutcome(d, biz, reader, mark, res, Date.now() - started);
    // Every normal read now follows the same simple rule: no product name = not "done".
    // The phone's own reader tries next; if that also finds nothing, it is listed for a retake/typing.
    if (!mark?.compare && reader !== "phone_ocr") return pilotOutcome(g, d, biz, mark ?? { status: "queued", reader }, paths, res);
    if (res.ok) {
      const m: AiMark = { ...(mark ?? { status: "done" }), status: "done", at: new Date().toISOString() };
      const saved = await saveOnLatest(d.id, biz, (x) => ({ ...(applyReading("product", x, res.data.fields, []).details as CaptureDetails), ai: m }), paths);
      if (saved) waits.delete(d.id); else waits.set(d.id, Date.now() + SAVE_RETRY_MS);
      busyTries.delete(d.id);
      if (saved === "stale") return "ok";
      emit({ id: d.id, status: "done", mark: m, fields: res.data.fields });
      return "ok";
    }
    const step = stepAfterError(mark, res.error, busyTries.get(d.id) ?? 0);
    if (step.kind === "stop") {
      emit({ id: d.id, status: "queued" });
      return res.error;
    }
    if (step.kind === "wait") {
      busyTries.set(d.id, (busyTries.get(d.id) ?? 0) + 1);
      waits.set(d.id, Date.now() + step.ms);
      emit({ id: d.id, status: "queued" });
      return "ok";
    }
    busyTries.delete(d.id);
    const saved = await saveOnLatest(d.id, biz, (x) => ({ ...x, ai: step.mark }));
    if (!saved) waits.set(d.id, Date.now() + SAVE_RETRY_MS);
    if (step.kind === "later") { waits.set(d.id, Date.now() + step.ms); emit({ id: d.id, status: "queued", mark: step.mark }); }
    else emit({ id: d.id, status: "failed", mark: step.mark });
    return "ok";
}

/**
 * Comparison test: keep each reader's answer unchanged in details.readings (a failure counts as that reader's
 * answer, with no quiet retries). Once both cloud readers have answered, fill only what they agree on.
 */
async function compareOutcome(d: Draft, biz: string, reader: AutoReader, mark: AiMark, res: GemmaResult<{ fields: ReadFields }>, ms: number): Promise<"ok" | GemmaErrorCode> {
  let record: Reading;
  if (res.ok) record = { fields: res.data.fields, ms }; // time from asking to answer, for the speed column
  else if (res.error === "not_configured") record = { skipped: "not_configured" }; // no key for this reader: left out of scores
  else {
    const step = stepAfterError(mark, res.error, busyTries.get(d.id) ?? 0);
    if (step.kind === "stop") { emit({ id: d.id, status: "queued" }); return res.error; }
    if (step.kind === "wait") {
      busyTries.set(d.id, (busyTries.get(d.id) ?? 0) + 1);
      waits.set(d.id, Date.now() + step.ms);
      emit({ id: d.id, status: "queued" });
      return "ok";
    }
    record = { failed: res.error, ms };
  }
  busyTries.delete(d.id);
  let readings: Readings = {};
  let finished = false;
  let agreed: ReadFields = {};
  let m: AiMark = mark;
  const saved = await saveOnLatest(d.id, biz, (x) => {
    readings = { ...((x as { readings?: Readings }).readings ?? {}), [reader]: record };
    finished = missingReaders(readings).length === 0;
    if (!finished) return { ...x, readings } as typeof x;
    agreed = agreedFields(readings);
    m = { ...mark, status: "done", at: new Date().toISOString() };
    return { ...(applyReading("product", x, agreed, []).details as CaptureDetails), readings, ai: m } as typeof x;
  });
  if (saved) waits.delete(d.id); else waits.set(d.id, Date.now() + SAVE_RETRY_MS);
  emit(finished ? { id: d.id, status: "done", mark: m, fields: agreed, readings } : { id: d.id, status: "queued", readings });
  return "ok";
}

/** The phone's own OCR (Tesseract, loaded only when needed) on the saved label photos, with the app's label rules. */
async function readOnPhone(d: Draft, paths: string[]): Promise<GemmaResult<{ fields: ReadFields }>> {
  try {
    const { readProductPhotosLocally } = await import("./chemist-photo-ocr");
    const photos = d.photos.filter((ph) => paths.includes(ph.path));
    const parsed = await readProductPhotosLocally(photos, async (ph) => {
      const { data, error } = await supabase.storage.from("chemist-captures").createSignedUrl(ph.path, 120);
      if (error || !data?.signedUrl) throw new Error("photo");
      return (await fetch(data.signedUrl)).blob();
    });
    if (!parsed.hasSuggestions) return { ok: false, error: "bad_response" };
    const { labelOnly } = await import("./other-readers-core");
    return { ok: true, data: { fields: labelOnly(parsed.fields) } };
  } catch {
    return { ok: false, error: "bad_response" };
  }
}

/**
 * Pilot photos: first reader Gemma (free cloud); when it gives no product name, or fails for any reason other than
 * being busy, the phone's own OCR is the second reader. Neither = poor photo, listed for a retake. Records which
 * reader worked (ai.via) so the owner can see it. Never pauses the other photos.
 */
async function pilotOutcome(g: number, d: Draft, biz: string, mark: AiMark, paths: string[], res: GemmaResult<{ fields: ReadFields }>): Promise<"ok"> {
  if (!res.ok && waitForCloud(res.error) && (busyTries.get(d.id) ?? 0) < 3) {
    busyTries.set(d.id, (busyTries.get(d.id) ?? 0) + 1);
    waits.set(d.id, Date.now() + 20_000 * (busyTries.get(d.id) ?? 1));
    emit({ id: d.id, status: "queued" });
    return "ok";
  }
  busyTries.delete(d.id);
  const first = res.ok ? res.data.fields : null;
  let fields: ReadFields = first ?? {};
  let via: AiMark["via"] = "gemma";
  // A photo is "poor" only when a reader actually looked at it and found no name.
  let looked = res.ok;
  if (!readEnough(first)) {
    const mem = typeof navigator !== "undefined" ? (navigator as Navigator & { deviceMemory?: number }).deviceMemory : undefined;
    if (phoneCanRead(mem) || hasNativeOcr()) {
      emit({ id: d.id, status: "reading" });
      const second = await readOnPhone(d, paths);
      if (g !== gen) return "ok";
      looked = true;
      if (second.ok) { fields = mergeReadings(first, second.data.fields); via = "phone_ocr"; }
    }
  }
  if (!readEnough(fields) && !looked) {
    // The cloud could not answer and this phone cannot read: keep it waiting, never ask for a retake.
    waits.set(d.id, Date.now() + CLOUD_DOWN_WAIT_MS);
    emit({ id: d.id, status: "queued" });
    return "ok";
  }
  const now = new Date().toISOString();
  const { error: _old, ...clean } = mark;
  const m: AiMark = readEnough(fields)
    ? { ...clean, status: "done", via, at: now }
    : { ...mark, status: "failed", error: POOR_PHOTO, attempts: MAX_AUTO_ATTEMPTS, at: now, ...(res.ok ? {} : { first_error: res.error }) } as AiMark;
  const saved = await saveOnLatest(d.id, biz, (x) => ({ ...(applyReading("product", x, fields, []).details as CaptureDetails), ai: m }), paths);
  if (saved) waits.delete(d.id); else waits.set(d.id, Date.now() + SAVE_RETRY_MS);
  if (saved === "stale") return "ok";
  emit({ id: d.id, status: m.status === "done" ? "done" : "failed", mark: m, fields });
  return "ok";
}
