import { describe, expect, it } from "vitest";
import { fromRow, problem, readBack, SECTIONS, started, toRow } from "./patient-profile";

const S = (id: string) => SECTIONS.find((s) => s.id === id)!;

describe("patient profile sections", () => {
  it("has the seven sections in order", () => {
    expect(SECTIONS.map((s) => s.id)).toEqual(["about", "help", "team", "health", "food", "day", "privacy"]);
  });
  it("saves only the section's own columns; empty text becomes null", () => {
    const row = toRow(S("about"), { preferred_name: " Lakshmamma ", birth_year: "1956", town: "", contact_by: "whatsapp" });
    expect(row).toEqual({ preferred_name: "Lakshmamma", birth_year: 1956, town: null, contact_by: "whatsapp" });
    expect(Object.keys(toRow(S("food"), {}))).toEqual(["food", "usual_meals", "budget", "doctor_food_rules"]);
  });
  it("reads saved rows back into the form (times as HH:MM, defaults for yes/no)", () => {
    const v = fromRow(S("day"), { breakfast_at: "08:00:00" });
    expect(v.breakfast_at).toBe("08:00");
    expect(v.wake_at).toBe("");
    expect(fromRow(S("privacy"), null).allow_reminders).toBe(true);
    expect(fromRow(S("health"), null).pregnant).toBeNull();
  });
  it("checks phone numbers and birth year", () => {
    expect(problem(S("team"), { emergency_phone: "98480 12345" })).toBeNull();
    expect(problem(S("team"), { emergency_phone: "call me" })).toBe("phone");
    expect(problem(S("about"), { birth_year: "2090" }, 2026)).toBe("year");
    expect(problem(S("about"), { birth_year: "" })).toBeNull();
  });
  it("reads back only what was filled", () => {
    const r = readBack(S("health"), { conditions: ["diabetes"], allergies: "Penicillin", pregnant: null, mobility: "" }, "en");
    expect(r).toBe("My health. Diabetes (sugar). Allergies: Penicillin. Save?");
    expect(readBack(S("day"), {}, "te")).toBe("నా దినచర్య. ఏమీ నింపలేదు. సేవ్ చేయాలా?");
  });
  it("knows which sections are started", () => {
    expect(started(S("about"), { preferred_name: "L" })).toBe(true);
    expect(started(S("privacy"), { allow_reminders: true })).toBe(false);
    expect(started(S("privacy"), { allow_reminders: false })).toBe(true);
    expect(started(S("health"), { conditions: [] })).toBe(false);
  });
});
