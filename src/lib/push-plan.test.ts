import { describe, expect, it } from "vitest";
import { dueSlot, inQuiet, istNow, message, openDoses, plan, slotTimes } from "./push-plan";
import { encryptPayload, unb64u, vapidAuth, newVapidKeys } from "./web-push";

const at = (ist: string) => Date.parse(`2026-11-19T${ist}:00+05:30`);
const med = { id: "a", times: ["morning", "night"], start_on: null, end_on: null };

describe("when to remind", () => {
  it("uses the patient's meal times, else defaults", () => {
    expect(slotTimes(null)).toEqual({ morning: "08:00", afternoon: "13:00", evening: "18:00", night: "21:00" });
    expect(slotTimes({ breakfast_at: "07:30:00", dinner_at: "20:00:00" }).morning).toBe("07:30");
  });
  it("due within 30 minutes of the slot time only", () => {
    const t = slotTimes(null);
    expect(dueSlot(istNow(at("08:10")).min, t)).toBe("morning");
    expect(dueSlot(istNow(at("08:31")).min, t)).toBeNull();
    expect(dueSlot(istNow(at("21:00")).min, t)).toBe("night");
  });
  it("quiet hours, also across midnight", () => {
    expect(inQuiet(23 * 60, "22:00", "06:00")).toBe(true);
    expect(inQuiet(5 * 60, "22:00", "06:00")).toBe(true);
    expect(inQuiet(8 * 60, "22:00", "06:00")).toBe(false);
    expect(inQuiet(14 * 60, "13:00", "15:00")).toBe(true);
    expect(inQuiet(14 * 60, null, null)).toBe(false);
  });
  it("counts only doses not yet recorded", () => {
    expect(openDoses([med], [], "2026-11-19", "morning")).toBe(1);
    expect(openDoses([med], [{ medicine_id: "a", slot: "morning" }], "2026-11-19", "morning")).toBe(0);
    expect(openDoses([{ ...med, end_on: "2026-11-01" }], [], "2026-11-19", "morning")).toBe(0);
  });
  it("plans one reminder, respecting choices", () => {
    const base = { profile: null, meds: [med], doses: [], alreadySent: false };
    expect(plan({ ...base, now: at("08:05") })).toEqual({ slot: "morning", count: 1 });
    expect(plan({ ...base, now: at("08:05"), alreadySent: true })).toBeNull();
    expect(plan({ ...base, now: at("08:05"), profile: { allow_reminders: false } })).toBeNull();
    expect(plan({ ...base, now: at("21:05"), profile: { quiet_from: "21:00", quiet_to: "06:00" } })).toBeNull();
    expect(plan({ ...base, now: at("10:00") })).toBeNull();
    expect(plan({ ...base, now: at("08:05"), doses: [{ medicine_id: "a", slot: "morning" }] })).toBeNull();
  });
  it("message never names a medicine", () => {
    expect(message("morning", 2, "te")).toEqual({ title: "ఉదయం మందుల సమయం", body: "2 మందులు. వేసుకున్నాక నొక్కి నమోదు చేయండి.", url: "/medicine-times" });
    expect(message("night", 1, "en").body).toBe("1 medicine. Tap to record when taken.");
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
