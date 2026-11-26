import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { cleanCode, parseCheck, parseShowCode, tradeOrderReady } from "./handover";

test("cleanCode keeps 4 digits", () => {
  expect(cleanCode(" 12-a34 9")).toBe("1234");
  expect(cleanCode("")).toBe("");
});

test("parseShowCode", () => {
  expect(parseShowCode({ ready: true, code: "0088" })).toEqual({ ready: true, code: "0088" });
  expect(parseShowCode({ ready: true, confirmed_at: "2026-11-26T10:00:00Z" })).toEqual({ ready: true, confirmedAt: "2026-11-26T10:00:00Z" });
  expect(parseShowCode({ ready: false })).toEqual({ ready: false });
  expect(parseShowCode({ ready: true, code: "12" })).toEqual({ ready: false });
  expect(parseShowCode(null)).toEqual({ ready: false });
});

test("parseCheck", () => {
  expect(parseCheck({ ok: true, already: true })).toEqual({ ok: true });
  expect(parseCheck({ ok: false, reason: "wrong", left: 3 })).toEqual({ ok: false, reason: "wrong", left: 3 });
  expect(parseCheck({ ok: false, reason: "locked" })).toEqual({ ok: false, reason: "locked" });
  expect(parseCheck({ ok: false, reason: "weird" })).toEqual({ ok: false, reason: "failed" });
  expect(parseCheck(undefined)).toEqual({ ok: false, reason: "failed" });
});

test("ready states match the database", () => {
  expect(["accepted", "part_fulfilled", "billed"].every(tradeOrderReady)).toBe(true);
  expect(["submitted", "rejected", "cancelled"].some(tradeOrderReady)).toBe(false);
  const sql = readFileSync("supabase/migrations/20261126044329_handover_codes.sql", "utf8");
  expect(sql).toContain("o.status in ('accepted', 'part_fulfilled', 'billed')");
});

test("code is never sent anywhere and the provider never reads it", () => {
  const sql = readFileSync("supabase/migrations/20261126044329_handover_codes.sql", "utf8");
  expect(sql).toContain("revoke all on public.handover_codes from public, anon, authenticated");
  expect(sql).toMatch(/is distinct from 'customer' then raise exception 'not_allowed'/);
  expect(sql.replace(/--.*$/gm, "")).not.toMatch(/whatsapp|sms|net\.http/i);
});
