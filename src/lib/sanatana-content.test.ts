import { describe, expect, test } from "bun:test";
import { FUN_ACTIVITIES, JEEVANA, PRACTICES } from "./sanatana-content";

describe("Sanatana content", () => {
  test("every teaching section has text for every item", () => {
    for (const s of JEEVANA) {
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
});
