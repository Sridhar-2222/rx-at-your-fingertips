// Patient register for hospitals, doctors and chemists (owner, 8 Nov 2026). Every field is optional; one detail and
// the staff consent tick are needed. Voice entry: "Ravi Kumar, 55, male, sugar and BP, 165 cm, 70 kg" fills the form.
// Diet charts send only the condition and age group onwards (never the name or phone).
import { CONDITIONS } from "./diet-plan";

type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export type Sex = "female" | "male" | "other";
export type Food = "veg" | "egg" | "nonveg";
export type PatientForm = {
  name: string;
  phone: string;
  age: string;
  sex: Sex | "";
  food: Food | "";
  conditions: string[];
  height_cm: string;
  weight_kg: string;
  note: string;
};
export const blankPatient = (): PatientForm => ({
  name: "",
  phone: "",
  age: "",
  sex: "",
  food: "",
  conditions: [],
  height_cm: "",
  weight_kg: "",
  note: "",
});

const has = (t: string, words: string[]) =>
  words.some((w) =>
    /^[a-z ]+$/.test(w) ? new RegExp(`(^|[^a-z])${w}([^a-z]|$)`).test(t) : t.includes(w),
  );

/** Every condition named in the text (not just the first). */
export function conditionsIn(text: string): string[] {
  const t = ` ${text.toLowerCase()} `;
  const found = CONDITIONS.filter((c) => has(t, c.words)).map((c) => c.id);
  // "diabetes on insulin" is one condition, not two; same for dialysis (implies kidney).
  return found.filter(
    (id) =>
      !(id === "diabetes" && found.includes("diabetes-insulin")) &&
      !(id === "kidney" && found.includes("dialysis")),
  );
}

const NUM: Record<string, string> = {
  ఒకటి: "1",
  రెండు: "2",
  మూడు: "3",
  నాలుగు: "4",
  ఐదు: "5",
  ఆరు: "6",
  ఏడు: "7",
  ఎనిమిది: "8",
  తొమ్మిది: "9",
  పది: "10",
};
const NONVEG = [
  "non veg",
  "non-veg",
  "nonveg",
  "non vegetarian",
  "non-vegetarian",
  "మాంసాహారం",
  "నాన్ వెజ్",
  "मांसाहारी",
];
const EGG = ["eggetarian", "egg", "eggs", "గుడ్డు", "గుడ్లు", "अंडा"];
const VEG = [
  "veg",
  "vegetarian",
  "pure veg",
  "శాకాహారం",
  "శాకాహారి",
  "శాఖాహారం",
  "वेज",
  "शाकाहारी",
];
const MALE = ["male", "man", "boy", "gents", "పురుషుడు", "మగ", "అబ్బాయి", "पुरुष"];
const FEMALE = [
  "female",
  "woman",
  "lady",
  "girl",
  "ladies",
  "స్త్రీ",
  "ఆడ",
  "మహిళ",
  "అమ్మాయి",
  "महिला",
  "औरत",
];
const STOP =
  /\b(age|aged|years?|yrs?|old|male|female|man|woman|lady|boy|girl|cm|kg|kilos?|height|weight|phone|mobile|number|with|has|having|and|patient|name|is)\b/i;

