import { expect, test } from "bun:test";
import {
  ANALYTICS_TEMPLATE_CSV,
  baUi,
  buildReport,
  guessColumns,
  missingColumns,
  monthsPeriod,
  parseAmount,
  parseTxDate,
  resolvePeriod,
  txProblemText,
  validateTransactions,
} from "./business-analytics";
import { parseCsv } from "./modules";

const TELUGU = /[ఀ-౿]/;
const HEAD = ["Date", "Type", "Party", "Product", "Qty", "Amount", "Cost"];

test("header names are matched to fields, and required columns are reported", () => {
  expect(guessColumns(HEAD)).toEqual({
    date: 0,
    type: 1,
    party: 2,
    product: 3,
    qty: 4,
    amount: 5,
    cost: 6,
  });
  expect(
    guessColumns(["Bill Date", "Voucher Type", "Customer", "Item Name", "Quantity", "Net Amount"]),
  ).toEqual({
    date: 0,
    type: 1,
    party: 2,
    product: 3,
    qty: 4,
    amount: 5,
  });
  expect(missingColumns(guessColumns(["Party", "Qty"]))).toEqual(["date", "type", "amount"]);
});

test("dates: ISO, Indian day-first, Excel Date; impossible dates rejected", () => {
  expect(parseTxDate("2026-08-01")).toBe("2026-08-01");
  expect(parseTxDate("05/09/2026")).toBe("2026-09-05");
  expect(parseTxDate("5-9-2026")).toBe("2026-09-05");
  expect(parseTxDate(new Date(Date.UTC(2026, 0, 31)))).toBe("2026-01-31");
  expect(parseTxDate("31/02/2026")).toBeNull();
  expect(parseTxDate("2026/13/01")).toBeNull();
  expect(parseTxDate("")).toBeNull();
  expect(parseTxDate("yesterday")).toBeNull();
});

test("amounts accept ₹ and Indian commas; text is not a number", () => {
  expect(parseAmount("₹1,25,000.50")).toBe(125000.5);
  expect(parseAmount(42)).toBe(42);
  expect(parseAmount("")).toBeNull();
  expect(Number.isNaN(parseAmount("12abc") as number)).toBe(true);
});

test("invalid rows are left out with a reason; duplicates are caught", () => {
  const rows = [
    HEAD,
    ["2026-08-01", "purchase", "A", "X", "10", "100", ""],
    ["2026-02-30", "sale", "B", "X", "1", "10", ""],
    ["2026-08-02", "gift", "B", "X", "1", "10", ""],
    ["2026-08-02", "sale", "B", "X", "1", "-5", ""],
    ["2026-08-02", "sale", "B", "X", "-1", "5", ""],
    ["2026-08-02", "sale", "B", "X", "1", "5", "abc"],
    ["2026-08-01", "purchase", "A", "X", "10", "100", ""],
    ["", "", "", "", "", "", ""],
  ];
  const { ok, problems } = validateTransactions(rows, guessColumns(HEAD));
  expect(ok.length).toBe(1);
  expect(problems).toEqual([
    { row: 3, reason: "date" },
    { row: 4, reason: "type" },
    { row: 5, reason: "amount" },
    { row: 6, reason: "qty" },
    { row: 7, reason: "cost" },
    { row: 8, reason: "duplicate" },
  ]);
});

test("3/6/12 month periods end on the last date in the file; custom must be ordered", () => {
  expect(monthsPeriod("2026-10-31", 3)).toEqual({ from: "2026-08-01", to: "2026-10-31" });
  expect(monthsPeriod("2026-10-31", 12)).toEqual({ from: "2025-11-01", to: "2026-10-31" });
  const { ok } = validateTransactions(parseCsv(ANALYTICS_TEMPLATE_CSV), guessColumns(HEAD));
  expect(resolvePeriod("6m", ok, {})).toEqual({ from: "2026-02-08", to: "2026-08-07" });
  expect(resolvePeriod("custom", ok, { from: "2026-09-01", to: "2026-08-01" })).toBeNull();
  expect(resolvePeriod("custom", ok, { from: "2026-08-01", to: "2026-08-31" })).toEqual({
    from: "2026-08-01",
    to: "2026-08-31",
  });
  expect(resolvePeriod("3m", [], {})).toBeNull();
});

const SAMPLE = [
  HEAD,
  ["2026-07-15", "purchase", "Supplier", "TEST A", "50", "500", ""], // outside Aug period
  ["2026-08-01", "purchase", "Supplier", "TEST A", "100", "1000", ""],
  ["2026-08-02", "sale", "TEST Medicals", "TEST A", "40", "800", "400"],
  ["2026-08-03", "sale", "TEST Care", "TEST A", "10", "300", "100"],
  ["2026-08-04", "return_in", "TEST Medicals", "TEST A", "2", "40", ""],
  ["2026-08-05", "payment_in", "TEST Medicals", "", "", "500", ""],
  ["2026-08-06", "expense", "Rent", "", "", "200", ""],
];

test("report: totals, cost-based gross profit, net only when expenses confirmed complete", () => {
  const { ok } = validateTransactions(SAMPLE, guessColumns(HEAD));
  const period = { from: "2026-08-01", to: "2026-08-31" };
  const r = buildReport(ok, period, { expensesComplete: false });
  expect(r.rows).toBe(6);
  expect([r.purchases, r.sales, r.salesReturns, r.expenses]).toEqual([1000, 1100, 40, 200]);
  expect(r.grossBasis).toBe("cost");
  expect(r.grossProfit).toBe(1100 - 40 - 500);
  expect(r.netProfit).toBeNull();
  expect(buildReport(ok, period, { expensesComplete: true }).netProfit).toBe(560 - 200);
  expect(r.chemists[0]).toEqual({
    party: "TEST Medicals",
    sales: 800,
    qty: 40,
    returns: 40,
    received: 500,
    outstanding: 260,
  });
  expect(r.outstandingTotal).toBe(260 + 300);
  expect(r.products).toEqual([
    { product: "TEST A", purchasedQty: 100, soldQty: 50, net: 50, salesValue: 1100 },
  ]);
  expect(r.stockTurnover).toBeNull();
  expect(
    buildReport(ok, period, { expensesComplete: false, openingStock: 200, closingStock: 300 })
      .stockTurnover,
  ).toBe(2);
});

test("gross profit is an estimate when any sale row has no cost", () => {
  const rows = SAMPLE.map((r, i) => (i === 4 ? [...r.slice(0, 6), ""] : r));
  const { ok } = validateTransactions(rows, guessColumns(HEAD));
  const r = buildReport(ok, { from: "2026-08-01", to: "2026-08-31" }, { expensesComplete: false });
  expect(r.grossBasis).toBe("estimate");
  expect(r.grossProfit).toBe(1100 - 40 - 1000);
});

test("all analytics text has real Telugu", () => {
  for (const s of [...Object.values(baUi), ...Object.values(txProblemText)]) {
    expect(s.en.trim().length).toBeGreaterThan(0);
    expect(TELUGU.test(s.te)).toBe(true);
  }
});
