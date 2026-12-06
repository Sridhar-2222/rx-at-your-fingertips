import { describe, expect, it } from "vitest";
import { SAMPLE_HOSPITAL as H } from "./hospital-booking-sample";
import { applyAnswer, bookingVerdict, nextStep, normalizeContact, readBack, slotsOn, type Booking } from "./hospital-booking";

const today = "2026-12-07"; // Monday
const full: Booking = { deptId: "medicine", date: "2026-12-08", time: "10:15", patientName: "Test Patient", fromPlace: "Test Village", contact: "9876543210", consent: true };

describe("question order", () => {
  it("asks one thing at a time, in order", () => {
    expect(nextStep({})).toBe("dept");
    expect(nextStep({ deptId: "medicine" })).toBe("date");
    expect(nextStep({ ...full, consent: undefined })).toBe("consent");
    expect(nextStep(full)).toBeNull();
  });
});

describe("mobile number", () => {
  it("accepts Indian mobiles in common forms", () => {
    expect(normalizeContact("98765 43210")).toBe("9876543210");
    expect(normalizeContact("+91 98765-43210")).toBe("9876543210");
    expect(normalizeContact("09876543210")).toBe("9876543210");
  });
  it("rejects landline-looking and short numbers", () => {
    expect(normalizeContact("12345")).toBeNull();
    expect(normalizeContact("0412345678")).toBeNull();
  });
});

describe("answers fill only the field asked", () => {
  it("reads department, day and time from one sentence", () => {
    const b = applyAnswer(H, {}, "dept", "cardiology", today);
    expect(b.deptId).toBe("cardiology");
    const d = applyAnswer(H, b, "date", "tomorrow 4 pm", today);
    expect(d).toMatchObject({ date: "2026-12-08", time: "16:00" });
  });
  it("a consultant name also sets the department", () => {
    expect(applyAnswer(H, {}, "dept", "Dr Test Consultant C", today)).toMatchObject({ consultantId: "c-ortho-1", deptId: "ortho" });
  });
  it("consent needs a clear yes", () => {
    expect(applyAnswer(H, { ...full, consent: undefined }, "consent", "maybe", today).consent).toBeUndefined();
    expect(applyAnswer(H, {}, "consent", "YES", today).consent).toBe(true);
  });
});

describe("schedule", () => {
  it("lists times only on the consultant's working days", () => {
    // 2026-12-08 is a Tuesday: medicine works Tue–Sat, cardiology Mon/Wed/Fri, ortho Tue/Thu/Sat.
    expect(slotsOn(H, { deptId: "cardiology" }, "2026-12-08")).toEqual([]);
    const med = slotsOn(H, { deptId: "medicine" }, "2026-12-08");
    expect(med[0]!.times[0]).toBe("10:00");
    expect(med[0]!.times.at(-1)).toBe("12:45");
  });
});

describe("verdict", () => {
  it("proposes a free time, never confirms", () => {
    const v = bookingVerdict(H, full, today);
    expect(v).toMatchObject({ state: "proposed", time: "10:15" });
  });
  it("a time off the schedule goes to the desk as a request", () => {
    expect(bookingVerdict(H, { ...full, time: "19:00" }, today)).toMatchObject({ state: "request" });
  });
  it("a day with no consultant goes to the desk", () => {
    expect(bookingVerdict(H, { ...full, deptId: "cardiology" }, today)).toMatchObject({ state: "request" });
  });
  it("refuses past dates and a consultant from another department", () => {
    expect(bookingVerdict(H, { ...full, date: "2026-12-01" }, today)).toMatchObject({ state: "invalid" });
    expect(bookingVerdict(H, { ...full, consultantId: "c-card-1" }, today)).toMatchObject({ state: "invalid" });
  });
  it("says which question is still missing", () => {
    expect(bookingVerdict(H, { deptId: "medicine" }, today)).toEqual({ state: "incomplete", next: "date" });
  });
});

describe("read-back", () => {
  it("shows every detail and asks for YES in each language", () => {
    const en = readBack(H, full, "en");
    expect(en).toContain("Patient: Test Patient");
    expect(en).toContain("Reply on: 9876543210");
    expect(en).toContain("Reply YES");
    expect(readBack(H, full, "te")).toContain("YES");
    expect(readBack(H, full, "hi")).toContain("YES");
  });
});
