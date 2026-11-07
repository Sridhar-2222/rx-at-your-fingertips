import { expect, test } from "bun:test";
import { DEFAULT_SHARE, parseShare, shareLeft, shareUi } from "./claude-share";

test("share left never goes below zero", () => {
  expect(shareLeft(120, DEFAULT_SHARE)).toBe(380);
  expect(shareLeft(600, 500)).toBe(0);
});
test("limits must be whole numbers from 0 to 100000", () => {
  expect(parseShare("750")).toBe(750);
  expect(parseShare(" 0 ")).toBe(0);
  for (const bad of ["", "-5", "2.5", "abc", "100001", "1e3"]) expect(parseShare(bad)).toBeNull();
});
test("every share text has Telugu", () => {
  for (const v of Object.values(shareUi)) expect(v.te.length).toBeGreaterThan(0);
});
