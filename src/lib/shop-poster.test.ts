import { expect, test } from "bun:test";
import { isShopId, POSTER_STEPS, posterUi } from "./shop-poster";

test("poster text exists in both languages", () => {
  for (const [k, v] of Object.entries(posterUi)) {
    expect(v.en.trim().length, k).toBeGreaterThan(0);
    expect(v.te.trim().length, k).toBeGreaterThan(0);
    expect(v.te, k).not.toBe(v.en);
  }
  expect(POSTER_STEPS.length).toBe(3);
});

test("only a UUID is accepted as shop id", () => {
  expect(isShopId("10000000-0000-0000-0000-00000000000a")).toBe(true);
  expect(isShopId("abc")).toBe(false);
  expect(isShopId("<script>")).toBe(false);
  expect(isShopId(undefined)).toBe(false);
});
