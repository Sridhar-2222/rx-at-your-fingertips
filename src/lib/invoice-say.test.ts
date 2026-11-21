import { expect, test } from "bun:test";
import { nextNumber, rateFromMrp } from "./invoice-say";

test("next bill number keeps prefix and zeros", () => {
  expect(nextNumber(null)).toBe("1");
  expect(nextNumber("41")).toBe("42");
  expect(nextNumber("INV-0099")).toBe("INV-0100");
  expect(nextNumber("SVM/24-25/007")).toBe("SVM/24-25/008");
  expect(nextNumber("CASH")).toBe("CASH-1");
});

test("rate before tax from MRP", () => {
  expect(rateFromMrp(112, 12)).toBe("100");
  expect(rateFromMrp(30.5, 5)).toBe("29.05");
  expect(rateFromMrp(null, 12)).toBe("");
  expect(rateFromMrp(0, 12)).toBe("");
});
