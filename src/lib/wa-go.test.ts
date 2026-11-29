import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { GO_PATHS, goEmail, goErrorText, goPathOk, goText, isGoEmail, validGoCode } from "./wa-go";

const sql = readFileSync(new URL("../../supabase/migrations/20261129130000_wa_go_links.sql", import.meta.url), "utf8");
const tree = readFileSync(new URL("../routeTree.gen.ts", import.meta.url), "utf8");

test("the app and the database allow exactly the same screens", () => {
  const block = sql.slice(sql.indexOf("coalesce(p_path, '') in ("), sql.indexOf(");", sql.indexOf("coalesce(p_path, '') in (")));
  const inSql = [...block.matchAll(/'(\/[^']*)'/g)].map((m) => m[1]).sort();
  expect(inSql).toEqual([...GO_PATHS].sort());
});

test("every hand-off screen exists in the app", () => {
  for (const p of GO_PATHS) expect(tree.includes(`fullPath: '${p}'`) || tree.includes(`'${p}': `)).toBe(true);
});

test("only listed screens, never an outside address", () => {
  expect(goPathOk("/purchase-invoice")).toBe(true);
  expect(goPathOk("/push-setup")).toBe(false);
  expect(goPathOk("https://evil.example")).toBe(false);
  expect(goPathOk("//evil.example")).toBe(false);
  expect(goPathOk(undefined)).toBe(false);
});

test("codes are 24 URL-safe letters", () => {
  expect(validGoCode("abcdefghijklmnopqrstuv-_")).toBe(true);
  expect(validGoCode("abc")).toBe(false);
  expect(validGoCode("abcdefghijklmnopqrstuv+/")).toBe(false);
  expect(validGoCode(null)).toBe(false);
});

test("WhatsApp accounts get a fixed address that is not a real inbox", () => {
  const e = goEmail("ABCDEF00-0000-0000-0000-000000000001");
  expect(e).toBe("wa-abcdef00-0000-0000-0000-000000000001@wa.rxfingertip.invalid");
  expect(isGoEmail(e)).toBe(true);
  expect(isGoEmail("owner@gmail.com")).toBe(false);
});

test("an old link says go back to WhatsApp, in Telugu first", () => {
  expect(goErrorText("used_or_expired")).toBe(goText.expired);
  expect(goErrorText("server")).toBe(goText.failed);
  expect(goText.back.te.length).toBeGreaterThan(0);
});
