export const AUDIO_MAX_SECONDS = 60;
export const AUDIO_MAX_BYTES = 5 * 1024 * 1024;
export type AudioNotice = "requesting" | "recording" | "ready" | "denied" | "failed" | "size" | "idle";
export type AudioTrackStream = { getTracks: () => { stop: () => void }[] };
export type ClipRecorder = {
  state: string; mimeType: string;
  ondataavailable: ((event: { data: Blob }) => void) | null;
  onstop: (() => void) | null; onerror: (() => void) | null;
  start: (timeslice: number) => void; stop: () => void;
};
export type AudioDeps = {
  request: () => Promise<AudioTrackStream>;
  recorder: (stream: AudioTrackStream) => ClipRecorder;
  schedule: (fn: () => void, ms: number) => ReturnType<typeof setTimeout>;
  unschedule: (id: ReturnType<typeof setTimeout>) => void;
  notice: (state: AudioNotice) => void;
  clip: (file: File | null) => void;
};
/** Everything is ephemeral; generation invalidation closes late permission results before they can record. */
export function createAudioCapture(d: AudioDeps) {
  let generation = 0, disposed = false, busy = false;
  let stream: AudioTrackStream | null = null, recorder: ClipRecorder | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  function tracks() { stream?.getTracks().forEach(track => track.stop()); stream = null; }
  function cleanup() {
    if (timer !== null) d.unschedule(timer); timer = null;
    const r = recorder; recorder = null;
    if (r) { r.onstop = null; r.ondataavailable = null; r.onerror = null; try { if (r.state !== "inactive") r.stop(); } catch { /* tracks still stop */ } }
    tracks(); busy = false;
  }
  function discard() { generation++; cleanup(); if (!disposed) { d.clip(null); d.notice("idle"); } }
  function stop() {
    if (!recorder) { discard(); return; }
    if (timer !== null) d.unschedule(timer); timer = null;
    try { if (recorder.state !== "inactive") recorder.stop(); } catch { generation++; cleanup(); d.clip(null); d.notice("failed"); }
    tracks();
  }
  async function start() {
    if (disposed || busy) return; discard(); busy = true; const run = generation;
    d.notice("requesting");
    try {
      const incoming = await d.request();
      if (disposed || run !== generation) { incoming.getTracks().forEach(track => track.stop()); return; }
      stream = incoming; const r = d.recorder(incoming); recorder = r;
      const chunks: Blob[] = []; let size = 0;
      const fail = (code: "size" | "failed") => { if (run !== generation || disposed) return; generation++; cleanup(); d.clip(null); d.notice(code); };
      r.ondataavailable = event => {
        if (run !== generation || disposed) return;
        size += event.data.size;
        if (size > AUDIO_MAX_BYTES) { fail("size"); return; }
        if (event.data.size) chunks.push(event.data);
      };
      r.onerror = () => fail("failed");
      r.onstop = () => {
        if (run !== generation || disposed) return;
        const mime = r.mimeType || chunks[0]?.type || "audio/webm";
        cleanup();
        if (!size) { d.notice("failed"); return; }
        const ext = mime.includes("mp4") ? "m4a" : mime.includes("ogg") ? "ogg" : "webm";
        d.clip(new File(chunks, `voice-message.${ext}`, { type: mime })); d.notice("ready");
      };
      r.start(250); d.notice("recording"); timer = d.schedule(stop, AUDIO_MAX_SECONDS * 1000);
    } catch (error) {
      if (disposed || run !== generation) return;
      generation++; cleanup(); d.clip(null);
      d.notice(error instanceof Error && ["NotAllowedError", "PermissionDeniedError"].includes(error.name) ? "denied" : "failed");
    }
  }
  return { start, stop, discard, dispose: () => { disposed = true; generation++; cleanup(); } };
}