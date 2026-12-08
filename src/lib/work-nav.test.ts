import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { pageStays } from "./bot-only";
import { ALL_ITEMS, DOORS, TABS, visible } from "./work-nav";

const tree = readFileSync(new URL("../routeTree.gen.ts", import.meta.url), "utf8");
const fullPaths = new Set([...tree.matchAll(/'(\/[^']*)': typeof /g)].map((m) => m[1]));

test("every live tile and tab points at a real route (no dead buttons)", () => {
  for (const i of ALL_ITEMS.filter((x) => x.status === "live")) expect(fullPaths.has(i.href), i.href).toBe(true);
});
test("the two doors are live; planned items are hidden unless demo mode", () => {
  expect(DOORS.every((d) => d.status === "live")).toBe(true);
  expect(visible(TABS, false).map((t) => t.id)).toEqual(["home", "earnings"]);
  expect(visible(TABS, true).length).toBe(TABS.length);
});
test("ids are unique and every item has Telugu and English labels", () => {
  expect(new Set(ALL_ITEMS.map((i) => i.id)).size).toBe(ALL_ITEMS.length);
  for (const i of ALL_ITEMS) { expect(i.te.length).toBeGreaterThan(0); expect(i.en.length).toBeGreaterThan(0); }
});

test("bot-only mode keeps /work and every live tile open", () => {
  expect(pageStays("/work")).toBe(true);
  for (const i of ALL_ITEMS) if (i.status === "live") expect(pageStays(i.href!)).toBe(true);
});
