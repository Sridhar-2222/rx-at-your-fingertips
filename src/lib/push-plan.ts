// Which medicine reminders to send now. Pure rules; the sender is src/lib/push-send.server.ts.
// Step 7c (19 Nov 2026) sent one nameless reminder per time slot. Owner, 21 Nov 2026: each medicine gets its own
// reminder at the patient's own time ("time to take" / "time for reminder", every day or one day a week) with the
// medicine name and the patient's own words, shown on the lock screen too; it stays until the patient answers.
// Rules:
//  - reminder time = remind_at, else take_at, else (older medicines with only slots) the slot time;
//  - weekly medicines only on their day; start/end dates respected;
//  - at most 3 reminders per dose (at the time, +30, +60 minutes), never after it is recorded (Taken / Not taken /
//    Not sure all count as an answer), never in quiet hours or when the patient turned reminders off.
import { SLOTS, type Slot } from "./medicine-times";

export type Profile = { breakfast_at?: string | null; lunch_at?: string | null; dinner_at?: string | null; quiet_from?: string | null; quiet_to?: string | null; allow_reminders?: boolean | null };
export type PlanMed = {
  id: string; name: string; dose?: string | null; times: string[]; start_on: string | null; end_on: string | null;
  take_at?: string | null; remind_at?: string | null; repeat?: string | null; weekday?: number | null; remind_note?: string | null;
};
export type PlanDose = { medicine_id: string; slot: string };
export type Sent = { medicine_id: string; slot: string; sends: number; last_at: string };
export type Occurrence = { med: PlanMed; slot: Slot; at: string; take: string | null };

export const hm = (s: string) => { const [h, m] = s.slice(0, 5).split(":").map(Number); return (h ?? 0) * 60 + (m ?? 0); };
export const FOLLOW_MIN = 30;
export const MAX_SENDS = 3;

/** Reminder time for each slot (older medicines without a clock time): meal times when given, else defaults. */
export function slotTimes(p: Profile | null): Record<Slot, string> {
  return { morning: p?.breakfast_at?.slice(0, 5) || "08:00", afternoon: p?.lunch_at?.slice(0, 5) || "13:00", evening: "18:00", night: p?.dinner_at?.slice(0, 5) || "21:00" };
}

/** The day part a clock time belongs to, so Taken is saved in the same daily tick list. */
export function slotOf(time: string): Slot {
  const m = hm(time);
  if (m >= 4 * 60 && m < 12 * 60) return "morning";
  if (m >= 12 * 60 && m < 16 * 60) return "afternoon";
  if (m >= 16 * 60 && m < 20 * 60) return "evening";
  return "night";
}

/** India date, minute-of-day and weekday (0 = Sunday) for an instant. */
export function istNow(now: number) {
  const d = new Date(now + 330 * 60_000);
  return { day: d.toISOString().slice(0, 10), min: d.getUTCHours() * 60 + d.getUTCMinutes(), dow: d.getUTCDay() };
}

/** Quiet hours, including ones that cross midnight (e.g. 22:00 → 06:00). */
export function inQuiet(min: number, from?: string | null, to?: string | null): boolean {
  if (!from || !to) return false;
  const a = hm(from), b = hm(to);
  if (a === b) return false;
  return a < b ? min >= a && min < b : min >= a || min < b;
}

/** Every dose that has a reminder on this India day. */
export function occurrences(meds: PlanMed[], profile: Profile | null, day: string, dow: number): Occurrence[] {
  const slots = slotTimes(profile), out: Occurrence[] = [];
  for (const m of meds) {
    if ((m.start_on && m.start_on > day) || (m.end_on && m.end_on < day)) continue;
    const own = m.remind_at || m.take_at;
    if (own) {
      if (m.repeat === "weekly" && m.weekday !== dow) continue;
      out.push({ med: m, slot: slotOf(m.take_at || own), at: own.slice(0, 5), take: m.take_at ? m.take_at.slice(0, 5) : null });
    } else {
      for (const s of SLOTS) if (m.times.includes(s)) out.push({ med: m, slot: s, at: slots[s], take: null });
    }
  }
  return out;
}

/** Reminders to send now; `send` is 1 for the first, 2 and 3 for the follow-ups. */
export function due(x: { now: number; profile: Profile | null; meds: PlanMed[]; doses: PlanDose[]; sent: Sent[] }): { occ: Occurrence; send: number }[] {
  if (x.profile?.allow_reminders === false) return [];
  const { day, min, dow } = istNow(x.now);
  if (inQuiet(min, x.profile?.quiet_from, x.profile?.quiet_to)) return [];
  const answered = new Set(x.doses.map((d) => `${d.medicine_id}:${d.slot}`));
  const out: { occ: Occurrence; send: number }[] = [];
  for (const occ of occurrences(x.meds, x.profile, day, dow)) {
    const key = `${occ.med.id}:${occ.slot}`;
    if (answered.has(key)) continue;
    const s = x.sent.find((r) => `${r.medicine_id}:${r.slot}` === key);
    const n = s?.sends ?? 0, t = hm(occ.at);
    if (n >= MAX_SENDS || min < t + n * FOLLOW_MIN || min >= t + MAX_SENDS * FOLLOW_MIN) continue;
    if (s && x.now - Date.parse(s.last_at) < (FOLLOW_MIN - 5) * 60_000) continue;
    out.push({ occ, send: n + 1 });
  }
  return out;
}

/** "9:00 PM" / "రాత్రి 9:00". */
export function timeLabel(time: string, lang: "te" | "en"): string {
  const m = hm(time), h = Math.floor(m / 60), mm = String(m % 60).padStart(2, "0");
  if (lang === "en") return `${((h + 11) % 12) + 1}:${mm} ${h < 12 ? "AM" : "PM"}`;
  const part = h < 4 ? "రాత్రి" : h < 12 ? "ఉదయం" : h < 16 ? "మధ్యాహ్నం" : h < 20 ? "సాయంత్రం" : "రాత్రి";
  return `${part} ${((h + 11) % 12) + 1}:${mm}`;
}

/** Notification text: medicine name + the patient's own words (owner: shown on the lock screen too). */
export function message(occ: Occurrence, lang: "te" | "en", send = 1) {
  const name = occ.med.dose ? `${occ.med.name} · ${occ.med.dose}` : occ.med.name;
  const when = occ.take ?? occ.at;
  const again = send > 1 ? (lang === "te" ? "మళ్ళీ గుర్తు: " : "Reminder again: ") : "";
  const own = occ.med.remind_note?.trim();
  const body = again + (own || (lang === "te" ? `మందు వేసుకునే సమయం · ${timeLabel(when, "te")}` : `Time for your medicine · ${timeLabel(when, "en")}`));
  return {
    title: `💊 ${name}`.slice(0, 80), body: body.slice(0, 200),
    url: `/medicine-times?ask=${encodeURIComponent(occ.med.id)}&slot=${occ.slot}`,
    tag: `rxf-med-${occ.med.id}-${occ.slot}`,
    actions: lang === "te" ? { taken: "✅ వేసుకున్నాను", later: "⏰ తర్వాత" } : { taken: "✅ Taken", later: "⏰ Later" },
  };
}
