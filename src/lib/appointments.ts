// My appointments and tests (owner, 19 Nov 2026, Patient Fingertip step 4). Data: patient_appointments (owner-only).
// Reminders: the phone's own calendar via an .ics file (works when the app is closed; nothing sent by a server)
// plus the in-app "tomorrow" list. Preparation text is only what the patient copied from the doctor or lab.

export type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export const KINDS = ["doctor", "test", "other"] as const;
export type Kind = (typeof KINDS)[number];
export const KIND_NAME: Record<Kind, T> = { doctor: p("Doctor visit", "డాక్టర్ దగ్గరికి"), test: p("Test", "పరీక్ష"), other: p("Other", "ఇతర") };

export type Appt = { id: string; kind: Kind; title: string; place: string | null; starts_at: string; purpose: string | null; prepare: string | null; status: "upcoming" | "done" | "cancelled" };
export type Form = { kind: Kind; title: string; place: string; date: string; time: string; purpose: string; prepare: string };

const IST = 330 * 60_000;
/** India date (yyyy-mm-dd) of an instant. */
export const istDay = (iso: string | number | Date) => new Date(new Date(iso).getTime() + IST).toISOString().slice(0, 10);
export const addDays = (day: string, n: number) => new Date(Date.parse(day) + n * 86_400_000).toISOString().slice(0, 10);
/** Date + time typed in India → ISO instant. */
export const toInstant = (date: string, time: string) => new Date(Date.parse(`${date}T${time || "09:00"}:00+05:30`)).toISOString();

export function formProblem(f: Form, now = Date.now()): "title" | "date" | "range" | null {
  if (!f.title.trim()) return "title";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date)) return "date";
  const t = Date.parse(toInstant(f.date, f.time));
  if (!Number.isFinite(t) || t < now - 365 * 86_400_000 || t > now + 730 * 86_400_000) return "range";
  return null;
}

export const upcoming = (xs: Appt[], now = Date.now()) =>
  xs.filter((a) => a.status === "upcoming" && Date.parse(a.starts_at) >= now - 3 * 3_600_000).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
export const onDay = (xs: Appt[], day: string) => upcoming(xs, 0).filter((a) => istDay(a.starts_at) === day);
/** Past visits not yet marked done or cancelled ("Did it happen?"). Never assumed done. */
export const toConfirm = (xs: Appt[], now = Date.now()) => xs.filter((a) => a.status === "upcoming" && Date.parse(a.starts_at) < now - 3 * 3_600_000);

export function timeText(iso: string, lang: "en" | "te") {
  return new Date(iso).toLocaleString(lang === "te" ? "te-IN" : "en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

export function readBack(f: Form, lang: "en" | "te"): string {
  const te = lang === "te";
  const parts = [`${KIND_NAME[f.kind][lang]}: ${f.title.trim()}`, timeText(toInstant(f.date, f.time), lang)];
  if (f.place.trim()) parts.push(f.place.trim());
  if (f.prepare.trim()) parts.push((te ? "సిద్ధం: " : "Prepare: ") + f.prepare.trim());
  return `${parts.join(". ")}. ${te ? "సేవ్ చేయాలా?" : "Save?"}`;
}

export function spokenDay(xs: Appt[], lang: "en" | "te", when: "today" | "tomorrow"): string {
  const te = lang === "te";
  const label = when === "today" ? (te ? "ఈ రోజు" : "Today") : (te ? "రేపు" : "Tomorrow");
  if (!xs.length) return te ? `${label} అపాయింట్‌మెంట్లు లేవు.` : `${label}: no appointments.`;
  return `${label}: ` + xs.map((a) => [a.title, new Date(a.starts_at).toLocaleTimeString(te ? "te-IN" : "en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" }), a.place, a.prepare ? (te ? "సిద్ధం: " : "prepare: ") + a.prepare : ""].filter(Boolean).join(", ")).join(". ") + ".";
}

const icsText = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const icsTime = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
/** Calendar file for the phone's own calendar: reminders 1 day and 2 hours before. Nothing else is shared. */
export function ics(a: Pick<Appt, "id" | "title" | "place" | "starts_at" | "purpose" | "prepare">, stamp = new Date().toISOString()): string {
  const end = new Date(Date.parse(a.starts_at) + 3_600_000).toISOString();
  const desc = [a.purpose, a.prepare ? `Prepare: ${a.prepare}` : ""].filter(Boolean).join("\n");
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Rx Fingertip//Appointments//EN", "BEGIN:VEVENT",
    `UID:${a.id}@rx-fingertip`, `DTSTAMP:${icsTime(stamp)}`, `DTSTART:${icsTime(a.starts_at)}`, `DTEND:${icsTime(end)}`,
    `SUMMARY:${icsText(a.title)}`, ...(a.place ? [`LOCATION:${icsText(a.place)}`] : []), ...(desc ? [`DESCRIPTION:${icsText(desc)}`] : []),
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${icsText(a.title)}`, "TRIGGER:-P1D", "END:VALARM",
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${icsText(a.title)}`, "TRIGGER:-PT2H", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR", "",
  ].join("\r\n");
}

