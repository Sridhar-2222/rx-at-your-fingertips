import { expect, test } from "bun:test";
import { addMonths, buildGroups, groupOf, reportEnd, type StockRow } from "./expiry-groups";

const row = (p: Partial<StockRow>): StockRow => ({ product_name: "X", batch: null, expiry_date: null, quantity: 1, mrp: null, review_status: "needs_review", verified_at: null, ...p });
const TODAY = "2026-12-21";

test("groups by months left: expired, 0-3, 3-6, later and no date left out", () => {
  expect(groupOf("2026-12-20", TODAY)).toBe("expired");
  expect(groupOf("2027-02-28", TODAY)).toBe("m3");
  expect(groupOf("2027-05-31", TODAY)).toBe("m6");
  expect(groupOf("2027-12-31", TODAY)).toBe(null);
  expect(groupOf(null, TODAY)).toBe(null);
  expect(groupOf("soon", TODAY)).toBe(null);
});

test("counts items, pieces, value at MRP, verified vs needs review; zero stock is skipped", () => {
  const g = buildGroups([
    row({ product_name: "Old syrup", expiry_date: "2026-01-31", quantity: 3, mrp: 60, review_status: "verified" }),
    row({ product_name: "Azithral 500", expiry_date: "2027-02-28", quantity: "4", mrp: "120" }),
    row({ product_name: "Dolo 650", expiry_date: "2027-01-31", quantity: 10, mrp: null }),
    row({ product_name: "Empty", expiry_date: "2027-01-31", quantity: 0, mrp: 50 }),
    row({ product_name: "Pan 40", expiry_date: "2027-05-31", quantity: 20, mrp: 150, verified_at: "2026-12-01T00:00:00Z" }),
  ], TODAY);
  const [ex, m3, m6] = g;
  expect([ex.items, ex.pieces, ex.value, ex.verified, ex.review]).toEqual([1, 3, 180, 1, 0]);
  expect([m3.items, m3.pieces, m3.value, m3.noMrp, m3.review]).toEqual([2, 14, 480, 1, 2]);
  expect(m3.rows.map((r) => r.product_name)).toEqual(["Dolo 650", "Azithral 500"]);
  expect([m6.items, m6.value, m6.verified]).toEqual([1, 3000, 1]);
});

test("addMonths: month ends, leap years and year rollover (review 5 must-fix 1)", () => {
  expect(addMonths("2026-12-21", 3)).toBe("2027-03-21");
  expect(addMonths("2026-12-21", 6)).toBe("2027-06-21");
  expect(addMonths("2026-08-31", 6)).toBe("2027-02-28");
  expect(addMonths("2027-08-31", 6)).toBe("2028-02-29");
  expect(addMonths("2027-11-30", 3)).toBe("2028-02-29");
  expect(addMonths("2026-03-31", 3)).toBe("2026-06-30");
  expect(addMonths("2026-10-15", 3)).toBe("2027-01-15");
});

test("report end is exactly six calendar months, not seven", () => {
  expect(reportEnd("2026-12-21")).toBe("2027-06-21");
  expect(reportEnd("2026-08-31")).toBe("2027-02-28");
});

test("group edges are on the exact calendar day", () => {
  expect(groupOf("2026-12-21", "2026-12-21")).toBe("m3"); // expires today: not yet expired
  expect(groupOf("2027-03-21", "2026-12-21")).toBe("m3");
  expect(groupOf("2027-03-22", "2026-12-21")).toBe("m6");
  expect(groupOf("2027-06-21", "2026-12-21")).toBe("m6");
  expect(groupOf("2027-06-22", "2026-12-21")).toBe(null);
  expect(groupOf("2027-02-28", "2026-08-31")).toBe("m6");
  expect(groupOf("2027-13-01", "2026-12-21")).toBe(null);
});
