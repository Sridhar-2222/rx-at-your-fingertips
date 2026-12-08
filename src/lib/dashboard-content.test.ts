import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { DASH_IDS, dashboards, dashUi, featureStatusLabel, isDashId } from "./dashboard-content";
import { QR_JOIN_ENABLED } from "./launch-flags";

test("six role dashboards in the agreed order", () => {
  expect([...DASH_IDS]).toEqual(["retail-chemist", "distributor", "hospital-chemist", "doctor", "patient", "hospital-admin"]);
});

test("only features marked WORKING, TESTED in roadmap.md are working, and they link to the real screen", () => {
  const working = DASH_IDS.flatMap((id) => dashboards[id].features.filter((f) => f.status === "working").map((f) => `${id}:${f.title.en}:${f.to}`));
  expect(working).toEqual([
    "retail-chemist:Product photos:/shop-stock", "retail-chemist:Stock records & expiry:/stock-records", "retail-chemist:Shortage list:/shortages",
    "retail-chemist:Sales:/stock-moves", "retail-chemist:Distributor orders:/orders", "retail-chemist:Ledger:/orders",
    "distributor:Excel stock upload:/stock-import", "distributor:Confirm orders / short supply:/orders", "distributor:Party ledger:/orders",
    "doctor:Professional profile:/doctors", "doctor:Patient education:/learn",
    "patient:Refill reminders:/my-health", "patient:Prescription Bharose Store:/my-health", "patient:Hospital directory:/directory",
    "hospital-admin:Services:/doctors", "hospital-admin:Specialties:/doctors", "hospital-admin:Emergency:/doctors", "hospital-admin:Insurance:/doctors",
  ]);
});

test("only working features link anywhere, and every link is a real screen", () => {
  const tree = readFileSync(new URL("../routeTree.gen.ts", import.meta.url), "utf8");
  for (const id of DASH_IDS) for (const f of dashboards[id].features) {
    expect(!!f.to).toBe(f.status === "working");
    if (f.to) expect(tree).toContain(`fullPath: '${f.to}'`);
  }
});

test("blocked or unbuilt features stay not working", () => {
  const status = (id: (typeof DASH_IDS)[number], en: string) => dashboards[id].features.find((f) => f.title.en === en)?.status;
  expect(status("distributor", "GST bills")).not.toBe("working");
  expect(status("patient", "Medicine search")).not.toBe("working");
  const linked = status("patient", QR_JOIN_ENABLED ? "QR-linked pharmacy" : "Linked pharmacy");
  expect(linked).toBeDefined();
  expect(linked).not.toBe("working");
  expect(status("doctor", "Patient questions")).not.toBe("working");
  expect(dashboards["hospital-chemist"].features.every((f) => f.status !== "working")).toBe(true);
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
