import { describe, expect, test } from "bun:test";
import {
  audioMsg,
  base64ToPcm16,
  downsample,
  floatToPcm16,
  parseServer,
  pcm16ToBase64,
  pcm16ToFloat,
  setupMsg,
  whyText,
} from "./live-audio";

describe("audio", () => {
  test("48 kHz to 16 kHz keeps a third of the samples", () => {
    const x = new Float32Array(4800).fill(0.5);
    const y = downsample(x, 48000);
    expect(y.length).toBe(1600);
    expect(y[100]).toBeCloseTo(0.5);
  });
  test("no upsampling", () => {
    const x = new Float32Array([0.1, 0.2]);
    expect(downsample(x, 16000)).toBe(x);
  });
  test("PCM round trip through base64", () => {
    const f = new Float32Array([0, 0.5, -0.5, 1, -1, 2, -2]);
    const p = floatToPcm16(f);
    expect(Array.from(p)).toEqual([0, 16384, -16384, 32767, -32768, 32767, -32768]);
    const back = base64ToPcm16(pcm16ToBase64(p));
    expect(Array.from(back)).toEqual(Array.from(p));
    expect(pcm16ToFloat(back)[1]).toBeCloseTo(0.5);
  });
});

describe("socket messages", () => {
  test("setup sends only the model and resume handle", () => {
    expect(JSON.parse(setupMsg("models/x"))).toEqual({
      setup: { model: "models/x", sessionResumption: {} },
    });
    expect(JSON.parse(setupMsg("models/x", "h1")).setup.sessionResumption).toEqual({
      handle: "h1",
    });
  });
  test("audio chunk shape", () => {
    expect(JSON.parse(audioMsg("QUJD"))).toEqual({
      realtimeInput: { audio: { data: "QUJD", mimeType: "audio/pcm;rate=16000" } },
    });
  });
  test("server events", () => {
    expect(parseServer('{"setupComplete":{}}').setupDone).toBe(true);
    const e = parseServer(
      JSON.stringify({
        serverContent: {
          modelTurn: {
            parts: [
              { inlineData: { mimeType: "audio/pcm;rate=24000", data: "AAA=" } },
              { text: "hi" },
            ],
          },
          turnComplete: true,
        },
      }),
    );
    expect(e.audio).toEqual(["AAA="]);
    expect(e.turnComplete).toBe(true);
    expect(parseServer('{"serverContent":{"interrupted":true}}').interrupted).toBe(true);
    expect(parseServer('{"goAway":{"timeLeft":"5s"}}').goAway).toBe(true);
    expect(
      parseServer('{"sessionResumptionUpdate":{"newHandle":"h2","resumable":true}}').handle,
    ).toBe("h2");
  });
  test("bad input never throws", () => {
    expect(parseServer("not json").audio).toEqual([]);
    expect(parseServer("null").setupDone).toBe(false);
    expect(parseServer('{"serverContent":{"modelTurn":{"parts":"x"}}}').audio).toEqual([]);
  });
  test("every failure has a Telugu and English line", () => {
    for (const w of ["off", "cap", "mic", "ended", "provider", "network"] as const) {
      expect(whyText(w, true).length).toBeGreaterThan(5);
      expect(whyText(w, false).length).toBeGreaterThan(5);
    }
  });
});
