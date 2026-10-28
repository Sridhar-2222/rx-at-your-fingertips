import { expect, test } from "bun:test";
import { DASH_IDS, dashboards, dashUi, featureStatusLabel, isDashId } from "./dashboard-content";

test("six role dashboards in the agreed order", () => {
  expect([...DASH_IDS]).toEqual(["retail-chemist", "distributor", "hospital-chemist", "doctor", "patient", "hospital-admin"]);
});

test("no feature is marked working until verified", () => {
  for (const id of DASH_IDS) for (const f of dashboards[id].features) expect(f.status).not.toBe("working");
});

test("required features per role", () => {
  const titles = (id: (typeof DASH_IDS)[number]) => dashboards[id].features.map((f) => f.title.en);
  expect(titles("retail-chemist").length).toBe(6);
  expect(titles("distributor").length).toBe(4);
  expect(titles("hospital-chemist").length).toBe(5);
  expect(titles("doctor").length).toBe(3);
  expect(titles("patient").length).toBe(5);
  expect(titles("hospital-admin").length).toBe(4);
});

test("every label has Telugu", () => {
  const all = [...Object.values(dashUi), ...Object.values(featureStatusLabel),
    ...DASH_IDS.flatMap((id) => [dashboards[id].name, dashboards[id].summary, ...dashboards[id].features.flatMap((f) => [f.title, f.benefit])])];
  for (const s of all) { expect(s.te.trim().length).toBeGreaterThan(0); expect(s.te).not.toBe(s.en === "Ask Fingertip (AI)" ? "" : s.en); }
});

test("unknown dashboard slugs rejected", () => {
  expect(isDashId("admin")).toBe(false);
  expect(isDashId("patient")).toBe(true);
});
