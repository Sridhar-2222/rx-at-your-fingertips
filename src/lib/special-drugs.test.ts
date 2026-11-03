import { expect, test } from "bun:test";
import { captureId, captureReference, needsReminderStamp, openListText, quantity, reconcilePurchase, reminderDue, remaining, SPECIAL_CATEGORIES, validatePurchase, validateWatch, type OpenPurchase } from "./special-drugs";
const row: OpenPurchase = { id: "a", business_id: "b", product_name: "Test medicine", category: "schedule_h1", invoice_no: "INV-1", supplier: "Supplier", bought_on: "2026-11-01", qty_bought: 10, qty_billed: 3, qty_returned: 2, qty_unaccounted: 5, last_reminded_at: null };
test("five categories and required watch name are validated", () => {
  expect(SPECIAL_CATEGORIES).toEqual(["schedule_h", "schedule_h1", "schedule_x", "narcotic", "other"]);
  for (const category of SPECIAL_CATEGORIES) expect(validateWatch("Test", category)).toBe(true);
  expect(validateWatch(" ", "schedule_h")).toBe(false); expect(validateWatch("Test", "unknown")).toBe(false);
});
test("purchase quantity is positive, bounded and at most three decimals", () => {
  for (const v of ["", " ", "-1", "0", "NaN", Infinity, "1e3", "1.1234", "100001"]) expect(quantity(v)).toBeNull();
  expect(quantity("100000")).toBe(100000); expect(quantity("0.001")).toBe(0.001);
});
test("purchase requires product, invoice, supplier and real nonfuture calendar date", () => {
  const values = { item: "item", invoice: "INV", supplier: "Test", date: "2026-11-03", qty: "10" };
  expect(validatePurchase(values, "2026-11-03")).toBe(true);
  for (const changed of [{ item: "" }, { invoice: " " }, { supplier: " " }, { date: "2026-02-30" }, { date: "2026-11-04" }, { qty: "0" }]) expect(validatePurchase({ ...values, ...changed }, "2026-11-03")).toBe(false);
});
test("billed and returned quantities are incremental; over-entry is rejected", () => {
  expect(reconcilePurchase(row, "billed", "2")).toEqual({ qty_billed: 5, qty_returned: 2, status: "open" });
  expect(reconcilePurchase(row, "returned", "5.001")).toBeNull(); expect(reconcilePurchase(row, "billed", "0")).toBeNull();
});
test("settlement requires exactly billed plus returned equals bought including decimal quantities", () => {
  expect(reconcilePurchase(row, "returned", "5")).toEqual({ qty_billed: 3, qty_returned: 7, status: "settled" });
  expect(reconcilePurchase({ qty_bought: .3, qty_billed: .1, qty_returned: 0 }, "billed", ".2")).toBeNull();
  expect(reconcilePurchase({ qty_bought: .3, qty_billed: .1, qty_returned: 0 }, "billed", "0.2")?.status).toBe("settled");
  expect(remaining(row)).toBe(5);
});
test("weekend reminder starts at Saturday midnight Asia/Kolkata not UTC", () => {
  const fresh = { ...row, bought_on: "2026-11-06" };
  expect(reminderDue([fresh], Date.parse("2026-11-06T18:29:59Z"))).toBe(false);
  expect(reminderDue([fresh], Date.parse("2026-11-06T18:30:00Z"))).toBe(true);
  expect(reminderDue([fresh], Date.parse("2026-11-08T18:29:59Z"))).toBe(true);
  expect(reminderDue([fresh], Date.parse("2026-11-08T18:30:00Z"))).toBe(false);
  expect(reminderDue([], Date.parse("2026-11-07T12:00:00Z"))).toBe(false);
});
test("weekday overdue reminder is older than seven India calendar days, not exactly seven", () => {
  expect(reminderDue([{ ...row, bought_on: "2026-10-27" }], Date.parse("2026-11-03T12:00:00Z"))).toBe(false);
  expect(reminderDue([{ ...row, bought_on: "2026-10-26" }], Date.parse("2026-11-03T12:00:00Z"))).toBe(true);
});
test("reminder timestamps are at most once per India day", () => {
  const now = Date.parse("2026-11-03T12:00:00Z");
  expect(needsReminderStamp(null, now)).toBe(true);
  expect(needsReminderStamp("2026-11-02T18:30:00Z", now)).toBe(false);
  expect(needsReminderStamp("2026-11-02T18:29:59Z", now)).toBe(true);
});
test("plain share list includes entered quantities and no software billing claim", () => {
  expect(openListText([row], "en")).toBe("Special-drug purchases: reconcile purchases with bills\nQuantities entered/confirmed by the chemist; billing software is not connected.\nTest medicine | INV-1 | 2026-11-01 | Bought 10, billed 3, returned 2, still unaccounted 5");
  expect(openListText([row], "te")).toContain("ఇంకా సరిపోలనివి 5");
  expect(openListText([{ ...row, product_name: "Test\nforged line" }], "en")).toContain("Test forged line |");
});
test("optional invoice reference contains only an existing capture id, not a new storage path", () => {
  const id = "11111111-1111-4111-8111-111111111111";
  expect(captureId(captureReference(id))).toBe(id); expect(captureId("https://private/file")).toBeNull();
});