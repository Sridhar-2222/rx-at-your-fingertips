import { expect, test } from "bun:test";
import { answerStatus, isShopCode, validateLines } from "./orders";

test("order needs at least one medicine; blank rows are ignored", () => {
  expect(validateLines([{ product_name: "", qty: "" }])).toMatchObject({ ok: false, empty: true });
  expect(validateLines([{ product_name: " Dolo 650 ", qty: "10" }, { product_name: "", qty: "" }])).toEqual({ ok: true, items: [{ product_name: "Dolo 650", qty: 10 }] });
});
test("quantity must be above 0 and a name is required", () => {
  expect(validateLines([{ product_name: "Dolo", qty: "0" }])).toMatchObject({ ok: false, errors: { 0: "qty" } });
  expect(validateLines([{ product_name: "Dolo", qty: "-2" }])).toMatchObject({ ok: false, errors: { 0: "qty" } });
  expect(validateLines([{ product_name: "", qty: "3" }])).toMatchObject({ ok: false, errors: { 0: "required" } });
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
