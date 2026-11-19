import { describe, expect, it } from "vitest";
import { collect, filter, spoken, type Item } from "./my-info";

const now = Date.parse("2026-11-19T06:00:00Z");
const data = {
  meds: [{ id: "a", name: "Tablet A", dose: "1 tablet", times: ["morning", "night"], food: "after_food", prescriber: "Dr Rao", start_on: null, end_on: null }],
  doses: [
    { medicine_id: "a", day: "2026-11-19", slot: "morning", status: "taken" },
    { medicine_id: "a", day: "2026-11-19", slot: "night", status: "not_taken" },
  ],
  readings: [
    { id: "r1", metric: "glucose", value: 142, value_secondary: null, unit: "mg/dL", meal_context: "after_meal", observed_at: "2026-11-18T04:00:00Z", source: "meter_entry" },
    { id: "r2", metric: "bp", value: 140, value_secondary: 90, unit: "mmHg", meal_context: null, observed_at: "2026-10-01T04:00:00Z", source: "meter_entry" },
  ],
  appts: [{ id: "p1", kind: "doctor" as const, title: "Dr Rao", place: "City Clinic", starts_at: "2026-11-20T04:30:00Z", purpose: null, prepare: "Bring sugar notes", status: "upcoming" as const }],
  records: [{ id: "f1", title: "Blood test report", kind: "report", record_date: "2026-11-10", created_at: "2026-11-10T10:00:00Z" }],
};

describe("find my information", () => {
  const items = collect(data, "en");
  it("brings every kind together, newest first, undated medicines last", () => {
    expect(items.map((i) => i.key)).toEqual(["a:p1", "d:2026-11-19", "r:r1", "f:f1", "r:r2", "m:a"]);
    expect(items.find((i) => i.key === "m:a")!.detail).toBe("1 tablet · After food · Morning, Night · Dr Rao");
    expect(items.find((i) => i.key === "d:2026-11-19")!.detail).toBe("1 taken, 1 not taken");
    expect(items.find((i) => i.key === "r:r1")!.title).toBe("Sugar 142 mg/dL · After a meal");
  });
  it("filters by type, period and words", () => {
    const keys = (xs: Item[]) => xs.map((i) => i.key);
    expect(keys(filter(items, { cat: "readings", period: 0, q: "", now }))).toEqual(["r:r1", "r:r2"]);
    expect(keys(filter(items, { cat: "readings", period: 7, q: "", now }))).toEqual(["r:r1"]);
    expect(keys(filter(items, { cat: null, period: 30, q: "rao", now }))).toEqual(["a:p1", "m:a"]);
    expect(keys(filter(items, { cat: null, period: 0, q: "blood report", now }))).toEqual(["f:f1"]);
    expect(filter(items, { cat: null, period: 0, q: "cement", now })).toEqual([]);
  });
  it("speaks what was found (max 5) and says when nothing was found", () => {
    expect(spoken(filter(items, { cat: "appointments", period: 0, q: "", now }), "en")).toMatch(/^1 found\. Doctor visit: Dr Rao, .*City Clinic · Prepare: Bring sugar notes\.$/);
    expect(spoken([], "te")).toBe("ఏమీ దొరకలేదు.");
    expect(spoken(items, "en")).toContain("The rest are on the screen.");
  });
  it("Telugu labels", () => {
    expect(collect(data, "te").find((i) => i.key === "d:2026-11-19")!.detail).toBe("1 వేసుకున్నారు, 1 వేసుకోలేదు");
  });
});
