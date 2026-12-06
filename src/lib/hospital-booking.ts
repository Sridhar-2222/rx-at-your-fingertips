// Consultant booking, rules only (no database, no AI, no WhatsApp). Feasibility slice, 6 Dec 2026.
// A customer (in WhatsApp or in the app) gives one answer at a time. This module decides which question is
// next, checks each answer, works out free times from the hospital's own weekly schedule, and writes the
// read-back. It never confirms a booking: the front desk confirms. Existing bookings are NOT checked yet
// (no table for them in this slice), so every time offered is "proposed", never "confirmed".
import { parseAppointment } from "./appointment-say";

export type Lang = "en" | "te" | "hi";

export type Department = { id: string; name: Record<Lang, string> };
export type Consultant = {
  id: string;
  name: string;
  deptId: string;
  days: number[]; // 0 = Sunday … 6 = Saturday
  from: string; // "HH:MM"
  to: string; // "HH:MM", exclusive
  slotMinutes: number;
};
export type Hospital = { id: string; name: string; departments: Department[]; consultants: Consultant[] };

export type Booking = {
  deptId?: string;
  consultantId?: string;
  date?: string; // "yyyy-mm-dd" (India date)
  time?: string; // "HH:MM"
  patientName?: string;
  fromPlace?: string;
  contact?: string; // 10-digit Indian mobile
  reason?: string;
  consent?: boolean; // customer agreed the hospital may contact them about this request
};

export type Step = "dept" | "date" | "time" | "name" | "from" | "contact" | "consent";

// The order in which questions are asked. One question at a time.
const ORDER: Step[] = ["dept", "date", "time", "name", "from", "contact", "consent"];

export const QUESTIONS: Record<Step, Record<Lang, string>> = {
  dept: {
    en: "Which department or doctor do you need?",
    te: "మీకు ఏ విభాగం లేదా డాక్టర్ కావాలి?",
    hi: "आपको किस विभाग या डॉक्टर से मिलना है?",
  },
  date: {
    en: "Which day would you like to come? (today, tomorrow or a date)",
    te: "మీరు ఏ రోజు రావాలనుకుంటున్నారు? (ఈరోజు, రేపు లేదా తేదీ)",
    hi: "आप किस दिन आना चाहेंगे? (आज, कल या तारीख)",
  },
  time: {
    en: "What time suits you?",
    te: "ఏ సమయం మీకు సరిపోతుంది?",
    hi: "कौन सा समय आपके लिए ठीक है?",
  },
  name: {
    en: "Patient's name?",
    te: "రోగి పేరు?",
    hi: "मरीज़ का नाम?",
  },
  from: {
    en: "Which place are you coming from?",
    te: "మీరు ఏ ఊరు నుండి వస్తున్నారు?",
    hi: "आप किस जगह से आ रहे हैं?",
  },
  contact: {
    en: "Mobile number for the hospital to reply on?",
    te: "హాస్పిటల్ జవాబు ఇవ్వడానికి మొబైల్ నంబర్?",
    hi: "अस्पताल जवाब देने के लिए मोबाइल नंबर?",
  },
  consent: {
    en: "May the hospital contact you on this number about this request? Reply YES to agree.",
    te: "ఈ విషయం గురించి ఈ నంబర్‌కు హాస్పిటల్ మిమ్మల్ని సంప్రదించవచ్చా? అంగీకరిస్తే YES అని జవాబు ఇవ్వండి.",
    hi: "क्या अस्पताल इस विषय पर इसी नंबर से आपसे संपर्क कर सकता है? सहमति के लिए YES लिखें।",
  },
};

/** The next question still unanswered, or null when everything is in. */
export function nextStep(b: Booking): Step | null {
  if (!b.deptId) return "dept";
  if (!b.date) return "date";
  if (!b.time) return "time";
  if (!b.patientName?.trim()) return "name";
  if (!b.fromPlace?.trim()) return "from";
  if (!b.contact) return "contact";
  if (b.consent !== true) return "consent";
  return null;
}

/** 10-digit Indian mobile (starts 6–9). Accepts +91, 91 or 0 in front. Returns the 10 digits or null. */
export function normalizeContact(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  const m = digits.match(/^(?:0|91)?([6-9]\d{9})$/);
  return m ? m[1]! : null;
}

const dayOf = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();
const minutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/** Times a consultant (or every consultant of the department) takes on that date, from the weekly schedule only. */
export function slotsOn(h: Hospital, b: Booking, date: string): { consultant: Consultant; times: string[] }[] {
  const pool = h.consultants.filter((c) => (b.consultantId ? c.id === b.consultantId : c.deptId === b.deptId));
  return pool
    .filter((c) => c.days.includes(dayOf(date)))
    .map((c) => {
      const times: string[] = [];
      for (let m = minutes(c.from); m + c.slotMinutes <= minutes(c.to); m += c.slotMinutes) times.push(hhmm(m));
      return { consultant: c, times };
    })
    .filter((x) => x.times.length > 0);
}

