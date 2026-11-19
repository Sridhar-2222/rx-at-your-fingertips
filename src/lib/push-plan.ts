// Which medicine reminder to send now (owner, 19 Nov 2026, step 7c). Pure rules; the sender is
// src/lib/push-send.server.ts. A reminder goes out once per India day and time slot, only if the patient turned
// reminders on, it is not their quiet time, and at least one dose in that slot is not yet recorded.
// The text never names a medicine (lock screens are visible to others).
import { SLOTS, type Slot } from "./medicine-times";

export type Profile = { breakfast_at?: string | null; lunch_at?: string | null; dinner_at?: string | null; quiet_from?: string | null; quiet_to?: string | null; allow_reminders?: boolean | null };
export type PlanMed = { id: string; times: string[]; start_on: string | null; end_on: string | null };
export type PlanDose = { medicine_id: string; slot: string };

const hm = (s: string) => { const [h, m] = s.slice(0, 5).split(":").map(Number); return (h ?? 0) * 60 + (m ?? 0); };
export const WINDOW_MIN = 30;

/** Reminder time for each slot: the patient's own meal times when given, else simple defaults. */
export function slotTimes(p: Profile | null): Record<Slot, string> {
  return { morning: p?.breakfast_at?.slice(0, 5) || "08:00", afternoon: p?.lunch_at?.slice(0, 5) || "13:00", evening: "18:00", night: p?.dinner_at?.slice(0, 5) || "21:00" };
}

/** India date and minute-of-day for an instant. */
export function istNow(now: number) { const d = new Date(now + 330 * 60_000); return { day: d.toISOString().slice(0, 10), min: d.getUTCHours() * 60 + d.getUTCMinutes() }; }

/** The slot whose reminder time is in the last WINDOW_MIN minutes, if any. */
export function dueSlot(min: number, times: Record<Slot, string>): Slot | null {
  for (const s of SLOTS) { const t = hm(times[s]); if (min >= t && min < t + WINDOW_MIN) return s; }
  return null;
}

/** Quiet hours, including ones that cross midnight (e.g. 22:00 → 06:00). */
export function inQuiet(min: number, from?: string | null, to?: string | null): boolean {
  if (!from || !to) return false;
  const a = hm(from), b = hm(to);
  if (a === b) return false;
  return a < b ? min >= a && min < b : min >= a || min < b;
}

/** How many doses in this slot today are still not recorded (0 = nothing to remind). */
export function openDoses(meds: PlanMed[], doses: PlanDose[], day: string, slot: Slot): number {
  const done = new Set(doses.filter((d) => d.slot === slot).map((d) => d.medicine_id));
  return meds.filter((m) => m.times.includes(slot) && (!m.start_on || m.start_on <= day) && (!m.end_on || m.end_on >= day) && !done.has(m.id)).length;
}

export function plan(x: { now: number; profile: Profile | null; meds: PlanMed[]; doses: PlanDose[]; alreadySent: boolean }): { slot: Slot; count: number } | null {
  if (x.profile?.allow_reminders === false || x.alreadySent) return null;
  const { day, min } = istNow(x.now);
  if (inQuiet(min, x.profile?.quiet_from, x.profile?.quiet_to)) return null;
  const slot = dueSlot(min, slotTimes(x.profile));
  if (!slot) return null;
  const count = openDoses(x.meds, x.doses, day, slot);
  return count ? { slot, count } : null;
}

const SLOT_TE: Record<Slot, string> = { morning: "ఉదయం", afternoon: "మధ్యాహ్నం", evening: "సాయంత్రం", night: "రాత్రి" };
/** Notification text: no medicine names. */
export function message(slot: Slot, count: number, lang: "te" | "en") {
  return lang === "te"
    ? { title: `${SLOT_TE[slot]} మందుల సమయం`, body: `${count} మందులు. వేసుకున్నాక నొక్కి నమోదు చేయండి.`, url: "/medicine-times" }
    : { title: `Time for your ${slot} medicines`, body: `${count} ${count === 1 ? "medicine" : "medicines"}. Tap to record when taken.`, url: "/medicine-times" };
}