/** Spoken or typed sentence → form fields. Only what was clearly said is filled; the rest stays as it was. */
export function parseSpokenPatient(raw: string, base: PatientForm = blankPatient()): PatientForm {
  let s = ` ${raw.replace(/[,.;]/g, " ")} `;
  for (const [w, n] of Object.entries(NUM)) s = s.replaceAll(w, n);
  const low = s.toLowerCase();
  const out: PatientForm = { ...base, conditions: [...base.conditions] };

  const phone = low.replace(/(\d)\s+(?=\d)/g, "$1").match(/(?:\+?91)?([6-9]\d{9})/);
  if (phone) out.phone = phone[1]!;
  const noPhone = phone ? low.replace(/(\d\s*){10,}/, " ") : low;

  const feet = noPhone.match(
    /(\d)\s*(?:feet|foot|ft|అడుగులు)\s*(\d{1,2})?\s*(?:inch(?:es)?|in|అంగుళాలు)?/,
  );
  const cm = noPhone.match(/(\d{2,3}(?:\.\d)?)\s*(?:cm|centimet(?:er|re)s?|సెం\.?\s?మీ)/);
  if (cm) out.height_cm = cm[1]!;
  else if (feet)
    out.height_cm = String(Math.round((Number(feet[1]) * 12 + Number(feet[2] ?? 0)) * 2.54));
  const kg = noPhone.match(/(\d{1,3}(?:\.\d)?)\s*(?:kg|kgs|kilo(?:gram)?s?|కిలోలు|కిలో|किलो)/);
  if (kg) out.weight_kg = kg[1]!;

  const ageWord = noPhone.match(
    /(?:age|aged|వయస్సు|उम्र)\s*(\d{1,3})|(\d{1,3})\s*(?:years?|yrs?|year old|సంవత్సరాలు|సంవత్సరాల|ఏళ్ళు|ఏళ్ల|साल)/,
  );
  if (ageWord) out.age = ageWord[1] ?? ageWord[2]!;
  else {
    // A lone number that is not a height, weight or phone is the age.
    const rest = noPhone
      .replace(cm?.[0] ?? "\u0000", " ")
      .replace(kg?.[0] ?? "\u0000", " ")
      .replace(feet?.[0] ?? "\u0000", " ");
    const lone = rest.match(/(?:^|\s)(\d{1,3})(?=\s|$)/);
    if (lone && Number(lone[1]) <= 120) out.age = lone[1]!;
  }

  if (has(low, NONVEG)) out.food = "nonveg";
  else if (has(low, EGG)) out.food = "egg";
  else if (has(low, VEG)) out.food = "veg";
  if (has(low, FEMALE)) out.sex = "female";
  else if (has(low, MALE)) out.sex = "male";

  for (const c of conditionsIn(low)) if (!out.conditions.includes(c)) out.conditions.push(c);

  // Name: "name is Ravi Kumar …", else the words before the first number / known word.
  const named = s.match(
    /(?:name is|name|పేరు|नाम)\s+([^\d]+?)(?=\s(?:age|aged|\d|male|female|with|has)|$)/i,
  );
  let name = named?.[1] ?? "";
  if (!name) {
    const words: string[] = [];
    for (const w of s.trim().split(/\s+/)) {
      if (
        /\d/.test(w) ||
        STOP.test(w) ||
        has(` ${w.toLowerCase()} `, [
          ...MALE,
          ...FEMALE,
          ...VEG,
          ...EGG,
          "non",
          "non-veg",
          "nonveg",
          "మాంసాహారం",
        ]) ||
        conditionsIn(w).length
      )
        break;
      words.push(w);
      if (words.length === 4) break;
    }
    name = words.join(" ");
  }
  name = name.trim().replace(/\b\w/g, (c) => c.toUpperCase());
  if (name) out.name = name.slice(0, 120);
  return out;
}

/** Body-mass index, or null when height or weight is missing. */
export function bmi(heightCm: string, weightKg: string): number | null {
  const h = Number(heightCm) / 100,
    w = Number(weightKg);
  if (!h || !w || h < 0.3 || w < 1) return null;
  return Math.round((w / (h * h)) * 10) / 10;
}

/** Age group for the diet plan from the age in years. */
export const ageGroup = (age: number | null | undefined): string =>
  age == null ? "adult" : age < 13 ? "child" : age < 19 ? "teen" : age < 60 ? "adult" : "senior";

