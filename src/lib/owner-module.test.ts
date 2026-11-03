import { expect, test } from "bun:test";
import { isOwnerModule, moduleHome, moduleKind, OWNER_MODULES, showOwnerSwitch } from "./owner-module";
test("only a signed-in caller and an error-free boolean true show the switch", () => {
  expect(showOwnerSwitch(true, true, null)).toBe(true);
  for (const data of [false, null, undefined, "true", 1]) expect(showOwnerSwitch(true, data, null)).toBe(false);
  expect(showOwnerSwitch(false, true, null)).toBe(false);
  expect(showOwnerSwitch(true, true, new Error("offline"))).toBe(false);
});
test("owner module list is exactly the five approved modules", () => {
  expect(OWNER_MODULES).toEqual(["chemist", "distributor", "hospital", "doctor", "patient"]);
  for (const value of OWNER_MODULES) expect(isOwnerModule(value)).toBe(true);
  for (const value of ["owner", "admin", "clinic", "other", "toString", null]) expect(isOwnerModule(value)).toBe(false);
});
test("patient uses health home, others use their workspace home; doctor matches clinic kind", () => {
  expect(moduleHome("patient")).toBe("/my-health");
  for (const role of ["chemist", "distributor", "hospital", "doctor"] as const) expect(moduleHome(role)).toBe("/pharmacy");
  expect(moduleKind("doctor")).toBe("clinic"); expect(moduleKind("chemist")).toBe("chemist"); expect(moduleKind("unknown")).toBeNull();
});