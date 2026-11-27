// Staff reminders for registered patients (docs/PLAN-HOSPITAL-WA.md, step 3). Saved only; the bot sends later.
// Rule 00: a reminder note may never talk about medicines, orders, bills or payments.
export type ReminderForm = { patient_id: string; note: string; due_on: string };
export const blankReminder = (): ReminderForm => ({ patient_id: "", note: "", due_on: "" });

const BANNED = /\b(medicine|medicines|tablet|tablets|order|orders|bill|bills|payment|pay|price|buy)\b|మందు|మందులు|బిల్లు|చెల్లింపు|ఆర్డర్/i;

/** Today as YYYY-MM-DD in India time. */
export function todayIst(now = new Date()): string {
  return new Date(now.getTime() + 5.5 * 3600_000).toISOString().slice(0, 10);
}

/** First problem, or null when the reminder can be saved. */
export function reminderProblem(f: ReminderForm, now = new Date()): string | null {
  if (!f.patient_id) return "Pick a patient";
  const note = f.note.trim();
  if (!note) return "Write the reminder";
  if (note.length > 200) return "Reminder is too long";
  if (BANNED.test(note)) return "No medicines, orders, bills or payments here";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.due_on)) return "Pick a date";
  const today = todayIst(now);
  if (f.due_on < today) return "Date is in the past";
  const max = new Date(now.getTime() + 5.5 * 3600_000 + 366 * 86400_000).toISOString().slice(0, 10);
  if (f.due_on > max) return "Date is more than a year away";
  return null;
}

export const toRow = (business_id: string, f: ReminderForm) => ({
  business_id,
  patient_id: f.patient_id,
  note: f.note.trim(),
  due_on: f.due_on,
});
