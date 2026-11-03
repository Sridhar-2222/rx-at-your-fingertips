import { expect, test } from "bun:test";
import { authUi, errorKey, matchesTestLogin, pilotDeviceAccessEnabled, roleLabel, TEST_LOGIN_ROLES, TEST_LOGIN_ROLE_CODES, testLoginConfig } from "./auth-content";
import { DEFAULT_LANG } from "./i18n";

test("Telugu is the default language", () => expect(DEFAULT_LANG).toBe("te"));
test("every sign-in text has Telugu", () => {
  for (const v of [...Object.values(authUi), ...Object.values(roleLabel)]) expect(v.te.length).toBeGreaterThan(0);
});
test("server refusals map to friendly messages", () => {
  expect(errorKey("not_allowed")).toBe("not_allowed");
  expect(errorKey("user_not_found")).toBe("user_not_found");
  expect(errorKey("weird")).toBe("generic");
});

test("device-bound pilot access is opt-in and off by default", () => {
  expect(pilotDeviceAccessEnabled(undefined)).toBe(false);
  expect(pilotDeviceAccessEnabled("true")).toBe(false);
  expect(pilotDeviceAccessEnabled("enabled")).toBe(true);
});

import { ACCOUNT_TYPES, workspaceKind } from "./auth-content";
test("all five client types can register", () => {
  expect([...ACCOUNT_TYPES].sort()).toEqual(["chemist", "distributor", "doctor", "hospital", "patient"]);
});
test("patients get no business workspace; doctors get a clinic", () => {
  expect(workspaceKind.patient).toBeNull();
  expect(workspaceKind.doctor).toBe("clinic");
});

import { safeNext } from "./auth-content";
test("after sign-in only private app pages are allowed as destination", () => {
  expect(safeNext("/orders")).toBe("/orders");
  expect(safeNext("https://evil.example")).toBeUndefined();
  expect(safeNext("//evil.example")).toBeUndefined();
  expect(safeNext("/")).toBeUndefined();
});

import { roleForPath as rfp } from "./auth-content";
test("pilot: private pages open as the right kind of account", () => {
  expect(rfp("/shop-stock")).toBe("chemist");
  expect(rfp("/stock-review")).toBe("chemist");
  expect(rfp("/stock-import")).toBe("distributor");
  expect(rfp("/my-health")).toBe("patient");
  expect(rfp("/my-shops")).toBe("patient");
  expect(rfp("/my-medicines")).toBe("patient");
  expect(rfp("/directory-admin")).toBe("hospital");
  expect(rfp("/pharmacy")).toBeNull();
  expect(rfp(undefined)).toBeNull();
});

test("test sign-in is off unless VITE_TEST_LOGIN is exactly enabled", () => {
  expect(testLoginConfig({}).enabled).toBe(false);
  expect(testLoginConfig({ VITE_TEST_LOGIN: "true" }).enabled).toBe(false);
  const on = testLoginConfig({ VITE_TEST_LOGIN: "enabled" });
  expect(on.enabled).toBe(true);
  expect(on.handle).toBe("abcde");
  expect(on.code).toBe("12345");
});
test("test sign-in handle and code can be overridden by env", () => {
  const cfg = testLoginConfig({ VITE_TEST_LOGIN: "enabled", VITE_TEST_LOGIN_HANDLE: "Owner", VITE_TEST_LOGIN_CODE: "9090" });
  expect(cfg.handle).toBe("owner");
  expect(cfg.code).toBe("9090");
});
test("test login matches only the exact handle (case-insensitive) and code, and only when enabled", () => {
  const cfg = testLoginConfig({ VITE_TEST_LOGIN: "enabled" });
  expect(matchesTestLogin("ABCDE", "12345", cfg)).toBe(true);
  expect(matchesTestLogin(" abcde ", " 12345 ", cfg)).toBe(true);
  expect(matchesTestLogin("abcde", "00000", cfg)).toBe(false);
  expect(matchesTestLogin("other", "12345", cfg)).toBe(false);
  expect(matchesTestLogin("abcde", "12345", testLoginConfig({}))).toBe(false);
});
test("every test-login role maps to a seeded pilot demo code", () => {
  for (const role of TEST_LOGIN_ROLES) {
    expect(TEST_LOGIN_ROLE_CODES[role]).toMatch(/^[0-9]{3,8}$/);
  }
});
