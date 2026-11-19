import { describe, expect, it } from "vitest";
import { bpIn, problem, readBack, spokenNumber, sugarIn, toRow, unusual, type Draft } from "./readings";

const now = new Date().toISOString();
const sugar = (v: number | null, unit: "mg/dL" | "mmol/L" = "mg/dL"): Draft => ({ kind: "glucose", value: v, low: null, unit, context: "after_meal", at: now });
const bp = (h: number | null, l: number | null): Draft => ({ kind: "bp", value: h, low: l, unit: "mg/dL", context: "", at: now });

describe("understanding spoken and typed readings", () => {
  it("reads sugar said the way people say it", () => {
    expect(sugarIn("142")).toBe(142);
    expect(sugarIn("142 mg/dl")).toBe(142);
    expect(sugarIn("7.8 mmol")).toBe(7.8);
    expect(sugarIn("one forty two")).toBe(142);
    expect(sugarIn("one hundred forty two")).toBe(142);
    expect(sugarIn("నూట నలభై రెండు")).toBe(142);
    expect(sugarIn("two hundred")).toBe(200);
    expect(sugarIn("ninety eight")).toBe(98);
    expect(sugarIn("hello")).toBeNull();
  });
  it("reads BP in many forms", () => {
    expect(bpIn("140/90")).toEqual({ high: 140, low: 90 });
    expect(bpIn("140 by 90")).toEqual({ high: 140, low: 90 });
    expect(bpIn("140 over 90")).toEqual({ high: 140, low: 90 });
    expect(bpIn("one forty by ninety")).toEqual({ high: 140, low: 90 });
    expect(bpIn("నూట నలభై బై తొంభై")).toEqual({ high: 140, low: 90 });
    expect(bpIn("140")).toBeNull();
  });
  it("spoken numbers keep plain sums working", () => {
    expect(spokenNumber("five thousand")).toBe(5000);
    expect(spokenNumber("seventy")).toBe(70);
  });
});

describe("checks before saving (same as the database)", () => {
  it("accepts real readings, refuses impossible ones", () => {
    expect(problem(sugar(142))).toBeNull();
    expect(problem(sugar(7.8, "mmol/L"))).toBeNull();
    expect(problem(sugar(5000))).toBe("range");
    expect(problem(sugar(null))).toBe("missing");
    expect(problem(bp(138, 88))).toBeNull();
    expect(problem(bp(80, 120))).toBe("order");
    expect(problem(bp(140, null))).toBe("missing");
    expect(problem({ ...sugar(120), at: new Date(Date.now() - 3 * 86_400_000).toISOString() })).toBe("time");
  });
  it("only clearly dangerous numbers are flagged (no personal targets)", () => {
    expect(unusual(sugar(142))).toBe(false);
    expect(unusual(sugar(250))).toBe(false);
    expect(unusual(sugar(45))).toBe(true);
    expect(unusual(sugar(450))).toBe(true);
    expect(unusual(sugar(2.5, "mmol/L"))).toBe(true);
    expect(unusual(bp(150, 95))).toBe(false);
    expect(unusual(bp(190, 100))).toBe(true);
  });
  it("reads back before saving and builds the meter_entry row", () => {
    expect(readBack(sugar(142), "en")).toMatch(/^Sugar 142 mg\/dL, After a meal, .*Save\?$/);
    expect(readBack(bp(140, 90), "te")).toMatch(/^బీపీ 140 బై 90, .*సేవ్ చేయాలా\?$/);
    expect(toRow(sugar(142), "u1")).toMatchObject({ metric: "glucose", source: "meter_entry", channel: "typed", review_status: "confirmed", original_value: 142, meal_context: "after_meal" });
    expect(toRow(bp(140, 90), "u1")).toMatchObject({ metric: "bp", value: 140, value_secondary: 90, unit: "mmHg" });
    expect(toRow(bp(140, 90), "u1")).not.toHaveProperty("meal_context");
  });
});
