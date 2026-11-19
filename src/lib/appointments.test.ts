import { describe, expect, it } from "vitest";
import { addDays, formProblem, ics, istDay, onDay, readBack, spokenDay, toConfirm, toInstant, upcoming, type Appt, type Form } from "./appointments";

const now = Date.parse("2026-11-19T04:00:00Z"); // 9:30 am India
const a = (id: string, at: string, status: Appt["status"] = "upcoming"): Appt => ({ id, kind: "doctor", title: `Dr ${id}`, place: "City Clinic", starts_at: at, purpose: null, prepare: id === "b" ? "Fasting from 10 pm" : null, status });

describe("appointments", () => {
  it("India dates and times", () => {
    expect(toInstant("2026-11-20", "10:00")).toBe("2026-11-20T04:30:00.000Z");
    expect(istDay("2026-11-19T20:00:00Z")).toBe("2026-11-20");
    expect(addDays("2026-11-30", 1)).toBe("2026-12-01");
  });
  it("checks the form", () => {
    const f: Form = { kind: "test", title: "HbA1c", place: "", date: "2026-11-25", time: "08:00", purpose: "", prepare: "" };
    expect(formProblem(f, now)).toBeNull();
    expect(formProblem({ ...f, title: " " }, now)).toBe("title");
    expect(formProblem({ ...f, date: "" }, now)).toBe("date");
    expect(formProblem({ ...f, date: "2030-01-01" }, now)).toBe("range");
  });
  it("lists upcoming in order, tomorrow's, and past ones to confirm (never assumed done)", () => {
    const xs = [a("c", "2026-11-25T04:30:00Z"), a("b", "2026-11-20T03:30:00Z"), a("old", "2026-11-10T04:30:00Z"), a("x", "2026-11-21T04:30:00Z", "cancelled")];
    expect(upcoming(xs, now).map((x) => x.id)).toEqual(["b", "c"]);
    expect(onDay(xs, "2026-11-20").map((x) => x.id)).toEqual(["b"]);
    expect(toConfirm(xs, now).map((x) => x.id)).toEqual(["old"]);
  });
  it("reads back and speaks tomorrow with the preparation the patient entered", () => {
    expect(readBack({ kind: "doctor", title: "Dr Rao", place: "City Clinic", date: "2026-11-20", time: "10:00", purpose: "", prepare: "Bring sugar notes" }, "en"))
      .toMatch(/^Doctor visit: Dr Rao\. .*City Clinic\. Prepare: Bring sugar notes\. Save\?$/);
    expect(spokenDay([a("b", "2026-11-20T03:30:00Z")], "en", "tomorrow")).toMatch(/^Tomorrow: Dr b, 9:00 am, City Clinic, prepare: Fasting from 10 pm\.$/i);
    expect(spokenDay([], "te", "tomorrow")).toBe("రేపు అపాయింట్‌మెంట్లు లేవు.");
  });
  it("calendar file has the event and two reminders, nothing else", () => {
    const s = ics(a("b", "2026-11-20T03:30:00Z"), "2026-11-19T04:00:00Z");
    expect(s).toContain("DTSTART:20261120T033000Z");
    expect(s).toContain("SUMMARY:Dr b");
    expect(s).toContain("LOCATION:City Clinic");
    expect(s).toContain("TRIGGER:-P1D");
    expect(s).toContain("TRIGGER:-PT2H");
    expect(s).toContain("DESCRIPTION:Prepare: Fasting from 10 pm");
    expect(s.split("\r\n")[0]).toBe("BEGIN:VCALENDAR");
  });
});
