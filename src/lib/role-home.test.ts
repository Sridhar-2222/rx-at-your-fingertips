import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { homeKind, homeTitle, homeUi, tasksFor } from "./role-home";
import { netUi, SLOW_MS } from "./net-content";
import { safeNext } from "./auth-content";

const KINDS = ["chemist", "distributor", "hospital", "clinic", "patient"] as const;
const TELUGU = /[ఀ-౿]/;

test("each of the five roles gets its own task tiles", () => {
  const paths = (k: string) => tasksFor(k).map((x) => x.to);
  expect(paths("chemist")).toEqual([
    "/shop-stock",
    "/purchase-invoice",
    "/sales-bill",
    "/stock-records",
    "/stock-review",
    "/stock-moves",
    "/shortages",
    "/orders",
    "/patient-orders",
    "/rx-reading",
    "/my-health",
    "/learn",
    "/special-drugs",
  ]);
  expect(paths("distributor")).toEqual(["/orders", "/stock-import", "/my-health", "/learn"]);
  expect(paths("hospital")).toEqual(["/doctors", "/directory", "/my-health", "/learn"]);
  expect(paths("clinic")).toEqual(["/doctors", "/directory", "/my-health", "/learn"]);
  // Patients: /my-health is the button home (8 Nov 2026); records, vital check and refills are on /my-records.
  expect(paths("patient")).toEqual(["/my-records", "/my-shops", "/my-medicines", "/doctors", "/directory", "/learn"]);
});

test("unknown or missing kinds show no tiles instead of guessing", () => {
  expect(tasksFor("admin")).toEqual([]);
  expect(tasksFor(null)).toEqual([]);
  expect(tasksFor(undefined)).toEqual([]);
  expect(tasksFor("toString")).toEqual([]);
  expect(homeKind("constructor")).toBeNull();
});

test("every tile points at a screen that exists", () => {
  const tree = readFileSync(new URL("../routeTree.gen.ts", import.meta.url), "utf8");
  for (const k of KINDS) for (const x of tasksFor(k)) expect(tree).toContain(`fullPath: '${x.to}'`);
});

test("private tiles are allowed as a return path after sign-in", () => {
  const priv = [
    "/shop-stock",
    "/stock-moves",
    "/shortages",
    "/orders",
    "/stock-import",
    "/my-health",
  ];
  for (const k of KINDS)
    for (const x of tasksFor(k))
      if (priv.includes(x.to)) expect(safeNext(x.to)).toBe(x.to as never);
});

test("all new text has real Telugu, different from English", () => {
  const all = [
    ...Object.values(homeUi),
    ...Object.values(netUi),
    ...KINDS.flatMap((k) => tasksFor(k).flatMap((x) => [x.title, x.hint])),
  ];
  for (const s of all) {
    expect(s.en.trim().length).toBeGreaterThan(0);
    expect(TELUGU.test(s.te)).toBe(true);
    expect(s.te).not.toBe(s.en);
  }
});

test("tile text stays short enough for a 360px phone", () => {
  for (const k of KINDS)
    for (const x of tasksFor(k)) {
      expect(x.title.en.length).toBeLessThanOrEqual(24);
      expect(x.hint.en.length).toBeLessThanOrEqual(60);
    }
});

test("slow-network note waits a few seconds", () => {
  expect(SLOW_MS).toBeGreaterThanOrEqual(5000);
});

test("home heading matches the role", () => {
  expect(homeTitle("chemist", "chemist").en).toBe("My pharmacy");
  expect(homeTitle("patient", null).en).toBe("My health home");
  expect(homeTitle("doctor", null).en).toBe("My clinic");
  expect(homeTitle(null, "distributor").en).toBe("My distribution business");
  expect(homeTitle("hospital", "hospital").te).toBe("నా ఆసుపత్రి");
  expect(homeTitle(null, null).en).toBe("My pharmacy");
  expect(homeTitle("toString", null).en).toBe("My pharmacy");
});
