import { expect, test } from "bun:test";
import {
  addDismissed,
  alertKey,
  paUi,
  parseDismissed,
  pickupAlerts,
  type AlertOrder,
} from "./pickup-alerts";

const NOW = Date.parse("2026-10-29T12:00:00Z");
const o = (id: string, status: string, updated_at: string): AlertOrder => ({
  id,
  shop_name: "Shop",
  status,
  shop_reply: null,
  updated_at,
  items: [],
});

test("all text has English and Telugu with matching placeholders", () => {
  for (const [k, v] of Object.entries(paUi)) {
    expect(v.en.trim().length, k).toBeGreaterThan(0);
    expect(v.te.trim().length, k).toBeGreaterThan(0);
    expect((v.te.match(/\{\w+\}/g) ?? []).sort(), k).toEqual((v.en.match(/\{\w+\}/g) ?? []).sort());
  }
});

test("ready always shows, unavailable only for 2 days, others never; ready first", () => {
  const rows = [
    o("a", "requested", "2026-10-29T11:00:00Z"),
    o("b", "ready", "2026-10-28T10:00:00Z"),
    o("c", "unavailable", "2026-10-29T09:00:00Z"),
    o("d", "unavailable", "2026-10-26T09:00:00Z"),
    o("e", "ready", "2026-10-29T10:00:00Z"),
    o("f", "collected", "2026-10-29T11:30:00Z"),
  ];
  expect(pickupAlerts(rows, new Set(), NOW).map((x) => `${x.id}:${x.kind}`)).toEqual([
    "e:ready",
    "b:ready",
    "c:unavailable",
  ]);
});

test("Got it hides an alert until the shop updates the order again", () => {
  const r = o("b", "ready", "2026-10-28T10:00:00Z");
  const dismissed = new Set([alertKey(r)]);
  expect(pickupAlerts([r], dismissed, NOW)).toEqual([]);
  expect(pickupAlerts([{ ...r, updated_at: "2026-10-29T10:00:00Z" }], dismissed, NOW).length).toBe(
    1,
  );
});

test("dismissed list is bounded and parsed safely", () => {
  expect(addDismissed(["x", "y"], "y")).toEqual(["y", "x"]);
  expect(
    addDismissed(
      Array.from({ length: 100 }, (_, i) => `k${i}`),
      "new",
    ).length,
  ).toBe(100);
  expect(parseDismissed('["a",1,"b"]')).toEqual(["a", "b"]);
  expect(parseDismissed("not json")).toEqual([]);
  expect(parseDismissed(null)).toEqual([]);
});
