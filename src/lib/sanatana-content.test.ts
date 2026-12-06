import { describe, expect, test } from "bun:test";
import { DINACHARYA, FESTIVALS, FUN_ACTIVITIES, JEEVANA, KNOWLEDGE, PRACTICES } from "./sanatana-content";

describe("Sanatana content", () => {
  test("every teaching section has text for every item", () => {
    for (const s of [...JEEVANA, ...KNOWLEDGE, ...FESTIVALS, ...DINACHARYA]) {
      expect(s.items.length).toBeGreaterThan(0);
      for (const i of s.items) {
        expect(i.te.length).toBeGreaterThan(1);
        expect(i.note.length).toBeGreaterThan(1);
      }
    }
  });
  test("way of life has 100+ distinct fun activities", () => {
    expect(FUN_ACTIVITIES.length).toBeGreaterThanOrEqual(100);
    expect(new Set(FUN_ACTIVITIES).size).toBe(FUN_ACTIVITIES.length);
  });
  test("20 daily practices, each with steps and who it suits", () => {
    expect(PRACTICES.length).toBe(20);
    for (const x of PRACTICES) expect(x.how.length > 10 && x.who.length > 3).toBe(true);
  });
  test("festivals give a tithi rule, never a fixed calendar date", () => {
    for (const i of FESTIVALS[0]!.items) expect(/20\d\d/.test(i.note)).toBe(false);
  });
  test("27 nakshatras and 12 rashis are all listed once", () => {
    const pan = KNOWLEDGE.find((x) => x.title.startsWith("పంచాంగం"))!;
    const naks = pan.items.filter((i) => i.te.startsWith("27")).flatMap((i) => i.note.split(", "));
    expect(naks.length).toBe(27);
    expect(new Set(naks).size).toBe(27);
    expect(pan.items.find((i) => i.te === "12 రాశులు")!.note.split(", ").length).toBe(12);
  });
});
