import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import {
  TENANT_ERRORS,
  assignmentMap,
  canChangeStatus,
  cleanDepartmentName,
  isNotLive,
  isValidDepartmentName,
  isValidDomain,
  normalizeDomain,
  parseBusinessId,
  tenantErrorKey,
} from "./tenant-admin";
import { domainStatusText, tenantErrorText, tenantUi } from "./tenant-admin-content";
import { PRIVATE_PATHS } from "./auth-content";
import { pendingForPath } from "./page-pending";

test("domains are normalised and checked like the database", () => {
  expect(normalizeDomain("  Shop-A.Example.com. ")).toBe("shop-a.example.com");
  expect(isValidDomain(" Shop-A.Example.com. ")).toBe(true);
  expect(isValidDomain("shop.example.co.in")).toBe(true);
  for (const bad of [
    "",
    "localhost",
    "not a domain",
    "-bad.example.com",
    "https://shop.example.com",
    "shop.example.c",
    "a..b.com",
    `${"a".repeat(64)}.com`,
  ]) {
    expect(isValidDomain(bad)).toBe(false);
  }
});

test("department names are trimmed and limited to 60 characters", () => {
  expect(cleanDepartmentName("  Billing   desk ")).toBe("Billing desk");
  expect(isValidDepartmentName("   ")).toBe(false);
  expect(isValidDepartmentName("x".repeat(60))).toBe(true);
  expect(isValidDepartmentName("x".repeat(61))).toBe(false);
});

test("pause/restore follows the server rules", () => {
  expect(canChangeStatus("owner", "admin", false)).toBe(true);
  expect(canChangeStatus("owner", "staff", false)).toBe(true);
  expect(canChangeStatus("admin", "staff", false)).toBe(true);
  expect(canChangeStatus("admin", "admin", false)).toBe(false);
  expect(canChangeStatus("owner", "owner", false)).toBe(false);
  expect(canChangeStatus("owner", "staff", true)).toBe(false);
  expect(canChangeStatus("staff", "staff", false)).toBe(false);
});

test("a missing database update reads as 'not switched on', not as an error", () => {
  expect(
    isNotLive({ code: "PGRST202", message: "Could not find the function public.save_department" }),
  ).toBe(true);
  expect(
    isNotLive({ code: "42703", message: "column business_members.status does not exist" }),
  ).toBe(true);
  expect(
    isNotLive({ message: "Could not find the table 'public.departments' in the schema cache" }),
  ).toBe(true);
  expect(isNotLive({ code: "P0001", message: "not_allowed" })).toBe(false);
  expect(isNotLive(null)).toBe(false);
  expect(tenantErrorKey({ code: "PGRST202", message: "x" })).toBe("not_live");
  expect(tenantErrorKey({ message: "duplicate_name" })).toBe("duplicate_name");
  expect(tenantErrorKey({ message: "something odd" })).toBe("generic");
});

test("every server error code has text in both languages", () => {
  for (const k of [...TENANT_ERRORS, "not_live", "generic"] as const) {
    expect(tenantErrorText[k].en.length).toBeGreaterThan(0);
    expect(tenantErrorText[k].te).toMatch(/[ఀ-౿]/);
  }
  for (const v of Object.values(tenantUi)) {
    expect(v.en.trim().length).toBeGreaterThan(0);
    expect(v.te).toMatch(/[ఀ-౿]/);
  }
  expect(domainStatusText("verified")).toBe(tenantUi.domainVerified);
  expect(domainStatusText("anything")).toBe(tenantUi.domainPending);
});

test("every server error code used by the migration is known to the screen", () => {
  const sql = readFileSync(
    new URL("../../supabase/migrations/20261103100000_tenant_foundation.sql", import.meta.url),
    "utf8",
  );
  const raised = new Set([...sql.matchAll(/raise exception '([a-z_]+)'/g)].map((m) => m[1]));
  for (const code of raised) {
    if (code === "bad_settings") continue; // settings have no screen yet
    expect(TENANT_ERRORS as readonly string[]).toContain(code);
  }
});

test("assignment map groups departments per person", () => {
  const m = assignmentMap([
    { user_id: "u1", department_id: "d1" },
    { user_id: "u1", department_id: "d2" },
    { user_id: "u2", department_id: "d1" },
  ]);
  expect([...(m.get("u1") ?? [])].sort()).toEqual(["d1", "d2"]);
  expect(m.get("u3")).toBeUndefined();
});

test("the ?b= link accepts only a business id", () => {
  expect(parseBusinessId("96000000-0000-0000-0000-00000000000A")).toBe(
    "96000000-0000-0000-0000-00000000000a",
  );
  expect(parseBusinessId("../x")).toBeUndefined();
  expect(parseBusinessId(42)).toBeUndefined();
});

test("business setup is a private, routed page with pending guidance", () => {
  expect(PRIVATE_PATHS as readonly string[]).toContain("/business-setup");
  expect(pendingForPath("/business-setup?b=x")).toEqual(["tenantSetup"]);
  const tree = readFileSync(new URL("../routeTree.gen.ts", import.meta.url), "utf8");
  expect(tree).toContain("/_authenticated/business-setup");
});
