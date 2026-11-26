import { describe, expect, test } from "bun:test";
import { daysBetween, istDate, spokenSummary, totalBills, type Bill } from "./bill-totals";

const bill = (o: Partial<Bill>): Bill => ({ bill_no: null, bill_date: "2026-11-20", items: [], total: null, ...o });

describe("istDate", () => {
  test("photo time is read in India time", () => {
    expect(istDate("2026-11-20T20:00:00Z")).toBe("2026-11-21"); // 01:30 IST next day
    expect(istDate("2026-11-20T10:00:00+05:30")).toBe("2026-11-20");
    expect(istDate(null)).toBeNull();
    expect(istDate("not a date")).toBeNull();
  });
});

describe("daysBetween", () => {
  test("inclusive range", () => {
    expect(daysBetween("2026-11-01", "2026-11-03")).toEqual(["2026-11-01", "2026-11-02", "2026-11-03"]);
  });
});

describe("totalBills", () => {
  test("sums bills in range, in rupees, with exact paise", () => {
    const r = totalBills([
      bill({ bill_no: "1", total: 100.1 }),
      bill({ bill_no: "2", total: 200.2 }),
      bill({ bill_no: "3", bill_date: "2026-11-21", total: 50 }),
    ], "2026-11-01", "2026-11-30");
    expect(r.total).toBe(350.3);
    expect(r.count).toBe(3);
    expect(r.byDay).toEqual({ "2026-11-20": 300.3, "2026-11-21": 50 });
  });

  test("days with no bills are listed", () => {
    const r = totalBills([bill({ bill_no: "1", total: 10 })], "2026-11-19", "2026-11-21");
    expect(r.daysWithNoBills).toEqual(["2026-11-19", "2026-11-21"]);
  });

  test("the same bill photographed twice is counted once and listed", () => {
    const r = totalBills([bill({ bill_no: "7", total: 500 }), bill({ bill_no: "7", total: 500 })], "2026-11-01", "2026-11-30");
    expect(r.total).toBe(500);
    expect(r.count).toBe(1);
    expect(r.duplicates).toBe(1);
    expect(r.needsCheck.map((f) => f.reason)).toEqual(["duplicate"]);
  });

  test("bills with no bill number are not merged, even if they look alike", () => {
    const r = totalBills([bill({ total: 500 }), bill({ total: 500 })], "2026-11-01", "2026-11-30");
    expect(r.count).toBe(2);
    expect(r.total).toBe(1000);
  });

  test("items that do not add up to the written total are counted but flagged", () => {
    const r = totalBills([bill({ bill_no: "9", total: 300, items: [{ name: "a", qty: 1, amount: 100 }, { name: "b", qty: 1, amount: 150 }] })], "2026-11-01", "2026-11-30");
    expect(r.total).toBe(300);
    expect(r.needsCheck).toEqual([{ index: 0, bill_no: "9", date: "2026-11-20", reason: "items_mismatch", amount: 300 }]);
    expect(r.amountUnderCheck).toBe(300);
  });

  test("items within one rupee of the total are not flagged", () => {
    const r = totalBills([bill({ bill_no: "9", total: 250, items: [{ name: "a", qty: 1, amount: 100.5 }, { name: "b", qty: 1, amount: 149 }] })], "2026-11-01", "2026-11-30");
    expect(r.needsCheck).toEqual([]);
  });

  test("a bill with no written total uses the sum of its items", () => {
    const r = totalBills([bill({ bill_no: "4", total: null, items: [{ name: "a", qty: 1, amount: 40 }, { name: "b", qty: 2, amount: 60 }] })], "2026-11-01", "2026-11-30");
    expect(r.total).toBe(100);
  });

  test("a bill with no total and no item amounts is not counted and is listed", () => {
    const r = totalBills([bill({ bill_no: "5" })], "2026-11-01", "2026-11-30");
    expect(r.count).toBe(0);
    expect(r.total).toBe(0);
    expect(r.needsCheck.map((f) => f.reason)).toEqual(["no_total"]);
  });

  test("an unsure bill stays in the total and is listed", () => {
    const r = totalBills([bill({ bill_no: "6", total: 80, unsure: true })], "2026-11-01", "2026-11-30");
    expect(r.total).toBe(80);
    expect(r.needsCheck.map((f) => f.reason)).toEqual(["unsure"]);
  });

  test("a bill without a date uses the photo date and is listed", () => {
    const r = totalBills([bill({ bill_date: null, photo_taken: "2026-11-05T10:00:00+05:30", total: 70 })], "2026-11-01", "2026-11-30");
    expect(r.byDay).toEqual({ "2026-11-05": 70 });
    expect(r.needsCheck.map((f) => f.reason)).toEqual(["no_date"]);
  });

  test("a bill with no date and no photo time is not counted and is listed", () => {
    const r = totalBills([bill({ bill_date: null, total: 70 })], "2026-11-01", "2026-11-30");
    expect(r.count).toBe(0);
    expect(r.needsCheck.map((f) => f.reason)).toEqual(["no_date"]);
  });

  test("bills outside the range are not counted", () => {
    const r = totalBills([bill({ bill_no: "1", bill_date: "2025-10-31", total: 999 }), bill({ bill_no: "2", total: 1 })], "2026-11-01", "2026-11-30");
    expect(r.total).toBe(1);
    expect(r.outsideRange).toBe(1);
  });

  test("30-day command example", () => {
    const bills: Bill[] = [];
    for (let d = 1; d <= 30; d++) {
      if (d % 7 === 0) continue; // no bills on those days
      bills.push(bill({ bill_no: `B${d}`, bill_date: `2026-11-${String(d).padStart(2, "0")}`, total: d * 10 }));
    }
    const r = totalBills(bills, "2026-11-01", "2026-11-30");
    expect(r.count).toBe(bills.length);
    expect(r.daysWithNoBills).toEqual(["2026-11-07", "2026-11-14", "2026-11-21", "2026-11-28"]);
    expect(r.total).toBe(bills.reduce((s, b) => s + (b.total ?? 0), 0));
  });
});

describe("spokenSummary", () => {
  test("Telugu and English summaries mention total, count and checks", () => {
    const r = totalBills([bill({ bill_no: "1", total: 1000 }), bill({ bill_no: "2", total: 1000, unsure: true })], "2026-11-19", "2026-11-21");
    const te = spokenSummary(r, "te");
    const en = spokenSummary(r, "en");
    expect(en).toContain("total Rs 2,000");
    expect(en).toContain("2 bills");
    expect(en).toContain("1 need a check");
    expect(en).toContain("2 days have no bills");
    expect(te).toContain("₹2,000");
    expect(te).toContain("2 బిల్లులు");
  });
});

describe("sales and purchases", () => {
  test("totals are kept apart by kind, and photos that are not bills are skipped and counted", () => {
    const r = totalBills([
      bill({ bill_no: "S1", kind: "sale", total: 100 }),
      bill({ bill_no: "P1", kind: "purchase", supplier: undefined, total: 900 } as Partial<Bill>),
      bill({ bill_no: "X1", kind: "not_a_bill", total: 5000 }),
    ], "2026-11-01", "2026-11-30");
    expect(r.byKind).toEqual({ sale: 100, purchase: 900 });
    expect(r.total).toBe(1000);
    expect(r.count).toBe(2);
    expect(r.notBills).toBe(1);
  });
  test("older readings with no kind still count as sales", () => {
    const r = totalBills([bill({ bill_no: "1", total: 40 })], "2026-11-01", "2026-11-30");
    expect(r.byKind.sale).toBe(40);
  });
});

