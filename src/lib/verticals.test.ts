import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { ACCOUNT_TYPES, safeNext } from "./auth-content";
import {
  isVertical,
  membersForVertical,
  VERTICALS,
  verticalForwardText,
  verticalManifest,
  verticalPath,
} from "./verticals";

test("one vertical per account type; their separate installs are retired (PR #367), so pages use the main manifest", () => {
  expect([...VERTICALS].sort()).toEqual([...ACCOUNT_TYPES].sort());
  // savedVertical() is always null now, so app-install and /vault fall back to the main manifest, which must exist.
  expect(verticalManifest(null)).toBe("/manifest.webmanifest");
  expect(JSON.parse(readFileSync("public/manifest.webmanifest", "utf8")).name).toBeTruthy();
  expect(isVertical("doctor")).toBe(true);
  expect(isVertical("admin")).toBe(false);
});

test("forward text carries the app's own link", () => {
  expect(verticalForwardText("chemist", "en")).toContain(
    "https://rx-fingertip.lovable.app/chemist",
  );
  expect(verticalForwardText("doctor", "te")).toContain("Rx డాక్టర్");
});

test("a separate app never falls back to another department's workspaces", () => {
  const ms = [{ businesses: { kind: "chemist" } }, { businesses: { kind: "clinic" } }];
  expect(membersForVertical(ms, "doctor")).toEqual([{ businesses: { kind: "clinic" } }]);
  expect(membersForVertical(ms, "distributor")).toEqual([]);
  expect(membersForVertical(ms, "hospital")).toEqual([]);
  expect(membersForVertical(ms, null)).toEqual(ms);
});


test("each role survives sign-in and Home as its own forwardable app", () => {
  const paths = VERTICALS.map(verticalPath);
  expect(new Set(paths).size).toBe(5);
  for (const v of VERTICALS) {
    expect(safeNext(verticalPath(v))).toBe(`/${v}`);
    expect(verticalForwardText(v, "en")).toContain(verticalPath(v));
  }
  expect(safeNext("//example.com/distributor")).toBeUndefined();
});
