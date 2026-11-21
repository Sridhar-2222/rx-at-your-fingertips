// All medicines in one go (owner, 21 Nov 2026: "One shot patient gives all their data and we will divide it in the
// back end" — e.g. "Dolo in the morning, Acitrom in the evening, Telma in the afternoon").
// Pure rules, English + Telugu, no AI: walk the words; words that are not a time start or continue a medicine
// name; time words attach to the current medicine. A day part (morning/ఉదయం …) becomes a slot (sent at the
// patient's meal time or 8 AM / 1 PM / 6 PM / 9 PM); a clock time ("9 pm", "రాత్రి 9", "8:30") becomes take_at.
// "after food" / "భోజనం తర్వాత" etc. fill food. Nothing is saved until the person taps "Save all".
import { SLOTS, type Food, type Slot } from "./medicine-times";
import { slotOf } from "./push-plan";

export type Parsed = { name: string; slots: Slot[]; time: string | null; food: Food | null };

const norm = (s: string) => s.normalize("NFC").toLowerCase().replace(/[!?;"“”()]/g, " ").replace(/:(?!\d)/g, " ").replace(/\s+/g, " ").trim();

const PART: [RegExp, Slot][] = [
  [/^(morning|mornings|breakfast|ఉదయం|పొద్దున|పొద్దున్న|ఉదయాన్నే|ప్రొద్దున|సుబహ|सुबह)$/, "morning"],
  [/^(afternoon|noon|lunch|మధ్యాహ్నం|మధ్యాన్నం|మధ్యాహ్నము|दोपहर)$/, "afternoon"],
  [/^(evening|evenings|సాయంత్రం|సాయంకాలం|शाम)$/, "evening"],
  [/^(night|nights|bedtime|dinner|రాత్రి|రాత్రికి|పడుకునే|रात)$/, "night"],
];
const partOf = (w: string): Slot | null => PART.find(([re]) => re.test(w))?.[1] ?? null;

const NUM: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  "ఒకటి": 1, "రెండు": 2, "మూడు": 3, "నాలుగు": 4, "ఐదు": 5, "అయిదు": 5, "ఆరు": 6, "ఏడు": 7, "ఎనిమిది": 8, "తొమ్మిది": 9, "పది": 10, "పదకొండు": 11, "పన్నెండు": 12,
};
// Words that are neither names nor times.
const FILLER = new Set([
  "in", "the", "at", "on", "and", "then", "take", "takes", "taking", "tablet", "tablets", "tab", "capsule", "capsules", "one", "a", "an",
  "of", "every", "daily", "also", "before", "after", "with", "food", "meal", "meals", "o'clock", "oclock", "clock", "time", "times", "around", "by",
  "మరియు", "ఇంకా", "తర్వాత", "ముందు", "భోజనం", "భోజనానికి", "అన్నం", "తో", "లో", "కి", "కు", "కీ", "గంటలకు", "గంటకు", "గంటలు", "టాబ్లెట్", "మాత్ర", "మాత్రలు", "వేసుకోవాలి", "వేసుకుంటాను", "ప్రతిరోజు", "రోజూ",
  "और", "के", "बाद", "पहले", "खाना",
]);

/** "9", "9:30", "9.30", "nine" → [h, m] (h 1-12 or 0-23). */
function clock(w: string): [number, number] | null {
  const m = w.match(/^(\d{1,2})(?:[:.](\d{2}))?$/);
  if (m) { const h = Number(m[1]), mm = Number(m[2] ?? 0); return h <= 23 && mm <= 59 ? [h, mm] : null; }
  return NUM[w] !== undefined ? [NUM[w]!, 0] : null;
}
const hhmm = (h: number, m: number) => `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
/** 12-hour hour + day part → 24-hour. */
function to24(h: number, part: Slot | "am" | "pm" | null): number {
  if (h > 12) return h;
  if (part === "am" || part === "morning") return h === 12 ? 0 : h;
  if (part === "pm" || part === "afternoon" || part === "evening") return h === 12 ? 12 : h + 12;
  if (part === "night") return h === 12 ? 0 : h < 4 ? h : h + 12;
  return h;
}

function foodIn(words: string[], i: number): Food | null {
  const w = words[i], n = words[i + 1] ?? "", pv = words[i - 1] ?? "";
  if ((w === "after" && /^(food|meal|meals|lunch|dinner|breakfast)$/.test(n)) || (/^(భోజనం|భోజనానికి|అన్నం)$/.test(pv) && w === "తర్వాత")) return "after_food";
  if ((w === "before" && /^(food|meal|meals|lunch|dinner|breakfast)$/.test(n)) || (/^(భోజనం|భోజనానికి|అన్నం)$/.test(pv) && w === "ముందు")) return "before_food";
  if (w === "empty" && n === "stomach") return "before_food";
  return null;
}

/** "Dolo in the morning, Acitrom 3mg at 9 pm after food, Telma afternoon" → one entry per medicine. */
export function parseBatch(raw: string): Parsed[] {
  const text = norm(raw.replace(/(\d)\s*(am|pm|a\.m\.|p\.m\.)/gi, "$1 $2").replace(/[,.](?!\d)/g, " , "));
  const words = text.split(" ").filter(Boolean).map((w) => w.replace(/^a\.m\.$/, "am").replace(/^p\.m\.$/, "pm"));
  const out: Parsed[] = [];
  let cur: Parsed | null = null, afterTime = false;
  const close = () => { if (cur && cur.name.trim()) out.push({ ...cur, name: cur.name.trim().slice(0, 120) }); cur = null; afterTime = false; };
  for (let i = 0; i < words.length; i++) {
    const w = words[i]!;
    if (w === ",") { if (cur && (cur.slots.length || cur.time)) close(); continue; }
    const f = foodIn(words, i);
    if (f) { if (cur) cur.food = f; i += /^(after|before|empty)$/.test(w) ? 1 : 0; continue; }
    const part = partOf(w);
    if (part) {
      if (!cur) continue;
      // "రాత్రి 9" / "night 9" → a clock time in that part of the day.
      const c = words[i + 1] ? clock(words[i + 1]!) : null;
      if (c) { cur.time = hhmm(to24(c[0], part), c[1]); i++; }
      else if (!cur.slots.includes(part)) cur.slots.push(part);
      afterTime = true; continue;
    }
    const c = clock(w);
    if (c && cur) {
      const next = words[i + 1];
      if (next === "am" || next === "pm") { cur.time = hhmm(to24(c[0], next), c[1]); i++; afterTime = true; continue; }
      if (next && partOf(next)) { cur.time = hhmm(to24(c[0], partOf(next)), c[1]); i++; afterTime = true; continue; }
      if (/[:.]/.test(w) || /^(గంటలకు|గంటకు|o'clock|oclock)$/.test(next ?? "")) { cur.time = hhmm(to24(c[0], c[0] < 7 ? "pm" : null), c[1]); afterTime = true; continue; }
      // A plain number after a name is part of the name ("Dolo 650", "Telma 40").
      if (!afterTime) { cur.name += ` ${w}`; continue; }
    }
    if (w === "am" || w === "pm" || FILLER.has(w)) continue;
    if (/^\d+(mg|ml|mcg|g)$/.test(w) && cur && !afterTime) { cur.name += ` ${w}`; continue; }
    if (!cur || afterTime) { close(); cur = { name: w, slots: [], time: null, food: null }; continue; }
    cur.name += ` ${w}`;
  }
  close();
  // Same medicine said twice → one entry with all its times.
  const merged: Parsed[] = [];
  for (const p of out) {
    const same = merged.find((m) => m.name.toLowerCase() === p.name.toLowerCase());
    if (!same) { merged.push(p); continue; }
    for (const s of p.slots) if (!same.slots.includes(s)) same.slots.push(s);
    same.time ??= p.time; same.food ??= p.food;
  }
  return merged.slice(0, 20).map((p) => ({ ...p, slots: SLOTS.filter((s) => p.slots.includes(s)) }));
}

/** "dolo 650" → "Dolo 650" (speech comes in lower case; Telugu is unchanged). */
export const nice = (name: string) => name.replace(/(^|\s)([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase());

/** Columns for one parsed medicine. Without any time it gets none (shown as "No reminder" to tap later). */
export function batchRow(p: Parsed) {
  return {
    name: nice(p.name),
    take_at: p.time, remind_at: null, repeat: "daily", weekday: null,
    times: p.time ? [slotOf(p.time)] : p.slots,
    ...(p.food ? { food: p.food } : {}),
  };
}

/** An already saved medicine with the same name (first word match, case-insensitive) is updated, not duplicated. */
export function matchSaved<T extends { id: string; name: string }>(p: Parsed, saved: T[]): T | null {
  const a = p.name.toLowerCase(), first = a.split(" ")[0]!;
  return saved.find((s) => s.name.toLowerCase() === a) ?? (saved.filter((s) => s.name.toLowerCase().split(" ")[0] === first).length === 1 ? saved.find((s) => s.name.toLowerCase().split(" ")[0] === first)! : null);
}
