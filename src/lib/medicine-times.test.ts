import { describe, expect, it } from "vitest";
import { activeOn, afterMark, counts, doseLine, dueToday, readBack, spokenToday, timesProblem, withoutTimes, type Med } from "./medicine-times";

const day = "2026-11-19";
const a: Med = { id: "a", name: "Tablet A", dose: "1 tablet", times: ["night", "morning"], food: "after_food", prescriber: "Dr Rao", start_on: null, end_on: null };
const b: Med = { id: "b", name: "Tablet B", dose: null, times: ["morning"], food: null, prescriber: null, start_on: "2026-11-01", end_on: "2026-11-10" };
const c: Med = { id: "c", name: "Syrup C", dose: null, times: [], food: null, prescriber: null, start_on: null, end_on: null };

describe("today's medicines", () => {
  it("lists only active medicines with times, in slot order", () => {
    const d = dueToday([a, b, c], [], day);
    expect(d.map((x) => `${x.med.id}:${x.slot}`)).toEqual(["a:morning", "a:night"]);
    expect(activeOn(b, day)).toBe(false);
  });
  it("shows what was recorded; nothing recorded stays null (not 'not taken')", () => {
    const d = dueToday([a], [{ medicine_id: "a", day, slot: "morning", status: "taken" }, { medicine_id: "a", day: "2026-11-18", slot: "night", status: "not_taken" }], day);
    expect(d.map((x) => x.status)).toEqual(["taken", null]);
    expect(counts(d)).toMatchObject({ total: 2, taken: 1, notTaken: 0, notRecorded: 1 });
  });
  it("names medicines saved without times", () => {
    expect(withoutTimes([a, b, c]).map((m) => m.id)).toEqual(["c"]);
  });
  it("dose line uses only what the patient entered", () => {
    expect(doseLine(a, "en")).toBe("Tablet A, 1 tablet, After food");
    expect(doseLine(c, "te")).toBe("Syrup C");
  });
  it("spoken summary says 'not recorded', never 'missed'", () => {
    const s = spokenToday(dueToday([a], [], day), "en");
    expect(s).toContain("Morning: Tablet A, 1 tablet, After food.");
    expect(s).toContain("0 of 2 recorded as taken. 2 not recorded yet.");
    expect(s).not.toMatch(/missed/i);
    expect(spokenToday([], "te")).toContain("సమయాలు");
  });
  it("after 'not taken' or 'not sure', warns never to double up", () => {
    expect(afterMark(a, "morning", "not_taken", "en")).toContain("Do not take a double dose");
    expect(afterMark(a, "morning", "unsure", "te")).toContain("మళ్ళీ వేసుకోవద్దు");
    expect(afterMark(a, "night", "taken", "en")).toBe("Tablet A, Night: Taken. Well done.");
  });
  it("checks dates and reads back before saving", () => {
    expect(timesProblem({ times: ["morning"], food: "", prescriber: "", start_on: "2026-11-10", end_on: "2026-11-01" })).toBe("bad_dates");
    expect(timesProblem({ times: [], food: "", prescriber: "", start_on: "", end_on: "" })).toBeNull();
    expect(readBack("Tablet A", { times: ["morning", "night"], food: "after_food", prescriber: "", start_on: "", end_on: "" }, "en")).toBe("Tablet A: Morning, Night, After food. Save?");
  });
});
