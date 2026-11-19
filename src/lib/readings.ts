// Record sugar and BP by typing or voice (owner, 19 Nov 2026, Patient Fingertip step 3).
// The patient types/speaks the number shown on their own meter; the app reads it back and saves only after "Save".
// The app never compares a reading with a personal target. Only clearly dangerous numbers show a "call 108 or your
// doctor if you feel unwell" card. Data: vital_readings source 'meter_entry' (migration 20261119070000).
import { amountIn } from "./voice-journeys";

export type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export type Kind = "glucose" | "bp";
export type Unit = "mg/dL" | "mmol/L";
export const CONTEXTS = ["fasting", "before_meal", "after_meal", "bedtime", "random"] as const;
export type Context = (typeof CONTEXTS)[number];
export const CONTEXT_NAME: Record<Context, T> = {
  fasting: p("Fasting (morning, before food)", "పరగడుపున (ఉదయం, తినకముందు)"),
  before_meal: p("Before a meal", "భోజనానికి ముందు"),
  after_meal: p("After a meal", "భోజనం తర్వాత"),
  bedtime: p("At bedtime", "నిద్రపోయే ముందు"),
  random: p("Any other time", "ఇంకెప్పుడైనా"),
};

export type Draft = { kind: Kind; value: number | null; low: number | null; unit: Unit; context: Context | ""; at: string };

/** Sugar from speech or typing: "142", "one forty two", "నూట నలభై రెండు", "7.8". */
export function sugarIn(raw: string): number | null {
  const s = raw.replace(/mg\/?dl|mmol\/?l|మి\.?గ్రా/gi, " ");
  const digits = s.match(/\d+(?:\.\d+)?/);
  if (digits) return Number(digits[0]);
  return spokenNumber(s);
}

const ONES: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9 };
const TENS = /^(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen)$/;
/** Spoken numbers as people say meter readings: "one forty two" = 142, "one hundred forty two", "నూట నలభై రెండు". */
export function spokenNumber(raw: string): number | null {
  const s = raw.normalize("NFC").toLowerCase().replace(/నూట/g, "వంద ").replace(/[.,]/g, " ").replace(/\s+/g, " ").trim();
  const w = s.split(" ");
  // "one forty two": a single digit followed by tens means hundreds (meter readings, not sums).
  if (w.length >= 2 && ONES[w[0]!] !== undefined && TENS.test(w[1]!)) {
    const rest = amountIn(w.slice(1).join(" "));
    if (rest !== null && rest < 100) return ONES[w[0]!]! * 100 + rest;
  }
  return amountIn(s);
}

