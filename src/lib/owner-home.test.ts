import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { OWNER_SECTIONS, ownerItems, ownerSections } from "./owner-home";
import { safeNext } from "./auth-content";

const TE = /[ఀ-౿]/;

test("twelve owner sections, each with Telugu and English", () => {
  expect(OWNER_SECTIONS.map((s) => s.title.en)).toEqual([
    "My Pharmacies", "My Distribution", "My Customers", "My Bills", "My Bharose Store", "My Hospitals",
    "My Doctors", "My Medicines", "My WhatsApp", "My Business Reports", "My Team & Access", "My Settings",
  ]);
  for (const s of OWNER_SECTIONS) for (const x of [s.title, ...s.items.map((i) => i.title)]) {
    expect(TE.test(x.te)).toBe(true);
    expect(x.en.length).toBeLessThanOrEqual(30);
  }
});

test("every item opens a screen that exists; owner pages are allowed after sign-in", () => {
  const tree = readFileSync(new URL("../routeTree.gen.ts", import.meta.url), "utf8");
  expect(tree).toContain("fullPath: '/owner/$section'");
  for (const s of OWNER_SECTIONS) {
    for (const i of s.items) expect(tree).toContain(`fullPath: '${i.to}'`);
    expect(safeNext(`/owner/${s.id}`)).toBe(`/owner/${s.id}` as never);
  }
  expect(safeNext("/owner")).toBe("/owner" as never);
});

test("a person sees only sections for the kinds of business they belong to", () => {
  const dist = ownerSections(["distributor"]).map((s) => s.id);
  expect(dist).toContain("distribution");
  expect(dist).not.toContain("pharmacies");
  expect(dist).not.toContain("hospitals");
  const chem = ownerSections(["chemist"]).map((s) => s.id);
  expect(chem).toContain("pharmacies");
  expect(chem).not.toContain("distribution");
  const both = ownerSections(["chemist", "distributor", "hospital"]);
  expect(both).toHaveLength(12);
  expect(ownerSections([])).toEqual([]); // patients without a business see nothing here
  const bills = OWNER_SECTIONS.find((s) => s.id === "bills")!;
  expect(ownerItems(bills, ["distributor"]).map((i) => i.to)).not.toContain("/purchase-invoice");
});
