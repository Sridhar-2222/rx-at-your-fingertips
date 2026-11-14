import { describe, expect, test } from "bun:test";
import { expiryAnswer, indiaToday, matchParties, parseQuestion, totalsAnswer, balanceAnswer } from "./voice-answers";

const now = new Date("2026-11-14T04:00:00Z");
describe("voice questions", () => {
  test("expiry", () => expect(parseQuestion("expiry report")?.kind).toBe("expiry"));
  test("Telugu expiry", () => expect(parseQuestion("గడువు")?.kind).toBe("expiry"));
  test("stock with product", () => expect(parseQuestion("stock of dolo 650")).toEqual({ kind: "stock", product: "dolo 650" }));
  test("stock without product is not a question", () => expect(parseQuestion("stock")).toBeNull());
  test("balance with party", () => expect(parseQuestion("what is ramesh medicals due")).toEqual({ kind: "balance", party: "ramesh medicals" }));
  test("sales today", () => {
    const q = parseQuestion("sales today", now);
    expect(q?.kind === "totals" && q.period).toMatchObject({ from: "2026-11-14", to: "2026-11-14" });
  });
  test("purchase this month", () => {
    const q = parseQuestion("purchase this month", now);
    expect(q?.kind === "totals" && q.period.from).toBe("2026-11-01");
  });
  test("last payment", () => expect(parseQuestion("last payment ramesh")).toEqual({ kind: "last_payment", party: "ramesh" }));
  test("plain navigation is not a question", () => expect(parseQuestion("upload photo")).toBeNull());
  test("India date after 18:30 UTC is next day", () => expect(indiaToday(new Date("2026-11-14T19:00:00Z"))).toBe("2026-11-15"));
});
describe("matching and wording", () => {
  const list = [{ name: "Ramesh Medicals" }, { name: "Ramesh Pharma" }, { name: "Sri Sai Medicals" }];
  test("ambiguous party returns both", () => expect(matchParties("ramesh", list).length).toBe(2));
  test("exact party", () => expect(matchParties("ramesh pharma", list)).toEqual([{ name: "Ramesh Pharma" }]));
  test("generic word alone matches nothing", () => expect(matchParties("medicals", list)).toEqual([]));
  test("expiry total adds segments", () => {
    const t = expiryAnswer([
      { segment: "Expired", sort_order: 1, products: 1, pcs: 2, mrp_value: 100, unknown_value_rows: 0 },
      { segment: "0-3 months", sort_order: 2, products: 3, pcs: 5, mrp_value: 250.4, unknown_value_rows: 1 },
    ], false);
    expect(t).toContain("Total 7 pcs, ₹350 MRP value");
    expect(t).toContain("1 rows have no MRP");
  });
  test("totals without rows say none", () =>
    expect(totalsAnswer({ from: "", to: "", label: { en: "today", te: "ఈ రోజు" } }, [], false)).toBe("Today: no sales, no purchases."));
  test("balance wording", () => expect(balanceAnswer("Ramesh", 42350, false)).toBe("Ramesh has ₹42,350 due."));
});
