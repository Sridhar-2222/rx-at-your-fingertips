// Talk to Fingertip (owner, 18 Nov 2026: "voice based ... end to end services to patients, chemists, distributors,
// hospitals and practicing doctors ... reaching out with required input through voice communication, beyond click").
// A journey asks ONE question at a time (spoken + shown), takes the answer by voice, typing or a tap, reads the whole
// thing back, and does the work only after the person taps "Yes, do it". Pure rules here; the screen is
// components/voice-desk.tsx and the work itself is lib/voice-journey-run.ts (existing checked paths only).
// Nothing is ever done from speech alone; passwords/codes are never asked; no recording is kept or sent anywhere.
import { parseItems } from "./wa-ops";
import { spokenQty } from "./say-it";
import { blankPatient, parseSpokenPatient, type PatientForm } from "./patient-register";

export type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export type Role = "patient" | "chemist" | "distributor" | "hospital" | "clinic";
export type JourneyId = "order" | "nearby" | "ask_shop" | "remind" | "register" | "prescription";
export type Draft = {
  shop?: Choice; items?: { name: string; qty: number }[]; note?: string; place?: Choice; question?: string;
  name?: string; amount?: number; phone?: string; form?: PatientForm; patient?: string; meds?: string[]; advice?: string; days?: number | null;
};
export type Choice = { id: string; label: string };

/** What a step needs. `choices` come from the journey (fixed) or from the runner (e.g. the person's shops). */
export type Step = {
  key: string;
  ask: T;
  /** A short hint under the question (what a good answer looks like). Never sample data shown as real. */
  hint?: T;
  optional?: boolean;
  /** Choices are offered as big buttons; a spoken answer is matched to one of them. */
  choices?: "shops" | "places" | "sex";
  /** Spoken/typed answer → updated draft, or a problem to say back. */
  take: (said: string, d: Draft, picked?: Choice) => { draft: Draft } | { again: T };
  /** Skip this step when it is already answered (e.g. only one shop). */
  skip?: (d: Draft) => boolean;
};

export type Journey = {
  id: JourneyId;
  roles: readonly Role[];
  title: T;
  /** One line: who gains what. */
  benefit: T;
  steps: Step[];
  /** The read-back, one line per fact, spoken before the person confirms. */
  review: (d: Draft, lang: "en" | "te") => string[];
  /** Button label for the final tap. */
  doIt: T;
  /** Extra tick needed before doing it (e.g. patient consent). */
  tick?: T;
};

