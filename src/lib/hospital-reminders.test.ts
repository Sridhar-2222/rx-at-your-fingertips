import { describe, expect, it } from "vitest";
import { reminderProblem, todayIst, toRow } from "./hospital-reminders";

const now = new Date("2026-11-28T00:00:00Z"); // 5:30 am in India, 28 Nov
const ok = { patient_id: "p1", note: "Review visit", due_on: "2026-12-05" };

describe("hospital reminders", () => {
  it("accepts a normal reminder", () => expect(reminderProblem(ok, now)).toBeNull());
  it("needs patient, text and date", () => {
    expect(reminderProblem({ ...ok, patient_id: "" }, now)).not.toBeNull();
    expect(reminderProblem({ ...ok, note: "  " }, now)).not.toBeNull();
    expect(reminderProblem({ ...ok, due_on: "" }, now)).not.toBeNull();
  });
  it("refuses past dates, far dates and Rule 00 wording", () => {
    expect(reminderProblem({ ...ok, due_on: "2026-11-27" }, now)).not.toBeNull();
    expect(reminderProblem({ ...ok, due_on: "2028-01-01" }, now)).not.toBeNull();
    expect(reminderProblem({ ...ok, note: "Order medicines" }, now)).not.toBeNull();
    expect(reminderProblem({ ...ok, note: "బిల్లు కట్టండి" }, now)).not.toBeNull();
  });
  it("today counts as today in India time", () => {
    expect(todayIst(new Date("2026-11-27T20:00:00Z"))).toBe("2026-11-28");
    expect(reminderProblem({ ...ok, due_on: "2026-11-28" }, now)).toBeNull();
  });
  it("trims the note when saving", () => expect(toRow("b1", { ...ok, note: " Review " }).note).toBe("Review"));
});
