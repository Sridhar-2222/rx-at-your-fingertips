import { expect, test } from "bun:test";
import {
  isPilotShop,
  pilotShopForEmail,
  retryAfterReconnect,
  SessionLostError,
  type SessionState,
} from "./pilot-session";

test("shared pilot shop accounts are recognised by their account email", () => {
  expect(pilotShopForEmail("pilot-101@pilot.rxfingertip.app")).toBe("33");
  expect(pilotShopForEmail(" PILOT-102@pilot.rxfingertip.app ")).toBe("mega");
  expect(pilotShopForEmail("pilot-103@pilot.rxfingertip.app")).toBeNull();
  expect(pilotShopForEmail("someone@gmail.com")).toBeNull();
  expect(pilotShopForEmail(undefined)).toBeNull();
  expect(isPilotShop("33")).toBe(true);
  expect(isPilotShop("mega")).toBe(true);
  expect(isPilotShop("101")).toBe(false);
});

function fakes(state: SessionState, reconnectOk: boolean) {
  const calls = { state: 0, reconnect: 0 };
  return {
    calls,
    deps: {
      sessionState: async () => (calls.state++, state),
      reconnect: async () => (calls.reconnect++, reconnectOk),
    },
  };
}

test("a save that works is not retried", async () => {
  const f = fakes("live", true);
  let runs = 0;
  expect(await retryAfterReconnect(async () => ++runs, f.deps)).toBe(1);
  expect(f.calls).toEqual({ state: 0, reconnect: 0 });
});

test("a real error while still signed in is shown as it is, without reconnecting", async () => {
  const f = fakes("live", true);
  await expect(
    retryAfterReconnect(async () => {
      throw new Error("bad_qty");
    }, f.deps),
  ).rejects.toThrow("bad_qty");
  expect(f.calls.reconnect).toBe(0);
});

test("offline is not treated as signed out", async () => {
  const f = fakes("offline", true);
  await expect(
    retryAfterReconnect(async () => {
      throw new Error("network");
    }, f.deps),
  ).rejects.toThrow("network");
  expect(f.calls.reconnect).toBe(0);
});

test("signed out: reconnects once and the save runs again", async () => {
  const f = fakes("gone", true);
  let runs = 0;
  const result = await retryAfterReconnect(async () => {
    runs += 1;
    if (runs === 1) throw new Error("permission denied for function save_chemist_capture");
    return "saved";
  }, f.deps);
  expect(result).toBe("saved");
  expect(runs).toBe(2);
  expect(f.calls.reconnect).toBe(1);
});

test("signed out and cannot reconnect: a clear signed-out error, not 'not allowed'", async () => {
  const f = fakes("gone", false);
  let runs = 0;
  await expect(
    retryAfterReconnect(async () => {
      runs += 1;
      throw new Error("not_allowed");
    }, f.deps),
  ).rejects.toBeInstanceOf(SessionLostError);
  expect(runs).toBe(1);
});

test("a second failure after reconnecting is shown, never retried again", async () => {
  const f = fakes("gone", true);
  let runs = 0;
  await expect(
    retryAfterReconnect(async () => {
      runs += 1;
      throw new Error(`fail ${runs}`);
    }, f.deps),
  ).rejects.toThrow("fail 2");
  expect(runs).toBe(2);
});

import { isDeviceAccount, needsWelcome, skipWelcome, welcomeSkipKey, welcomeSkipped } from "./pilot-session";

test("phone-only test accounts are recognised; shared shop and real emails are not", () => {
  expect(isDeviceAccount("device-0f8c2a4e-1b2c-4d5e-8f90-123456789abc@pilot.rxfingertip.app")).toBe(true);
  expect(isDeviceAccount("pilot-101@pilot.rxfingertip.app")).toBe(false);
  expect(isDeviceAccount("device-x@gmail.com")).toBe(false);
  expect(isDeviceAccount(null)).toBe(false);
});

test("Welcome is asked once; Skip stops it on this phone, per account, without any account change", () => {
  const store = new Map<string, string>();
  (globalThis as { window?: unknown }).window = {
    localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) },
  };
  expect(needsWelcome({ accountType: null, memberships: 0, skipped: welcomeSkipped("user-a") })).toBe(true);
  skipWelcome("user-a");
  expect(needsWelcome({ accountType: null, memberships: 0, skipped: welcomeSkipped("user-a") })).toBe(false);
  // a second account on the same phone (or another phone) is separate
  expect(welcomeSkipped("user-b")).toBe(false);
  expect(welcomeSkipKey("user-a")).not.toBe(welcomeSkipKey("user-b"));
  // a known patient or a shop member is never sent to Welcome
  expect(needsWelcome({ accountType: "patient", memberships: 0, skipped: false })).toBe(false);
  expect(needsWelcome({ accountType: null, memberships: 1, skipped: false })).toBe(false);
  delete (globalThis as { window?: unknown }).window;
});
