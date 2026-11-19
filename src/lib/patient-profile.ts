// Patient profile (owner, 19 Nov 2026, Patient Fingertip step 6). Sections opened one at a time; every field optional.
// Saved per section (only that section's columns) into public.patient_profile (owner-only, migration 20261119110000).
// No Aadhaar, no precise location. Doctor's food rules are kept as the patient wrote them ("as told by my doctor").
import { CONDITIONS } from "./diet-plan";

export type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export type Field =
  | { key: string; kind: "text"; label: T; max: number; inputMode?: "tel" | "numeric" | "text" }
  | { key: string; kind: "choice"; label: T; options: { id: string; label: T }[] }
  | { key: string; kind: "yesno"; label: T }
  | { key: string; kind: "time"; label: T }
  | { key: string; kind: "conditions"; label: T };
export type Section = { id: string; icon: string; title: T; ask: T; fields: Field[] };

const yes = p("Yes", "అవును"), no = p("No", "లేదు");
export const YES_NO = { yes, no };

export const SECTIONS: readonly Section[] = [
  { id: "about", icon: "🙂", title: p("About me", "నా గురించి"), ask: p("What should we call you?", "మిమ్మల్ని ఏమని పిలవాలి?"), fields: [
    { key: "preferred_name", kind: "text", label: p("Name to call me", "నన్ను పిలిచే పేరు"), max: 60 },
    { key: "birth_year", kind: "text", label: p("Year of birth (optional)", "పుట్టిన సంవత్సరం (ఐచ్ఛికం)"), max: 4, inputMode: "numeric" },
    { key: "town", kind: "text", label: p("Town or village", "ఊరు"), max: 80 },
    { key: "contact_by", kind: "choice", label: p("Best way to reach me", "నన్ను సంప్రదించే మార్గం"), options: [
      { id: "call", label: p("Phone call", "ఫోన్ కాల్") }, { id: "whatsapp", label: p("WhatsApp", "వాట్సాప్") }, { id: "sms", label: p("SMS", "ఎస్ఎంఎస్") }] },
  ] },
  { id: "help", icon: "🤝", title: p("Help I need", "నాకు కావాల్సిన సహాయం"), ask: p("How can the app make things easier for you?", "యాప్ మీకు ఎలా సులభం చేయాలి?"), fields: [
    { key: "speak_everything", kind: "yesno", label: p("Read everything aloud to me", "అన్నీ చదివి వినిపించాలి") },
    { key: "big_text", kind: "yesno", label: p("Very big letters", "చాలా పెద్ద అక్షరాలు") },
    { key: "slow_speech", kind: "yesno", label: p("Speak slowly", "నెమ్మదిగా మాట్లాడాలి") },
    { key: "has_helper", kind: "yesno", label: p("Someone helps me (son, daughter, neighbour)", "నాకు ఎవరో సహాయం చేస్తారు (కొడుకు, కూతురు, పొరుగువారు)") },
    { key: "helper_name", kind: "text", label: p("Helper's name", "సహాయకుడి పేరు"), max: 60 },
    { key: "helper_phone", kind: "text", label: p("Helper's phone", "సహాయకుడి ఫోన్"), max: 20, inputMode: "tel" },
  ] },
  { id: "team", icon: "🩺", title: p("My doctors and shop", "నా డాక్టర్లు, షాపు"), ask: p("Who looks after your health?", "మీ ఆరోగ్యం ఎవరు చూస్తారు?"), fields: [
    { key: "doctor_name", kind: "text", label: p("My doctor", "నా డాక్టర్"), max: 80 },
    { key: "hospital_name", kind: "text", label: p("My hospital or clinic", "నా ఆసుపత్రి లేదా క్లినిక్"), max: 120 },
    { key: "chemist_name", kind: "text", label: p("My medical shop", "నా మందుల షాపు"), max: 120 },
    { key: "emergency_name", kind: "text", label: p("Call first in an emergency", "అత్యవసరంలో ముందు ఎవరికి కాల్"), max: 60 },
    { key: "emergency_phone", kind: "text", label: p("Their phone", "వారి ఫోన్"), max: 20, inputMode: "tel" },
  ] },
  { id: "health", icon: "❤️", title: p("My health", "నా ఆరోగ్యం"), ask: p("Any long-term illness or allergy? Tap what applies.", "ఏదైనా దీర్ఘకాల వ్యాధి లేదా అలర్జీ ఉందా? సరిపోయేవి నొక్కండి."), fields: [
    { key: "conditions", kind: "conditions", label: p("Long-term conditions", "దీర్ఘకాల వ్యాధులు") },
    { key: "allergies", kind: "text", label: p("Allergies (medicine or food)", "అలర్జీలు (మందు లేదా ఆహారం)"), max: 300 },
    { key: "pregnant", kind: "yesno", label: p("Pregnant now", "ఇప్పుడు గర్భవతి") },
    { key: "mobility", kind: "text", label: p("Walking or movement difficulty", "నడవడంలో ఇబ్బంది"), max: 200 },
  ] },
  { id: "food", icon: "🍽️", title: p("My food", "నా ఆహారం"), ask: p("What do you usually eat?", "మీరు సాధారణంగా ఏం తింటారు?"), fields: [
    { key: "food", kind: "choice", label: p("I eat", "నేను తినేది"), options: [
      { id: "veg", label: p("Vegetarian", "శాకాహారం") }, { id: "egg", label: p("Veg + egg", "శాకాహారం + గుడ్డు") }, { id: "nonveg", label: p("Non-veg", "మాంసాహారం") }] },
    { key: "usual_meals", kind: "text", label: p("My usual meals", "నా రోజువారీ భోజనం"), max: 300 },
    { key: "budget", kind: "choice", label: p("Food budget", "ఆహార బడ్జెట్"), options: [
      { id: "low", label: p("Low", "తక్కువ") }, { id: "medium", label: p("Medium", "మధ్యస్థం") }, { id: "any", label: p("Any", "ఏదైనా") }] },
    { key: "doctor_food_rules", kind: "text", label: p("Food rules my doctor gave (as told)", "డాక్టర్ చెప్పిన ఆహార నియమాలు (చెప్పినట్లే)"), max: 300 },
  ] },
  { id: "day", icon: "🕗", title: p("My day", "నా దినచర్య"), ask: p("When do you usually wake, eat and sleep?", "సాధారణంగా ఎప్పుడు లేస్తారు, తింటారు, పడుకుంటారు?"), fields: [
    { key: "wake_at", kind: "time", label: p("Wake up", "లేచే సమయం") },
    { key: "breakfast_at", kind: "time", label: p("Breakfast", "టిఫిన్") },
    { key: "lunch_at", kind: "time", label: p("Lunch", "మధ్యాహ్న భోజనం") },
    { key: "dinner_at", kind: "time", label: p("Dinner", "రాత్రి భోజనం") },
    { key: "sleep_at", kind: "time", label: p("Sleep", "పడుకునే సమయం") },
  ] },
  { id: "privacy", icon: "🔒", title: p("My privacy choices", "నా గోప్యత ఎంపికలు"), ask: p("When should the app stay quiet?", "యాప్ ఎప్పుడు నిశ్శబ్దంగా ఉండాలి?"), fields: [
    { key: "allow_reminders", kind: "yesno", label: p("Remind me inside the app", "యాప్‌లో గుర్తు చేయాలి") },
    { key: "quiet_from", kind: "time", label: p("Quiet from", "నిశ్శబ్దం మొదలు") },
    { key: "quiet_to", kind: "time", label: p("Quiet until", "నిశ్శబ్దం వరకు") },
  ] },
];