export type RowProblem = "nothing" | "consent" | "age" | "phone" | "height" | "weight";
/** What stops saving: at least one detail and the consent tick; numbers must be sensible when given. */
export function formProblem(f: PatientForm, consent: boolean): RowProblem | null {
  const any =
    f.name.trim() ||
    f.phone.trim() ||
    f.age.trim() ||
    f.conditions.length ||
    f.height_cm.trim() ||
    f.weight_kg.trim() ||
    f.note.trim() ||
    f.food;
  if (!any) return "nothing";
  if (f.age && !(Number.isInteger(Number(f.age)) && Number(f.age) >= 0 && Number(f.age) <= 120))
    return "age";
  if (f.phone && !/^[0-9+ -]{6,20}$/.test(f.phone.trim())) return "phone";
  if (f.height_cm && !(Number(f.height_cm) >= 30 && Number(f.height_cm) <= 250)) return "height";
  if (f.weight_kg && !(Number(f.weight_kg) >= 1 && Number(f.weight_kg) <= 400)) return "weight";
  if (!consent) return "consent";
  return null;
}

/** Database row from the form (empty fields become null). */
export function toRow(f: PatientForm) {
  const t = (v: string) => (v.trim() ? v.trim() : null);
  return {
    name: t(f.name),
    phone: t(f.phone),
    age: f.age ? Number(f.age) : null,
    sex: f.sex || null,
    food: f.food || null,
    conditions: f.conditions,
    height_cm: f.height_cm ? Number(f.height_cm) : null,
    weight_kg: f.weight_kg ? Number(f.weight_kg) : null,
    note: t(f.note),
  };
}

export const prUi = {
  title: p("Patient register", "పేషెంట్ రిజిస్టర్"),
  intro: p(
    "Save your patients' details for follow-up and diet charts. Nothing is required; fill what you know.",
    "ఫాలో-అప్, ఆహార చార్ట్‌ల కోసం మీ పేషెంట్ల వివరాలు సేవ్ చేయండి. ఏదీ తప్పనిసరి కాదు; తెలిసినవి నింపండి.",
  ),
  speak: p("Speak the details", "వివరాలు చెప్పండి"),
  speakHint: p(
    'e.g. "Ravi Kumar, 55, male, sugar and BP, 165 cm, 70 kg"',
    'ఉదా. "రవి కుమార్, 55, మగ, షుగర్ BP, 165 సెం.మీ, 70 కిలోలు"',
  ),
  listening: p("Listening… speak now", "వింటోంది… ఇప్పుడు మాట్లాడండి"),
  noVoice: p(
    "This phone's browser cannot listen. Please type.",
    "ఈ ఫోన్ బ్రౌజర్ వినలేదు. దయచేసి టైప్ చేయండి.",
  ),
  heard: p("Heard:", "విన్నది:"),
  name: p("Name", "పేరు"),
  phone: p("Phone", "ఫోన్"),
  age: p("Age (years)", "వయస్సు (సంవత్సరాలు)"),
  sex: p("Sex", "లింగం"),
  food: p("Food habit", "ఆహార అలవాటు"),
  veg: p("Vegetarian", "శాకాహారం"),
  egg: p("Veg + egg", "శాకాహారం + గుడ్డు"),
  nonveg: p("Non-veg", "మాంసాహారం"),
  female: p("Female", "స్త్రీ"),
  male: p("Male", "పురుషుడు"),
  other: p("Other", "ఇతర"),
  conditions: p("Health conditions", "ఆరోగ్య సమస్యలు"),
  height: p("Height (cm)", "ఎత్తు (సెం.మీ)"),
  weight: p("Weight (kg)", "బరువు (కిలోలు)"),
  bmi: p("BMI", "BMI"),
  note: p("Short note", "చిన్న నోట్"),
  consent: p(
    "The patient agreed to keep these details with us.",
    "ఈ వివరాలు మా వద్ద ఉంచడానికి పేషెంట్ అంగీకరించారు.",
  ),
  save: p("Save patient", "పేషెంట్‌ను సేవ్ చేయండి"),
  update: p("Save changes", "మార్పులు సేవ్ చేయండి"),
  saved: p("Saved.", "సేవ్ అయింది."),
  cancelEdit: p("New patient", "కొత్త పేషెంట్"),
  search: p("Search name or phone", "పేరు లేదా ఫోన్ వెతకండి"),
  list: p("Registered patients", "నమోదైన పేషెంట్లు"),
  empty: p("No patients yet.", "ఇంకా పేషెంట్లు లేరు."),
  edit: p("Edit", "మార్చండి"),
  remove: p("Delete", "తొలగించండి"),
  removeAsk: p("Delete this patient's details?", "ఈ పేషెంట్ వివరాలు తొలగించాలా?"),
  diet: p("Diet chart", "ఆహార చార్ట్"),
  failed: p(
    "Could not save. Check the internet and try again.",
    "సేవ్ కాలేదు. ఇంటర్నెట్ చూసి మళ్ళీ ప్రయత్నించండి.",
  ),
  noShop: p(
    "Open this from your hospital, clinic or shop account.",
    "మీ ఆసుపత్రి, క్లినిక్ లేదా షాప్ ఖాతా నుండి తెరవండి.",
  ),
  privacy: p(
    "Only your team can see these details. Diet charts send only the condition and age group to Meta AI — never the name or phone.",
    "ఈ వివరాలు మీ బృందం మాత్రమే చూడగలదు. ఆహార చార్ట్‌లు సమస్య, వయస్సు గుంపు మాత్రమే Meta AIకి పంపుతాయి — పేరు, ఫోన్ ఎప్పుడూ కాదు.",
  ),
  problems: {
    nothing: p("Fill at least one detail.", "కనీసం ఒక వివరం నింపండి."),
    consent: p("Tick that the patient agreed.", "పేషెంట్ అంగీకరించారని టిక్ చేయండి."),
    age: p("Age should be 0–120.", "వయస్సు 0–120 ఉండాలి."),
    phone: p("Check the phone number.", "ఫోన్ నంబర్ చూడండి."),
    height: p("Height should be 30–250 cm.", "ఎత్తు 30–250 సెం.మీ ఉండాలి."),
    weight: p("Weight should be 1–400 kg.", "బరువు 1–400 కిలోలు ఉండాలి."),
  } satisfies Record<RowProblem, T>,
};

