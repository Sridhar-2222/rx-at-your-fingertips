// Medicine times + today's Taken / Not taken / Unsure (owner, 19 Nov 2026, Patient Fingertip step 2).
// Everything shown is what the patient entered from their prescription. The app never invents a dose or a time,
// never advises doubling a missed dose, and "not recorded" is never shown as "not taken".
// Data: patient_medicines (+ times, food, prescriber, start_on, end_on) and patient_dose_log (migration 20261119050000).

export type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export const SLOTS = ["morning", "afternoon", "evening", "night"] as const;
export type Slot = (typeof SLOTS)[number];
export const FOODS = ["before_food", "after_food", "with_food", "any_time"] as const;
export type Food = (typeof FOODS)[number];
export const STATUSES = ["taken", "not_taken", "unsure"] as const;
export type Status = (typeof STATUSES)[number];

export const SLOT_NAME: Record<Slot, T> = {
  morning: p("Morning", "ఉదయం"), afternoon: p("Afternoon", "మధ్యాహ్నం"), evening: p("Evening", "సాయంత్రం"), night: p("Night", "రాత్రి"),
};
export const FOOD_NAME: Record<Food, T> = {
  before_food: p("Before food", "భోజనానికి ముందు"), after_food: p("After food", "భోజనం తర్వాత"),
  with_food: p("With food", "భోజనంతో"), any_time: p("Any time", "ఎప్పుడైనా"),
};
export const STATUS_NAME: Record<Status, T> = {
  taken: p("Taken", "వేసుకున్నాను"), not_taken: p("Not taken", "వేసుకోలేదు"), unsure: p("Not sure", "గుర్తులేదు"),
};

export type Med = {
  id: string; name: string; dose: string | null; times: string[]; food: string | null;
  prescriber: string | null; start_on: string | null; end_on: string | null;
};
export type DoseRow = { medicine_id: string; day: string; slot: string; status: string };
export type DueDose = { med: Med; slot: Slot; status: Status | null };

const isSlot = (s: string): s is Slot => (SLOTS as readonly string[]).includes(s);
const isStatus = (s: string): s is Status => (STATUSES as readonly string[]).includes(s);

/** A medicine is taken today if today is within its start/end dates (either may be empty). */
export const activeOn = (m: Med, day: string) => (!m.start_on || m.start_on <= day) && (!m.end_on || m.end_on >= day);

/** Today's doses in slot order, each with what was recorded (null = not recorded). */
export function dueToday(meds: Med[], log: DoseRow[], day: string): DueDose[] {
  const rec = new Map(log.filter((r) => r.day === day).map((r) => [`${r.medicine_id}:${r.slot}`, r.status]));
  const out: DueDose[] = [];
  for (const slot of SLOTS) for (const m of meds) {
    if (!activeOn(m, day) || !m.times.includes(slot)) continue;
    const s = rec.get(`${m.id}:${slot}`);
    out.push({ med: m, slot, status: s && isStatus(s) ? s : null });
  }
  return out;
}

/** Medicines saved without any time: the patient should add times from their prescription. */
export const withoutTimes = (meds: Med[]) => meds.filter((m) => !m.times.some(isSlot));

export function counts(d: DueDose[]) {
  return { total: d.length, taken: d.filter((x) => x.status === "taken").length, notTaken: d.filter((x) => x.status === "not_taken").length,
    unsure: d.filter((x) => x.status === "unsure").length, notRecorded: d.filter((x) => x.status === null).length };
}

/** One line per dose, e.g. "Tablet A, 1 tablet, after food". Only what the patient entered. */
export function doseLine(m: Med, lang: "en" | "te"): string {
  const food = m.food && (FOODS as readonly string[]).includes(m.food) ? FOOD_NAME[m.food as Food][lang] : "";
  return [m.name, m.dose ?? "", food].filter(Boolean).join(", ");
}

/** What is spoken for "Today's medicines". */
export function spokenToday(d: DueDose[], lang: "en" | "te"): string {
  const te = lang === "te";
  if (!d.length) return te ? "ఈ రోజుకు సమయాలతో ఉన్న మందులు లేవు. మీ ప్రిస్క్రిప్షన్ ప్రకారం సమయాలు చేర్చండి." : "No medicines with times for today. Add the times from your prescription.";
  const parts: string[] = [];
  for (const slot of SLOTS) {
    const xs = d.filter((x) => x.slot === slot);
    if (!xs.length) continue;
    parts.push(`${SLOT_NAME[slot][lang]}: ${xs.map((x) => `${doseLine(x.med, lang)}${x.status ? ` — ${STATUS_NAME[x.status][lang]}` : ""}`).join("; ")}.`);
  }
  const c = counts(d);
  const tail = te ? `${c.total}లో ${c.taken} "వేసుకున్నాను" అని నమోదు చేశారు. ${c.notRecorded} ఇంకా నమోదు కాలేదు.` : `${c.taken} of ${c.total} recorded as taken. ${c.notRecorded} not recorded yet.`;
  return [te ? "మీరు నమోదు చేసిన ఈ రోజు మందులు." : "Today's medicines, as you entered them.", ...parts, tail].join(" ");
}

