import { describe, expect, test } from "bun:test";
import { pj, pjErr, textProblem, timeOk, timeText } from "./temple-pujari";

describe("temple pujari helpers", () => {
  test("words 24-hour times", () => {
    expect(timeText("05:30")).toBe("5:30 AM");
    expect(timeText("00:05")).toBe("12:05 AM");
    expect(timeText("12:00")).toBe("12:00 PM");
    expect(timeText("18:30")).toBe("6:30 PM");
  });
  test("accepts only HH:MM times", () => {
    expect(timeOk("05:30")).toBe(true);
    expect(timeOk("24:00")).toBe(false);
    expect(timeOk("5:30")).toBe(false);
    expect(timeOk("")).toBe(false);
  });
  test("refuses links and phone numbers", () => {
    expect(textProblem("visit www.example.com")).toBe(true);
    expect(textProblem("call 98765 43210")).toBe(true);
    expect(textProblem("Special pooja at 8 PM")).toBe(false);
  });
  test("maps database refusals to words", () => {
    expect(pjErr(new Error("too_often"))).toBe(pj.tooOften);
    expect(pjErr(new Error("not_pujari"))).toBe(pj.notPujari);
    expect(pjErr(new Error("bad_seva"))).toBe(pj.badSeva);
    expect(pjErr(new Error("whatever"))).toBe(pj.bad);
  });
  test("has Telugu for every word and never says app", () => {
    for (const v of Object.values(pj)) {
      expect(v.te.length).toBeGreaterThan(1);
      expect(/\bapp\b/i.test(v.en + v.te)).toBe(false);
    }
  });
});
