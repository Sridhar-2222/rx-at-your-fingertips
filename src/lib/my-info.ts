// Find my information (owner, 19 Nov 2026, Patient Fingertip step 5): one place to find what the patient saved —
// medicines (+ daily ticks), sugar/BP and other readings, appointments/tests and health records — by type, period
// and words. Read-only; every source is the patient's own owner-only table. No database change.
import { rowText as readingText, type Row as ReadingRow } from "./readings";
import { KIND_NAME, timeText, type Appt } from "./appointments";
import { FOOD_NAME, SLOT_NAME, type Food, type Med, type Slot } from "./medicine-times";

export type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export const CATS = ["medicines", "readings", "appointments", "records"] as const;
export type Cat = (typeof CATS)[number];
export const CAT_NAME: Record<Cat, T> = {
  medicines: p("Medicines", "మందులు"), readings: p("Sugar, BP & readings", "షుగర్, బీపీ, రీడింగ్‌లు"),
  appointments: p("Appointments & tests", "అపాయింట్‌మెంట్లు, పరీక్షలు"), records: p("Records & reports", "రికార్డులు, రిపోర్టులు"),
};
export const PERIODS = [7, 30, 0] as const; // 0 = everything
export type Period = (typeof PERIODS)[number];
export const PERIOD_NAME: Record<Period, T> = { 7: p("Last 7 days", "గత 7 రోజులు"), 30: p("Last 30 days", "గత 30 రోజులు"), 0: p("All", "అన్నీ") };

export type Item = { key: string; cat: Cat; at: string | null; title: string; detail: string; to: string };
export type DoseRow = { medicine_id: string; day: string; slot: string; status: string };
export type RecordRow = { id: string; title: string; kind: string; record_date: string | null; created_at: string };
export type OtherReading = ReadingRow;

const dateText = (iso: string, lang: "en" | "te") =>
  new Date(iso).toLocaleDateString(lang === "te" ? "te-IN" : "en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" });

const READING_NAME: Record<string, T> = {
  temperature: p("Temperature", "జ్వరం"), spo2: p("Oxygen", "ఆక్సిజన్"), pulse: p("Pulse", "నాడి"), steps: p("Steps", "అడుగులు"),
  sleep: p("Sleep", "నిద్ర"), breathing: p("Breathing", "శ్వాస"),
};

