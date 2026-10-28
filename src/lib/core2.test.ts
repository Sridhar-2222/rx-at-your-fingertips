import { expect, test } from "bun:test";
import { c2, calcTotal, filterProfiles, nonMoving, qtyAfter, validateMove, validateProfile, type MoveForm } from "./core2";

const f: MoveForm = { entry_id: "e1", kind: "sale", qty: "3", rate: "", invoice: "", party: "", on: "2026-10-28" };
test("sale cannot exceed stock; purchase adds; correction may be negative", () => {
  expect(validateMove(f, 5, "2026-10-28")).toBeNull();
  expect(validateMove({ ...f, qty: "6" }, 5, "2026-10-28")).toBe("not_enough");
  expect(validateMove({ ...f, qty: "-1" }, 5, "2026-10-28")).toBe("qty");
  expect(validateMove({ ...f, kind: "adjust", qty: "-2" }, 5, "2026-10-28")).toBeNull();
  expect(validateMove({ ...f, on: "2026-10-29" }, 5, "2026-10-28")).toBe("date");
  expect(qtyAfter(5, "purchase", 10)).toBe(15);
});
test("counter total rounds to paise and ignores blank lines", () => {
  expect(calcTotal([{ qty: "3", rate: "10.335" }, { qty: "", rate: "5" }, { qty: "2", rate: "0.1" }])).toBe(31.21);
});
test("non-moving: stock > 0 and no sale in 60 days", () => {
  const e = [{ id: "a", quantity: 4, created_at: "2026-01-01T00:00:00Z" }, { id: "b", quantity: 4, created_at: "2026-01-01T00:00:00Z" }, { id: "c", quantity: 0, created_at: "2026-01-01T00:00:00Z" }];
  expect(nonMoving(e, new Map([["b", "2026-10-20"]]), "2026-10-28").map((x) => x.id)).toEqual(["a"]);
});
test("profile rules and search", () => {
  const p = { kind: "doctor" as const, name: "Dr A", specialty: "", town: "Warangal", district: "Hanamkonda", phone: "+91 98480 00000", timings: "", about: "", emergency: false, insurance_desk: "", lab_pickup: "" };
  expect(validateProfile(p)).toBeNull();
  expect(validateProfile({ ...p, phone: "abc" })).toBe("phone");
  expect(validateProfile({ ...p, district: "" })).toBe("place");
  expect(filterProfiles([{ name: "Dr A", specialty: "Skin", town: "Warangal", district: "X" }], "skin", "").length).toBe(1);
});
test("all new labels have Telugu", () => { for (const v of Object.values(c2)) expect(v.te.trim()).not.toBe(""); });
