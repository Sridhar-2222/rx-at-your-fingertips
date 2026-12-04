import { describe, expect, test } from "bun:test";
import { lineId, matchItem, specialLines } from "./special-from-bills";
import type { Bill } from "./bill-totals";
const watch = [{ id: "w1", product_name: "Alprazolam 0.5", active: true }, { id: "w2", product_name: "Tramadol", active: false }];
const bill = (items: Bill["items"], kind: Bill["kind"] = "purchase"): Bill => ({ kind, bill_no: "P1", bill_date: "2026-11-20", items, total: 100 });
describe("special lines from bills", () => {
  test("matches watch names loosely, skips inactive and short names", () => {
    expect(matchItem("ALPRAZOLAM 0.5mg tab", watch)?.id).toBe("w1");
    expect(matchItem("Tramadol 50", watch)).toBeNull();
    expect(matchItem("ab", watch)).toBeNull();
  });
  test("only purchase bills, quantities added per bill and drug", () => {
    const l = specialLines([bill([{ name: "Alprazolam 0.5 mg", qty: 10, amount: 1 }, { name: "Alprazolam 0.5", qty: 5, amount: 1 }, { name: "Paracetamol", qty: 9, amount: 1 }]), bill([{ name: "Alprazolam", qty: 3, amount: 1 }], "sale")], watch);
    expect(l.length).toBe(1);
    expect(l[0]!.qty).toBe(15);
  });
  test("bill without any date is skipped", () => {
    expect(specialLines([{ ...bill([{ name: "Alprazolam", qty: 1, amount: 1 }]), bill_date: null }], watch)).toEqual([]);
  });
  test("same line gives the same id", async () => {
    const [l] = specialLines([bill([{ name: "Alprazolam", qty: 2, amount: 1 }])], watch);
    expect(await lineId("b", l!)).toBe(await lineId("b", l!));
    expect(await lineId("b", l!)).toMatch(/^[0-9a-f-]{36}$/);
  });
});
