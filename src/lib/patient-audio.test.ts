import { expect, test } from "bun:test";
import { AUDIO_MAX_BYTES, AUDIO_MAX_SECONDS, createAudioCapture, type AudioTrackStream, type ClipRecorder } from "./patient-audio";
function setup() {
  const notices: string[] = [], clips: (File | null)[] = []; let stopped = 0, started = 0;
  let scheduled: (() => void) | null = null, delay = 0;
  const stream: AudioTrackStream = { getTracks: () => [{ stop: () => { stopped++; } }] };
  const recorder: ClipRecorder = { state: "inactive", mimeType: "audio/webm", ondataavailable: null, onstop: null, onerror: null,
    start: () => { recorder.state = "recording"; started++; }, stop: () => { recorder.state = "inactive"; recorder.ondataavailable?.({ data: new Blob(["synthetic audio"], { type: "audio/webm" }) }); recorder.onstop?.(); } };
  let request = async () => stream;
  const controller = createAudioCapture({ request: () => request(), recorder: () => recorder, schedule: (fn, ms) => { scheduled = fn; delay = ms; return 1 as unknown as ReturnType<typeof setTimeout>; }, unschedule: () => {}, notice: state => notices.push(state), clip: file => clips.push(file) });
  return { controller, recorder, stream, notices, clips, setRequest: (fn: () => Promise<AudioTrackStream>) => { request = fn; }, get stopped() { return stopped; }, get started() { return started; }, get delay() { return delay; }, timeout: () => scheduled?.() };
}
test("constructing recorder requests no microphone; tap start then stop yields real file and stops tracks", async () => {
  const h = setup(); expect(h.started).toBe(0); expect(h.notices).toEqual([]); await h.controller.start(); expect(h.started).toBe(1);
  h.controller.stop(); expect(h.stopped).toBe(1); expect(h.clips.at(-1)?.type).toBe("audio/webm"); expect(h.clips.at(-1)?.size).toBeGreaterThan(0); expect(h.notices.at(-1)).toBe("ready");
});
test("60 second bound stops recorder and tracks", async () => { const h = setup(); await h.controller.start(); expect(AUDIO_MAX_SECONDS).toBe(60); expect(h.delay).toBe(60000); h.timeout(); expect(h.recorder.state).toBe("inactive"); expect(h.stopped).toBe(1); });
test("5 MB clip bound discards oversized chunks", async () => { const h = setup(); await h.controller.start(); expect(AUDIO_MAX_BYTES).toBe(5 * 1024 * 1024); h.recorder.ondataavailable?.({ data: new Blob([new Uint8Array(AUDIO_MAX_BYTES + 1)]) }); expect(h.notices.at(-1)).toBe("size"); expect(h.clips.at(-1)).toBeNull(); expect(h.stopped).toBe(1); });
test("recorder error stops tracks and discards instead of fake playback", async () => { const h = setup(); await h.controller.start(); h.recorder.onerror?.(); expect(h.stopped).toBe(1); expect(h.clips.at(-1)).toBeNull(); expect(h.notices.at(-1)).toBe("failed"); });
test("discard and unmount stop active recorder and tracks", async () => { for (const action of ["discard", "dispose"] as const) { const h = setup(); await h.controller.start(); h.controller[action](); expect(h.stopped).toBe(1); expect(h.recorder.state).toBe("inactive"); expect(h.clips.filter(Boolean)).toHaveLength(0); } });
test("late mic permission after discard/account change cannot start or leak tracks", async () => {
  for (const action of ["discard", "dispose"] as const) {
    const h = setup(); let resolve: ((s: AudioTrackStream) => void) | undefined;
    h.setRequest(() => new Promise(r => { resolve = r; })); const pending = h.controller.start(); h.controller[action](); resolve?.(h.stream); await pending;
    expect(h.started).toBe(0); expect(h.stopped).toBe(1); expect(h.clips.filter(Boolean)).toHaveLength(0);
  }
});
test("permission rejection gives denied without creating recorder; retry works", async () => {
  const h = setup(); h.setRequest(async () => { throw new DOMException("denied", "NotAllowedError"); }); await h.controller.start(); expect(h.started).toBe(0); expect(h.notices.at(-1)).toBe("denied");
  h.setRequest(async () => h.stream); await h.controller.start(); expect(h.started).toBe(1); h.controller.dispose();
});
test("duplicate record taps cannot race permission requests", async () => { const h = setup(); const a = h.controller.start(), b = h.controller.start(); await Promise.all([a, b]); expect(h.started).toBe(1); h.controller.dispose(); });
import { audioUiFor, audioUi } from "./patient-audio-content";
test("hospital variant swaps only the recipient word and keeps the on-device privacy text", () => {
  const h = audioUiFor("hospital");
  expect(h.privacy.en).toContain("hospital");
  expect(h.privacy.en).not.toMatch(/chemist/i);
  expect(h.privacy.te).toContain("హాస్పిటల్");
  expect(h.privacy.te).not.toContain("మెడికల్ షాప్");
  expect(h.noShop.en).not.toMatch(/chemist|shop/i);
  expect(audioUiFor("chemist")).toBe(audioUi);
});
