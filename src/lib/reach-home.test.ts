import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import {
  ALL_REACH_AREAS,
  reachArea,
  reachAreasFor,
  reachColumns,
  reachUi,
  uncoveredTasks,
  visibleReachAreas,
} from "./reach-home";
import { safeNext } from "./auth-content";

const KINDS = ["chemist", "distributor", "hospital", "clinic", "patient"] as const;
const TELUGU = /[ఀ-౿]/;
const titles = (k: string) => reachAreasFor(k).map((a) => a.title.en);

test("each role gets its own Reach buttons, in the agreed number and order", () => {
  expect(titles("clinic")).toEqual([
    "Profile",
    "Announce",
    "Videos",
    "Referrals",
    "Patients",
    "Documents",
  ]);
  expect(titles("hospital")).toEqual([
    "Profile",
    "Announce",
    "Accounts",
    "Videos",
    "Referrals",
    "Patients",
    "Departments",
  ]);
  expect(titles("distributor")).toEqual([
    "Orders",
    "Chemists",
    "Dues",
    "Stock",
    "Returns",
    "Reports",
    "Accounts",
    "Learn",
  ]);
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

test("only buttons with a working action are shown, in a grid that fits them", () => {
  const shown = (k: string) => visibleReachAreas(k).map((a) => a.title.en);
  expect(shown("clinic")).toEqual(["Profile", "Announce", "Videos", "Referrals", "Patients"]);
  expect(shown("hospital")).toEqual([
    "Profile",
    "Announce",
    "Accounts",
    "Videos",
    "Referrals",
    "Patients",
  ]);
  expect(shown("distributor")).toEqual([
    "Orders",
    "Chemists",
    "Dues",
    "Stock",
    "Returns",
    "Reports",
    "Accounts",
    "Learn",
  ]);
  expect(visibleReachAreas("chemist").length).toBe(10);
  expect(visibleReachAreas("patient").length).toBe(8);
  for (const k of KINDS) expect(reachColumns(visibleReachAreas(k).length)).toBe(2);
});

test("roles never share a Reach page, and ids are unique", () => {
  const ids = ALL_REACH_AREAS.map((a) => a.id);
  expect(new Set(ids).size).toBe(ids.length);
  for (const k of KINDS) for (const a of reachAreasFor(k)) expect(a.kind).toBe(k);
  expect(reachArea("doctor-profile")?.kind).toBe("clinic");
  expect(reachArea("doctor-patients")?.id).toBe("doctor-profile");
  expect(reachArea("hospital-patients")?.id).toBe("hospital-profile");
  expect(reachArea("distributor-inventory")?.id).toBe("distributor-stock");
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

test("every role has working buttons, and honest Not-built-yet items stay listed for later", () => {
  for (const k of KINDS) expect(visibleReachAreas(k).length).toBeGreaterThan(0);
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
