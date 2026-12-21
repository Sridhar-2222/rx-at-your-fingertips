import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { cleanPin, freshSignIn, maskPin, parsePin, parseUnlock, PEEK_MS, unlockKey, offerNewPin, pinUi } from "./my-pin";

test("cleanPin", () => { expect(cleanPin("12a3-45")).toBe("1234"); });
test("parsePin", () => {
  expect(parsePin({ pin: "0042" })).toBe("0042");
  expect(parsePin({ pin: "42" })).toBeNull();
  expect(parsePin(null)).toBeNull();
});
test("parseUnlock", () => {
  expect(parseUnlock({ ok: true })).toEqual({ ok: true });
  expect(parseUnlock({ ok: false, reason: "wrong", left: 2 })).toEqual({ ok: false, reason: "wrong", left: 2 });
  expect(parseUnlock({ ok: false, reason: "locked" })).toEqual({ ok: false, reason: "locked" });
  expect(parseUnlock("x")).toEqual({ ok: false, reason: "failed" });
});
test("freshSignIn: only within 10 minutes of the email sign-in", () => {
  const now = Date.parse("2026-11-26T10:00:00Z");
  expect(freshSignIn("2026-11-26T09:55:00Z", now)).toBe(true);
  expect(freshSignIn("2026-11-26T09:40:00Z", now)).toBe(false);
  expect(freshSignIn("2026-11-26T10:05:00Z", now)).toBe(false);
  expect(freshSignIn(undefined, now)).toBe(false);
});
test("unlock is per person", () => { expect(unlockKey("a")).not.toBe(unlockKey("b")); });
test("database: PINs never readable, lock after 5, handovers use the customer's PIN", () => {
  const sql = readFileSync("supabase/migrations/20261126045953_my_pin.sql", "utf8");
  expect(sql).toContain("revoke all on public.user_pins from public, anon, authenticated");
  expect(sql).toContain("revoke execute on function public.pin_of(uuid) from public, anon, authenticated");
  expect(sql).toMatch(/unlock_fails \+ 1 >= 5 then now\(\) \+ interval '15 minutes'/);
  expect(sql).toContain("'code', public.pin_of(auth.uid())");
  expect(sql.replace(/--.*$/gm, "")).not.toMatch(/whatsapp|sms|net\.http/i);
});
test("every signed-in screen goes through the PIN gate", () => {
  const route = readFileSync("src/routes/_authenticated/route.tsx", "utf8");
  expect(route).toContain("<PinGate><Outlet /></PinGate>");
});

test("PIN bar is masked by default (security correction 7 Dec 2026)", () => {
  expect(maskPin("5389")).toBe("••••");
  expect(maskPin("5389")).not.toContain("5");
  expect(PEEK_MS).toBe(10_000);
});

test("after an email sign-in, a person with a PIN is offered a new one once (owner, 21 Dec 2026)", () => {
  expect(offerNewPin("1", true, true)).toBe(true);
  expect(offerNewPin(null, true, true)).toBe(false);   // not an email sign-in
  expect(offerNewPin("1", false, true)).toBe(false);   // no PIN yet: the normal "set your PIN" screen shows
  expect(offerNewPin("1", true, false)).toBe(false);   // old sign-in: ask the PIN as usual
  expect(pinUi.forgotOwn.en).not.toMatch(/WhatsApp/);
  expect(pinUi.forgotOwn.en).toMatch(/email code/);
});
