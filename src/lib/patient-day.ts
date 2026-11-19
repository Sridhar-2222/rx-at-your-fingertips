// Patient's morning and evening list (owner, 19 Nov 2026, Patient Fingertip step 7, ChatGPT design: "Morning: due
// medicines, appointments, scheduled checks. Evening: recorded activities, unresolved tasks, tomorrow's preparation.
// 'Not recorded' must never be presented as 'not done'."). Built only from the patient's own saved data; no DB change.
import { counts, dueToday, type DoseRow, type Med } from "./medicine-times";
import { addDays, istDay, onDay, timeText, toConfirm, type Appt } from "./appointments";

export type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export type RefillMed = { id: string; name: string; every_days: number; last_refill: string };
export type Item = { id: string; level: "now" | "soon" | "fyi"; text: T; to: string; action: T };
export type Part = "morning" | "evening";

/** Days left before a refill is due (last refill + supply days − today). */
export const daysLeft = (m: RefillMed, today: string) =>
  Math.round((Date.parse(m.last_refill) + m.every_days * 86_400_000 - Date.parse(today)) / 86_400_000);

/** India hour → which list to show first (evening from 4 pm). */
export const partNow = (now = Date.now()): Part => (new Date(now + 330 * 60_000).getUTCHours() >= 16 ? "evening" : "morning");

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function buildDay(x: { part: Part; now?: number; meds: Med[]; refills: RefillMed[]; doses: DoseRow[]; appts: Appt[]; lang: "en" | "te" }): Item[] {
  const now = x.now ?? Date.now();
  const today = istDay(now), tomorrow = addDays(today, 1);
  const l = x.lang;
  const items: Item[] = [];
  const due = dueToday(x.meds, x.doses, today);
  const c = counts(due);
  const todays = onDay(x.appts, today), tomorrows = onDay(x.appts, tomorrow);
  const apptLine = (a: Appt) => `${a.title}, ${timeText(a.starts_at, l)}${a.place ? `, ${a.place}` : ""}${a.prepare ? ` — ${l === "te" ? "సిద్ధం" : "prepare"}: ${a.prepare.replace(/[.!]$/, "")}` : ""}.`;

  if (x.part === "morning") {
    if (c.total) items.push({ id: "meds", level: "now",
      text: p(`Today's medicines: ${plural(c.total, "dose", "doses")} as you entered them${c.taken ? ` (${c.taken} already ticked as taken)` : ""}.`,
        `ఈ రోజు మందులు: మీరు నమోదు చేసినవి ${c.total} డోసులు${c.taken ? ` (${c.taken} ఇప్పటికే "వేసుకున్నాను")` : ""}.`),
      to: "/medicine-times", action: p("Open today's medicines", "ఈ రోజు మందులు తెరవండి") });
    for (const a of todays) items.push({ id: `a:${a.id}`, level: "now", text: p(`Today: ${apptLine(a)}`, `ఈ రోజు: ${apptLine(a)}`), to: "/appointments", action: p("See appointment", "అపాయింట్‌మెంట్ చూడండి") });
  } else {
    if (c.total) {
      const parts = { en: [] as string[], te: [] as string[] };
      if (c.taken) { parts.en.push(`${c.taken} taken`); parts.te.push(`${c.taken} వేసుకున్నారు`); }
      if (c.notTaken) { parts.en.push(`${c.notTaken} not taken`); parts.te.push(`${c.notTaken} వేసుకోలేదు`); }
      if (c.unsure) { parts.en.push(`${c.unsure} not sure`); parts.te.push(`${c.unsure} గుర్తులేదు`); }
      if (c.notRecorded) { parts.en.push(`${c.notRecorded} not recorded yet`); parts.te.push(`${c.notRecorded} ఇంకా నమోదు కాలేదు`); }
      items.push({ id: "meds", level: c.notRecorded ? "now" : "fyi",
        text: p(`Today's medicines (${c.total}): ${parts.en.join(", ")}.`, `ఈ రోజు మందులు (${c.total}): ${parts.te.join(", ")}.`),
        to: "/medicine-times", action: p(c.notRecorded ? "Record now" : "See today's medicines", c.notRecorded ? "ఇప్పుడు నమోదు చేయండి" : "ఈ రోజు మందులు చూడండి") });
    }
  }
  for (const a of tomorrows) items.push({ id: `t:${a.id}`, level: "soon", text: p(`Tomorrow: ${apptLine(a)}`, `రేపు: ${apptLine(a)}`), to: "/appointments", action: p("Prepare", "సిద్ధం చేసుకోండి") });

  const refills = x.refills.map((m) => ({ m, d: daysLeft(m, today) })).filter((r) => r.d <= 3).sort((a, b) => a.d - b.d);
  if (refills.length) {
    const names = refills.slice(0, 3).map((r) => r.m.name).join(", ");
    items.push({ id: "refill", level: refills.some((r) => r.d <= 0) ? "now" : "soon",
      text: p(`Medicines running out soon: ${names}. Order before they finish.`, `త్వరలో అయిపోయే మందులు: ${names}. అయిపోకముందే ఆర్డర్ చేయండి.`),
      to: "/talk", action: p("Order by voice", "మాటతో ఆర్డర్") });
  }
  const past = toConfirm(x.appts, now);
  if (past.length) items.push({ id: "confirm", level: "fyi",
    text: p(`Did ${plural(past.length, "visit", "visits")} happen? (${past.slice(0, 2).map((a) => a.title).join(", ")})`, `${past.length} అపాయింట్‌మెంట్లు జరిగాయా? (${past.slice(0, 2).map((a) => a.title).join(", ")})`),
    to: "/appointments", action: p("Tell us", "చెప్పండి") });
  if (!x.meds.length) items.push({ id: "nomeds", level: "fyi", text: p("Add your medicines once, and they will appear here every day.", "మీ మందులు ఒక్కసారి చేర్చండి, రోజూ ఇక్కడ కనిపిస్తాయి."), to: "/my-records", action: p("Add medicines", "మందులు చేర్చండి") });
  else if (x.meds.every((m) => !m.times.length)) items.push({ id: "notimes", level: "fyi", text: p("Set your medicine times from the prescription to see them each day.", "రోజూ చూడటానికి ప్రిస్క్రిప్షన్ ప్రకారం మందుల సమయాలు పెట్టండి."), to: "/medicine-times", action: p("Set times", "సమయాలు పెట్టండి") });

  const rank = { now: 0, soon: 1, fyi: 2 } as const;
  return items.sort((a, b) => rank[a.level] - rank[b.level]);
}

