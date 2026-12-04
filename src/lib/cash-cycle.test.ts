import { describe, expect, test } from "bun:test";
import { cashCycle, cashCycleText } from "./cash-cycle";

describe("cashCycle", () => {
  test("stock that sells faster than the credit period is ok", () => {
    // 30,000 of sales in 30 days = 1,000/day; stock 20,000 = 20 days; credit 30 → gap -10
    const c = cashCycle({ stockValue: 20000, salesValue: 30000, days: 30, creditDays: 30 });
    expect(c).toEqual({ stockDays: 20, creditDays: 30, gapDays: -10, level: "ok" });
  });

  test("a small gap is watch", () => {
    // stock 35,000 → 35 days; credit 30 → gap 5
    const c = cashCycle({ stockValue: 35000, salesValue: 30000, days: 30, creditDays: 30 });
    expect(c?.level).toBe("watch");
    expect(c?.gapDays).toBe(5);
  });

  test("stock still unsold well after the bill is due is risk", () => {
    // stock 60,000 → 60 days; credit 30 → gap 30
    const c = cashCycle({ stockValue: 60000, salesValue: 30000, days: 30, creditDays: 30 });
    expect(c?.level).toBe("risk");
    expect(c?.gapDays).toBe(30);
  });

  test("no sales means no measure (null), not a fake number", () => {
    expect(cashCycle({ stockValue: 10000, salesValue: 0, days: 30, creditDays: 30 })).toBeNull();
    expect(cashCycle({ stockValue: 10000, salesValue: 5000, days: 0, creditDays: 30 })).toBeNull();
    expect(cashCycle({ stockValue: -1, salesValue: 5000, days: 30, creditDays: 30 })).toBeNull();
  });

  test("a stock of zero is ok", () => {
    expect(cashCycle({ stockValue: 0, salesValue: 30000, days: 30, creditDays: 30 })?.level).toBe("ok");
  });
});

describe("cashCycleText", () => {
  test("plain Telugu and English lines, and no medical wording", () => {
    const ok = cashCycle({ stockValue: 20000, salesValue: 30000, days: 30, creditDays: 30 })!;
    const risk = cashCycle({ stockValue: 60000, salesValue: 30000, days: 30, creditDays: 30 })!;
    expect(cashCycleText(ok, "en")).toContain("about 20 days");
    expect(cashCycleText(risk, "en")).toContain("only 30");
    expect(cashCycleText(risk, "te")).toContain("60 రోజులు");
    for (const t of [cashCycleText(ok, "en"), cashCycleText(risk, "en"), cashCycleText(risk, "te")]) {
      expect(t).not.toMatch(/dose|symptom|mg|prescri/i);
    }
  });
});
