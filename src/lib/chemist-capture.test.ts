import { expect, test } from "bun:test";
import { applyReading, blankDetails, blankLine, matchEntry, readUi } from "./chemist-capture";

const stock = [{ id: "e1", product_name: "Dolo 650mg" }, { id: "e2", product_name: "Pan 40" }];

test("product: fills empty fields only, never overwrites typed ones", () => {
  const d = { ...blankDetails(), batch: "TYPED" };
  const r = applyReading("product", d, { product_name: "Dolo", strength: "650 mg", pack: "15 tablets", batch: "B9", expiry_date: "2028-02-29", mrp: "₹33.50" }, []);
  expect(r.details.product_name).toBe("Dolo 650 mg");
  expect(r.details.batch).toBe("TYPED");
  expect(r.details.mrp).toBe("33.5");
  expect(r.details.expiry_date).toBe("2028-02-29");
});
test("bad date and unclear values stay empty", () => {
  const r = applyReading("product", blankDetails(), { product_name: null, expiry_date: "02/28", mrp: null }, []);
  expect(r.details.product_name).toBe("");
  expect(r.details.expiry_date).toBe("");
});
test("sale: lines matched to stock; unmatched names reported", () => {
  const r = applyReading("sale", blankDetails(), { lines: [{ product_name: "dolo 650 mg", quantity: 2 }, { product_name: "Azee 500", quantity: 1 }] }, stock);
  expect(r.details.lines.map((l) => l.entry_id)).toEqual(["e1", ""]);
  expect(r.details.lines[0]!.quantity).toBe("2");
  expect(r.unmatched).toEqual(["Azee 500"]);
});
test("purchase: header and new items kept; typed lines are not replaced", () => {
  const r = applyReading("purchase", blankDetails(), { supplier: "Sai Agencies", invoice: "INV-9", lines: [{ product_name: "Azee 500", quantity: 10, rate: 55 }] }, stock);
  expect(r.details.supplier).toBe("Sai Agencies");
  expect(r.details.lines[0]!.product_name).toBe("Azee 500");
  expect(r.unmatched).toEqual([]);
  const typed = { ...blankDetails(), lines: [{ ...blankLine(), entry_id: "e2", quantity: "3" }] };
  expect(applyReading("purchase", typed, { lines: [{ product_name: "X", quantity: 1 }] }, stock).details.lines[0]!.entry_id).toBe("e2");
});
test("matchEntry needs a real name", () => {
  expect(matchEntry("Pan 40", stock)).toBe("e2");
  expect(matchEntry("ab", stock)).toBe("");
});
test("reading messages have Telugu", () => {
  for (const v of Object.values(readUi)) expect(v.te.length).toBeGreaterThan(0);
});