export function spokenDay(items: Item[], part: Part, name: string, lang: "en" | "te"): string {
  const te = lang === "te";
  const hello = part === "morning" ? (te ? `శుభోదయం${name ? ` ${name} గారు` : ""}.` : `Good morning${name ? ` ${name}` : ""}.`) : (te ? `శుభ సాయంత్రం${name ? ` ${name} గారు` : ""}.` : `Good evening${name ? ` ${name}` : ""}.`);
  if (!items.length) return `${hello} ${te ? "ఈ రోజు ప్రత్యేకంగా ఏమీ లేదు." : "Nothing special today."}`;
  return [hello, ...items.map((i) => i.text[lang])].join(" ");
}

export const pdUi = {
  title: p("My day", "ఈ రోజు నా పనులు"), morning: p("Morning", "ఉదయం"), evening: p("Evening", "సాయంత్రం"),
  read: p("Read aloud", "చదివి వినిపించు"), none: p("Nothing special today.", "ఈ రోజు ప్రత్యేకంగా ఏమీ లేదు."),
  open: p("☀️ My day", "☀️ ఈ రోజు నా పనులు"),
  rule: p("Made only from what you saved. 'Not recorded' only means you have not ticked it yet.", "మీరు సేవ్ చేసిన వాటి నుండి మాత్రమే. 'నమోదు కాలేదు' అంటే మీరు ఇంకా నొక్కలేదు అని మాత్రమే."),
  unread: p("Couldn't read some of your data. Try again.", "కొన్ని వివరాలు చదవలేకపోయాను. మళ్ళీ ప్రయత్నించండి."),
};
