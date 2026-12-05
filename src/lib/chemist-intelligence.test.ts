import { describe, expect, test } from "bun:test";
import { branches, change, cogsOf, compareMonths, dailyView, growth, monthFrom, parseDayBook, parseMonthTable, pct, previousMonth, rs, sameMonthLastYear, seasons, summarize, textRows, trend } from "./chemist-intelligence";

const L = (rupees: number) => rupees * 100; // paise

describe("chemist intelligence (PR #597 core, completed)", () => {
  test("missing is not zero: nothing is computed from figures that were not given", () => {
    const r = summarize({ period: "2026-11", sales: L(400000) });
    expect(r.grossProfit).toBeNull();
    expect(r.operatingProfit).toBeNull();
    expect(r.expenses).toBeNull();
    expect(r.breakEvenSales).toBeNull();
    expect(r.needs.gross).toEqual(["cogs"]);
    const z = summarize({ period: "2026-11", sales: L(400000), cogs: 0, expenses: 0 });
    expect(z.grossProfit).toBe(L(400000));
    expect(z.operatingProfit).toBe(L(400000));
  });

  test("monthly purchases are never treated as cost of goods sold", () => {
    const r = summarize({ period: "2026-11", sales: L(500000), purchases: L(450000), expenses: L(50000) });
    expect(r.cogs).toBeNull();
    expect(r.grossProfit).toBeNull();
    expect(r.purchases).toBe(L(450000));
    // With opening and closing stock, COGS = opening + purchases − closing.
    expect(cogsOf({ period: "2026-11", purchases: L(450000), openingStock: L(800000), closingStock: L(850000) })).toEqual({ cogs: L(400000), basis: "stock" });
    // The accountant's figure wins.
    expect(cogsOf({ period: "2026-11", cogs: L(390000), purchases: L(1), openingStock: L(1), closingStock: L(1) }).basis).toBe("accountant");
    // An impossible stock equation is not used.
    expect(cogsOf({ period: "2026-11", purchases: L(10), openingStock: L(10), closingStock: L(100) }).cogs).toBeNull();
  });

  test("gross, operating, margin, break-even, capital productivity; negative profit is shown", () => {
    const r = summarize({ period: "2026-11", sales: L(500000), cogs: L(400000), expenses: L(60000), openingStock: L(800000), closingStock: L(800000) });
    expect(r.grossProfit).toBe(L(100000));
    expect(r.operatingProfit).toBe(L(40000));
    expect(r.grossMargin).toBe(20);
    expect(r.breakEvenSales).toBe(L(300000)); // 60 000 / 20%
    expect(r.stockTurns).toBe(0.5);
    expect(r.gmroi).toBe(0.125);
    const loss = summarize({ period: "2026-11", sales: L(100000), cogs: L(90000), expenses: L(30000) });
    expect(loss.operatingProfit).toBe(L(-20000));
    expect(summarize({ period: "2026-11", reportedProfit: L(-5000) }).reportedProfit).toBe(L(-5000));
  });

  test("reported profit stays apart from computed profit", () => {
    const r = summarize({ period: "2026-11", sales: L(500000), cogs: L(400000), expenses: L(60000), reportedProfit: L(35000) });
    expect(r.operatingProfit).toBe(L(40000));
    expect(r.reportedProfit).toBe(L(35000));
  });

  test("categories never double-count; refrigerated is a separate tag; unknown categories refused", () => {
    const r = summarize({ period: "2026-11", sales: L(100000), salesCategories: { branded: L(60000), generic: L(25000) }, categoryCost: { generic: L(15000) }, refrigeratedSales: L(8000) });
    expect(r.unclassified).toBe(L(15000));
    expect(r.categoryOverlap).toBe(false);
    expect(r.salesCategories.find((c) => c.name === "generic")!.margin).toBe(40);
    expect(r.salesCategories.find((c) => c.name === "branded")!.margin).toBeNull();
    expect(r.refrigerated!.share).toBe(8);
    const over = summarize({ period: "2026-11", sales: L(100000), salesCategories: { branded: L(80000), generic: L(40000) } });
    expect(over.categoryOverlap).toBe(true);
    expect(over.unclassified).toBeNull();
    expect(() => summarize({ period: "2026-11", salesCategories: { refrigerated: 1 } })).toThrow("Unknown category");
  });

  test("expense-only and sales-only users each get their own module", () => {
    const e = summarize({ period: "2026-11", expenseCategories: { rent: L(20000), salaries: L(40000) } });
    expect(e.expenses).toBe(L(60000));
    expect(e.expenseCategories.find((c) => c.name === "salaries")!.share).toBeCloseTo(66.67, 1);
    expect(e.expenseRatio).toBeNull();
    expect(summarize({ period: "2026-11", expenses: L(50000), expenseCategories: { rent: L(20000) } }).expenseMismatch).toBe(true);
    const sOnly = summarize({ period: "2026-11", sales: L(300000) });
    expect(sOnly.sales).toBe(L(300000));
  });

  test("month on month, year on year, zero prior period, year boundary", () => {
    expect(compareMonths({ period: "2026-01", sales: L(110) }, { period: "2025-12", sales: L(100) }).basis).toBe("MoM");
    expect(compareMonths({ period: "2026-01", sales: L(110) }, { period: "2025-12", sales: L(100) }).salesGrowth).toBeCloseTo(10);
    expect(compareMonths({ period: "2026-11", sales: L(90) }, { period: "2025-11", sales: L(100) }).basis).toBe("YoY");
    expect(growth(L(100), 0)).toBeNull();
    expect(growth(L(100), undefined)).toBeNull();
    expect(() => compareMonths({ period: "2026-11" }, { period: "2026-08" })).toThrow();
    expect(previousMonth("2026-01")).toBe("2025-12");
    expect(sameMonthLastYear("2026-03")).toBe("2025-03");
  });

  test("day book: day-on-day changes, incomplete month, never added to the monthly total", () => {
    const { days, problems } = parseDayBook("1 12500\n02/11 13,000\n2026-11-03 ₹11000\n31 5000\nhello\n2 1", "2026-11");
    expect(Object.keys(days)).toEqual(["2026-11-01", "2026-11-02", "2026-11-03"]);
    expect(problems).toEqual([4, 5, 6]); // 31 Nov does not exist, a word line, a repeated day
    const v = dailyView({ period: "2026-11", sales: L(400000), days })!;
    expect(v.days).toBe(3);
    expect(v.total).toBe(L(36500));
    expect(v.best.day).toBe("2026-11-02");
    expect(v.rows[1]!.change).toBeCloseTo(4);
    expect(v.monthTotalDiffers).toBe(true);
  });

  test("Excel / pasted month table: headers, missing cells stay missing, bad and duplicate rows reported", () => {
    const rows = textRows("Month,Sales,Purchases,Expenses,Profit\nOct-2026,4,50,000,,60000,\n2026-11,500000,450000,,-2000\nNov 2026,1,1,1,1\nxyz,1,1,1,1");
    // the comma inside 4,50,000 splits cells, so that row is malformed: use tabs for Indian grouping
    const tab = textRows("Month\tSales\tPurchases\tExpenses\tProfit\nOct-2026\t4,50,000\t\t60000\t\n2026-11\t500000\t450000\t\t-2000\nNov 2026\t1\t1\t1\t1\nxyz\t1\t1\t1\t1");
    const r = parseMonthTable(tab);
    expect(r.months.map((m) => m.period)).toEqual(["2026-10", "2026-11"]);
    expect(r.months[0]).toEqual({ period: "2026-10", source: "excel", sales: L(450000), expenses: L(60000) });
    expect(r.months[1]!.reportedProfit).toBe(L(-2000));
    expect(r.months[1]!.expenses).toBeUndefined();
    expect(r.problems).toEqual([{ row: 4, reason: "duplicate" }, { row: 5, reason: "month" }]);
    expect(rows.length).toBe(5);
    expect(monthFrom("11/2026")).toBe("2026-11");
    expect(monthFrom("Mar 25")).toBe("2025-03");
    expect(monthFrom("2026-13")).toBeNull();
  });

  test("trend, seasons (needs 6 months), branches", () => {
    const list = Array.from({ length: 12 }, (_, i) => ({ period: `2026-${String(i + 1).padStart(2, "0")}`, sales: L(100000 + (i === 6 ? 50000 : 0) + i * 1000) }));
    expect(trend(list.slice(0, 2)).map((t) => t.period)).toEqual(["2026-01", "2026-02"]);
    expect(seasons(list.slice(0, 5))).toBeNull();
    expect(seasons(list)!.high[0]).toBe(7);
    const b = branches([{ shop: "a", name: "Main", summary: { period: "2026-11", sales: L(10), cogs: L(8), expenses: L(1) } }, { shop: "b", name: "Branch" }]);
    expect(b[0]!.operating).toBe(L(1));
    expect(b[1]!.sales).toBeNull();
  });

  test("formatting", () => {
    expect(rs(L(450000))).toBe("₹4,50,000");
    expect(rs(null)).toBe("—");
    expect(pct(-3.25)).toBe("−3.3%");
    expect(change(12)).toBe("+12.0%");
  });

  test("bad input is refused", () => {
    expect(() => summarize({ period: "2026-1" })).toThrow();
    expect(() => summarize({ period: "2026-11", sales: -1 })).toThrow();
    expect(() => summarize({ period: "2026-11", sales: 1.5 })).toThrow();
  });
});

import { amountIn } from "./voice-journeys";
import { parseMoneySentence } from "./chemist-intelligence";
describe("money in one sentence", () => {
  test("English and Telugu, unclear parts left out", () => {
    expect(parseMoneySentence("sales 4.5 lakh, purchases 3 lakh, expenses 60 thousand", amountIn)).toEqual({ sales: 45000000, purchases: 30000000, expenses: 6000000 });
    expect(parseMoneySentence("అమ్మకాలు నాలుగు లక్షలు ఖర్చులు 60000", amountIn)).toEqual({ sales: 40000000, expenses: 6000000 });
    expect(parseMoneySentence("opening stock 8 lakh closing stock 8.5 lakh", amountIn)).toEqual({ openingStock: 80000000, closingStock: 85000000 });
    expect(parseMoneySentence("sales good expenses 1000", amountIn)).toEqual({ expenses: 100000 });
  });
});
