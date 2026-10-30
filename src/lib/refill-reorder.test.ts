import { expect, test } from "bun:test";
import { cycleRequestId, parseQty, reorderName, rrUi, showReorder } from "./refill-reorder";

test("all text has English and Telugu with matching placeholders", () => {
  for (const [k, v] of Object.entries(rrUi)) {
    expect(v.en.trim().length, k).toBeGreaterThan(0);
    expect(v.te.trim().length, k).toBeGreaterThan(0);
    expect((v.te.match(/\{\w+\}/g) ?? []).sort(), k).toEqual((v.en.match(/\{\w+\}/g) ?? []).sort());
  }
});

test("re-order shows from 3 days before due and when overdue", () => {
  expect(showReorder(4)).toBe(false);
  expect(showReorder(3)).toBe(true);
  expect(showReorder(0)).toBe(true);
  expect(showReorder(-10)).toBe(true);
});

test("line name includes dose and stays within 120 characters", () => {
  expect(reorderName("  Dolo   650 ", " 1 tab ")).toBe("Dolo 650 (1 tab)");
  expect(reorderName("Pan 40", null)).toBe("Pan 40");
  expect(reorderName("x".repeat(100), "y".repeat(60)).length).toBe(100);
  expect(reorderName("x".repeat(130), null).length).toBe(120);
});

test("quantity must be a whole number 1-1000", () => {
  expect(parseQty("2")).toBe(2);
  expect(parseQty(" 10 ")).toBe(10);
  expect(parseQty("0")).toBeNull();
  expect(parseQty("1.5")).toBeNull();
  expect(parseQty("1001")).toBeNull();
  expect(parseQty("two")).toBeNull();
});

test("request id is a stable UUID per medicine, cycle and shop", async () => {
  const a = await cycleRequestId("m1", "2026-10-01", "s1");
  expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  expect(await cycleRequestId("m1", "2026-10-01", "s1")).toBe(a);
  expect(await cycleRequestId("m1", "2026-10-31", "s1")).not.toBe(a);
  expect(await cycleRequestId("m1", "2026-10-01", "s2")).not.toBe(a);
});
