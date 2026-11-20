import { describe, expect, test } from "bun:test";
import { toVoiceQuestion, voiceAiPrompt } from "./voice-ai";

const now = new Date("2026-11-20T06:00:00Z");
describe("voice AI mapping", () => {
  test("known kinds", () => {
    expect(toVoiceQuestion({ kind: "expiry" })).toEqual({ kind: "expiry" });
    expect(toVoiceQuestion({ kind: "stock", product: "Dolo 650" })).toEqual({ kind: "stock", product: "Dolo 650" });
    expect(toVoiceQuestion({ kind: "balance", party: "Ramesh Medicals" })).toEqual({ kind: "balance", party: "Ramesh Medicals" });
    expect(toVoiceQuestion({ kind: "totals", period: "yesterday" }, now)).toMatchObject({ kind: "totals", period: { from: "2026-11-19", to: "2026-11-19" } });
    expect(toVoiceQuestion({ kind: "totals", period: "month" }, now)).toMatchObject({ period: { from: "2026-11-01", to: "2026-11-20" } });
  });
  test("refuses anything else", () => {
    expect(toVoiceQuestion({ kind: "none" })).toBeNull();
    expect(toVoiceQuestion({ kind: "delete_all" })).toBeNull();
    expect(toVoiceQuestion({ kind: "stock", product: "" })).toBeNull();
    expect(toVoiceQuestion({ kind: "balance" })).toBeNull();
    expect(toVoiceQuestion({ kind: "totals", period: "last year" })).toBeNull();
    expect(toVoiceQuestion("expiry")).toBeNull();
  });
  test("names are cleaned and capped", () => {
    const q = toVoiceQuestion({ kind: "stock", product: "<b>Pan 40</b>" + "x".repeat(100) });
    expect(q && "product" in q && q.product.length <= 60 && !q.product.includes("<")).toBe(true);
  });
  test("prompt caps the text", () => {
    expect(voiceAiPrompt("a".repeat(1000)).length).toBeLessThan(1600);
  });
});
