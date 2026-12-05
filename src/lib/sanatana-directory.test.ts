import { describe, expect, test } from "bun:test";
import { DIRECTORY, JYOTIRLINGAS, SHAKTI_PEETHS, tagsOf } from "./sanatana-directory";
import { KSHETRAS } from "./sanatana-kshetras";

describe("sanatana directory phase 1", () => {
  test("counts", () => {
    expect(JYOTIRLINGAS.length).toBe(12);
    expect(SHAKTI_PEETHS.length).toBe(18);
    expect(DIRECTORY.length).toBe(30);
  });
  test("unique ids, numbers 1..n", () => {
    expect(new Set(DIRECTORY.map((d) => d.id)).size).toBe(30);
    expect(JYOTIRLINGAS.map((d) => d.no)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(SHAKTI_PEETHS.map((d) => d.no).join()).toBe(
      Array.from({ length: 18 }, (_, i) => i + 1).join(),
    );
  });
  test("every record has a source link and date", () => {
    for (const d of DIRECTORY) {
      expect(d.source.startsWith("https://")).toBe(true);
      expect(d.checked).toMatch(/^\d{4}-\d\d-\d\d$/);
    }
  });
  test("links point at real kshetras, one tag each, no duplicates", () => {
    const ids = new Set(KSHETRAS.map((k) => k.id));
    const linked = DIRECTORY.filter((d) => d.kshetraId);
    for (const d of linked) expect(ids.has(d.kshetraId as string)).toBe(true);
    expect(new Set(linked.map((d) => d.kshetraId)).size).toBe(linked.length);
    expect(tagsOf("kashi")[0].name).toContain("కాశీ");
  });
});
