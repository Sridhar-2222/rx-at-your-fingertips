// Quick medicine reminder (owner, 21 Nov 2026: "a single button or two clicks gives him a reminder instead of
// selecting 7 things for 10 products ... first things first, keep everything as simple as possible").
// The whole flow: (optional) name → tap a time → Save. Everything else is optional under "More":
// remind earlier, once a week, own words. Anything left empty is simply not used:
//   no name → "Medicine"; no extra reminder time → remind at the time to take; no repeat → every day;
//   no own words → the standard text. Pure rules; screen in components/quick-reminder.tsx.
import { slotOf, timeLabel } from "./push-plan";

export type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

/** One-tap times. */
export const QUICK_TIMES = [
  { time: "08:00", icon: "🌅" }, { time: "13:00", icon: "☀️" }, { time: "18:00", icon: "🌆" }, { time: "21:00", icon: "🌙" },
] as const;
/** "Remind me earlier" choices in minutes (0 = at the time to take). */
export const EARLIER = [0, 10, 30] as const;
export const WEEKDAY: T[] = [
  p("Sun", "ఆది"), p("Mon", "సోమ"), p("Tue", "మంగళ"), p("Wed", "బుధ"), p("Thu", "గురు"), p("Fri", "శుక్ర"), p("Sat", "శని"),
];

export type Draft = { name: string; time: string; earlier: number; weekday: number | null; note: string };
export const blank = (): Draft => ({ name: "", time: "", earlier: 0, weekday: null, note: "" });

/** "21:00" minus 10 minutes → "20:50" (wraps past midnight). */
export function minus(time: string, minutes: number): string {
  const [h, m] = time.split(":").map(Number);
  const t = (((h ?? 0) * 60 + (m ?? 0) - minutes) % 1440 + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}

const okTime = (s: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);

/** Columns to save. Name and dose may stay as they are when changing an existing medicine. */
export function toRow(d: Draft, lang: "en" | "te") {
  if (!okTime(d.time)) return null;
  const note = d.note.trim().slice(0, 160);
  return {
    name: d.name.trim().slice(0, 120) || (lang === "te" ? "మందు" : "Medicine"),
    take_at: d.time,
    remind_at: d.earlier ? minus(d.time, d.earlier) : null,
    repeat: d.weekday === null ? "daily" : "weekly",
    weekday: d.weekday,
    remind_note: note || null,
    times: [slotOf(d.time)],
  };
}

export type Saved = { name: string; dose?: string | null; take_at?: string | null; remind_at?: string | null; repeat?: string | null; weekday?: number | null; remind_note?: string | null };

/** "🌙 9:00 PM · every day" / "రాత్రి 9:00 · ప్రతి ఆది" — or null when the medicine has no reminder. */
export function summary(m: Saved, lang: "en" | "te"): string | null {
  const at = m.take_at || m.remind_at;
  if (!at) return null;
  const when = m.repeat === "weekly" && m.weekday != null ? `${lang === "te" ? "ప్రతి" : "every"} ${WEEKDAY[m.weekday]![lang]}` : lang === "te" ? "ప్రతిరోజు" : "every day";
  const early = m.take_at && m.remind_at && m.remind_at.slice(0, 5) !== m.take_at.slice(0, 5)
    ? ` · 🔔 ${timeLabel(m.remind_at, lang)}` : "";
  return `${timeLabel(at, lang)} · ${when}${early}`;
}

/** Spoken after saving. */
export function savedSay(row: NonNullable<ReturnType<typeof toRow>>, lang: "en" | "te"): string {
  const s = summary(row, lang)!;
  return lang === "te" ? `${row.name}: ${s}. రిమైండర్ పెట్టాను.` : `${row.name}: ${s}. Reminder set.`;
}

export const qrUi = {
  add: p("⏰ Remind me", "⏰ నాకు గుర్తు చేయి"),
  name: p("Medicine name", "మందు పేరు"),
  other: p("Other time", "వేరే సమయం"),
  more: p("More", "మరిన్ని"), less: p("Less", "తక్కువ"),
  earlier: p("Remind", "గుర్తు"), atTime: p("At the time", "అదే సమయానికి"), before: p("min before", "నిమి. ముందు"),
  daily: p("Every day", "ప్రతిరోజు"), weekly: p("Once a week", "వారానికి ఒకసారి"),
  note: p("My words on the reminder", "రిమైండర్‌పై నా మాటలు"),
  save: p("Save", "సేవ్"), saved: p("Reminder set ✅", "రిమైండర్ పెట్టాను ✅"), failed: p("Couldn't save. Try again.", "సేవ్ కాలేదు. మళ్ళీ ప్రయత్నించండి."),
  pickTime: p("Tap a time", "సమయం నొక్కండి"),
  mine: p("My reminders", "నా రిమైండర్లు"), noTime: p("No reminder", "రిమైండర్ లేదు"),
  change: p("Change", "మార్చు"), stop: p("Stop", "ఆపు"), stopped: p("Reminder stopped", "రిమైండర్ ఆపాను"),
  cancel: p("Cancel", "వద్దు"),
  ask: p("Did you take it?", "వేసుకున్నారా?"),
  yes: p("✅ Yes, taken", "✅ వేసుకున్నాను"), notYet: p("❌ Not yet", "❌ ఇంకా లేదు"),
  sayAll: p("🎤 All my medicines at once", "🎤 నా మందులన్నీ ఒకేసారి"),
  speakAll: p("🎤 Tap and say: Dolo morning, Telma afternoon…", "🎤 నొక్కి చెప్పండి: డోలో ఉదయం, టెల్మా మధ్యాహ్నం…"),
  stopListening: p("⏹ Done speaking", "⏹ చెప్పడం అయిపోయింది"),
  allExample: p("Dolo morning, Telma afternoon, Acitrom 9 pm", "డోలో ఉదయం, టెల్మా మధ్యాహ్నం, అసిట్రామ్ రాత్రి 9"),
  check: p("Check", "చూడు"), saveAll: p("✅ Save all", "✅ అన్నీ సేవ్"),
  notUnderstood: p("Couldn't find a medicine name. Say the name, then the time.", "మందు పేరు దొరకలేదు. ముందు పేరు, తర్వాత సమయం చెప్పండి."),
  later: p("OK. I will remind you again in 30 minutes.", "సరే. 30 నిమిషాల్లో మళ్ళీ గుర్తు చేస్తాను."),
  speak: p("🎤 Say yes or no", "🎤 అవును / లేదు అనండి"),
  test: p("🔔 Send a test reminder now", "🔔 ఇప్పుడే టెస్ట్ రిమైండర్ పంపు"),
  testSent: p("Sent. Check your notifications.", "పంపాను. నోటిఫికేషన్లు చూడండి."),
  testFailed: p("Couldn't send. Turn on reminders first.", "పంపలేకపోయాను. ముందు రిమైండర్లు ఆన్ చేయండి."),
};
