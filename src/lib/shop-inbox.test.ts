import { expect, test } from "bun:test";
import { badgeText, inboxCounts, siUi } from "./shop-inbox";

test("all text has English and Telugu with matching placeholders", () => {
  for (const [k, v] of Object.entries(siUi)) {
    expect(v.en.trim().length, k).toBeGreaterThan(0);
    expect(v.te.trim().length, k).toBeGreaterThan(0);
    expect((v.te.match(/\{\w+\}/g) ?? []).sort(), k).toEqual((v.en.match(/\{\w+\}/g) ?? []).sort());
  }
});

test("counts only waiting pre-orders and unopened shares", () => {
  const pre = [
    { status: "requested" },
    { status: "requested" },
    { status: "ready" },
    { status: "collected" },
    { status: "cancelled" },
  ];
  const sh = [{ view_count: 0 }, { view_count: 3 }];
  expect(inboxCounts(pre, sh)).toEqual({ waiting: 2, unopened: 1, total: 3 });
  expect(inboxCounts([], [])).toEqual({ waiting: 0, unopened: 0, total: 0 });
});

test("badge caps at 99+", () => {
  expect(badgeText(7)).toBe("7");
  expect(badgeText(99)).toBe("99");
  expect(badgeText(150)).toBe("99+");
});
