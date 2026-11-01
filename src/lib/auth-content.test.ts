import { expect, test } from "bun:test";
import { authUi, errorKey, pilotDeviceAccessEnabled, roleLabel } from "./auth-content";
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
