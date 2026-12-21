import { describe, expect, test } from "bun:test";
import { accountsFor, answerStock, billsFrom, filterStock, orderText, type StockLine } from "./pack-screens";

const s = (o: Partial<StockLine>): StockLine => ({ id: "x", product_name: "Dolo 650", pack: "15", batch: "B1", expiry_date: "2027-05-31", mrp: 30, quantity: 10, review_status: "verified", ...o });

describe("pack screens", () => {
  const rows = [s({ id: "1" }), s({ id: "2", batch: "B2", quantity: 3, review_status: "needs_review" }), s({ id: "3", product_name: "Pan 40", quantity: 50 })];
  test("filters", () => {
    expect(filterStock(rows, "review").map((r) => r.id)).toEqual(["2"]);
    expect(filterStock(rows, "low").map((r) => r.id)).toEqual(["2"]);
    expect(filterStock(rows, "all", "pan").map((r) => r.id)).toEqual(["3"]);
  });
  test("ask how many", () => {
    expect(answerStock(rows, "How many Dolo?")?.total).toBe(13);
    expect(answerStock(rows, "dolo 650 ఎన్ని")?.lines.length).toBe(2);
    expect(answerStock(rows, "how many crocin")?.total).toBe(0);
    expect(answerStock(rows, "how many")).toBeNull();
  });
  test("order text lists only open items", () => {
    const t = orderText([
      { id: "a", product_name: "Dolo 650", qty: 2, note: null, status: "open", updated_at: "" },
      { id: "b", product_name: "Pan 40", qty: 1, note: null, status: "ordered", updated_at: "" },
    ], "Mega Pharmacy", "2026-12-21");
    expect(t).toBe("Order · Mega Pharmacy · 2026-12-21\n1. Dolo 650 × 2");
    expect(orderText([], "x", "y")).toBe("");
  });
  test("bills with totals and duplicates", () => {
    const b = billsFrom([
      { id: "1", status: "recorded", recorded_at: "2026-12-20T05:00:00Z", created_at: "2026-12-20T04:00:00Z", details: { supplier: "Sai Agencies", invoice: "INV-0042", date: "2026-12-20", lines: [{ product_name: "Dolo", quantity: "10", rate: "21.5" }, { product_name: "", quantity: "1", rate: "" }] } },
      { id: "2", status: "draft", recorded_at: null, created_at: "2026-12-21T04:00:00Z", details: { supplier: "sai agencies", invoice: "42", lines: [] } },
      { id: "3", status: "draft", recorded_at: null, created_at: "2026-12-19T04:00:00Z", details: null },
    ]);
    expect(b.map((x) => x.id)).toEqual(["2", "1", "3"]);
    expect(b[1]).toMatchObject({ lines: 1, total: 215, recorded: true, dup: 1 });
    expect(b[0].dup).toBe(1);
    expect(b[2]).toMatchObject({ supplier: "", dup: 0, lines: 0 });
  });
  test("accounts for the month", () => {
    const a = accountsFor([
      { kind: "purchase", qty: 10, rate: 20, party: "Sai", invoice_ref: "1", moved_on: "2026-12-02" },
      { kind: "purchase", qty: 5, rate: 10, party: "Sai", invoice_ref: "2", moved_on: "2026-12-05" },
      { kind: "purchase", qty: 1, rate: 100, party: "Ram", invoice_ref: "9", moved_on: "2026-11-30" },
      { kind: "sale", qty: 2, rate: 30, party: null, invoice_ref: null, moved_on: "2026-12-06" },
      { kind: "sale", qty: 2, rate: null, party: null, invoice_ref: null, moved_on: "2026-12-06" },
      { kind: "adjust", qty: -1, rate: null, party: null, invoice_ref: null, moved_on: "2026-12-06" },
    ], "2026-12");
    expect(a).toMatchObject({ bought: 250, sold: 60, bills: 2, noRate: 1 });
    expect(a.bySupplier).toEqual([{ party: "Sai", amount: 250, bills: 2 }]);
  });
});
