// Business Executive — voice administration (job card §9). The owner speaks one sentence, e.g.
// "Tomorrow the cardiologist is available only after 5 PM." / "రేపు కార్డియాలజిస్ట్ సాయంత్రం 5 తర్వాత మాత్రమే అందుబాటులో ఉంటారు".
// This file only turns the sentence into a PROPOSED update and a read-back; nothing is saved until the owner says yes.
import type { Lang3 } from "./industries";

export type Proposal = {
  subject: string;
  date: string | null; // YYYY-MM-DD (IST); null = from now on
  status: "on" | "off" | "window";
  after?: string; // HH:MM
  before?: string; // HH:MM
};

const DAYS: [RegExp, number][] = [
  [/day after tomorrow|ఎల్లుండి|परसों/i, 2],
  [/\btomorrow\b|రేపు|(?<=^|\s)कल(?=\s|$)/i, 1],
  [/\btoday\b|ఈరోజు|ఈ రోజు|ఇవాళ|ఇవ్వాళ|(?<=^|\s)आज(?=\s|$)/i, 0],
];
const OFF = /not available|unavailable|\bclosed\b|\bholiday\b|\bleave\b|\boff\b|అందుబాటులో ఉండరు|అందుబాటులో ఉండదు|రారు|సెలవు|మూసి|नहीं मिलेंगे|उपलब्ध नहीं|छुट्टी|बंद/i;
const PM = /\bpm\b|evening|night|afternoon|సాయంత్రం|రాత్రి|మధ్యాహ్నం|शाम|रात|दोपहर/i;
const AM = /\bam\b|morning|ఉదయం|పొద్దున|सुबह/i;
const TIME = /(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?/gi;

function hhmm(h: number, m: number, ctx: string): string | null {
  if (m > 59 || h > 23) return null;
  if (h <= 12) {
    if (PM.test(ctx) && h < 12) h += 12;
    else if (AM.test(ctx) && h === 12) h = 0;
  }
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function addDays(today: string, n: number): string {
  const d = new Date(today + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

const STRIP = [
  /day after tomorrow|tomorrow|today|ఎల్లుండి|రేపు|ఈ ?రోజు|ఇవ్?వాళ|परसों|(?<=^|\s)(कल|आज)(?=\s|$)/gi,
  /not available|unavailable|available|closed|holiday|on leave|leave|\boff\b|అందుబాటులో|అందుబాటు|ఉండరు|ఉండదు|ఉంటారు|ఉంటుంది|రారు|వస్తారు|సెలవు|మూసి|उपलब्ध|नहीं|मिलेंगे|रहेंगे|रहेगा|रहेगी|छुट्टी|बंद|होंगे/gi,
  /(?<=^|\s)(है|हैं)(?=\s|$|[।.])/g,
  /\b(only|just|from|after|before|until|till|between|and|to|at|the|is|are|will|be|on|in|a|an)\b/gi,
  /మాత్రమే|తర్వాత|తరువాత|ముందు|లోపు|నుండి|నుంచి|వరకు|గంటలకు|గంటల|के बाद|से पहले|बजे/gi,
  /(?<=^|\s)(కి|కు|తక|तक|से|ही|को|के|का|की)(?=\s|$)/g,
  /\d{1,2}(?:[:.]\d{2})?\s*(am|pm)?/gi,
  /\b(morning|evening|night|afternoon)\b|ఉదయం|పొద్దున|మధ్యాహ్నం|సాయంత్రం|రాత్రి|सुबह|दोपहर|शाम|रात/gi,
  /[.,!?।"'“”]/g,
];

/** Sentence → proposal, or null if no subject or nothing to change was understood. `today` is the IST date. */
export function parseOwnerUpdate(text: string, today: string): Proposal | null {
  const t = text.trim();
  if (!t || t.length > 300) return null;
  let date: string | null = null;
  for (const [re, n] of DAYS) if (re.test(t)) { date = addDays(today, n); break; }

  const times: string[] = [];
  for (const m of t.matchAll(TIME)) {
    const v = hhmm(Number(m[1]), m[2] ? Number(m[2]) : 0, m[3] ?? t);
    if (v) times.push(v);
  }
  const isBefore = /\bbefore\b|\buntil\b|\btill\b|ముందు|లోపు|से पहले/i.test(t);
  const isWindow = times.length >= 2 && /between|\bto\b|నుండి|నుంచి|వరకు|से.*तक|-/i.test(t);

  let p: Omit<Proposal, "subject">;
  if (OFF.test(t) && times.length === 0) p = { date, status: "off" };
  else if (isWindow) p = { date, status: "window", after: times[0], before: times[1] };
  else if (times.length >= 1) p = isBefore ? { date, status: "window", before: times[0] } : { date, status: "window", after: times[0] };
  else if (/available|అందుబాటు|వస్తారు|उपलब्ध|मिलेंगे/i.test(t)) p = { date, status: "on" };
  else return null;

  let subject = t;
  for (const re of STRIP) subject = subject.replace(re, " ");
  subject = subject.replace(/\s+/g, " ").trim();
  if (subject.length < 2) return null;
  return { subject: subject.slice(0, 60), ...p };
}

const T = (l: Lang3, te: string, hi: string, en: string) => (l === "te" ? te : l === "hi" ? hi : en);

function sayTime(v: string, l: Lang3): string {
  const [h, m] = v.split(":").map(Number);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const mm = String(m).padStart(2, "0");
  if (l === "en") return `${h12}:${mm} ${h < 12 ? "AM" : "PM"}`;
  const part = h < 12 ? T(l, "ఉదయం", "सुबह", "") : h < 16 ? T(l, "మధ్యాహ్నం", "दोपहर", "") : h < 20 ? T(l, "సాయంత్రం", "शाम", "") : T(l, "రాత్రి", "रात", "");
  return `${part} ${h12}:${mm}`;
}

/** Read-back shown/spoken to the owner before saving. */
export function readBack(p: Proposal, today: string, l: Lang3): string {
  const day = p.date === null ? T(l, "ఇప్పటి నుండి", "अब से", "From now on")
    : p.date === today ? T(l, "ఈరోజు", "आज", "Today")
    : p.date === addDays(today, 1) ? T(l, "రేపు", "कल", "Tomorrow") : p.date;
  let what: string;
  if (p.status === "off") what = T(l, "అందుబాటులో ఉండరు", "उपलब्ध नहीं", "not available");
  else if (p.status === "on") what = T(l, "అందుబాటులో ఉంటారు", "उपलब्ध", "available");
  else if (p.after && p.before) what = T(l, `${sayTime(p.after, l)} నుండి ${sayTime(p.before, l)} వరకు మాత్రమే`, `${sayTime(p.after, l)} से ${sayTime(p.before, l)} तक ही`, `only ${sayTime(p.after, l)} to ${sayTime(p.before, l)}`);
  else if (p.after) what = T(l, `${sayTime(p.after, l)} తర్వాత మాత్రమే`, `${sayTime(p.after, l)} के बाद ही`, `only after ${sayTime(p.after, l)}`);
  else what = T(l, `${sayTime(p.before!, l)} లోపు మాత్రమే`, `${sayTime(p.before!, l)} से पहले ही`, `only before ${sayTime(p.before!, l)}`);
  return T(l, `${day}: ${p.subject} — ${what}. సేవ్ చేయాలా? అవును / కాదు`, `${day}: ${p.subject} — ${what}। सेव करूँ? हाँ / नहीं`, `${day}: ${p.subject} — ${what}. Save? Yes / No`);
}

/** Owner's answer to the read-back. Only the owner (or an authorised admin) can save. */
export function confirmAnswer(reply: string, authorised: boolean): "save" | "cancel" | "ask" | "refuse" {
  if (!authorised) return "refuse";
  const r = reply.trim().toLowerCase();
  if (/^(yes|y|ok|okay|save|అవును|సరే|ఓకే|हाँ|हां|हा|ठीक)\b/.test(r) || /^(అవును|సరే|ఓకే|हाँ|हां)/.test(r)) return "save";
  if (/^(no|n|cancel|కాదు|వద్దు|नहीं|ना)\b/.test(r) || /^(కాదు|వద్దు|नहीं)/.test(r)) return "cancel";
  return "ask";
}
