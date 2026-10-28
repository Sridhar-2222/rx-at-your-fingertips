import { expect, test } from "bun:test";
import { ROLE_IDS, roles, ui, isRoleId } from "./content";

test("exactly five roles in the agreed order", () => {
  expect(ROLE_IDS).toEqual(["chemist", "distributor", "patient", "hospital", "doctor"]);
});

test("every visible string has a non-empty Telugu translation different from English", () => {
  const all = [
    ...Object.values(ui),
    ...ROLE_IDS.flatMap((r) => [roles[r].name, roles[r].summary, ...roles[r].features.flatMap((f) => [f.title, f.desc])]),
  ];
  for (const s of all) {
    expect(s.te.trim().length).toBeGreaterThan(0);
    expect(s.te).not.toBe(s.en);
  }
});

test("unknown role slugs are rejected", () => {
  expect(isRoleId("admin")).toBe(false);
  expect(isRoleId("doctor")).toBe(true);
});

test("working links point at real pages; doctor has none; they point at real private pages", () => {
  const linked = ROLE_IDS.flatMap((r) => roles[r].features.filter((f) => f.to).map((f) => `${r}:${f.to}`));
  expect(linked).toEqual(["chemist:/shop-stock", "chemist:/shop-stock", "chemist:/orders", "chemist:/orders", "chemist:/shortages", "distributor:/orders", "distributor:/orders", "distributor:/orders", "distributor:/stock-import", "patient:/my-health", "patient:/my-health", "patient:/directory", "hospital:/directory"]);
  expect(roles.doctor.features.some((f) => f.to)).toBe(false);
});
