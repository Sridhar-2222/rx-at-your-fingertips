import { describe, expect, test } from "bun:test";
import { CHINTANA_DAYS, DAYS, dayNow, readProgress, toggleDone } from "./chintana";

describe("నిత్య చింతన", () => {
  test("has one entry per day with all fields", () => {
    expect(DAYS.length).toBe(CHINTANA_DAYS);
    for (const d of DAYS) expect(d.title && d.thought && d.practice).toBeTruthy();
  });
  test("counts days in India time and finishes after day 15", () => {
    const s = "2026-12-01T20:00:00Z"; // 2 Dec IST
    expect(dayNow(s, Date.parse("2026-12-02T10:00:00Z"))).toBe(1);
    expect(dayNow(s, Date.parse("2026-12-03T10:00:00Z"))).toBe(2);
    expect(dayNow(s, Date.parse("2026-12-16T10:00:00Z"))).toBe(15);
    expect(dayNow(s, Date.parse("2026-12-17T10:00:00Z"))).toBe(16);
    expect(dayNow("bad")).toBe(1);
  });
  test("progress parsing is safe and toggle works", () => {
    expect(readProgress(null)).toBeNull();
    expect(readProgress("{bad")).toBeNull();
    const p = readProgress('{"start":"2026-12-01T00:00:00Z","done":[2,2,99,"x"]}')!;
    expect(p.done).toEqual([2]);
    expect(toggleDone(p, 3).done).toEqual([2, 3]);
    expect(toggleDone(p, 2).done).toEqual([]);
  });
});