/** BP from speech or typing: "140/90", "140 by 90", "140 over 90", "నూట నలభై బై తొంభై". */
export function bpIn(raw: string): { high: number; low: number } | null {
  const s = raw.normalize("NFC").toLowerCase();
  const two = s.match(/(\d{2,3})\s*(?:\/|by|over|బై|ఓవర్|on)?\s*(\d{2,3})/);
  if (two) return { high: Number(two[1]), low: Number(two[2]) };
  const parts = s.split(/\s(?:by|over|బై|ఓవర్)\s|\//);
  if (parts.length === 2) {
    const h = spokenNumber(parts[0]!), l = spokenNumber(parts[1]!);
    if (h && l) return { high: h, low: l };
  }
  return null;
}

/** Same limits as the database check. */
export function problem(d: Draft): "missing" | "range" | "order" | "time" | null {
  if (d.value === null || (d.kind === "bp" && d.low === null)) return "missing";
  if (d.kind === "glucose") {
    const ok = d.unit === "mg/dL" ? d.value >= 10 && d.value <= 1000 : d.value >= 0.5 && d.value <= 55;
    if (!ok) return "range";
  } else {
    if (!Number.isInteger(d.value) || !Number.isInteger(d.low!) || d.value < 50 || d.value > 300 || d.low! < 30 || d.low! > 200) return "range";
    if (d.value <= d.low!) return "order";
  }
  const t = Date.parse(d.at);
  if (!Number.isFinite(t) || t > Date.now() + 60_000 || t < Date.now() - 2 * 86_400_000) return "time";
  return null;
}

/** Only clearly dangerous numbers (general emergency levels, not personal targets). */
export function unusual(d: Draft): boolean {
  if (d.value === null) return false;
  if (d.kind === "glucose") {
    const mg = d.unit === "mg/dL" ? d.value : d.value * 18;
    return mg < 54 || mg > 400;
  }
  return d.value >= 180 || (d.low ?? 0) >= 120 || d.value < 90;
}

export function readBack(d: Draft, lang: "en" | "te"): string {
  const te = lang === "te";
  const when = new Date(d.at).toLocaleString(te ? "te-IN" : "en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  const what = d.kind === "glucose"
    ? `${te ? "షుగర్" : "Sugar"} ${d.value} ${d.unit}${d.context ? `, ${CONTEXT_NAME[d.context][lang].replace(/ \(.*\)$/, "")}` : ""}`
    : `${te ? "బీపీ" : "BP"} ${d.value} ${te ? "బై" : "over"} ${d.low}`;
  return `${what}, ${when}. ${te ? "సేవ్ చేయాలా?" : "Save?"}`;
}

/** The row for vital_readings (meter_entry path). */
export function toRow(d: Draft, userId: string) {
  const base = { user_id: userId, method: "manual", source: "meter_entry", origin: "manual", channel: "typed", review_status: "confirmed", observed_at: new Date(d.at).toISOString() };
  return d.kind === "glucose"
    ? { ...base, metric: "glucose", value: d.value, unit: d.unit, original_value: d.value, original_unit: d.unit, meal_context: d.context || null }
    : { ...base, metric: "bp", value: d.value, value_secondary: d.low, unit: "mmHg", original_value: d.value, original_unit: "mmHg" };
}

export type Row = { id: string; metric: string; value: number; value_secondary: number | null; unit: string; meal_context: string | null; observed_at: string; source: string };
export function rowText(r: Row, lang: "en" | "te"): string {
  const te = lang === "te";
  const ctx = r.meal_context && (CONTEXTS as readonly string[]).includes(r.meal_context) ? ` · ${CONTEXT_NAME[r.meal_context as Context][lang].replace(/ \(.*\)$/, "")}` : "";
  return r.metric === "bp" ? `${te ? "బీపీ" : "BP"} ${r.value}/${r.value_secondary} mmHg` : `${te ? "షుగర్" : "Sugar"} ${r.value} ${r.unit}${ctx}`;
}

export const rdUi = {
  title: p("Record my sugar and BP", "నా షుగర్, బీపీ నమోదు"),
  sugar: p("Sugar", "షుగర్"), bp: p("BP", "బీపీ"),
  sugarAsk: p("What does your sugar meter show?", "మీ షుగర్ మీటర్‌లో ఎంత చూపిస్తోంది?"),
  bpAsk: p("What does your BP machine show? Top number and bottom number.", "మీ బీపీ మెషీన్‌లో ఎంత చూపిస్తోంది? పై సంఖ్య, కింది సంఖ్య."),
  top: p("Top number", "పై సంఖ్య"), bottom: p("Bottom number", "కింది సంఖ్య"),
  when: p("When was it?", "ఎప్పుడు చూశారు?"), now: p("Just now", "ఇప్పుడే"), earlier: p("Earlier (last 2 days)", "ముందు (గత 2 రోజుల్లో)"),
  context: p("Before or after food?", "తినకముందా, తిన్న తర్వాతా?"),
  speak: p("Say it", "చెప్పండి"), listening: p("Listening…", "వింటున్నాను…"), heard: p("Heard:", "విన్నది:"),
  next: p("Check", "చూడండి"), save: p("✓ Save", "✓ సేవ్"), change: p("Change", "మార్చండి"),
  saved: p("Saved.", "సేవ్ అయింది."), failed: p("Couldn't save. Try again.", "సేవ్ కాలేదు. మళ్ళీ ప్రయత్నించండి."),
  missing: p("Please enter the number from your meter.", "మీటర్‌లోని సంఖ్య నమోదు చేయండి."),
  range: p("That number doesn't look right. Please check the meter again.", "ఈ సంఖ్య సరిగా లేదనిపిస్తోంది. మీటర్ మళ్ళీ చూడండి."),
  order: p("The top number must be bigger than the bottom number.", "పై సంఖ్య కింది సంఖ్య కంటే పెద్దదిగా ఉండాలి."),
  time: p("Choose a time within the last 2 days.", "గత 2 రోజుల్లోని సమయం ఎంచుకోండి."),
  unusual: p("This reading is very unusual. If you feel unwell, call 108 or your doctor now.", "ఈ రీడింగ్ చాలా అసాధారణంగా ఉంది. బాగోలేకపోతే ఇప్పుడే 108కి లేదా డాక్టర్‌కు కాల్ చేయండి."),
  recent: p("My recent readings", "నా ఇటీవలి రీడింగ్‌లు"), none: p("No readings yet.", "ఇంకా రీడింగ్‌లు లేవు."),
  consentTitle: p("Save readings privately?", "రీడింగ్‌లను వ్యక్తిగతంగా సేవ్ చేయాలా?"), agree: p("I agree", "అంగీకరిస్తున్నాను"),
  rule: p("Write exactly what your meter shows. Your doctor decides what your numbers mean for you.", "మీటర్ చూపినదే రాయండి. మీ సంఖ్యలు మీకు ఏమిటో మీ డాక్టర్ చెబుతారు."),
  typed: p("typed", "టైప్ చేసినది"), photo: p("from photo", "ఫోటో నుండి"),
};
