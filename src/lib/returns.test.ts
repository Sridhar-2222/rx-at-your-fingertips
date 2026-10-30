import { expect, test } from "bun:test";
import { ledger } from "./orders";
import {
  creditOk,
  inviteCodeOk,
  reasonText,
  RETURN_REASONS,
  returnQtyOk,
  returnStatusText,
  rtUi,
  showCode,
} from "./returns";

test("invite codes: 8 letters from the safe alphabet, dash and case ignored", () => {
  expect(inviteCodeOk("ABCD2345")).toBe(true);
  expect(inviteCodeOk("abcd-2345")).toBe(true);
  expect(inviteCodeOk("ABCD234")).toBe(false);
  expect(inviteCodeOk("ABCDO234")).toBe(false); // O is not in the alphabet
  expect(showCode("ABCD2345")).toBe("ABCD-2345");
});

test("return quantity: > 0 and <= stock", () => {
  expect(returnQtyOk("4", 6)).toBe(true);
  expect(returnQtyOk("6", 6)).toBe(true);
  expect(returnQtyOk("7", 6)).toBe(false);
  expect(returnQtyOk("0", 6)).toBe(false);
  expect(returnQtyOk("-1", 6)).toBe(false);
  expect(creditOk("120.00")).toBe(true);
  expect(creditOk("1.234")).toBe(false);
  expect(creditOk("-5")).toBe(false);
});

test("ledger subtracts return credits: 500 billed, 200 paid, 120 credit -> 180", () => {
  const l = ledger(
    [{ issued_at: "2026-10-01T10:00:00Z", grand_total: 500, bill_number: "B1" }],
    [{ paid_on: "2026-10-05", amount: 200, method: "cash" }],
    [{ decided_at: "2026-10-06T09:00:00Z", credit_amount: 120, product_name: "TEST Syrup" }],
  );
  expect([l.billed, l.paid, l.credited, l.balance]).toEqual([500, 200, 120, 180]);
  expect(l.rows.map((r) => [r.kind, r.balance])).toEqual([
    ["bill", 500],
    ["payment", 300],
    ["credit", 180],
  ]);
  expect(ledger([], []).credited).toBe(0); // old callers unchanged
});

test("every reason, status and UI string has English and Telugu", () => {
  for (const r of RETURN_REASONS) expect(reasonText[r].te.length).toBeGreaterThan(0);
  for (const v of [...Object.values(returnStatusText), ...Object.values(rtUi)]) {
    expect(v.en.length).toBeGreaterThan(0);
    expect(v.te.length).toBeGreaterThan(0);
  }
});
