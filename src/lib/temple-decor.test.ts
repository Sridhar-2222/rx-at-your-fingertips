import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { decorOf, DEITIES, MAX_SLOKAS, OCCASIONS, SLOKAS, THEMES } from "./temple-decor";

describe("temple decor (shared with the WhatsApp bot)", () => {
  test("byte copy of the bot's decor.ts", () => {
    const here = readFileSync(new URL("./temple-decor.ts", import.meta.url), "utf8");
    const bot = readFileSync(
      new URL("../../whatsapp/smooth-responder-v36/decor.ts", import.meta.url),
      "utf8",
    );
    expect(here).toBe(bot);
  });
  test("20 slokas (WhatsApp tick list limit), every deity has one, ids unique and shaped for the database check", () => {
    expect(SLOKAS.length).toBe(20);
    expect(new Set(SLOKAS.map((s) => s.id)).size).toBe(20);
    for (const s of SLOKAS) expect(s.id).toMatch(/^[a-z]{2}[0-9]$/);
    for (const d of DEITIES) expect(SLOKAS.some((s) => s.deity === d.id)).toBe(true);
    expect(THEMES.length).toBe(7);
    expect(OCCASIONS.length).toBeLessThanOrEqual(9);
  });
  test("decorOf trims to safe choices", () => {
    const { decor, problem } = decorOf({
      theme: "deepam",
      slokas: ["ga1", "nope", "sh1", "ve1", "ha1"],
      own_lines: "call 98765 43210",
    });
    expect(decor.slokas.length).toBe(MAX_SLOKAS);
    expect(decor.own_lines).toBeNull();
    expect(problem).toBe("words");
  });
  test("no 'app' word and no medicine words in any visible text", () => {
    const words = JSON.stringify([
      THEMES,
      OCCASIONS,
      DEITIES,
      SLOKAS.map((s) => [s.name_en, s.meaning_en]),
    ]).toLowerCase();
    expect(/\bapp\b/.test(words)).toBe(false);
    expect(/(medicine|tablet|prescription|dose)/.test(words)).toBe(false);
  });
});
