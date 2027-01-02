import { describe, expect, test } from "bun:test";
import {
  endOf,
  indexAt,
  istDay,
  lahiri,
  nameOf,
  panchangamOf,
  shiftDay,
  type Limb,
} from "./panchangam";

// End times read from the Rashtriya Panchang, PAC Kolkata, Pausha 1948 (hours-minutes IST; 25-10 is 1:10 the next morning).
// Tithi, nakshatra, yoga, karana. https://packolkata.imd.gov.in/panchang/index.php/bn/pausha
const PAC: [string, string, string, string, string][] = [
  ["2026-12-24", "6-58 27-08", "25-47", "12-51", "6-58 17-02 27-08"],
  ["2026-12-25", "23-27", "22-50", "8-29 28-17", "13-15 23-27"],
  ["2027-01-01", "13-11", "17-30", "11-44", "13-11 25-43"],
  ["2027-01-02", "14-25", "19-20", "11-29", "14-25 27-13"],
  ["2027-01-03", "16-09", "21-37", "11-37", "16-09 29-10"],
  ["2027-01-04", "18-16", "24-15", "12-04", "18-16"],
  ["2027-01-05", "20-40", "27-07", "12-43", "7-26 20-40"],
  ["2027-01-06", "23-15", "30-08", "13-32", "9-56 23-15"],
  ["2027-01-07", "25-54", "", "14-26", "12-34 25-54"],
  ["2027-01-08", "28-34", "9-13", "15-22", "15-15 28-34"],
  ["2027-01-09", "", "12-16", "16-16", "17-52"],
  ["2027-01-10", "7-08", "15-12", "17-03", "7-08 20-20"],
];
const LIMBS: Limb[] = ["tithi", "nakshatra", "yoga", "karana"];
const at = (day: string, clock: string) => {
  const [h, m] = clock.split("-").map(Number);
  return Date.parse(`${day}T00:00:00+05:30`) + (h! * 60 + m!) * 60000;
};

describe("panchangam", () => {
  test("every printed end time is matched within one minute", () => {
    let n = 0;
    for (const [day, ...cols] of PAC)
      cols.forEach((c, i) => {
        for (const clock of c.split(" ").filter(Boolean)) {
          const t = at(day, clock);
          expect(Math.abs(endOf(LIMBS[i]!, new Date(t - 1800000)).getTime() - t)).toBeLessThan(
            60000,
          );
          n++;
        }
      });
    expect(n).toBeGreaterThan(50);
  });
  test("2 Jan 2027 at Karimnagar: names, order and sunrise", () => {
    const p = panchangamOf("2027-01-02", 18.4386, 79.1288)!;
    expect(p.tithi.map((x) => x.name)).toEqual(["కృష్ణ దశమి", "కృష్ణ ఏకాదశి"]);
    expect(p.nakshatra.map((x) => x.name)).toEqual(["స్వాతి", "విశాఖ"]);
    expect(p.yoga.map((x) => x.name)).toEqual(["సుకర్మ", "ధృతి"]);
    expect(p.karana.map((x) => x.name)).toEqual(["విష్టి", "బవ", "బాలవ"]);
    expect(Math.abs(p.rise.getTime() - at("2027-01-02", "6-46"))).toBeLessThan(60000);
    expect(Math.abs(p.set.getTime() - at("2027-01-02", "17-49"))).toBeLessThan(60000);
  });
  test("a tithi that starts and ends within one day is not lost", () => {
    const p = panchangamOf("2026-12-24", 23 + 11 / 60, 82.5)!;
    expect(p.tithi.map((x) => x.name)).toEqual(["పౌర్ణమి", "కృష్ణ పాడ్యమి", "కృష్ణ ద్వితీయ"]);
  });
  test("two years of days: sunrise on its own date, parts in order and covering the day", () => {
    for (let d = "2026-01-01", i = 0; i < 730; i += 5, d = shiftDay(d, 5)) {
      const p = panchangamOf(d, 13.6288, 79.4192)!;
      expect(istDay(p.rise)).toBe(d);
      expect(istDay(p.set)).toBe(d);
      for (const l of LIMBS) {
        const ends = p[l].map((x) => x.end.getTime());
        expect(ends).toEqual([...ends].sort((a, b) => a - b));
        expect(ends.at(-1)!).toBeGreaterThanOrEqual(p.nextRise.getTime());
        expect(p[l].length).toBeLessThanOrEqual(l === "karana" ? 4 : 3);
      }
    }
  });
  test("names exist for every position; full and new moon fall where they should", () => {
    for (const [l, n] of [
      ["tithi", 30],
      ["nakshatra", 27],
      ["yoga", 27],
      ["karana", 60],
    ] as const)
      for (let i = 0; i < n; i++) expect(nameOf(l, i)).not.toMatch(/undefined/);
    expect(indexAt.tithi(new Date("2024-01-25T17:50:00Z"))).toBe(14);
    expect(indexAt.tithi(new Date("2024-01-11T11:50:00Z"))).toBe(29);
  });
  test("ayanamsa near the printed 24°14′12″ of 22 Dec 2026; an unusable date gives nothing", () => {
    expect(
      Math.abs(lahiri(new Date("2026-12-21T18:30:00Z")) - (24 + 14 / 60 + 12 / 3600)) * 3600,
    ).toBeLessThan(10);
    expect(panchangamOf("", 18, 79)).toBeNull();
    expect(panchangamOf("2027-13-40", 18, 79)).toBeNull();
  });
});
