import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { STORIES, speakText, storyOf } from "./stories";
import { HALLS } from "./life";
describe("bedtime stories", () => {
  test("every story has Telugu and English for each line, no numbers or links, calm length", () => {
    expect(STORIES.length).toBeGreaterThanOrEqual(4);
    for (const s of STORIES) {
      expect(s.lines.length).toBeGreaterThanOrEqual(6); expect(s.lines.length).toBeLessThanOrEqual(10);
      for (const l of s.lines) { expect(/[ఀ-౿]/.test(l.te)).toBe(true); expect(l.en.length).toBeGreaterThan(5); expect(`${l.te}${l.en}`).not.toMatch(/\d|https?:/); }
    }
    expect(new Set(STORIES.map((s) => s.id)).size).toBe(STORIES.length);
  });
  test("speech text and lookup", () => { expect(speakText(STORIES[0]!, "te")).toContain("చీమ"); expect(storyOf("nope")).toBeNull(); });
  test("grandparents and parents halls open the stories page, which exists", () => {
    const tree = readFileSync(new URL("../routeTree.gen.ts", import.meta.url), "utf8");
    expect(tree.includes("'/life/stories'")).toBe(true);
    for (const id of ["grandparents", "parents"]) expect(HALLS.find((h) => h.id === id)!.tiles.some((t) => t.href === "/life/stories")).toBe(true);
  });
});
