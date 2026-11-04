import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { CHEMIST_MENUS, SCREEN_NAME, menuFromHash, menuUi, readyCount } from "./chemist-menus";
import { tasksFor } from "./role-home";

const TELUGU = /[ఀ-౿]/;

test("nine menus in the agreed order, for a 3 × 3 grid", () => {
  expect(CHEMIST_MENUS.map((m) => m.title.en)).toEqual([
    "Reach Patient",
    "Reach Stockist",
    "Reach Stock in Your Shop",
    "Invoice & Billing",
    "Purchase Entry",
    "Your Vault",
    "Stock Data & Reports",
    "Prescription Details",
    "Globe",
  ]);
  expect(new Set(CHEMIST_MENUS.map((m) => m.key)).size).toBe(9);
});

test("every menu has at least the eight agreed items", () => {
  for (const m of CHEMIST_MENUS) expect(m.items.length).toBeGreaterThanOrEqual(8);
});

test("every existing chemist screen is reachable from a menu", () => {
  const linked = new Set(CHEMIST_MENUS.flatMap((m) => m.items.map((i) => i.to)));
  for (const task of tasksFor("chemist")) expect(linked.has(task.to)).toBe(true);
});

test("every linked item opens a screen that exists", () => {
  const tree = readFileSync(new URL("../routeTree.gen.ts", import.meta.url), "utf8");
  for (const m of CHEMIST_MENUS)
    for (const i of m.items) if (i.to) expect(tree).toContain(`fullPath: '${i.to}'`);
  for (const path of Object.keys(SCREEN_NAME)) expect(tree).toContain(`fullPath: '${path}'`);
});

test("unbuilt items stay marked, never linked", () => {
  const unbuilt = CHEMIST_MENUS.flatMap((m) => m.items.filter((i) => i.to === null).map((i) => i.title.en));
  for (const name of ["GST Calculation", "Profit and Margin Report", "Extract Medicine Names", "Google Sheets"])
    expect(unbuilt).toContain(name);
});

test("ready count matches linked items", () => {
  const stock = CHEMIST_MENUS.find((m) => m.key === "stock")!;
  expect(readyCount(stock)).toBe(stock.items.length);
  const globe = CHEMIST_MENUS.find((m) => m.key === "globe")!;
  expect(readyCount(globe)).toBe(3);
});

test("hash picks a menu; anything else is the dashboard", () => {
  expect(menuFromHash("#stock")?.key).toBe("stock");
  expect(menuFromHash("rx")?.key).toBe("rx");
  expect(menuFromHash("")).toBeNull();
  expect(menuFromHash("#toString")).toBeNull();
  expect(menuFromHash(undefined)).toBeNull();
});

test("all text has real Telugu, different from English, and fits a phone", () => {
  const all = [
    ...Object.values(menuUi),
    ...Object.values(SCREEN_NAME),
    ...CHEMIST_MENUS.flatMap((m) => [m.title, m.hint, ...m.items.map((i) => i.title)]),
  ];
  for (const s of all) {
    expect(s.en.trim().length).toBeGreaterThan(0);
    expect(TELUGU.test(s.te)).toBe(true);
    expect(s.te).not.toBe(s.en);
  }
  for (const m of CHEMIST_MENUS) {
    expect(m.title.en.length).toBeLessThanOrEqual(26);
    for (const i of m.items) expect(i.title.en.length).toBeLessThanOrEqual(32);
  }
});
