import { expect, test } from "bun:test";
import { emptyForm, ss2, ssUi, validateStock } from "./shop-stock";

test("medicine name and quantity are required", () => {
  const r = validateStock(emptyForm);
  expect(r.ok).toBe(false);
  if (!r.ok) { expect(r.errors.product_name).toBe("required"); expect(r.errors.quantity).toBe("required"); }
});
test("negative quantity or MRP is rejected", () => {
  const r = validateStock({ ...emptyForm, product_name: "Dolo 650", quantity: "-1", mrp: "-5" });
  expect(r.ok).toBe(false);
  if (!r.ok) { expect(r.errors.quantity).toBe("negative"); expect(r.errors.mrp).toBe("negative"); }
});
test("valid entry is trimmed and blanks become null", () => {
  const r = validateStock({ ...emptyForm, product_name: "  Dolo 650 ", quantity: "15", mrp: "30.5", batch: " ", expiry_date: "2027-03-31" });
  expect(r.ok).toBe(true);
  if (r.ok) expect(r.row).toEqual({ product_name: "Dolo 650", pack: null, batch: null, expiry_date: "2027-03-31", mrp: 30.5, quantity: 15, bin: null, note: null });
});
test("bad date is rejected", () => {
  const r = validateStock({ ...emptyForm, product_name: "X", quantity: "1", expiry_date: "31/03/27" });
  expect(r.ok).toBe(false);
});

test("stock and expiry empty states use the same no-data message", () => {
  expect(ssUi.empty.en).toBe("No stock data to check");
  expect(ssUi.empty.te).toBe("తనిఖీ చేయడానికి స్టాక్ డేటా లేదు");
  expect(ss2.ocrBlocked.en).toContain("This manual form does not read photos");
});

import { checkPhoto, photoPath, expiryBand, weekStart, checkResult } from "./shop-stock";
test("photo rules: only images under 8 MB", () => {
  expect(checkPhoto({ type: "image/jpeg", size: 1000 })).toBeNull();
  expect(checkPhoto({ type: "application/pdf", size: 1000 })).toBe("type");
  expect(checkPhoto({ type: "image/png", size: 15 * 1024 * 1024 })).toBeNull(); // big phone photos are shrunk, not refused
  expect(checkPhoto({ type: "image/png", size: 41 * 1024 * 1024 })).toBe("size");
});
test("photo path starts with the shop id", () => {
  expect(photoPath("biz-1", "front", "image/png", "abc")).toBe("biz-1/abc-front.png");
});
test("expiry bands 30/60/90", () => {
  expect(expiryBand("2026-10-27", "2026-10-28")).toBe("expired");
  expect(expiryBand("2026-11-27", "2026-10-28")).toBe("d30");
  expect(expiryBand("2026-12-20", "2026-10-28")).toBe("d60");
  expect(expiryBand("2027-01-20", "2026-10-28")).toBe("d90");
  expect(expiryBand("2027-06-01", "2026-10-28")).toBe("later");
});
test("week starts on Monday", () => {
  expect(weekStart("2026-10-28")).toBe("2026-10-26");
  expect(weekStart("2026-10-26")).toBe("2026-10-26");
});
test("weekly check result", () => {
  expect(checkResult(10, 8, null, "2026-10-28")).toBe("short");
  expect(checkResult(10, 12, null, "2026-10-28")).toBe("extra");
  expect(checkResult(10, 10, "2026-11-10", "2026-10-28")).toBe("expiring_soon");
  expect(checkResult(10, 10, "2027-11-10", "2026-10-28")).toBe("matched");
});
