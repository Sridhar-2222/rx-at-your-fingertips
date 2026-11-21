import { describe, expect, it } from "vitest";
import { parseAppointment } from "./appointment-say";

const today = "2026-11-21"; // Saturday

describe("appointment in one sentence", () => {
  it("English", () => {
    expect(parseAppointment("Dr Rao tomorrow 10 am at Apollo", today)).toEqual({ kind: "doctor", title: "Dr rao", date: "2026-11-22", time: "10:00", place: "apollo" });
    expect(parseAppointment("blood test Monday 8:30", today)).toMatchObject({ kind: "test", title: "Blood test", date: "2026-11-23", time: "08:30" });
    expect(parseAppointment("Thyroid test on 25th at 9 in Vijaya lab", today)).toMatchObject({ kind: "test", date: "2026-11-25", time: "09:00", place: "vijaya lab" });
    expect(parseAppointment("Dr Reddy 5 December evening 6", today)).toMatchObject({ date: "2026-12-05", time: "18:00" });
  });
  it("Telugu", () => {
    expect(parseAppointment("రేపు ఉదయం 10 గంటలకు డాక్టర్ రావు అపోలో హాస్పిటల్లో", today)).toEqual({ kind: "doctor", title: "డాక్టర్ రావు", date: "2026-11-22", time: "10:00", place: "అపోలో హాస్పిటల్" });
    expect(parseAppointment("ఎల్లుండి సాయంత్రం 5 రక్త పరీక్ష", today)).toMatchObject({ kind: "test", date: "2026-11-23", time: "17:00" });
    expect(parseAppointment("సోమవారం డాక్టర్", today)).toMatchObject({ kind: "doctor", date: "2026-11-23" });
  });
  it("only what was said", () => {
    expect(parseAppointment("eye checkup", today)).toEqual({ kind: "doctor", title: "Eye checkup" });
    expect(parseAppointment("", today)).toEqual({});
    expect(parseAppointment("today evening", today)).toEqual({ date: today, time: "17:00" });
  });
  it("a day already gone this month means next month", () => {
    expect(parseAppointment("dentist 3rd", today)).toMatchObject({ date: "2026-12-03" });
  });
});
