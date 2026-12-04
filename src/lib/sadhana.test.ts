import { describe, expect, test } from "bun:test";
import {
  clock,
  finish,
  fresh,
  istDay,
  readState,
  resetCount,
  secondsLeft,
  setMala,
  summary,
  tap,
} from "./sadhana";

const T = Date.UTC(2026, 11, 4, 6, 0); // 4 Dec 2026, 11:30 IST
const DAY = 86_400_000;

describe("japa", () => {
  test("108 taps make one mala and start again", () => {
    let s = fresh(T);
    for (let i = 0; i < 107; i++) s = tap(s, T);
    expect([s.count, s.malas]).toEqual([107, 0]);
    s = tap(s, T);
    expect([s.count, s.malas]).toEqual([0, 1]);
    expect(s.log).toEqual([{ day: istDay(T), kind: "japa", n: 1 }]);
  });
  test("a smaller mala and reset", () => {
    let s = setMala(fresh(T), 27);
    for (let i = 0; i < 30; i++) s = tap(s, T);
    expect([s.count, s.malas]).toEqual([3, 1]);
    expect(resetCount(s).count).toBe(0);
  });
  test("the count starts again on a new India day, the log stays", () => {
    let s = fresh(T);
    for (let i = 0; i < 110; i++) s = tap(s, T);
    s = tap(s, T + DAY);
    expect([s.count, s.malas, s.log.length]).toEqual([1, 0, 1]);
  });
  test("midnight IST, not UTC, changes the day", () => {
    expect(istDay(Date.UTC(2026, 11, 4, 18, 29))).toBe(istDay(T));
    expect(istDay(Date.UTC(2026, 11, 4, 18, 31))).toBe(istDay(T) + 1);
  });
});

describe("timers", () => {
  test("seconds left and the clock face", () => {
    expect(secondsLeft(T, 5, T)).toBe(300);
    expect(secondsLeft(T, 5, T + 61_500)).toBe(239);
    expect(secondsLeft(T, 5, T + 10 * 60_000)).toBe(0);
    expect(clock(239)).toBe("03:59");
    expect(clock(3600)).toBe("60:00");
  });
  test("summary: today's totals and a streak that survives until tomorrow night", () => {
    let s = fresh(T - 2 * DAY);
    s = finish(s, "mauna", 15, T - 2 * DAY);
    s = finish(s, "dhyana", 10, T - DAY);
    expect(summary(s, T)).toEqual({ todayMalas: 0, todayMinutes: 0, streak: 2 });
    s = finish(s, "dhyana", 5, T);
    for (let i = 0; i < 108; i++) s = tap(s, T);
    expect(summary(s, T)).toEqual({ todayMalas: 1, todayMinutes: 5, streak: 3 });
    expect(summary(s, T + 3 * DAY).streak).toBe(0);
  });
});

describe("saved state", () => {
  test("round trip", () => {
    let s = { ...fresh(T), nama: "ఓం" };
    for (let i = 0; i < 5; i++) s = tap(s, T);
    expect(readState(JSON.stringify(s), T)).toEqual(s);
  });
  test("damaged or hostile values fall back safely", () => {
    expect(readState("{", T)).toEqual(fresh(T));
    expect(readState(null, T)).toEqual(fresh(T));
    const r = readState(
      JSON.stringify({
        nama: "x".repeat(500),
        mala: 7,
        count: 9999,
        malas: -2,
        day: istDay(T),
        log: [{ day: 1, kind: "japa", n: 1 }, { day: istDay(T), kind: "x", n: 1 }, null],
      }),
      T,
    );
    expect([r.nama.length, r.mala, r.count, r.malas, r.log.length]).toEqual([60, 108, 0, 0, 0]);
  });
  test("yesterday's unfinished count is not carried into today", () => {
    const y = { ...fresh(T - DAY), count: 40, malas: 2 };
    const r = readState(JSON.stringify(y), T);
    expect([r.count, r.malas, r.day]).toEqual([0, 0, istDay(T)]);
  });
});