/** Text for sharing one patient's register entry with a colleague or the patient (staff choose the contact). */
export function patientShareText(
  r: {
    name: string | null;
    age: number | null;
    sex: Sex | null;
    food?: Food | null;
    phone: string | null;
    conditions: string[];
    height_cm: number | null;
    weight_kg: number | null;
    note: string | null;
  },
  lang: "en" | "te",
  by?: string,
): string {
  const L = (x: T) => (lang === "te" ? x.te : x.en);
  const cond = r.conditions.map((id) => {
    const c = CONDITIONS.find((x) => x.id === id);
    return c ? L(c.label) : id;
  });
  const b = bmi(String(r.height_cm ?? ""), String(r.weight_kg ?? ""));
  return [
    by?.trim() ? by.trim() : "",
    `${L(prUi.title)}: ${r.name ?? "—"}`,
    [
      r.age != null ? `${L(prUi.age)}: ${r.age}` : "",
      r.sex ? `${L(prUi.sex)}: ${L(prUi[r.sex])}` : "",
      r.food ? `${L(prUi.food)}: ${L(prUi[r.food])}` : "",
      r.phone ? `${L(prUi.phone)}: ${r.phone}` : "",
    ]
      .filter(Boolean)
      .join(" · "),
    cond.length ? `${L(prUi.conditions)}: ${cond.join(", ")}` : "",
    [
      r.height_cm ? `${r.height_cm} cm` : "",
      r.weight_kg ? `${r.weight_kg} kg` : "",
      b !== null ? `BMI ${b}` : "",
    ]
      .filter(Boolean)
      .join(" · "),
    r.note ? `${L(prUi.note)}: ${r.note}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}
