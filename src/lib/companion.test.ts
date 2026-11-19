import { describe, expect, it } from "vitest";
import { aiPrompt, aiSafe, isDanger, TOPICS, validAiRequest } from "./companion";

describe("patient companion content", () => {
  it("has the 8 owner buttons plus Find my information, each with options in English and Telugu", () => {
    expect(TOPICS.map((t) => t.id)).toEqual(["morning", "meals", "medicines", "glucose", "doctor", "encourage", "review", "tomorrow", "find"]);
    for (const t of TOPICS) {
      expect(t.options.length).toBeGreaterThanOrEqual(2);
      for (const o of t.options) { expect(o.answer.en).toBeTruthy(); expect(o.answer.te).toBeTruthy(); }
    }
  });
  it("fixed answers never give a dose, a medicine name or a target number", () => {
    for (const t of TOPICS) for (const o of t.options) for (const s of [o.answer.en, o.answer.te])
      expect(s.replace(/108/g, "")).not.toMatch(/\d|\bmg\b|double dose then/i);
  });
  it("danger options point to 108", () => {
    const danger = TOPICS.flatMap((t) => t.options).filter((o) => o.danger);
    expect(danger.length).toBeGreaterThanOrEqual(3);
    for (const o of danger) expect(o.answer.en).toMatch(/108/);
  });
});

describe("AI help sends ids only and is checked", () => {
  it("accepts only known topic/option ids and en/te", () => {
    expect(validAiRequest({ topic: "meals", option: "lunch", lang: "te" })).toEqual({ topic: "meals", option: "lunch", lang: "te" });
    expect(validAiRequest({ topic: "meals", option: "my sugar is 300", lang: "te" })).toBeNull();
    expect(validAiRequest({ topic: "x", option: "lunch", lang: "en" })).toBeNull();
    expect(validAiRequest({ topic: "meals", option: "lunch", lang: "fr" })).toBeNull();
    expect(validAiRequest("meals")).toBeNull();
  });
  it("prompt carries the rules and no person data", () => {
    const s = aiPrompt({ topic: "medicines", option: "missed", lang: "te" });
    expect(s).toContain("Never name any medicine");
    expect(s).toContain("Telugu");
    expect(s).toContain("I missed a dose");
  });
  it("refuses answers with numbers, doses or stop/double advice; allows 108", () => {
    expect(aiSafe("Eat vegetables and walk a little if your doctor allows. Call 108 if severe.")).toBe(true);
    expect(aiSafe("Take 500 mg after food.")).toBe(false);
    expect(aiSafe("Keep sugar below 140.")).toBe(false);
    expect(aiSafe("You can take a double dose tomorrow.")).toBe(false);
    expect(aiSafe("Stop taking it if you feel fine.")).toBe(false);
    expect(aiSafe("మందు ఆపి చూడండి")).toBe(false);
    expect(aiSafe("రోజుకు ౨ సార్లు")).toBe(false);
    expect(aiSafe("")).toBe(false);
  });
  it("spots danger words in English and Telugu", () => {
    expect(isDanger("I have chest pain")).toBe(true);
    expect(isDanger("ఛాతీ నొప్పిగా ఉంది")).toBe(true);
    expect(isDanger("I feel fine")).toBe(false);
  });
});