/** Spoken after a tap; for "not taken" it repeats the safety rule (never double up). */
export function afterMark(m: Med, slot: Slot, s: Status, lang: "en" | "te"): string {
  const te = lang === "te";
  const head = `${m.name}, ${SLOT_NAME[slot][lang]}: ${STATUS_NAME[s][lang]}.`;
  if (s === "not_taken") return head + (te ? " రెండు డోసులు కలిపి వేసుకోవద్దు. ఏం చేయాలో ఫార్మసిస్ట్ లేదా డాక్టర్‌ను అడగండి." : " Do not take a double dose. Ask your pharmacist or doctor what to do.");
  if (s === "unsure") return head + (te ? " గుర్తులేకపోతే మళ్ళీ వేసుకోవద్దు. ఫార్మసిస్ట్‌ను అడగండి." : " If you are not sure, do not take it again. Ask your pharmacist.");
  return head + (te ? " శభాష్." : " Well done.");
}

export type TimesForm = { times: Slot[]; food: Food | ""; prescriber: string; start_on: string; end_on: string };
/** Check before saving; mirrors the database rules. */
export function timesProblem(f: TimesForm): "bad_dates" | "prescriber" | null {
  if (f.start_on && f.end_on && f.end_on < f.start_on) return "bad_dates";
  if (f.prescriber.trim().length > 80) return "prescriber";
  return null;
}
/** Read-back before saving, e.g. "Tablet A: Morning and Night, After food. Save?" */
export function readBack(name: string, f: TimesForm, lang: "en" | "te"): string {
  const te = lang === "te";
  const when = f.times.length ? f.times.map((s) => SLOT_NAME[s][lang]).join(te ? ", " : ", ") : (te ? "సమయం లేదు" : "no time");
  const food = f.food ? `, ${FOOD_NAME[f.food][lang]}` : "";
  return `${name}: ${when}${food}. ${te ? "సేవ్ చేయాలా?" : "Save?"}`;
}

export const mtUi = {
  title: p("My medicine times", "నా మందుల సమయాలు"),
  today: p("Today's medicines", "ఈ రోజు మందులు"),
  readToday: p("Read today's medicines", "ఈ రోజు మందులు చదివి వినిపించు"),
  notRecorded: p("Not recorded yet", "ఇంకా నమోదు కాలేదు"),
  setTimes: p("Set times from my prescription", "ప్రిస్క్రిప్షన్ ప్రకారం సమయాలు పెట్టండి"),
  noTimes: p("These medicines have no times yet:", "ఈ మందులకు ఇంకా సమయాలు లేవు:"),
  none: p("No medicines saved yet. Add them first.", "ఇంకా మందులు సేవ్ చేయలేదు. ముందు చేర్చండి."),
  addMeds: p("Add medicines", "మందులు చేర్చండి"),
  when: p("When (as on the prescription)", "ఎప్పుడు (ప్రిస్క్రిప్షన్‌లో ఉన్నట్లు)"),
  food: p("Food", "భోజనం"), prescriber: p("Doctor who prescribed (optional)", "రాసిన డాక్టర్ (ఐచ్ఛికం)"),
  start: p("Start date (optional)", "మొదలు తేదీ (ఐచ్ఛికం)"), end: p("End date (optional)", "ముగింపు తేదీ (ఐచ్ఛికం)"),
  save: p("Save", "సేవ్"), saved: p("Saved", "సేవ్ అయింది"), failed: p("Couldn't save. Try again.", "సేవ్ కాలేదు. మళ్ళీ ప్రయత్నించండి."),
  badDates: p("End date is before start date.", "ముగింపు తేదీ మొదలు కంటే ముందు ఉంది."),
  edit: p("Change times", "సమయాలు మార్చండి"), cancel: p("Cancel", "వద్దు"),
  rule: p("Enter only what your doctor or prescription says. Never change a dose without your doctor.", "డాక్టర్ లేదా ప్రిస్క్రిప్షన్ చెప్పినదే నమోదు చేయండి. డాక్టర్ లేకుండా మోతాదు మార్చవద్దు."),
  setupMissing: p("This part is not switched on yet. Please try later.", "ఈ భాగం ఇంకా ప్రారంభం కాలేదు. తర్వాత ప్రయత్నించండి."),
};
