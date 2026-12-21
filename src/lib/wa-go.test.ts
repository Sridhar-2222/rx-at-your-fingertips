import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { MENU_ROLES, ROLE_MENUS } from "../../whatsapp/smooth-responder-v36/rolemenu";
import { GO_PATHS, GO_VAULT_ROLES, goEmail, goErrorText, goPathOk, goText, goVaultRole, goCanRetry, goView, isGoEmail, isNeedPin, maskedNumber, validGoCode } from "./wa-go";

// The newest migration that (re)defines wa_go_path_ok is the one the database uses.
const migDir = new URL("../../supabase/migrations/", import.meta.url);
const sqlFile = readdirSync(migDir).filter((f) => f.endsWith(".sql")).sort()
  .filter((f) => readFileSync(new URL(f, migDir), "utf8").includes("function public.wa_go_path_ok")).pop()!;
const sql = readFileSync(new URL(sqlFile, migDir), "utf8");
const tree = readFileSync(new URL("../routeTree.gen.ts", import.meta.url), "utf8");

test("the app and the database allow exactly the same screens", () => {
  const block = sql.slice(sql.indexOf("coalesce(p_path, '') in ("), sql.indexOf(");", sql.indexOf("coalesce(p_path, '') in (")));
  const inSql = [...block.matchAll(/'(\/[^']*)'/g)].map((m) => m[1]).sort();
  expect(inSql).toEqual([...GO_PATHS].sort());
});

test("the database allows the same Store roles", () => {
  const m = /\^\/vault\/r\/\(([a-z|]+)\)\$/.exec(sql);
  expect(m?.[1].split("|").sort()).toEqual([...GO_VAULT_ROLES].sort());
});

test("every hand-off screen exists in the app", () => {
  for (const p of GO_PATHS) expect(tree.includes(`fullPath: '${p}'`) || tree.includes(`'${p}': `)).toBe(true);
  expect(tree.includes("fullPath: '/vault/r/$role'")).toBe(true);
});

test("role Store pages: only known roles, nothing after", () => {
  expect(goPathOk("/vault/r/chemist")).toBe(true);
  expect(goVaultRole("/vault/r/patient")).toBe("patient");
  expect(goPathOk("/vault/r/admin")).toBe(false);
  expect(goPathOk("/vault/r/chemist/x")).toBe(false);
  expect(goPathOk("/vault/r/")).toBe(false);
  expect(goVaultRole("/my-shops")).toBe(null);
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

test("bot v36 role-menu rows are chat words, never page links", () => {
  // v36: bot menus are chat only — no row carries a page path any more.
  for (const role of MENU_ROLES) for (const it of ROLE_MENUS[role].items) expect([role, "path" in it]).toEqual([role, false]);
});

test("goView: every failed link stays on the page with a message; only an ok claim continues; no automatic loop", () => {
  expect(goView(null, false)).toEqual({ kind: "message", error: "bad_code", canRetry: false }); // malformed
  expect(goView({ ok: false, error: "used_or_expired" }, true)).toEqual({ kind: "message", error: "used_or_expired", canRetry: false }); // expired / replayed
  expect(goView({ ok: false, error: "bad_code" }, true)).toEqual({ kind: "message", error: "bad_code", canRetry: false });
  expect(goView(null, true)).toEqual({ kind: "message", error: "server", canRetry: true }); // network error: one manual retry
  expect(goView({ ok: false, error: "not_set_up" }, true).kind).toBe("message");
  expect(goView({ ok: false, error: "account" }, true)).toEqual({ kind: "message", error: "account", canRetry: false });
  // valid Temple link and a non-Temple link both continue; the path is kept by the caller, never replaced
  expect(goView({ ok: true, token_hash: "x", path: "/temple/space" as never }, true)).toEqual({ kind: "continue" });
  expect(goView({ ok: true, token_hash: "x", path: "/transport" as never }, true)).toEqual({ kind: "continue" });
});

test("the /go page never sends a used, expired or bad link to another role's page (no silent /work fallback)", () => {
  const src = readFileSync(new URL("../routes/go.$code.tsx", import.meta.url), "utf8");
  expect(src.replace(/\/\/.*$/gm, "")).not.toContain('to: "/work"');
});

test("retry is offered only for server/not_set_up; the claimed path is what the page opens", () => {
  expect(goCanRetry("server")).toBe(true);
  expect(goCanRetry("not_set_up")).toBe(true);
  expect(goCanRetry("used_or_expired")).toBe(false);
  expect(goCanRetry("bad_code")).toBe(false);
  const src = readFileSync(new URL("../routes/go.$code.tsx", import.meta.url), "utf8");
  expect(src).toContain("to: a.path as FixedGoPath"); // destination comes from the server answer, never replaced
});

// One PIN (owner, 17 Dec 2026): a later bot link asks the person's own PIN first.
describe("bot link asks own PIN", () => {
  test("need_pin answer shows the PIN screen, not an error", () => {
    const a = { ok: false as const, need_pin: true as const, number_end: "3210" };
    expect(isNeedPin(a)).toBe(true);
    expect(goView(a, true)).toEqual({ kind: "pin" });
  });
  test("other answers are not need_pin", () => {
    expect(isNeedPin({ ok: false, error: "used_or_expired" })).toBe(false);
    expect(isNeedPin(null)).toBe(false);
  });
  test("number is masked, never whole", () => {
    expect(maskedNumber("3210")).toBe("••••3210");
    expect(maskedNumber(null)).toBe("");
    expect(maskedNumber("919876543210")).toBe("");
  });
});
