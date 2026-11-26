import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { guardNumber, reasonText, REASON_UI, sortGuard, type GuardRow } from "./wa-guard";

const row = (number: string, status: GuardRow["status"], last_at: string): GuardRow =>
  ({ number, status, reasons: ["link"], source: "bot", hits: 1, first_at: last_at, last_at, reviewed_at: null, note: null, last_message_at: null });

describe("wa-guard (owner view)", () => {
  test("numbers follow the database rule", () => {
    expect(guardNumber("98765 43210")).toBe("919876543210");
    expect(guardNumber("+91 98765-43210")).toBe("919876543210");
    expect(guardNumber("12")).toBeNull();
    expect(guardNumber("")).toBeNull();
  });
  test("reason words in both languages; unknown dropped", () => {
    expect(reasonText(["link", "otp"], "en")).toBe("sent a link · asked for OTP");
    expect(reasonText(["flood", "weird"], "te")).toBe("చాలా మెసేజ్‌లు");
  });
  test("waiting first, then blocked, then cleared, newest first", () => {
    const out = sortGuard([row("1", "cleared", "2026-11-26T10:00:00Z"), row("2", "flagged", "2026-11-26T09:00:00Z"),
      row("3", "blocked", "2026-11-26T11:00:00Z"), row("4", "flagged", "2026-11-26T12:00:00Z")]);
    expect(out.map((r) => r.number)).toEqual(["4", "2", "3", "1"]);
  });
  test("the app knows every reason the database allows, and the bot signals", () => {
    const sql = readFileSync("supabase/migrations/20261126183000_wa_guard.sql", "utf8");
    const allowed = /reasons <@ array\[([^\]]+)\]/.exec(sql)![1]!.match(/'([a-z]+)'/g)!.map((x) => x.slice(1, -1));
    expect(allowed.sort()).toEqual(Object.keys(REASON_UI).sort());
    const bot = readFileSync("whatsapp/smooth-responder-v18/guard.ts", "utf8");
    expect(/export type Signal = ([^;]+);/.exec(bot)![1]!.match(/"([a-z]+)"/g)!.map((x) => x.slice(1, -1)).sort()).toEqual(["bank", "link", "money", "otp"]);
  });
});
