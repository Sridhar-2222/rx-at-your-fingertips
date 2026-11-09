import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { bucketOf, businessActions, customerActions, isExpired, lineTotal, orderError, orderMessage, parseQty, parseRupees, quoteMessage, rupees, total, type Status } from "./biz-orders";
import { linesFrom, rowsFrom } from "../components/order-lines";

describe("money and quantities", () => {
  test("rupees typed in any common way → paise", () => {
    expect(parseRupees("420")).toBe(42000);
    expect(parseRupees("420.5")).toBe(42050);
    expect(parseRupees("₹1,200.75")).toBe(120075);
    expect(parseRupees("0")).toBe(0);
    for (const bad of ["", "-5", "1.234", "abc", "1e5", "123456789"]) expect(parseRupees(bad)).toBeNull();
  });
  test("quantities: decimals up to 3 places, more than 0, at most 100 000", () => {
    expect(parseQty("10")).toBe(10);
    expect(parseQty("1.5")).toBe(1.5);
    expect(parseQty("0.125")).toBe(0.125);
    for (const bad of ["0", "-1", "1.2345", "200000", "", "x"]) expect(parseQty(bad)).toBeNull();
  });
  test("totals round like the database: round(qty × price) per line", () => {
    const lines = [{ name: "Cement", qty: 10, price_paise: 42000 }, { name: "Sand", qty: 1.5, price_paise: 180000 }, { name: "Nails", qty: 0.333, price_paise: 1000 }];
    expect(lines.map(lineTotal)).toEqual([420000, 270000, 333]);
    expect(total(lines)).toBe(690333);
    expect(rupees(690000)).toBe("₹6,900");
    expect(rupees(690333)).toBe("₹6,903.33");
    expect(rupees(12345678900)).toBe("₹12,34,56,789");
    // The SQL test expects the same 6900 rupees for the same two lines.
    expect(readFileSync("supabase/tests/99k_orders_quotes.sql", "utf8")).toContain("= 690000");
  });
});

describe("typed rows", () => {
  test("blank rows are skipped; a priced quote needs every price", () => {
    const rows = [{ name: " Cement ", qty: "10", unit: "bag", price: "420" }, { name: "", qty: "1", unit: "", price: "" }];
    expect(linesFrom(rows, true)).toEqual([{ name: "Cement", qty: 10, unit: "bag", price_paise: 42000 }]);
    expect(linesFrom(rows, false)).toEqual([{ name: "Cement", qty: 10, unit: "bag" }]);
    expect(linesFrom([{ name: "Sand", qty: "1", unit: "", price: "" }], true)).toBeNull();
    expect(linesFrom([{ name: "Sand", qty: "0", unit: "", price: "" }], false)).toBeNull();
    expect(linesFrom([{ name: "", qty: "1", unit: "", price: "" }], false)).toBeNull();
  });
  test("an order's lines come back as rows for pricing", () => {
    expect(rowsFrom([{ name: "Sand", qty: 1.5, unit: "ton" }])).toEqual([{ name: "Sand", qty: "1.5", unit: "ton", price: "" }]);
    expect(rowsFrom([{ name: "Sand", qty: 1, price_paise: 180050 }])[0]!.price).toBe("1800.5");
  });
});

describe("status rules (same as the database)", () => {
  const all: Status[] = ["requested", "quoted", "accepted", "declined", "ready", "done", "cancelled"];
  test("business lists", () => {
    expect(all.map(bucketOf)).toEqual(["new", "waiting", "todo", "closed", "todo", "closed", "closed"]);
  });
  test("what the business can do", () => {
    expect(businessActions("requested")).toEqual(["quote", "cancel"]);
    expect(businessActions("quoted")).toEqual(["quote", "cancel"]);
    expect(businessActions("accepted")).toEqual(["ready", "done", "cancel"]);
    expect(businessActions("ready")).toEqual(["done", "cancel"]);
    for (const s of ["declined", "done", "cancelled"] as Status[]) expect(businessActions(s)).toEqual([]);
  });
  test("what the customer can do", () => {
    expect(customerActions("requested")).toEqual(["cancel"]);
    expect(customerActions("quoted")).toEqual(["accept", "decline", "cancel"]);
    for (const s of ["accepted", "ready", "done", "declined", "cancelled"] as Status[]) expect(customerActions(s)).toEqual([]);
  });
  test("an old quote is expired", () => {
    expect(isExpired({ status: "quoted", valid_until: "2026-11-08" }, "2026-11-09")).toBe(true);
    expect(isExpired({ status: "quoted", valid_until: "2026-11-09" }, "2026-11-09")).toBe(false);
    expect(isExpired({ status: "accepted", valid_until: "2026-11-01" }, "2026-11-09")).toBe(false);
  });
  test("database errors become plain words", () => {
    expect(orderError("ERROR: price_needed").en).toBe("Every item needs a price.");
    expect(orderError("quote_expired").en).toContain("expired");
    expect(orderError("weird").en).toContain("Could not save");
  });
});

describe("WhatsApp messages (sent from people's own WhatsApp)", () => {
  const o = { number: 7, lines: [{ name: "Cement", qty: 10, unit: "bag", price_paise: 42000 }], note: "Deliver Monday", reply: "Free delivery", valid_until: "2026-11-16" };
  test("customer → shop", () => {
    const m = orderMessage(o, "Ravi Hardware", "en", "https://x.app");
    expect(m).toContain("order #7");
    expect(m).toContain("• Cement × 10 bag");
    expect(m).toContain("Deliver Monday");
    expect(m).toContain("https://x.app/business-app");
  });
  test("shop → customer, with the total and the date", () => {
    const m = quoteMessage(o, "Ravi Hardware", "en", "https://x.app");
    expect(m).toContain("Quote #7 from Ravi Hardware");
    expect(m).toContain("• Cement × 10 bag = ₹4,200");
    expect(m).toContain("Total: ₹4,200");
    expect(m).toContain("Valid until 16/11/2026");
    expect(m).toContain("https://x.app/customer-app");
    expect(quoteMessage(o, "Ravi", "te")).toContain("మొత్తం: ₹4,200");
  });
});
