// Appointment in one sentence (owner, 21 Nov 2026: "make everything automated, simplified, page by page").
// "Dr Rao tomorrow 10 am at Apollo" / "రేపు ఉదయం 10 గంటలకు డాక్టర్ రావు అపోలో హాస్పిటల్లో" / "blood test Monday 8:30".
// Rules only (en + te + common hi), no AI. Finds the kind (doctor / test), the day (today, tomorrow, day after,
// a weekday, "25th", "25 November"), the time ("10 am", "ఉదయం 10", "5:30") and the place (after "at"/"in", or a
// word ending in "లో"); what is left is the name. Anything not found stays empty for the person to tap.
import { addDays, type Form, type Kind } from "./appointments";

const norm = (s: string) => s.normalize("NFC").toLowerCase().replace(/[!?;"“”(),]/g, " ").replace(/:(?!\d)/g, " ").replace(/\.(?!\d)/g, " ").replace(/\s+/g, " ").trim();

const TEST = /^(test|tests|blood|scan|x-?ray|xray|ultrasound|ecg|echo|mri|ct|lab|sugar|thyroid|పరీక్ష|పరీక్షలు|టెస్ట్|స్కాన్|రక్త|ల్యాబ్|ఎక్స్‌రే)$/;
const DOCTOR = /^(doctor|dr|doc|checkup|check-up|consultation|డాక్టర్|డాక్టరు|వైద్యుడు|డా)$/;
const WEEK: [RegExp, number][] = [
  [/^(sunday|sun|ఆదివారం|ఆదివారము|रविवार)$/, 0], [/^(monday|mon|సోమవారం|సోమవారము|सोमवार)$/, 1],
  [/^(tuesday|tue|మంగళవారం|మంగళవారము|मंगलवार)$/, 2], [/^(wednesday|wed|బుధవారం|బుధవారము|बुधवार)$/, 3],
  [/^(thursday|thu|గురువారం|గురువారము|गुरुवार)$/, 4], [/^(friday|fri|శుక్రవారం|శుక్రవారము|शुक्रवार)$/, 5],
  [/^(saturday|sat|శనివారం|శనివారము|शनिवार)$/, 6],
];
const MONTHS = ["january|jan|జనవరి", "february|feb|ఫిబ్రవరి", "march|mar|మార్చి", "april|apr|ఏప్రిల్", "may|మే", "june|jun|జూన్", "july|jul|జూలై", "august|aug|ఆగస్టు", "september|sep|sept|సెప్టెంబర్", "october|oct|అక్టోబర్", "november|nov|నవంబర్", "december|dec|డిసెంబర్"]
  .map((s, i) => [new RegExp(`^(${s})$`), i] as [RegExp, number]);
const PART: [RegExp, "am" | "pm" | "night"][] = [
  [/^(morning|ఉదయం|పొద్దున|పొద్దున్న|సుబహ|सुबह|am|a\.m\.)$/, "am"],
  [/^(afternoon|evening|మధ్యాహ్నం|సాయంత్రం|दोपहर|शाम|pm|p\.m\.)$/, "pm"],
  [/^(night|రాత్రి|रात)$/, "night"],
];
const NUM: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  "ఒకటి": 1, "రెండు": 2, "మూడు": 3, "నాలుగు": 4, "ఐదు": 5, "ఆరు": 6, "ఏడు": 7, "ఎనిమిది": 8, "తొమ్మిది": 9, "పది": 10, "పదకొండు": 11, "పన్నెండు": 12 };
const FILLER = new Set(["at", "in", "on", "the", "a", "an", "to", "for", "with", "appointment", "visit", "go", "have", "my", "is", "o'clock", "oclock", "clock", "time", "by",
  "గంటలకు", "గంటకు", "కి", "కు", "కీ", "తో", "అపాయింట్‌మెంట్", "అపాయింట్మెంట్", "వెళ్ళాలి", "ఉంది", "నా", "को", "पर", "बजे"]);

const pad = (n: number) => String(n).padStart(2, "0");
const clock = (w: string): [number, number] | null => {
  const m = w.match(/^(\d{1,2})(?:[:.](\d{2}))?$/);
  if (m) { const h = Number(m[1]), mm = Number(m[2] ?? 0); return h <= 23 && mm <= 59 ? [h, mm] : null; }
  return NUM[w] !== undefined ? [NUM[w]!, 0] : null;
};
function to24(h: number, part: "am" | "pm" | "night" | null): number {
  if (h > 12) return h;
  if (part === "am") return h === 12 ? 0 : h;
  if (part === "pm") return h === 12 ? 12 : h + 12;
  if (part === "night") return h < 4 ? h : h === 12 ? 0 : h + 12;
  return h >= 7 && h <= 11 ? h : h === 12 ? 12 : h + 12; // a bare "10" is morning, a bare "4" is afternoon
}

/** today = India date "yyyy-mm-dd". Returns only what was found. */
export function parseAppointment(raw: string, today: string): Partial<Form> {
  const words = norm(raw).replace(/(\d)\s*(am|pm)\b/g, "$1 $2").replace(/(\d+)(st|nd|rd|th)\b/g, "$1 th").split(" ").filter(Boolean);
  const out: Partial<Form> = {};
  const used = new Set<number>();
  const take = (...is: number[]) => is.forEach((i) => used.add(i));
  let kind: Kind | null = null;
  let part: "am" | "pm" | "night" | null = null;

  for (let i = 0; i < words.length; i++) {
    const w = words[i]!;
    if (!kind && TEST.test(w)) kind = "test";
    if (!kind && DOCTOR.test(w)) kind = "doctor";
    // Day
    if (/^(today|ఈరోజు|ఇవాళ|आज)$/.test(w) || (w === "ఈ" && words[i + 1] === "రోజు")) { out.date = today; take(i); if (w === "ఈ") take(i + 1); continue; }
    if (w === "day" && words[i + 1] === "after" && words[i + 2] === "tomorrow") { out.date = addDays(today, 2); take(i, i + 1, i + 2); i += 2; continue; }
    if (/^(ఎల్లుండి|परसों)$/.test(w)) { out.date = addDays(today, 2); take(i); continue; }
    if (/^(tomorrow|రేపు|कल)$/.test(w)) { out.date = addDays(today, 1); take(i); continue; }
    const wd = WEEK.find(([re]) => re.test(w));
    if (wd) {
      const dow = new Date(`${today}T00:00:00Z`).getUTCDay();
      out.date = addDays(today, ((wd[1] - dow + 7) % 7) || 7); take(i);
      if (/^(next|వచ్చే)$/.test(words[i - 1] ?? "")) take(i - 1);
      continue;
    }
    const mo = MONTHS.find(([re]) => re.test(w));
    if (mo) {
      const dn = [words[i - 1], words[i - 2], words[i + 1]].map((x, k) => ({ x, k })).find(({ x }) => x && /^\d{1,2}$/.test(x) && Number(x) >= 1 && Number(x) <= 31);
      if (dn) {
        const y0 = Number(today.slice(0, 4));
        let d = `${y0}-${pad(mo[1] + 1)}-${pad(Number(dn.x))}`;
        if (d < today) d = `${y0 + 1}${d.slice(4)}`;
        out.date = d; take(i, dn.k === 0 ? i - 1 : dn.k === 1 ? i - 2 : i + 1);
        if (words[i - 1] === "th") take(i - 1);
      }
      continue;
    }
    if (/^\d{1,2}$/.test(w) && words[i + 1] === "th") {
      const n = Number(w), y = today.slice(0, 7);
      if (n >= 1 && n <= 31) {
        let d = `${y}-${pad(n)}`;
        if (d < today) { const nx = new Date(Date.UTC(Number(y.slice(0, 4)), Number(y.slice(5, 7)), n)); d = nx.toISOString().slice(0, 10); }
        if (!out.date) out.date = d;
        take(i, i + 1); i++; continue;
      }
    }
    // Time
    const pr = PART.find(([re]) => re.test(w));
    if (pr) { part = pr[1]; take(i); continue; }
    const c = clock(w);
    if (c && !out.time && !used.has(i)) {
      const next = words[i + 1] ?? "", nextPart = PART.find(([re]) => re.test(next));
      const timeLike = /[:.]/.test(w) || !!nextPart || /^(గంటలకు|గంటకు|o'clock|oclock|बजे)$/.test(next) || part !== null || words[i - 1] === "at";
      if (timeLike) {
        const p = nextPart?.[1] ?? part;
        out.time = `${pad(to24(c[0], p))}:${pad(c[1])}`; take(i);
        if (nextPart) { take(i + 1); i++; }
        if (words[i - 1] === "at") take(i - 1);
      }
    }
  }
  // Place: after "at"/"in" (not a time), else the LAST Telugu word ending in "లో" (+ the word before it).
  for (let i = 0; i < words.length && !out.place; i++) {
    if ((words[i] === "at" || words[i] === "in") && !used.has(i)) {
      const xs: number[] = [];
      for (let j = i + 1; j < words.length && !used.has(j) && !FILLER.has(words[j]!); j++) xs.push(j);
      if (xs.length) { out.place = xs.map((j) => words[j]).join(" "); take(i, ...xs); }
    }
  }
  for (let i = words.length - 1; i >= 0 && !out.place; i--) {
    if (/.{2,}లో$/.test(words[i]!) && !used.has(i) && !/^(ఉదయం|రాత్రి)/.test(words[i]!)) {
      const xs = [i];
      if (i > 0 && !used.has(i - 1) && !FILLER.has(words[i - 1]!) && !TEST.test(words[i - 1]!) && !DOCTOR.test(words[i - 1]!) && i - 1 > 0 && !DOCTOR.test(words[i - 2] ?? "")) xs.unshift(i - 1);
      out.place = xs.map((j, k) => (k === xs.length - 1 ? words[j]!.replace(/లో$/, "") : words[j]!)).join(" "); take(...xs);
    }
  }
  if (part && !out.time) { out.time = part === "am" ? "09:00" : part === "pm" ? "17:00" : "20:00"; }
  const title = words.filter((w, i) => !used.has(i) && !FILLER.has(w) && w !== "th").join(" ").trim();
  if (title) out.title = title.replace(/(^|\s)(dr|doctor)\s/, "$1Dr ").replace(/^\w/, (c) => c.toUpperCase()).slice(0, 120);
  if (kind) out.kind = kind;
  return out;
}