export const CONDITION_CHOICES = CONDITIONS.filter((c) => !["child", "teen", "adult", "senior", "veg", "fever", "weight"].includes(c.id));
const BOOL_DEFAULT: Record<string, boolean> = { speak_everything: false, big_text: false, slow_speech: false, has_helper: false, allow_reminders: true };

export type Values = Record<string, string | boolean | string[] | null>;

/** The section's form values from a saved row (times as HH:MM). */
export function fromRow(s: Section, row: Record<string, unknown> | null): Values {
  const v: Values = {};
  for (const f of s.fields) {
    const x = row?.[f.key];
    if (f.kind === "yesno") v[f.key] = typeof x === "boolean" ? x : f.key in BOOL_DEFAULT ? BOOL_DEFAULT[f.key]! : null;
    else if (f.kind === "conditions") v[f.key] = Array.isArray(x) ? (x as string[]) : [];
    else if (f.kind === "time") v[f.key] = typeof x === "string" ? x.slice(0, 5) : "";
    else v[f.key] = x === null || x === undefined ? "" : String(x);
  }
  return v;
}

/** Only this section's columns; empty text → null. */
export function toRow(s: Section, v: Values): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of s.fields) {
    const x = v[f.key];
    if (f.kind === "yesno") out[f.key] = f.key in BOOL_DEFAULT ? Boolean(x) : (x === null ? null : Boolean(x));
    else if (f.kind === "conditions") out[f.key] = Array.isArray(x) ? x : [];
    else if (f.key === "birth_year") out[f.key] = typeof x === "string" && x.trim() ? Number(x.trim()) : null;
    else out[f.key] = typeof x === "string" && x.trim() ? x.trim() : null;
  }
  return out;
}