/** Everything the patient saved, as one list (newest first; medicines without a date at the end). */
export function collect(x: { meds: Med[]; doses: DoseRow[]; readings: ReadingRow[]; appts: Appt[]; records: RecordRow[] }, lang: "en" | "te"): Item[] {
  const te = lang === "te";
  const items: Item[] = [];
  for (const m of x.meds) {
    const when = m.times.filter((s): s is Slot => s in SLOT_NAME).map((s) => SLOT_NAME[s][lang]).join(", ");
    items.push({ key: `m:${m.id}`, cat: "medicines", at: m.start_on, title: m.name, detail: [m.dose ?? "", m.food && m.food in FOOD_NAME ? FOOD_NAME[m.food as Food][lang] : "", when, m.prescriber ?? ""].filter(Boolean).join(" · "), to: "/medicine-times" });
  }
  // Daily ticks: one line per day ("2 taken, 1 not taken, 1 not sure"). Days without ticks are simply absent.
  const byDay = new Map<string, { taken?: number; not_taken?: number; unsure?: number }>();
  for (const d of x.doses) { const c = byDay.get(d.day) ?? {}; const k = d.status as "taken" | "not_taken" | "unsure"; if (k === "taken" || k === "not_taken" || k === "unsure") c[k] = (c[k] ?? 0) + 1; byDay.set(d.day, c); }
  for (const [day, c] of byDay) {
    const parts = [c.taken ? `${c.taken} ${te ? "వేసుకున్నారు" : "taken"}` : "", c.not_taken ? `${c.not_taken} ${te ? "వేసుకోలేదు" : "not taken"}` : "", c.unsure ? `${c.unsure} ${te ? "గుర్తులేదు" : "not sure"}` : ""].filter(Boolean);
    items.push({ key: `d:${day}`, cat: "medicines", at: `${day}T12:00:00+05:30`, title: te ? "మందుల నమోదు" : "Medicine ticks", detail: parts.join(", "), to: "/medicine-times" });
  }
  for (const r of x.readings) {
    const title = r.metric === "glucose" || r.metric === "bp" ? readingText(r, lang) : `${READING_NAME[r.metric]?.[lang] ?? r.metric} ${r.value}${r.value_secondary ? `/${r.value_secondary}` : ""} ${r.unit}`;
    items.push({ key: `r:${r.id}`, cat: "readings", at: r.observed_at, title, detail: r.source === "meter_entry" ? (te ? "టైప్ చేసినది" : "typed") : (te ? "పరికరం/ఫోటో" : "device/photo"), to: r.metric === "glucose" || r.metric === "bp" ? "/my-readings" : "/my-records" });
  }
  for (const a of x.appts) {
    const st = a.status === "done" ? (te ? "అయిపోయింది" : "done") : a.status === "cancelled" ? (te ? "రద్దు" : "cancelled") : "";
    items.push({ key: `a:${a.id}`, cat: "appointments", at: a.starts_at, title: `${KIND_NAME[a.kind][lang]}: ${a.title}`, detail: [timeText(a.starts_at, lang), a.place ?? "", a.prepare ? `${te ? "సిద్ధం" : "Prepare"}: ${a.prepare}` : "", st].filter(Boolean).join(" · "), to: "/appointments" });
  }
  for (const r of x.records) {
    const at = r.record_date ? `${r.record_date}T12:00:00+05:30` : r.created_at;
    items.push({ key: `f:${r.id}`, cat: "records", at, title: r.title, detail: [r.kind, dateText(at, lang)].filter(Boolean).join(" · "), to: "/my-records" });
  }
  return items.sort((a, b) => (b.at ?? "").localeCompare(a.at ?? ""));
}

/** Filter by type, period (items without a date always stay) and words (every word must appear). */
export function filter(items: Item[], o: { cat: Cat | null; period: Period; q: string; now?: number }): Item[] {
  const now = o.now ?? Date.now();
  const from = o.period ? now - o.period * 86_400_000 : -Infinity;
  const words = o.q.normalize("NFC").toLowerCase().split(/\s+/).filter((w) => w.length >= 1);
  return items.filter((i) => {
    if (o.cat && i.cat !== o.cat) return false;
    if (i.at && Date.parse(i.at) < from) return false;
    const hay = `${i.title} ${i.detail}`.normalize("NFC").toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

export function spoken(items: Item[], lang: "en" | "te"): string {
  const te = lang === "te";
  if (!items.length) return te ? "ఏమీ దొరకలేదు." : "Nothing found.";
  const head = te ? `${items.length} దొరికాయి.` : `${items.length} found.`;
  return [head, ...items.slice(0, 5).map((i) => `${i.title}${i.detail ? `, ${i.detail}` : ""}.`), items.length > 5 ? (te ? "మిగతావి తెరపై ఉన్నాయి." : "The rest are on the screen.") : ""].filter(Boolean).join(" ");
}

export const miUi = {
  title: p("Find my information", "నా ఆరోగ్య వివరాలు"),
  ask: p("What do you want to find? Medicines, sugar readings or past appointments?", "మందులు, షుగర్ రీడింగులు లేదా గత అపాయింట్‌మెంట్లు — ఏవి కావాలి?"),
  all: p("Everything", "అన్నీ"), search: p("Search words", "వెతకండి"), read: p("Read aloud", "చదివి వినిపించు"),
  none: p("Nothing saved here yet.", "ఇక్కడ ఇంకా ఏమీ సేవ్ కాలేదు."), open: p("Open", "తెరవండి"),
  unread: p("Couldn't read:", "చదవలేకపోయాను:"), retry: p("Try again", "మళ్ళీ ప్రయత్నించండి"),
  privacy: p("Only you can see this list. Nothing here is sent anywhere.", "ఈ జాబితా మీకు మాత్రమే కనిపిస్తుంది. ఇక్కడి నుండి ఏదీ ఎక్కడికీ పంపబడదు."),
};
