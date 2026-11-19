import { describe, expect, it } from "vitest";
import { errText, inviteText, joinLink, weekLines, type View } from "./caregivers";

describe("caregiver link", () => {
  it("builds the invite link and message", () => {
    const l = joinLink("https://rx-fingertip.lovable.app", "AB12CD34");
    expect(l).toBe("https://rx-fingertip.lovable.app/caregiver/join/AB12CD34");
    expect(inviteText("Lakshmamma", l, "te")).toContain("సంరక్షకుడిగా");
    expect(inviteText("", l, "en")).toMatch(/^invites you/);
  });
  it("week lines: counts per day; never 'missed'", () => {
    const v: View = { patient_name: "L", today: "2026-11-19", see_doses: true, see_appointments: false, see_readings: false,
      medicines: [{ id: "a", name: "A", dose: null, times: ["morning", "night"], food: null, prescriber: null, start_on: null, end_on: null }],
      doses: [{ medicine_id: "a", day: "2026-11-19", slot: "morning", status: "taken" }, { medicine_id: "a", day: "2026-11-18", slot: "night", status: "not_taken" }] };
    const w = weekLines(v, "en");
    expect(w[0]).toEqual({ day: "2026-11-19", text: "1 taken, 1 not recorded", total: 2, notRecorded: 1 });
    expect(w[1]!.text).toBe("1 not taken, 1 not recorded");
    expect(w).toHaveLength(7);
    expect(JSON.stringify(w)).not.toMatch(/missed/i);
    expect(weekLines({ ...v, medicines: [] }, "en")).toEqual([]);
  });
  it("maps database refusals to plain messages", () => {
    expect(errText({ message: "too_many" })).toBe("tooMany");
    expect(errText({ message: "bad_invite" })).toBe("badCode");
    expect(errText({ message: "own_invite" })).toBe("ownCode");
    expect(errText(new Error("x"))).toBe("failed");
  });
});
