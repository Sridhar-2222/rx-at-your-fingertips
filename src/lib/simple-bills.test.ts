import { describe, expect, test } from "bun:test";
import { countsAsRead, keptTotals, mergeBills } from "./simple-bills";
import type { Bill } from "./bill-totals";

const bill = (o: Partial<Bill>): Bill => ({ kind: "sale", bill_no: null, bill_date: "2026-10-31", photo_taken: "2026-10-31T05:00:00Z", items: [], total: 100, unsure: false, ...o });

describe("simple bills", () => {
  test("same numbered bill is kept once; unnumbered bills all stay", () => {
    const a = bill({ bill_no: "7", total: 130 });
    expect(mergeBills([a], [bill({ bill_no: "7", total: 130 }), bill({}), bill({})]).length).toBe(3);
  });
  test("counts only bills with a total and the right kind", () => {
    expect(countsAsRead(bill({}), "sale")).toBe(true);
    expect(countsAsRead(bill({ total: null }), "sale")).toBe(false);
    expect(countsAsRead(bill({ kind: "not_a_bill" }), "sale")).toBe(false);
    expect(countsAsRead(bill({ kind: "purchase" }), "sale")).toBe(false);
    expect(countsAsRead(null, "sale")).toBe(false);
  });
  test("total covers every kept date", () => {
    expect(keptTotals([])).toBeNull();
    const r = keptTotals([bill({ total: 100 }), bill({ bill_date: "2026-11-02", total: 50 })]);
    expect(r?.count).toBe(2);
    expect(r?.total).toBe(150);
  });
});