export const apUi = {
  title: p("My appointments and tests", "నా అపాయింట్‌మెంట్లు, పరీక్షలు"),
  add: p("Add an appointment or test", "అపాయింట్‌మెంట్ లేదా పరీక్ష చేర్చండి"),
  what: p("What is it?", "ఏమిటి?"), name: p("Doctor or test name", "డాక్టర్ లేదా పరీక్ష పేరు"),
  place: p("Place (optional)", "చోటు (ఐచ్ఛికం)"), date: p("Date", "తేదీ"), time: p("Time", "సమయం"),
  today: p("Today", "ఈ రోజు"), tomorrow: p("Tomorrow", "రేపు"),
  purpose: p("Why (optional)", "ఎందుకు (ఐచ్ఛికం)"), prepare: p("What to prepare, as the doctor or lab said (optional)", "డాక్టర్ లేదా ల్యాబ్ చెప్పినట్లు ఏం సిద్ధం చేయాలి (ఐచ్ఛికం)"),
  check: p("Check", "చూడండి"), save: p("✓ Save", "✓ సేవ్"), change: p("Change", "మార్చండి"), cancel: p("Cancel", "వద్దు"),
  saved: p("Saved.", "సేవ్ అయింది."), failed: p("Couldn't save. Try again.", "సేవ్ కాలేదు. మళ్ళీ ప్రయత్నించండి."),
  needTitle: p("Please write the doctor or test name.", "డాక్టర్ లేదా పరీక్ష పేరు రాయండి."), needDate: p("Please choose a date.", "తేదీ ఎంచుకోండి."), badRange: p("Choose a date within the next two years.", "రాబోయే రెండేళ్ళలోని తేదీ ఎంచుకోండి."),
  upcoming: p("Coming up", "రాబోయేవి"), none: p("Nothing coming up.", "రాబోయేవి ఏవీ లేవు."),
  calendar: p("Add to my phone calendar (reminder)", "నా ఫోన్ క్యాలెండర్‌లో చేర్చు (రిమైండర్)"),
  calendarNote: p("Your phone's calendar will remind you 1 day and 2 hours before, even when this app is closed.", "ఈ యాప్ మూసి ఉన్నా, మీ ఫోన్ క్యాలెండర్ 1 రోజు ముందు, 2 గంటల ముందు గుర్తు చేస్తుంది."),
  done: p("It happened", "అయిపోయింది"), cancelled: p("Cancelled", "రద్దయింది"),
  confirmPast: p("Did these happen?", "ఇవి జరిగాయా?"),
  read: p("Read aloud", "చదివి వినిపించు"),
  rule: p("Write what your doctor or lab told you. The app does not decide your tests.", "మీ డాక్టర్ లేదా ల్యాబ్ చెప్పినదే రాయండి. మీ పరీక్షలను యాప్ నిర్ణయించదు."),
};
