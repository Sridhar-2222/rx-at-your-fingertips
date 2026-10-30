import { describe, expect, test } from "bun:test";
import { billTotals, fuUi, sameProduct, validatePrice, validReceived } from "./fulfilment";

describe("billTotals", () => {
  test("matches the database for the E2E order: 7 x 25.50 + 4 x 80 at 12% GST", () => {
    expect(
      billTotals([
        { qty: 7, rate: 25.5, gst: 12 },
        { qty: 4, rate: 80, gst: 12 },
      ]),
    ).toEqual({ subtotal: 498.5, tax: 59.82, total: 558.32 });
  });
  test("rounds GST per line, then sums (3 x 3.33 at 5% = 0.50 each)", () => {
    expect(
      billTotals([
        { qty: 3, rate: 3.33, gst: 5 },
        { qty: 3, rate: 3.33, gst: 5 },
      ]),
    ).toEqual({ subtotal: 19.98, tax: 1, total: 20.98 });
  });
  test("empty and zero-GST orders", () => {
    expect(billTotals([])).toEqual({ subtotal: 0, tax: 0, total: 0 });
    expect(billTotals([{ qty: 2, rate: 10.1, gst: 0 }])).toEqual({
      subtotal: 20.2,
      tax: 0,
      total: 20.2,
    });
  });
});

describe("validatePrice", () => {
  const ok = { rate: "25.50", gst: "12", batch: "B7", expiry: "2028-03-31" };
  test("accepts a normal line and blank optional fields", () => {
    expect(validatePrice(ok, "2026-10-30")).toBeNull();
    expect(validatePrice({ ...ok, batch: "", expiry: "" }, "2026-10-30")).toBeNull();
  });
  test("rejects bad rate, GST, batch and expiry", () => {
    for (const rate of ["", "-1", "1.234", "abc", "2000000"])
      expect(validatePrice({ ...ok, rate }, "2026-10-30")).toBe("rate");
    for (const gst of ["7", "", "100"])
      expect(validatePrice({ ...ok, gst }, "2026-10-30")).toBe("gst");
    expect(validatePrice({ ...ok, batch: "x".repeat(61) }, "2026-10-30")).toBe("batch");
    expect(validatePrice({ ...ok, expiry: "2026-10-29" }, "2026-10-30")).toBe("expiry");
  });
});

test("validReceived: 0..confirmed only", () => {
  expect(validReceived("7", 7)).toBe(true);
  expect(validReceived("0", 7)).toBe(true);
  expect(validReceived("8", 7)).toBe(false);
  expect(validReceived("-1", 7)).toBe(false);
  expect(validReceived("", 7)).toBe(false);
});

test("sameProduct ignores case and punctuation, never matches empty names", () => {
  const rows = [
    { id: "1", product_name: "Dolo-650" },
    { id: "2", product_name: "dolo 650" },
    { id: "3", product_name: "Azee 500" },
  ];
  expect(sameProduct("DOLO 650", rows).map((r) => r.id)).toEqual(["1", "2"]);
  expect(sameProduct("  ", rows)).toEqual([]);
});

test("every UI string has English and Telugu", () => {
  for (const v of Object.values(fuUi)) {
    expect(v.en.length).toBeGreaterThan(0);
    expect(v.te.length).toBeGreaterThan(0);
  }
});
