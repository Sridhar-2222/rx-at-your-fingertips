import { describe, expect, test } from "bun:test";
import { dayLength, elongation, istClock, istDate, moonNow, nearestTown, sunTimes } from "./sky";

const mins = (a: Date, b: Date) => Math.abs(a.getTime() - b.getTime()) / 60000;

describe("sky (astronomy only)", () => {
  test("Hyderabad sunrise and sunset on 21 Jun 2024 within 4 minutes (5:42 / 18:52 IST)", () => {
    const s = sunTimes(new Date("2024-06-21T06:30:00Z"), 17.385, 78.4867)!;
    expect(mins(s.rise, new Date("2024-06-21T00:12:00Z"))).toBeLessThan(4);
    expect(mins(s.set, new Date("2024-06-21T13:22:00Z"))).toBeLessThan(4);
  });
  test("Hyderabad on 21 Dec 2024 within 4 minutes (6:45 / 17:44 IST)", () => {
    const s = sunTimes(new Date("2024-12-21T06:30:00Z"), 17.385, 78.4867)!;
    expect(mins(s.rise, new Date("2024-12-21T01:15:00Z"))).toBeLessThan(4);
    expect(mins(s.set, new Date("2024-12-21T12:14:00Z"))).toBeLessThan(4);
  });
  test("full and new moon of January 2024 within 3 hours", () => {
    const m = moonNow(new Date("2024-01-05T00:00:00Z"));
    expect(mins(m.newAt, new Date("2024-01-11T11:57:00Z"))).toBeLessThan(180);
    expect(mins(m.fullAt, new Date("2024-01-25T17:54:00Z"))).toBeLessThan(180);
  });
  test("phase: just after new moon is waxing and nearly dark; full moon nearly all lit", () => {
    const a = moonNow(new Date("2024-01-12T12:00:00Z"));
    expect(a.waxing).toBe(true);
    expect(a.lit).toBeLessThan(5);
    expect(moonNow(new Date("2024-01-25T18:00:00Z")).lit).toBeGreaterThan(98);
    const e = elongation(new Date("2024-01-25T17:54:00Z"));
    expect(Math.abs(e - 180)).toBeLessThan(2);
  });
  test("India time and date words", () => {
    expect(istClock(new Date("2024-06-21T00:12:00Z"))).toBe("5:42 ఉ.");
    expect(istClock(new Date("2024-06-21T13:22:00Z"))).toBe("6:52 సా.");
    expect(istDate(new Date("2024-12-15T20:00:00Z"))).toBe("16 డిసెంబరు, సోమవారం");
    expect(dayLength(new Date(0), new Date(41040000))).toBe("11 గం. 24 ని.");
  });
  test("nearest town label", () => {
    expect(nearestTown(18.45, 79.1).id).toBe("karimnagar");
    expect(nearestTown(13.7, 79.4).id).toBe("tirupati");
  });
});
