import { expect, test } from "bun:test";
import { answerStatus, isShopCode, orUi, validateLines } from "./orders";

test("order needs at least one medicine; blank rows are ignored", () => {
  expect(validateLines([{ product_name: "", qty: "" }])).toMatchObject({ ok: false, empty: true });
  expect(validateLines([{ product_name: " Dolo 650 ", qty: "10" }, { product_name: "", qty: "" }])).toEqual({ ok: true, items: [{ product_name: "Dolo 650", qty: 10 }] });
});
test("quantity must be above 0 and a name is required", () => {
  expect(validateLines([{ product_name: "Dolo", qty: "0" }])).toMatchObject({ ok: false, errors: { 0: "qty" } });
  expect(validateLines([{ product_name: "Dolo", qty: "-2" }])).toMatchObject({ ok: false, errors: { 0: "qty" } });
  expect(validateLines([{ product_name: "", qty: "3" }])).toMatchObject({ ok: false, errors: { 0: "required" } });
});
test("valid shared inventory ids are preserved; malformed ids stay manual", () => {
  const inventory = "3f1c2a4e-1111-4222-8333-444455556666";
  expect(validateLines([{ product_name: "Dolo", qty: "2", inventory_id: inventory }])).toEqual({
    ok: true,
    items: [{ product_name: "Dolo", qty: 2, inventory_id: inventory }],
  });
  expect(validateLines([{ product_name: "Dolo", qty: "2", inventory_id: "not-a-uuid" }])).toEqual({
    ok: true,
    items: [{ product_name: "Dolo", qty: 2 }],
  });
});
test("answer status: full, short supply, none", () => {
  expect(answerStatus([{ requested: 10, confirmed: 10 }])).toBe("accepted");
  expect(answerStatus([{ requested: 10, confirmed: 6 }, { requested: 5, confirmed: 5 }])).toBe("part_fulfilled");
  expect(answerStatus([{ requested: 10, confirmed: 0 }])).toBe("rejected");
});
test("shop code must be a full id", () => {
  expect(isShopCode("abc")).toBe(false);
  expect(isShopCode(" 3f1c2a4e-1111-4222-8333-444455556666 ")).toBe(true);
});
test("order stock-sharing and reservation copy is available in Telugu", () => {
  for (const key of ["stockHint", "sharingHint", "shareHidden", "shareAvailability", "shareExact", "cancelConfirm", "stockManualLine"] as const) {
    expect(orUi[key].te.trim().length).toBeGreaterThan(0);
  }
});
import { billPath, checkBillFile, ledger, validateBill, validatePayment } from "./orders";
test("bill total = amount before tax + GST; bad amounts refused", () => {
  expect(validateBill({ bill_number: " B-1 ", subtotal: "100", tax: "12" })).toEqual({ ok: true, bill_number: "B-1", subtotal: 100, tax: 12, total: 112 });
  expect(validateBill({ bill_number: "B", subtotal: "-1", tax: "0" })).toEqual({ ok: false, field: "subtotal" });
  expect(validateBill({ bill_number: "", subtotal: "1", tax: "0" })).toEqual({ ok: false, field: "bill_number" });
});
test("bill file: PDF or photo under 10 MB, stored under distributor/order", () => {
  expect(checkBillFile({ type: "application/pdf", size: 1000 })).toBeNull();
  expect(checkBillFile({ type: "text/plain", size: 10 })).toBe("type");
  expect(checkBillFile({ type: "image/jpeg", size: 11 * 1024 * 1024 })).toBe("size");
  expect(billPath("d", "o", "application/pdf", "x")).toBe("d/o/x.pdf");
});
test("payment must be above 0, not in the future, known method", () => {
  const base = { amount: "50", paid_on: "2026-10-28", method: "upi", reference: "", note: "" };
  expect(validatePayment(base, "2026-10-28")).toEqual({ ok: true, amount: 50 });
  expect(validatePayment({ ...base, amount: "0" }, "2026-10-28")).toEqual({ ok: false, field: "amount" });
  expect(validatePayment({ ...base, paid_on: "2026-11-05" }, "2026-10-28")).toEqual({ ok: false, field: "paid_on" });
  expect(validatePayment({ ...base, method: "crypto" }, "2026-10-28")).toEqual({ ok: false, field: "method" });
});
test("ledger balance = bills − payments with running balance", () => {
  const l = ledger([{ issued_at: "2026-10-01T10:00:00Z", grand_total: 112, bill_number: "B-1" }], [{ paid_on: "2026-10-05", amount: 50, method: "upi" }]);
  expect([l.billed, l.paid, l.balance]).toEqual([112, 50, 62]);
  expect(l.rows.map((r) => r.balance)).toEqual([112, 62]);
});
