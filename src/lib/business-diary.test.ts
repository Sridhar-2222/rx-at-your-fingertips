import { describe, expect, test } from "bun:test";
import { addDays, dueForReview, improvement, newEntry, numberIn, readDiary, upsert } from "./business-diary";
import { consultAiPrompt, PROBLEMS, toProblemIds } from "./chemist-quadrants";

describe("business diary", () => {
  test("new entry has a review date and no invented numbers", () => {
    const e = newEntry({ problemId: "expiry-loss", solution: "See near-expiry batches", lowerIsBetter: true, days: 7 }, new Date("2026-12-05T06:00:00Z"), "x");
    expect(e.startedOn).toBe("2026-12-05");
    expect(e.reviewOn).toBe("2026-12-12");
    expect(e.baseline).toBeNull();
    expect(improvement(e)).toBeNull();
    expect(dueForReview(e, "2026-12-11")).toBe(false);
    expect(dueForReview(e, "2026-12-12")).toBe(true);
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
  test("improvement is direction-aware", () => {
    expect(improvement({ baseline: 20000, result: 12000, lowerIsBetter: true })).toEqual({ diff: 8000, pct: 40, better: true });
    expect(improvement({ baseline: 40, result: 50, lowerIsBetter: false })!.pct).toBe(25);
    expect(improvement({ baseline: 40, result: 30, lowerIsBetter: false })!.better).toBe(false);
    expect(improvement({ baseline: 0, result: 3, lowerIsBetter: false })!.pct).toBeNull();
  });
  test("numbers: only clear numbers", () => {
    expect(numberIn("₹12,500")).toBe(12500);
    expect(numberIn("40")).toBe(40);
    expect(numberIn("about forty")).toBeNull();
  });
  test("stored diary is read safely", () => {
    expect(readDiary("not json")).toEqual([]);
    expect(readDiary('[{"id":"a","problemId":"p"},{"bad":1}]')).toHaveLength(1);
    const e = newEntry({ problemId: "p", solution: "s" }, new Date(), "a");
    expect(upsert(upsert([], e), { ...e, note: "x" })).toHaveLength(1);
  });
  test("free AI matcher: prompt lists every problem, answers keep only known ids", () => {
    const pr = consultAiPrompt('stock is "a mess"""');
    for (const x of PROBLEMS) expect(pr).toContain(x.id);
    expect(toProblemIds({ ids: ["cannot-find", "made-up", "cannot-find", 3, "expiry-loss", "dead-stock", "lost-sales"] })).toEqual(["cannot-find", "expiry-loss", "dead-stock"]);
    expect(toProblemIds({ ids: "x" })).toEqual([]);
    expect(toProblemIds(null)).toEqual([]);
  });
});