// ---------- small understanding helpers (en + te + common hi) ----------
const norm = (s: string) => s.normalize("NFC").toLowerCase().replace(/[.,!?;:"]/g, " ").replace(/\s+/g, " ").trim();
const SMALL: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
  "ఒకటి": 1, "ఒక": 1, "రెండు": 2, "మూడు": 3, "నాలుగు": 4, "ఐదు": 5, "అయిదు": 5, "ఆరు": 6, "ఏడు": 7, "ఎనిమిది": 8,
  "తొమ్మిది": 9, "పది": 10, "ఇరవై": 20, "ముప్పై": 30, "నలభై": 40, "యాభై": 50, "అరవై": 60, "డెబ్భై": 70, "ఎనభై": 80, "తొంభై": 90, "వంద": 100,
  "एक": 1, "दो": 2, "तीन": 3, "चार": 4, "पांच": 5, "पाँच": 5, "दस": 10, "सौ": 100,
};
const SCALE: [RegExp, number][] = [
  [/^(lakh|lakhs|lac|లక్ష|లక్షలు|लाख)$/, 100_000],
  [/^(thousand|thousands|k|వేలు|వేల|వెయ్యి|हजार|हज़ार)$/, 1000],
  [/^(hundred|hundreds|వందలు|వందల|सौ)$/, 100],
];

/** A rupee amount said as "5000", "5,000", "₹ 5000", "5 thousand", "ఐదు వేలు", "1.5 lakh", "2 thousand 500". */
export function amountIn(raw: string): number | null {
  const s = norm(raw.replace(/(\d),(?=\d)/g, "$1").replace(/(\d)\.(?=\d)/g, "$1DOT").replace(/₹|rs\.?|rupees|రూపాయలు|రూ|रुपये/gi, " ")).replace(/(\d)dot(?=\d)/g, "$1.");
  let total = 0, current: number | null = null, seen = false;
  for (const w of s.split(" ")) {
    const n = /^\d+(\.\d+)?$/.test(w) ? Number(w) : SMALL[w];
    if (n !== undefined && !Number.isNaN(n)) { current = (current ?? 0) + n; seen = true; continue; }
    const scale = SCALE.find(([re]) => re.test(w));
    if (scale) { total += (current ?? 1) * scale[1]; current = null; seen = true; }
  }
  if (!seen) return null;
  const v = Math.round((total + (current ?? 0)) * 100) / 100;
  return v > 0 && v <= 10_000_000 ? v : null;
}

/** An Indian mobile number said with spaces or words ("98480 12345", "plus 91 ..."). */
export function phoneIn(raw: string): string | null {
  const digits = norm(raw).split(" ").map((w) => (SMALL[w] !== undefined && SMALL[w]! < 10 ? String(SMALL[w]) : w)).join("").replace(/\D/g, "");
  const m = digits.match(/(?:91)?([6-9]\d{9})$/);
  return m ? m[1]! : null;
}

const YES = /^(yes|yeah|ok|okay|sure|correct|right|అవును|సరే|ఓకే|హా|हाँ|हां|ठीक)/;
const NO = /^(no|nope|skip|nothing|none|వద్దు|లేదు|ఏమీ లేదు|నహీ|नहीं|कुछ नहीं)/;
export const saidYes = (s: string) => YES.test(norm(s));
export const saidNo = (s: string) => NO.test(norm(s));

/** The choice named in what was said: exact name, else every said word inside one name. One clear match only. */
export function pickChoice(said: string, choices: readonly Choice[]): Choice | null {
  const s = norm(said);
  if (!s) return null;
  const exact = choices.filter((c) => norm(c.label) === s);
  if (exact.length === 1) return exact[0]!;
  const filler = new Set(["medical", "medicals", "pharmacy", "store", "stores", "shop", "the", "from", "to", "at", "agencies", "కి", "కు", "లో"]);
  const words = s.split(" ").filter((w) => w.length >= 2 && !filler.has(w));
  if (!words.length) return null;
  const hit = choices.filter((c) => words.some((w) => norm(c.label).includes(w)));
  return hit.length === 1 ? hit[0]! : null;
}

const text = (d: Draft, k: "note" | "question" | "name" | "phone" | "patient" | "advice") => d[k] ?? "";
const clip = (s: string, n: number) => s.trim().replace(/\s+/g, " ").slice(0, n);
const ANSWER_TOO_SHORT = p("I didn't catch that. Please say it again, or type it.", "అర్థం కాలేదు. మళ్ళీ చెప్పండి లేదా టైప్ చేయండి.");

/** "Dolo 650 two strips and Pan 40" → items. Reuses the WhatsApp order reader (same rules, max 20 lines). */
export function itemsIn(said: string) {
  const body = norm(said).replace(/\s(and|మరియు|और|plus)\s/g, ", ");
  return parseItems(body.split(",").map((x) => spokenQty(x.trim())).join(","));
}

export const PLACES: readonly (Choice & { q: string })[] = [
  { id: "pharmacy", label: "Pharmacy / మందుల షాపు", q: "pharmacy" },
  { id: "hospital", label: "Hospital / ఆసుపత్రి", q: "hospital" },
  { id: "lab", label: "Lab / ల్యాబ్", q: "diagnostic lab" },
  { id: "doctor", label: "Doctor / డాక్టర్", q: "doctor clinic" },
  { id: "blood", label: "Blood bank / బ్లడ్ బ్యాంక్", q: "blood bank" },
  { id: "ambulance", label: "Ambulance / అంబులెన్స్", q: "ambulance" },
];
const PLACE_WORDS: [string, RegExp][] = [
  ["pharmacy", /pharm|medical|chemist|medicine|మందు|ఫార్మసీ|दवा/],
  ["hospital", /hospital|ఆసుపత్రి|హాస్పిటల్|अस्पताल/],
  ["lab", /lab|test|scan|ల్యాబ్|పరీక్ష|स्कैन|लैब/],
  ["doctor", /doctor|clinic|డాక్టర్|వైద్య|क्लिनिक|डॉक्टर/],
  ["blood", /blood|రక్త|బ్లడ్|खून|ब्लड/],
  ["ambulance", /ambulance|అంబులెన్స్|एम्बुलेंस/],
];
export const SEXES: readonly Choice[] = [
  { id: "female", label: "Female / స్త్రీ" }, { id: "male", label: "Male / పురుషుడు" }, { id: "other", label: "Other / ఇతర" },
];

// ---------- journeys ----------
const order: Journey = {
  id: "order", roles: ["patient"],
  title: p("Order medicines", "మందులు ఆర్డర్ చేయండి"),
  benefit: p("Say what you need; your shop keeps it ready.", "కావాల్సినవి చెప్పండి; మీ షాపు సిద్ధంగా ఉంచుతుంది."),
  steps: [
    { key: "items", ask: p("Which medicines, and how many?", "ఏ మందులు, ఎన్ని కావాలి?"),
      hint: p("Name and number, one after another. Say “and” between medicines.", "పేరు, సంఖ్య చెప్పండి. మందుల మధ్య “మరియు” అనండి."),
      take: (said, d) => {
        const items = [...((d.items as { name: string; qty: number }[]) ?? []), ...itemsIn(said)].slice(0, 20);
        return items.length ? { draft: { ...d, items } } : { again: ANSWER_TOO_SHORT };
      } },
    { key: "more", ask: p("Anything else? Say the medicine, or say No.", "ఇంకేమైనా? మందు పేరు చెప్పండి, లేదంటే “లేదు” అనండి."), optional: true,
      take: (said, d) => {
        if (saidNo(said)) return { draft: d };
        const add = itemsIn(said);
        return add.length ? { draft: { ...d, items: [...(d.items as { name: string; qty: number }[]), ...add].slice(0, 20) } } : { again: ANSWER_TOO_SHORT };
      } },
    { key: "shop", ask: p("Which shop should get this order?", "ఈ ఆర్డర్ ఏ షాపుకు పంపాలి?"), choices: "shops",
      skip: (d) => typeof d.shop === "object" && d.shop !== null,
      take: (_s, d, picked) => (picked ? { draft: { ...d, shop: picked } } : { again: p("Please tap or say the shop's name.", "షాపు పేరు చెప్పండి లేదా నొక్కండి.") }) },
    { key: "note", ask: p("Any note for the shop? Or say No.", "షాపుకు ఏదైనా మాట? లేదంటే “లేదు” అనండి."), optional: true,
      take: (said, d) => ({ draft: { ...d, note: saidNo(said) ? "" : clip(said, 200) } }) },
  ],
  review: (d, l) => [
    ...((d.items as { name: string; qty: number }[]) ?? []).map((i, k) => `${k + 1}. ${i.name} × ${i.qty}`),
    (l === "te" ? "షాపు: " : "Shop: ") + ((d.shop as Choice | undefined)?.label ?? ""),
    ...(text(d, "note") ? [(l === "te" ? "మాట: " : "Note: ") + text(d, "note")] : []),
  ],
  doIt: p("Yes, send the order", "అవును, ఆర్డర్ పంపండి"),
};

const nearby: Journey = {
  id: "nearby", roles: ["patient", "chemist", "distributor", "hospital", "clinic"],
  title: p("Find nearby help", "దగ్గర్లో సహాయం"),
  benefit: p("Hospital, lab, pharmacy or ambulance near you, on the map.", "దగ్గర్లోని ఆసుపత్రి, ల్యాబ్, షాపు, అంబులెన్స్ మ్యాప్‌లో."),
  steps: [
    { key: "place", ask: p("What do you need nearby?", "దగ్గర్లో ఏం కావాలి?"), choices: "places",
      take: (said, d, picked) => {
        const id = picked?.id ?? PLACE_WORDS.find(([, re]) => re.test(norm(said)))?.[0];
        const place = PLACES.find((x) => x.id === id);
        return place ? { draft: { ...d, place: { id: place.id, label: place.label } } } : { again: p("Say hospital, lab, pharmacy, doctor, blood bank or ambulance.", "ఆసుపత్రి, ల్యాబ్, మందుల షాపు, డాక్టర్, బ్లడ్ బ్యాంక్ లేదా అంబులెన్స్ అనండి.") };
      } },
  ],
  review: (d) => [(d.place as Choice | undefined)?.label ?? ""],
  doIt: p("Open the map", "మ్యాప్ తెరవండి"),
};

const askShop: Journey = {
  id: "ask_shop", roles: ["chemist", "distributor"],
  title: p("Ask my shop", "నా షాపును అడగండి"),
  benefit: p("Stock, expiry, dues, today's sales — the answer is read out.", "స్టాక్, గడువు, బాకీ, ఈ రోజు అమ్మకాలు — జవాబు వినిపిస్తుంది."),
  steps: [
    { key: "shop", ask: p("Which shop?", "ఏ షాపు?"), choices: "shops", skip: (d) => typeof d.shop === "object" && d.shop !== null,
      take: (_s, d, picked) => (picked ? { draft: { ...d, shop: picked } } : { again: p("Please tap or say the shop's name.", "షాపు పేరు చెప్పండి లేదా నొక్కండి.") }) },
    { key: "question", ask: p("What would you like to know?", "ఏం తెలుసుకోవాలి?"),
      hint: p("For example: stock of a medicine · expiry · dues of a party · sales today", "ఉదా: ఒక మందు స్టాక్ · గడువు · పార్టీ బాకీ · ఈ రోజు అమ్మకాలు"),
      take: (said, d) => (said.trim().length >= 3 ? { draft: { ...d, question: clip(said, 200) } } : { again: ANSWER_TOO_SHORT }) },
  ],
  review: (d) => [text(d, "question")],
  doIt: p("Find the answer", "జవాబు చూడండి"),
};

const remind: Journey = {
  id: "remind", roles: ["chemist", "distributor"],
  title: p("Payment reminder", "బాకీ గుర్తు చేయండి"),
  benefit: p("A polite reminder from your own WhatsApp — no typing.", "మీ వాట్సాప్ నుండి మర్యాదగా గుర్తు — టైపింగ్ అక్కర్లేదు."),
  steps: [
    { key: "shop", ask: p("From which shop?", "ఏ షాపు తరఫున?"), choices: "shops", skip: (d) => typeof d.shop === "object" && d.shop !== null,
      take: (_s, d, picked) => (picked ? { draft: { ...d, shop: picked } } : { again: p("Please tap or say the shop's name.", "షాపు పేరు చెప్పండి లేదా నొక్కండి.") }) },
    { key: "name", ask: p("Who should get the reminder?", "ఎవరికి గుర్తు చేయాలి?"),
      take: (said, d) => (said.trim().length >= 2 ? { draft: { ...d, name: clip(said, 80) } } : { again: ANSWER_TOO_SHORT }) },
    { key: "amount", ask: p("How much is due, in rupees?", "ఎంత బాకీ, రూపాయలలో?"),
      take: (said, d) => { const a = amountIn(said); return a ? { draft: { ...d, amount: a } } : { again: p("Please say the amount, like five thousand.", "మొత్తం చెప్పండి, ఉదా: ఐదు వేలు.") }; } },
    { key: "phone", ask: p("Their WhatsApp number? Or say No to choose the contact yourself.", "వారి వాట్సాప్ నంబర్? లేదంటే “లేదు” అని చెప్పి కాంటాక్ట్ మీరే ఎంచుకోండి."), optional: true,
      take: (said, d) => { if (saidNo(said)) return { draft: { ...d, phone: "" } }; const n = phoneIn(said); return n ? { draft: { ...d, phone: n } } : { again: p("Please say the 10-digit number.", "10 అంకెల నంబర్ చెప్పండి.") }; } },
  ],
  review: (d, l) => [
    (l === "te" ? "ఎవరికి: " : "To: ") + text(d, "name"),
    (l === "te" ? "బాకీ: " : "Due: ") + rupees(Number(d.amount ?? 0)),
    (l === "te" ? "నంబర్: " : "Number: ") + (text(d, "phone") || (l === "te" ? "వాట్సాప్‌లో ఎంచుకుంటారు" : "you pick in WhatsApp")),
  ],
  doIt: p("Open WhatsApp", "వాట్సాప్ తెరవండి"),
};

const register: Journey = {
  id: "register", roles: ["hospital", "clinic", "chemist"],
  title: p("Register a patient", "పేషెంట్ నమోదు"),
  benefit: p("Speak the details while the patient sits with you.", "పేషెంట్ ఎదురుగా ఉండగానే వివరాలు చెప్పండి."),
  steps: [
    { key: "shop", ask: p("Which hospital or clinic?", "ఏ ఆసుపత్రి లేదా క్లినిక్?"), choices: "shops", skip: (d) => typeof d.shop === "object" && d.shop !== null,
      take: (_s, d, picked) => (picked ? { draft: { ...d, shop: picked } } : { again: p("Please tap or say the name.", "పేరు చెప్పండి లేదా నొక్కండి.") }) },
    { key: "name", ask: p("Patient's name?", "పేషెంట్ పేరు?"),
      take: (said, d) => (said.trim().length >= 2 ? { draft: { ...d, form: { ...form(d), name: clip(said, 80) } } } : { again: ANSWER_TOO_SHORT }) },
    { key: "age", ask: p("Age, and male or female?", "వయసు, స్త్రీనా పురుషుడా?"), optional: true, choices: "sex",
      take: (said, d, picked) => {
        const f = parseSpokenPatient(said, { ...form(d) });
        if (picked) f.sex = picked.id as PatientForm["sex"];
        const n = amountIn(said); if (!f.age && n && n < 120) f.age = String(n);
        return { draft: { ...d, form: { ...f, name: form(d).name } } };
      } },
    { key: "problems", ask: p("Health problems? Like sugar, BP, thyroid. Or say No.", "ఆరోగ్య సమస్యలు? షుగర్, బీపీ, థైరాయిడ్ లాంటివి. లేదంటే “లేదు”."), optional: true,
      take: (said, d) => {
        if (saidNo(said)) return { draft: d };
        const f = parseSpokenPatient(said, { ...form(d) });
        const extra = f.conditions.length ? "" : clip(said, 200);
        return { draft: { ...d, form: { ...f, name: form(d).name, age: form(d).age || f.age, note: extra || form(d).note } } };
      } },
    { key: "phone", ask: p("Phone number? Or say No.", "ఫోన్ నంబర్? లేదంటే “లేదు”."), optional: true,
      take: (said, d) => { if (saidNo(said)) return { draft: d }; const n = phoneIn(said); return n ? { draft: { ...d, form: { ...form(d), phone: n } } } : { again: p("Please say the 10-digit number.", "10 అంకెల నంబర్ చెప్పండి.") }; } },
    { key: "body", ask: p("Height and weight? Or say No.", "ఎత్తు, బరువు? లేదంటే “లేదు”."), optional: true,
      hint: p("Say “165 centimetre, 70 kilo” or “5 feet 6, 70 kg”.", "“165 సెంటీమీటర్, 70 కిలో” లేదా “5 అడుగుల 6, 70 కేజీ” అనండి."),
      take: (said, d) => {
        if (saidNo(said)) return { draft: d };
        const f = parseSpokenPatient(said, { ...form(d) });
        return { draft: { ...d, form: { ...form(d), height_cm: f.height_cm || form(d).height_cm, weight_kg: f.weight_kg || form(d).weight_kg } } };
      } },
  ],
  review: (d, l) => {
    const f = form(d);
    const te = l === "te";
    return [
      (te ? "పేరు: " : "Name: ") + f.name,
      ...(f.age || f.sex ? [(te ? "వయసు: " : "Age: ") + [f.age, f.sex ? SEXES.find((s) => s.id === f.sex)?.label.split(" / ")[te ? 1 : 0] : ""].filter(Boolean).join(", ")] : []),
      ...(f.conditions.length ? [(te ? "సమస్యలు: " : "Problems: ") + f.conditions.join(", ")] : []),
      ...(f.note ? [(te ? "గమనిక: " : "Note: ") + f.note] : []),
      ...(f.phone ? [(te ? "ఫోన్: " : "Phone: ") + f.phone] : []),
      ...(f.height_cm || f.weight_kg ? [[f.height_cm && `${f.height_cm} cm`, f.weight_kg && `${f.weight_kg} kg`].filter(Boolean).join(", ")] : []),
      (te ? "చోటు: " : "At: ") + ((d.shop as Choice | undefined)?.label ?? ""),
    ];
  },
  doIt: p("Yes, save the patient", "అవును, పేషెంట్‌ను సేవ్ చేయండి"),
  tick: p("The patient agreed to these details being kept.", "ఈ వివరాలు ఉంచడానికి పేషెంట్ ఒప్పుకున్నారు."),
};

const prescription: Journey = {
  id: "prescription", roles: ["clinic", "hospital"],
  title: p("Prescription by voice", "వాయిస్‌తో ప్రిస్క్రిప్షన్"),
  benefit: p("Dictate; the patient gets a clear typed copy on WhatsApp.", "చెప్పండి; పేషెంట్‌కు స్పష్టమైన కాపీ వాట్సాప్‌లో."),
  steps: [
    { key: "shop", ask: p("Which clinic or hospital?", "ఏ క్లినిక్ లేదా ఆసుపత్రి?"), choices: "shops", skip: (d) => typeof d.shop === "object" && d.shop !== null,
      take: (_s, d, picked) => (picked ? { draft: { ...d, shop: picked } } : { again: p("Please tap or say the name.", "పేరు చెప్పండి లేదా నొక్కండి.") }) },
    { key: "patient", ask: p("Patient's name and age?", "పేషెంట్ పేరు, వయసు?"),
      take: (said, d) => (said.trim().length >= 2 ? { draft: { ...d, patient: clip(said, 80) } } : { again: ANSWER_TOO_SHORT }) },
    { key: "meds", ask: p("Say each medicine with dose and days. Say “next” between medicines.", "ప్రతి మందు, మోతాదు, రోజులు చెప్పండి. మందుల మధ్య “తర్వాత” అనండి."),
      hint: p("Like: medicine name, strength, morning and night, after food, five days", "ఉదా: మందు పేరు, బలం, ఉదయం రాత్రి, భోజనం తర్వాత, ఐదు రోజులు"),
      take: (said, d) => {
        const lines = said.split(/\b(?:next|then|తర్వాత|తరువాత|अगला|फिर)\b|[\n;]/i).map((x) => clip(x, 160)).filter((x) => x.length >= 2);
        const meds = [...((d.meds as string[]) ?? []), ...lines].slice(0, 15);
        return lines.length ? { draft: { ...d, meds } } : { again: ANSWER_TOO_SHORT };
      } },
    { key: "more", ask: p("Any more medicines? Or say No.", "ఇంకా మందులు? లేదంటే “లేదు”."), optional: true,
      take: (said, d) => {
        if (saidNo(said)) return { draft: d };
        const lines = said.split(/\b(?:next|then|తర్వాత|తరువాత)\b|[\n;]/i).map((x) => clip(x, 160)).filter((x) => x.length >= 2);
        return { draft: { ...d, meds: [...((d.meds as string[]) ?? []), ...lines].slice(0, 15) } };
      } },
    { key: "advice", ask: p("Tests or advice? Or say No.", "పరీక్షలు లేదా సలహా? లేదంటే “లేదు”."), optional: true,
      take: (said, d) => ({ draft: { ...d, advice: saidNo(said) ? "" : clip(said, 300) } }) },
    { key: "review_on", ask: p("Review after how many days? Or say No.", "ఎన్ని రోజుల తర్వాత మళ్ళీ చూపించాలి? లేదంటే “లేదు”."), optional: true,
      take: (said, d) => { if (saidNo(said)) return { draft: { ...d, days: null } }; const n = amountIn(said); return n && n <= 365 ? { draft: { ...d, days: Math.round(n) } } : { again: p("Please say the number of days.", "రోజుల సంఖ్య చెప్పండి.") }; } },
  ],
  review: (d, l) => prescriptionLines(d, l),
  doIt: p("Share on WhatsApp", "వాట్సాప్‌లో పంపండి"),
  tick: p("I checked every medicine and dose.", "ప్రతి మందు, మోతాదు నేను సరిచూశాను."),
};

export function prescriptionLines(d: Draft, l: "en" | "te"): string[] {
  const te = l === "te";
  const days = typeof d.days === "number" ? d.days : null;
  return [
    ...((d.shop as Choice | undefined)?.label ? [(d.shop as Choice).label] : []),
    (te ? "పేషెంట్: " : "Patient: ") + text(d, "patient"),
    "Rx",
    ...((d.meds as string[]) ?? []).map((m, k) => `${k + 1}. ${m}`),
    ...(text(d, "advice") ? [(te ? "సలహా: " : "Advice: ") + text(d, "advice")] : []),
    ...(days ? [(te ? `${days} రోజుల తర్వాత మళ్ళీ చూపించండి` : `Review after ${days} days`)] : []),
  ];
}

/** The polite reminder text sent from the person's own WhatsApp. */
export function reminderMessage(name: string, amount: number, l: "en" | "te"): string {
  return l === "te"
    ? `నమస్తే ${name} గారు, మీ బాకీ ${rupees(amount)} ఉంది. వీలైనప్పుడు చెల్లించండి. ధన్యవాదాలు.`
    : `Namaste ${name}, a balance of ${rupees(amount)} is due. Please pay when convenient. Thank you.`;
}

function form(d: Draft): PatientForm {
  return (d.form as PatientForm | undefined) ?? blankPatient();
}

export const rupees = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

export const JOURNEYS: readonly Journey[] = [order, askShop, remind, register, prescription, nearby];

/** The journeys for the roles a person has (patient always; a business role only if they hold it). */
export function journeysFor(roles: readonly Role[]): Journey[] {
  return JOURNEYS.filter((j) => j.roles.some((r) => roles.includes(r)));
}

/** First step at or after `from` that still needs an answer. -1 → ready for the read-back. */
export function nextStep(j: Journey, d: Draft, from: number): number {
  for (let i = from; i < j.steps.length; i++) if (!j.steps[i]!.skip?.(d)) return i;
  return -1;
}

/** One spoken/typed/tapped answer applied to step `i`. */
export function answer(j: Journey, i: number, d: Draft, said: string, picked?: Choice): { draft: Draft; next: number } | { again: T } {
  const step = j.steps[i];
  if (!step) return { again: ANSWER_TOO_SHORT };
  if (step.optional && !picked && saidNo(said) && step.key === "age") return { draft: d, next: nextStep(j, d, i + 1) };
  if (/password|otp|passcode|పాస్‌వర్డ్|ఓటీపీ|पासवर्ड/i.test(said)) return { again: p("Passwords and codes are never taken by voice.", "పాస్‌వర్డ్, కోడ్‌లు వాయిస్‌లో తీసుకోము.") };
  const r = step.take(said, d, picked);
  if ("again" in r) return r;
  return { draft: r.draft, next: nextStep(j, r.draft, i + 1) };
}

export const deskUi = {
  title: p("Talk to Fingertip", "ఫింగర్‌టిప్‌తో మాట్లాడండి"),
  pick: p("What shall we do?", "ఏం చేద్దాం?"),
  speak: p("Speak", "చెప్పండి"), stop: p("Stop", "ఆపండి"), listening: p("Listening…", "వింటున్నాను…"),
  typeHere: p("Or type here", "లేదా ఇక్కడ టైప్ చేయండి"), next: p("Next", "తర్వాత"), skip: p("Skip", "వదిలేయండి"),
  back: p("Back", "వెనక్కి"), startOver: p("Start again", "మళ్ళీ మొదలు"), close: p("Close", "మూసివేయండి"),
  check: p("Please check. Is this right?", "దయచేసి చూడండి. ఇది సరైనదేనా?"),
  change: p("Change something", "ఏదైనా మార్చండి"),
  readAloud: p("Read aloud", "చదివి వినిపించు"), voiceOn: p("Voice questions on", "ప్రశ్నలు వినిపించాలి"),
  noMic: p("This phone's browser can't listen. Please type the answer.", "ఈ బ్రౌజర్ వినలేదు. జవాబు టైప్ చేయండి."),
  heard: p("Heard:", "విన్నది:"),
  done: p("Done", "అయిపోయింది"), failed: p("Couldn't finish. Please try again.", "పూర్తి కాలేదు. మళ్ళీ ప్రయత్నించండి."),
  noShops: p("You have no shop or hospital here yet.", "ఇక్కడ మీకు ఇంకా షాపు/ఆసుపత్రి లేదు."),
  privacy: p("Your voice is turned into words by the phone's browser (it may use Google's speech service). Fingertip keeps no recording. Nothing is done until you tap the button.",
    "మీ మాటను ఫోన్ బ్రౌజర్ అక్షరాలుగా మారుస్తుంది (గూగుల్ స్పీచ్ సేవ వాడవచ్చు). ఫింగర్‌టిప్ రికార్డింగ్ ఉంచదు. మీరు బటన్ నొక్కే వరకు ఏ పనీ జరగదు."),
  another: p("Another task", "ఇంకో పని"),
  onlineAsk: p("To understand your voice, this phone's browser sends it to Google's speech service (not kept by Fingertip). Use voice?",
    "మీ మాట అర్థం చేసుకోవడానికి ఈ ఫోన్ బ్రౌజర్ దాన్ని గూగుల్ స్పీచ్ సేవకు పంపుతుంది (ఫింగర్‌టిప్ ఉంచదు). వాయిస్ వాడాలా?"),
  onlineYes: p("Yes, use voice", "అవును, వాయిస్ వాడండి"), onlineNo: p("No, I'll type", "వద్దు, టైప్ చేస్తాను"),
  noVoice: p("This phone has no speaking voice for this language, so questions are shown as text. To hear Telugu: phone Settings → Text-to-speech → Google → install Telugu.",
    "ఈ ఫోన్‌లో ఈ భాషకు మాట్లాడే వాయిస్ లేదు, అందుకే ప్రశ్నలు అక్షరాలుగా చూపిస్తాము. తెలుగు వినాలంటే: ఫోన్ సెట్టింగ్స్ → టెక్స్ట్-టు-స్పీచ్ → గూగుల్ → తెలుగు ఇన్‌స్టాల్ చేయండి."),
  languageLabel: p("Voice language", "వాయిస్ భాష"),
};
