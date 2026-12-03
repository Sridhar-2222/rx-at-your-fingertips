import { describe, expect, test } from "bun:test";
import { FUN_ACTIVITIES, JEEVANA } from "./sanatana-content";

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
});
