import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { reachAreasFor } from "./reach-home";
import {
  FEATURE_ROLES,
  chemistFeatureId,
  featureFromPath,
  featurePath,
  featureUi,
  featuresFor,
  findFeature,
  roleName,
  slug,
} from "./features";
import { tasksFor } from "./role-home";
import { showsObservations } from "./owner-observations";
import { pendingForPath, pendingPages } from "./page-pending";

const TELUGU = /[ఀ-౿]/;

test("every item on the nine chemist Reach pages has its own feature page", () => {
  const ids = featuresFor("chemist").map((f) => f.id);
  const items = reachAreasFor("chemist").flatMap((a) =>
    a.items.map((i) => chemistFeatureId(a.id, i.title.en)),
  );
  expect(ids).toEqual(items);
  expect(new Set(ids).size).toBe(ids.length);
});

test("every other role's task has its own feature page", () => {
  for (const role of ["distributor", "hospital", "clinic", "patient"] as const) {
    const list = featuresFor(role);
    expect(list.map((f) => f.to)).toEqual(tasksFor(role).map((x) => x.to));
    expect(new Set(list.map((f) => f.id)).size).toBe(list.length);
  }
});

test("feature ids are URL-safe and round-trip through the path", () => {
  for (const role of FEATURE_ROLES)
    for (const f of featuresFor(role)) {
      expect(f.id).toMatch(/^[a-z0-9-]+$/);
      expect(featureFromPath(featurePath(f))).toBe(f);
    }
  expect(slug("Invoice & Billing")).toBe("invoice-billing");
  expect(featureFromPath("/feature/chemist/nope")).toBeNull();
  expect(featureFromPath("/feature/admin/x")).toBeNull();
  expect(findFeature("toString", "x")).toBeNull();
});

test("feature pages exist in the route tree and open real screens", () => {
  const tree = readFileSync(new URL("../routeTree.gen.ts", import.meta.url), "utf8");
  expect(tree).toContain("fullPath: '/feature/$role/$id'");
  expect(tree).toContain("fullPath: '/features'");
  for (const role of FEATURE_ROLES)
    for (const f of featuresFor(role)) if (f.to) expect(tree).toContain(`fullPath: '${f.to}'`);
});

test("each feature page keeps its own observation notes", () => {
  for (const role of FEATURE_ROLES)
    for (const f of featuresFor(role)) expect(showsObservations(featurePath(f))).toBe(true);
  expect(showsObservations("/features")).toBe(true);
  expect(showsObservations("/feature/admin/x")).toBe(false);
});

test("a feature page lists what is pending on the screen it opens", () => {
  const current = findFeature(
    "chemist",
    chemistFeatureId("chemist-shop-stock", "Stock records & expiry"),
  )!;
  expect(pendingForPath(featurePath(current))).toEqual(pendingPages["/stock-records"]!);
  const gst = findFeature("chemist", chemistFeatureId("chemist-invoicing", "GST sales invoice"))!;
  expect(gst.to).toBeNull();
  expect(pendingForPath(featurePath(gst))).toEqual([]);
});

test("new text has real Telugu", () => {
  for (const s of [...Object.values(featureUi), ...Object.values(roleName)]) {
    expect(TELUGU.test(s.te)).toBe(true);
    expect(s.te).not.toBe(s.en);
  }
});
