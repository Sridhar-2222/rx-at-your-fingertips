import { describe, expect, it } from "vitest";
import { due, inQuiet, istNow, message, occurrences, slotOf, slotTimes, timeLabel, type PlanMed } from "./push-plan";
import { answerToken, readAnswerToken } from "./push-send.server";
import { encryptPayload, unb64u, vapidAuth, newVapidKeys } from "./web-push";

const at = (ist: string, day = "2026-11-19") => Date.parse(`${day}T${ist}:00+05:30`); // 19 Nov 2026 = Thursday
const old: PlanMed = { id: "a", name: "Tablet A", times: ["morning", "night"], start_on: null, end_on: null };
const acit: PlanMed = { id: "b", name: "Acitrom", dose: "3mg", times: [], start_on: null, end_on: null, take_at: "21:00:00", remind_at: "20:50:00", repeat: "daily", remind_note: "After dinner" };
const base = { profile: null, meds: [acit], doses: [], sent: [] };

describe("when to remind", () => {
  it("older medicines use meal times or defaults", () => {
    expect(slotTimes(null)).toEqual({ morning: "08:00", afternoon: "13:00", evening: "18:00", night: "21:00" });
    expect(slotTimes({ breakfast_at: "07:30:00", dinner_at: "20:00:00" }).morning).toBe("07:30");
    expect(occurrences([old], null, "2026-11-19", 4).map((o) => [o.slot, o.at])).toEqual([["morning", "08:00"], ["night", "21:00"]]);
  });
  it("reminder time first, else time to take", () => {
    expect(occurrences([acit], null, "2026-11-19", 4)[0]).toMatchObject({ slot: "night", at: "20:50", take: "21:00" });
    expect(occurrences([{ ...acit, remind_at: null }], null, "2026-11-19", 4)[0]).toMatchObject({ at: "21:00" });
    expect(occurrences([{ ...acit, take_at: null }], null, "2026-11-19", 4)[0]).toMatchObject({ at: "20:50", take: null, slot: "night" });
  });
  it("weekly only on its day; dates respected", () => {
    expect(occurrences([{ ...acit, repeat: "weekly", weekday: 0 }], null, "2026-11-19", 4)).toEqual([]);
    expect(occurrences([{ ...acit, repeat: "weekly", weekday: 4 }], null, "2026-11-19", 4)).toHaveLength(1);
    expect(occurrences([{ ...acit, end_on: "2026-11-01" }], null, "2026-11-19", 4)).toEqual([]);
    expect(istNow(at("10:00")).dow).toBe(4);
  });
  it("day parts", () => {
    expect([slotOf("07:00"), slotOf("13:00"), slotOf("18:30"), slotOf("22:00"), slotOf("01:00")]).toEqual(["morning", "afternoon", "evening", "night", "night"]);
  });
  it("quiet hours, also across midnight", () => {
    expect(inQuiet(23 * 60, "22:00", "06:00")).toBe(true);
    expect(inQuiet(5 * 60, "22:00", "06:00")).toBe(true);
    expect(inQuiet(8 * 60, "22:00", "06:00")).toBe(false);
    expect(inQuiet(14 * 60, null, null)).toBe(false);
  });
  it("first reminder at the time, then +30 and +60, never after an answer", () => {
    expect(due({ ...base, now: at("20:45") })).toEqual([]);
    expect(due({ ...base, now: at("20:52") }).map((x) => x.send)).toEqual([1]);
    const s1 = [{ medicine_id: "b", slot: "night", sends: 1, last_at: new Date(at("20:52")).toISOString() }];
    expect(due({ ...base, sent: s1, now: at("21:05") })).toEqual([]);
    expect(due({ ...base, sent: s1, now: at("21:22") }).map((x) => x.send)).toEqual([2]);
    const s3 = [{ ...s1[0]!, sends: 3 }];
    expect(due({ ...base, sent: s3, now: at("21:55") })).toEqual([]);
    expect(due({ ...base, now: at("22:30") })).toEqual([]);
    expect(due({ ...base, now: at("20:52"), doses: [{ medicine_id: "b", slot: "night" }] })).toEqual([]);
  });
  it("a late scheduler never sends two reminders close together", () => {
    const s1 = [{ medicine_id: "b", slot: "night", sends: 1, last_at: new Date(at("21:15")).toISOString() }];
    expect(due({ ...base, sent: s1, now: at("21:25") })).toEqual([]);
  });
  it("respects the patient's choices", () => {
    expect(due({ ...base, now: at("20:52"), profile: { allow_reminders: false } })).toEqual([]);
    expect(due({ ...base, now: at("20:52"), profile: { quiet_from: "20:00", quiet_to: "06:00" } })).toEqual([]);
  });
  it("message has the name and the patient's own words, buttons, and opens the question", () => {
    const o = occurrences([acit], null, "2026-11-19", 4)[0]!;
    const m = message(o, "en");
    expect(m).toMatchObject({ title: "💊 Acitrom · 3mg", body: "After dinner", url: "/medicine-times?ask=b&slot=night", tag: "rxf-med-b-night" });
    expect(m.actions.taken).toBe("✅ Taken");
    expect(message({ ...o, med: { ...acit, remind_note: null } }, "te").body).toBe("మందు వేసుకునే సమయం · రాత్రి 9:00");
    expect(message(o, "en", 2).body).toBe("Reminder again: After dinner");
  });
  it("time labels", () => {
    expect(timeLabel("21:00", "en")).toBe("9:00 PM");
    expect(timeLabel("00:30", "en")).toBe("12:30 AM");
    expect(timeLabel("07:05", "te")).toBe("ఉదయం 7:05");
  });
});

describe("answer tokens", () => {
  it("round-trips and refuses changes", async () => {
    const t = await answerToken("s3cret", "b", "2026-11-19", "night");
    expect(await readAnswerToken("s3cret", t)).toEqual({ medicineId: "b", day: "2026-11-19", slot: "night" });
    expect(await readAnswerToken("other", t)).toBeNull();
    const other = await answerToken("s3cret", "c", "2026-11-19", "night");
    expect(await readAnswerToken("s3cret", `${other.split(".")[0]}.${t.split(".")[1]}`)).toBeNull();
    expect(await readAnswerToken("s3cret", "junk")).toBeNull();
  });
});

describe("web push crypto basics", () => {
  it("makes valid key sizes and a signed VAPID header", async () => {
    const k = await newVapidKeys();
    expect(unb64u(k.publicKey).length).toBe(65);
    expect(unb64u(k.privateKey).length).toBe(32);
    const h = await vapidAuth("https://fcm.googleapis.com/fcm/send/x", k.publicKey, k.privateKey, "mailto:a@example.com");
    expect(h).toMatch(/^vapid t=[\w-]+\.[\w-]+\.[\w-]+, k=/);
  });
  it("refuses bad subscriptions", async () => {
    await expect(encryptPayload(new Uint8Array([1]), "short", "short")).rejects.toThrow("bad_subscription");
  });
});