export type Verdict =
  | { state: "incomplete"; next: Step }
  | { state: "invalid"; problems: string[] }
  | { state: "proposed"; consultant: Consultant; date: string; time: string } // a free time from the schedule, still to be confirmed by the desk
  | { state: "request"; reason: string }; // no matching slot: the desk will call back

/** Checks the whole booking. `today` is the India date "yyyy-mm-dd". */
export function bookingVerdict(h: Hospital, b: Booking, today: string): Verdict {
  const next = nextStep(b);
  if (next) return { state: "incomplete", next };
  const problems: string[] = [];
  const dept = h.departments.find((d) => d.id === b.deptId);
  if (!dept) problems.push("unknown department");
  if (b.date! < today) problems.push("date is in the past");
  if (b.consultantId) {
    const c = h.consultants.find((x) => x.id === b.consultantId);
    if (!c || c.deptId !== b.deptId) problems.push("consultant is not in this department");
  }
  if (!normalizeContact(b.contact!)) problems.push("mobile number is not valid");
  if (problems.length) return { state: "invalid", problems };
  const free = slotsOn(h, b, b.date!).flatMap((x) => x.times.map((t) => ({ c: x.consultant, t })));
  const hit = free.find((x) => x.t === b.time);
  if (hit) return { state: "proposed", consultant: hit.c, date: b.date!, time: hit.t };
  return {
    state: "request",
    reason: free.length ? "requested time is not free; the desk will suggest another" : "no consultant on that day; the desk will suggest another",
  };
}

/** Fills whatever the answer says, using the same parser as the appointment sentence. Only empty fields change. */
export function applyAnswer(h: Hospital, b: Booking, step: Step, answer: string, today: string): Booking {
  const out = { ...b };
  const text = answer.trim();
  if (!text) return out;
  if (step === "dept") {
    const d = h.departments.find((x) => Object.values(x.name).some((n) => n.toLowerCase() === text.toLowerCase()) || x.id === text.toLowerCase());
    if (d) out.deptId = d.id;
    const c = h.consultants.find((x) => x.name.toLowerCase().includes(text.toLowerCase()));
    if (c) { out.consultantId = c.id; out.deptId = c.deptId; }
  } else if (step === "date" || step === "time") {
    const p = parseAppointment(text, today);
    if (p.date && !out.date) out.date = p.date;
    if (p.time && !out.time) out.time = p.time;
    if (step === "time" && !out.time) { const t = parseAppointment(`at ${text}`, today); if (t.time) out.time = t.time; }
  } else if (step === "name") {
    out.patientName = text.slice(0, 80);
  } else if (step === "from") {
    out.fromPlace = text.slice(0, 80);
  } else if (step === "contact") {
    const n = normalizeContact(text);
    if (n) out.contact = n;
  } else if (step === "consent") {
    if (/^(yes|y|ok|okay|sure|హా|అవును|సరే|हाँ|हां|ठीक|हा)$/i.test(text)) out.consent = true;
  }
  return out;
}

const LABEL: Record<Lang, Record<string, string>> = {
  en: { dept: "Department", date: "Day", time: "Time", name: "Patient", from: "From", contact: "Reply on", reason: "Reason", ask: "Shall I send this request to the hospital desk? Reply YES." },
  te: { dept: "విభాగం", date: "రోజు", time: "సమయం", name: "రోగి", from: "ఊరు", contact: "జవాబు నంబర్", reason: "కారణం", ask: "ఈ అభ్యర్థనను హాస్పిటల్ డెస్క్‌కు పంపమంటారా? YES అని జవాబు ఇవ్వండి." },
  hi: { dept: "विभाग", date: "दिन", time: "समय", name: "मरीज़", from: "कहाँ से", contact: "जवाब नंबर", reason: "कारण", ask: "क्या यह अनुरोध अस्पताल डेस्क को भेजूँ? YES लिखें।" },
};

/** The read-back shown and spoken before the one YES tap. */
export function readBack(h: Hospital, b: Booking, lang: Lang): string {
  const L = LABEL[lang];
  const dept = h.departments.find((d) => d.id === b.deptId);
  const lines = [
    `${L.dept}: ${dept?.name[lang] ?? dept?.name.en ?? ""}`,
    `${L.date}: ${b.date ?? ""}`,
    `${L.time}: ${b.time ?? ""}`,
    `${L.name}: ${b.patientName ?? ""}`,
    `${L.from}: ${b.fromPlace ?? ""}`,
    `${L.contact}: ${b.contact ?? ""}`,
  ];
  if (b.reason) lines.push(`${L.reason}: ${b.reason}`);
  return `${lines.join("\n")}\n${L.ask}`;
}
