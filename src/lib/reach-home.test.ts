import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import {
  ALL_REACH_AREAS,
  reachArea,
  reachAreasFor,
  reachColumns,
  reachUi,
  uncoveredTasks,
} from "./reach-home";
import { safeNext } from "./auth-content";

const KINDS = ["chemist", "distributor", "hospital", "clinic", "patient"] as const;
const TELUGU = /[ఀ-౿]/;
const titles = (k: string) => reachAreasFor(k).map((a) => a.title.en);

test("each role gets its own Reach buttons, in the agreed number and order", () => {
  expect(titles("clinic")).toEqual(["Reach Your Patients"]);
  expect(titles("hospital")).toEqual([
    "Reach Your Patients",
    "Reach Your Departments",
    "Reach Your Accounts",
  ]);
  expect(titles("distributor")).toEqual(["Reach Your Chemists", "Reach Your Inventory"]);
  expect(titles("chemist")).toEqual([
    "Sell",
    "Buy",
    "Stock",
    "Order",
    "Patients",
    "Money",
    "Reports",
    "Staff",
    "Documents",
    "Learn",
  ]);
  expect(titles("patient")).toEqual([
    "My Records",
    "Medicines",
    "Order",
    "Doctors",
    "Hospitals & Labs",
    "Emergency",
    "Health Check",
    "Health News",
  ]);
});

test("ten chemist buttons use 2 × 5; nine-button homes 3 × 3; doctor one full-width button", () => {
  expect(reachColumns(reachAreasFor("chemist").length)).toBe(2);
  expect(reachColumns(reachAreasFor("patient").length)).toBe(2);
  expect(reachColumns(reachAreasFor("hospital").length)).toBe(3);
  expect(reachColumns(reachAreasFor("distributor").length)).toBe(2);
  expect(reachColumns(reachAreasFor("clinic").length)).toBe(1);
});

test("roles never share a Reach page, and ids are unique", () => {
  const ids = ALL_REACH_AREAS.map((a) => a.id);
  expect(new Set(ids).size).toBe(ids.length);
  for (const k of KINDS) for (const a of reachAreasFor(k)) expect(a.kind).toBe(k);
  expect(reachArea("doctor-patients")?.kind).toBe("clinic");
  expect(reachArea("nope")).toBeNull();
  expect(reachAreasFor("toString")).toEqual([]);
  expect(reachAreasFor(null)).toEqual([]);
});

test("nothing from the old home is lost: every old task opens from a Reach page", () => {
  for (const k of KINDS) expect(uncoveredTasks(k)).toEqual([]);
});

test("every linked item points at a screen that exists; Reach pages are allowed after sign-in", () => {
  const tree = readFileSync(new URL("../routeTree.gen.ts", import.meta.url), "utf8");
  for (const a of ALL_REACH_AREAS) {
    expect(tree).toContain("fullPath: '/reach/$area'");
    for (const i of a.items) if (i.to) expect(tree).toContain(`fullPath: '${i.to}'`);
    expect(safeNext(`/reach/${a.id}`)).toBe(`/reach/${a.id}` as never);
  }
});

test("every area has at least one working item and some honest Not-built-yet items exist", () => {
  for (const a of ALL_REACH_AREAS.filter(
    (x) => x.id !== "hospital-departments" && x.id !== "patient-globe",
  ))
    expect(a.items.some((i) => i.to)).toBe(true);
  expect(ALL_REACH_AREAS.flatMap((a) => a.items).some((i) => !i.to)).toBe(true);
});

test("all Reach text has real Telugu and fits a 360px phone", () => {
  for (const a of ALL_REACH_AREAS) {
    expect(a.title.en.length).toBeLessThanOrEqual(28);
    for (const s of [a.title, a.intro, ...a.items.flatMap((i) => [i.title, i.hint])]) {
      expect(TELUGU.test(s.te)).toBe(true);
      expect(s.te).not.toBe(s.en);
    }
    for (const i of a.items) {
      expect(i.title.en.length).toBeLessThanOrEqual(28);
      expect(i.hint.en.length).toBeLessThanOrEqual(60);
    }
  }
  for (const s of Object.values(reachUi)) expect(TELUGU.test(s.te)).toBe(true);
});

test("old chemist Reach links open their new button", () => {
  expect(reachArea("chemist-invoicing")?.id).toBe("chemist-sell");
  expect(reachArea("chemist-shop-stock")?.id).toBe("chemist-stock");
  expect(reachArea("chemist-accounting")?.id).toBe("chemist-money");
  expect(reachArea("chemist-documents")?.id).toBe("chemist-documents");
  expect(reachArea("patient-globe")?.id).toBe("patient-news");
  expect(reachArea("patient-documents")?.id).toBe("patient-records");
});

test("button pages show names only: explanations are kept for the Help page", () => {
  const page = readFileSync(
    new URL("../routes/_authenticated/reach.$area.tsx", import.meta.url),
    "utf8",
  );
  expect(page).not.toContain("area.intro");
  expect(page).not.toContain("item.hint");
  expect(page).toContain("<HelpLink />");
  const help = readFileSync(new URL("../routes/_authenticated/help.tsx", import.meta.url), "utf8");
  expect(help).toContain("a.intro");
  expect(help).toContain("i.hint");
});
