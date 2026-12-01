import { describe, expect, test } from "bun:test";
import { dailyAlarmIcs, localDayNumber, parseTime, photoIndexFor, readPref, weekdayDeity, youtubeLink, DEFAULT_PREF } from "./nitya-bhakti";

describe("youtubeLink", () => {
  test("accepts normal, short, live and shorts https links", () => {
    for (const u of ["https://www.youtube.com/watch?v=dQw4w9WgXcQ", "https://youtu.be/dQw4w9WgXcQ", "https://m.youtube.com/watch?v=dQw4w9WgXcQ&t=5", "https://www.youtube.com/live/dQw4w9WgXcQ", "https://youtube.com/shorts/dQw4w9WgXcQ"])
      expect(youtubeLink(u)).toBe("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  });
  test("refuses anything else", () => {
    for (const u of ["http://youtu.be/dQw4w9WgXcQ", "https://evil.com/watch?v=dQw4w9WgXcQ", "javascript:alert(1)", "https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ", "https://youtu.be/short", "", "not a url"])
      expect(youtubeLink(u)).toBeNull();
  });
});
describe("daily photo rotation", () => {
  test("changes every local day, wraps, and is 0 without photos", () => {
    const a = new Date(2026, 11, 1, 5, 0), b = new Date(2026, 11, 2, 23, 59), c = new Date(2026, 11, 1, 23, 59);
    expect(localDayNumber(b) - localDayNumber(a)).toBe(1);
    expect(photoIndexFor(a, 3)).toBe(photoIndexFor(c, 3));
    expect(photoIndexFor(b, 3)).toBe((photoIndexFor(a, 3) + 1) % 3);
    expect(photoIndexFor(a, 0)).toBe(0);
    expect(photoIndexFor(a, 1)).toBe(0);
    const seen = new Set<number>();
    for (let i = 0; i < 7; i++) seen.add(photoIndexFor(new Date(2026, 11, 1 + i), 7));
    expect(seen.size).toBe(7);
  });
  test("weekday deity", () => {
    expect(weekdayDeity(new Date(2026, 11, 1))[1]).toBe("Hanuman"); // Tuesday
    expect(weekdayDeity(new Date(2026, 11, 7))[1]).toBe("Shiva"); // Monday
  });
});
describe("alarm file", () => {
  test("parseTime", () => { expect(parseTime("05:00")).toEqual([5, 0]); expect(parseTime("24:00")).toBeNull(); expect(parseTime("5:00")).toBeNull(); });
  test("daily repeating event with an alarm at 05:00", () => {
    const s = dailyAlarmIcs("05:00", "వేంకటేశ్వర; స్వామి", new Date(2026, 11, 1, 20, 0))!;
    expect(s).toContain("DTSTART:20261201T050000");
    expect(s).toContain("RRULE:FREQ=DAILY");
    expect(s).toContain("TRIGGER:PT0S");
    expect(s).toContain("\;");
    expect(s.endsWith("\r\n")).toBe(true);
    expect(dailyAlarmIcs("bad", "x")).toBeNull();
  });
});
describe("readPref", () => {
  test("defaults, bad json, partial and oversize", () => {
    expect(readPref(null)).toEqual(DEFAULT_PREF);
    expect(readPref("{bad")).toEqual(DEFAULT_PREF);
    expect(readPref(JSON.stringify({ time: "06:30", notes: "జై" })).time).toBe("06:30");
    expect(readPref(JSON.stringify({ time: "99:99" })).time).toBe("05:00");
    expect(readPref(JSON.stringify({ notes: "x".repeat(9000) })).notes.length).toBe(5000);
  });
});
