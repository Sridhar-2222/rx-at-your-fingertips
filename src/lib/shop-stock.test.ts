import { expect, test } from "bun:test";
import { emptyForm, validateStock } from "./shop-stock";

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
