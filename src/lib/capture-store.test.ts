import { expect, test } from "bun:test";
import { captureKey, wasInterrupted } from "./capture-store";

test("a picker opened shortly before a restart counts as interrupted", () => {
  const now = 1_000_000_000;
  expect(wasInterrupted(now - 60_000, now)).toBe(true);
  expect(wasInterrupted(now - 11 * 60_000, now)).toBe(false);
  expect(wasInterrupted(null, now)).toBe(false);
});
test("drafts are kept per person, shop and operation", () => {
  expect(captureKey("b1", "product", "u1")).not.toBe(captureKey("b1", "purchase", "u1"));
  expect(captureKey("b1", "product", "u1")).not.toBe(captureKey("b2", "product", "u1"));
});
