import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { CHEMIST_TILES, HOSPITAL_TILES, visibleTiles } from "./home-nav";
import { pageStays } from "./bot-only";

const tree = readFileSync(new URL("../routeTree.gen.ts", import.meta.url), "utf8");
const live = [...CHEMIST_TILES, ...HOSPITAL_TILES].filter((t) => t.status === "live");

test("home screens: 10 Chemist AI and 5 Hospital AI workspaces, planned ones hidden unless demo", () => {
  expect(CHEMIST_TILES).toHaveLength(10);
  expect(HOSPITAL_TILES).toHaveLength(5);
  expect(visibleTiles(CHEMIST_TILES, false).every((t) => t.status === "live")).toBe(true);
  expect(visibleTiles(HOSPITAL_TILES, true)).toHaveLength(5);
});

test("every live tile opens a page that exists and stays open in bot-only mode", () => {
  for (const t of live) {
    expect([t.href, pageStays(t.href)]).toEqual([t.href, true]);
    const base = "/" + t.href.split("/")[1];
    expect([t.href, tree.includes(`'${base}'`) || tree.includes(`'${t.href}'`)]).toEqual([t.href, true]);
  }
});

test("the two new homes stay open in bot-only mode", () => {
  expect(pageStays("/chemist-home")).toBe(true);
  expect(pageStays("/hospital-home")).toBe(true);
});