export function problem(s: Section, v: Values, year = new Date().getFullYear()): "phone" | "year" | null {
  for (const f of s.fields) {
    const x = v[f.key];
    if (typeof x !== "string" || !x.trim()) continue;
    if (f.key.endsWith("_phone") && !/^[0-9+ -]{6,20}$/.test(x.trim())) return "phone";
    if (f.key === "birth_year" && !(/^\d{4}$/.test(x.trim()) && Number(x) >= 1900 && Number(x) <= year)) return "year";
  }
  return null;
}

/** Spoken/shown read-back of what will be saved (only filled fields). */
export function readBack(s: Section, v: Values, lang: "en" | "te"): string {
  const te = lang === "te";
  const parts: string[] = [];
  for (const f of s.fields) {
    const x = v[f.key];
    if (f.kind === "yesno") { if (x === true) parts.push(f.label[lang]); continue; }
    if (f.kind === "conditions") { const xs = (x as string[]) ?? []; if (xs.length) parts.push(xs.map((id) => CONDITIONS.find((c) => c.id === id)?.label[lang] ?? id).join(", ")); continue; }
    if (f.kind === "choice") { const o = f.options.find((o) => o.id === x); if (o) parts.push(`${f.label[lang]}: ${o.label[lang]}`); continue; }
    if (typeof x === "string" && x.trim()) parts.push(`${f.label[lang].replace(/ \(.*\)$/, "")}: ${x.trim()}`);
  }
  return `${s.title[lang]}. ${parts.length ? parts.join(". ") + "." : te ? "ఏమీ నింపలేదు." : "Nothing filled."} ${te ? "సేవ్ చేయాలా?" : "Save?"}`;
}

/** A section counts as started when any non-default value is saved. */
export function started(s: Section, row: Record<string, unknown> | null): boolean {
  if (!row) return false;
  return s.fields.some((f) => {
    const x = row[f.key];
    if (f.kind === "yesno") return typeof x === "boolean" && x !== (BOOL_DEFAULT[f.key] ?? null);
    if (f.kind === "conditions") return Array.isArray(x) && x.length > 0;
    return x !== null && x !== undefined && x !== "";
  });
}

export const pfUi = {
  title: p("My profile", "నా ప్రొఫైల్"),
  intro: p("Fill only what you want. You can add the rest any time.", "కావలసినవి మాత్రమే నింపండి. మిగతావి ఎప్పుడైనా చేర్చవచ్చు."),
  check: p("Check", "చూడండి"), save: p("✓ Save", "✓ సేవ్"), change: p("Change", "మార్చండి"),
  saved: p("Saved.", "సేవ్ అయింది."), failed: p("Couldn't save. Try again.", "సేవ్ కాలేదు. మళ్ళీ ప్రయత్నించండి."),
  phone: p("Please check the phone number.", "ఫోన్ నంబర్ సరిచూడండి."), year: p("Please check the year of birth.", "పుట్టిన సంవత్సరం సరిచూడండి."),
  filled: p("filled", "నింపారు"), empty: p("not filled", "నింపలేదు"),
  privacy: p("Only you can see this. No Aadhaar or exact location is asked. Your helper does not get access from this page.", "ఇది మీకు మాత్రమే కనిపిస్తుంది. ఆధార్, ఖచ్చితమైన లొకేషన్ అడగము. ఈ పేజీ వల్ల మీ సహాయకుడికి ఏ యాక్సెస్ రాదు."),
  open: p("👤 My profile", "👤 నా ప్రొఫైల్"),
};
