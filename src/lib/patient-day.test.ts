import { describe, expect, it } from "vitest";
import { buildDay, daysLeft, partNow, spokenDay } from "./patient-day";
import type { Med } from "./medicine-times";
import type { Appt } from "./appointments";

const now = Date.parse("2026-11-19T03:30:00Z"); // 9:00 am India
const med: Med = { id: "a", name: "Tablet A", dose: "1 tablet", times: ["morning", "night"], food: null, prescriber: null, start_on: null, end_on: null };
const appt = (id: string, at: string, extra: Partial<Appt> = {}): Appt => ({ id, kind: "doctor", title: `Dr ${id}`, place: null, starts_at: at, purpose: null, prepare: null, status: "upcoming", ...extra });

describe("patient's day", () => {
  it("knows morning and evening by India time", () => {
    expect(partNow(Date.parse("2026-11-19T03:30:00Z"))).toBe("morning");
    expect(partNow(Date.parse("2026-11-19T11:00:00Z"))).toBe("evening"); // 4:30 pm
  });
  it("refill days left", () => {
    expect(daysLeft({ id: "a", name: "A", every_days: 30, last_refill: "2026-10-22" }, "2026-11-19")).toBe(2);
  });
  it("morning: today's doses, today's and tomorrow's visits, refills, past visits to confirm", () => {
    const items = buildDay({ part: "morning", now, lang: "en", meds: [med], doses: [], refills: [{ id: "a", name: "Tablet A", every_days: 30, last_refill: "2026-10-22" }],
      appts: [appt("t", "2026-11-19T08:30:00Z", { prepare: "Fasting" }), appt("m", "2026-11-20T04:30:00Z"), appt("old", "2026-11-10T04:30:00Z")] });
    expect(items.map((i) => i.id)).toEqual(["meds", "a:t", "t:m", "refill", "confirm"]);
    expect(items[0]!.text.en).toBe("Today's medicines: 2 doses as you entered them.");
    expect(items[1]!.text.en).toContain("prepare: Fasting");
  });
  it("evening: 'not recorded' is said as not recorded, never as missed", () => {
    const items = buildDay({ part: "evening", now: Date.parse("2026-11-19T14:00:00Z"), lang: "en", meds: [med], refills: [], appts: [],
      doses: [{ medicine_id: "a", day: "2026-11-19", slot: "morning", status: "taken" }] });
    expect(items[0]!.text.en).toBe("Today's medicines (2): 1 taken, 1 not recorded yet.");
    expect(items[0]!.level).toBe("now");
    expect(JSON.stringify(items)).not.toMatch(/missed/i);
    const te = buildDay({ part: "evening", now: Date.parse("2026-11-19T14:00:00Z"), lang: "te", meds: [med], refills: [], appts: [], doses: [] });
    expect(te[0]!.text.te).toBe("ఈ రోజు మందులు (2): 2 ఇంకా నమోదు కాలేదు.");
  });
  it("guides first steps when nothing is set up", () => {
    expect(buildDay({ part: "morning", now, lang: "en", meds: [], refills: [], appts: [], doses: [] }).map((i) => i.id)).toEqual(["nomeds"]);
    expect(buildDay({ part: "morning", now, lang: "en", meds: [{ ...med, times: [] }], refills: [], appts: [], doses: [] }).map((i) => i.id)).toEqual(["notimes"]);
  });
  it("speaks with the patient's name", () => {
    expect(spokenDay([], "morning", "Lakshmamma", "te")).toBe("శుభోదయం Lakshmamma గారు. ఈ రోజు ప్రత్యేకంగా ఏమీ లేదు.");
    expect(spokenDay([], "evening", "", "en")).toBe("Good evening. Nothing special today.");
  });
});
