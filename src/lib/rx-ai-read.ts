import { detectScript, type CandidateLine, type RxField } from "./rx-reading";

// Prescription photo -> suggested lines with Google's AI (owner, 8 Dec 2026: "build prescription reading";
// rule: "AI basing on writing, typing or audio will fill anything. Then confirming comes.").
// Pure rules only. The model's answer is never trusted as it comes: a field that is empty, marked "?" or too long
// becomes null and is listed as unreadable, and every line is saved as an UNVERIFIED suggestion (source "ocr";
// the database forces that too). A person confirms each line against the paper before it counts.

type T = { en: string; te: string };

/** Photo pages sent in one reading; more pages are left for the person to type. */
export const RX_AI_MAX_PAGES = 4;
export const RX_AI_MAX_LINES = 60;
const RAW_MAX = 300;
// Same lengths as the prescription_lines table checks.
const LIMIT: Record<RxField, number> = { medicine_name: 120, strength: 40, formulation: 40, dosage: 60, frequency: 60, duration: 60 };
const FIELDS = Object.keys(LIMIT) as RxField[];

export function rxAiPrompt(): string {
  return [
    "This is a photo of a doctor's prescription. A pharmacist will check every line you return against the paper.",
    "Copy only what is written. Return ONLY one JSON object, no other text:",
    '{"lines":[{"raw":"","medicine_name":"","strength":"","formulation":"","dosage":"","frequency":"","duration":""}]}',
    "One object per medicine line, top to bottom, at most 60.",
    "raw = the medicine line as written. formulation = tablet, capsule, syrup, injection and so on, as written.",
    "dosage = how much each time. frequency = how often (for example 1-0-1 or BD), as written. duration = for how long.",
    "Rules:",
    '- NEVER guess or complete a medicine name, a number, a strength or a dose. If any part of a field is unclear, write "?" for that whole field.',
    "- Do not expand short forms, do not correct spelling, do not translate.",
    "- Do not add medicines, advice, a diagnosis or anything that is not written on the paper.",
    "- Leave out the patient's name, age, address and phone, and the doctor's details.",
    '- If this is not a prescription or nothing can be read, return {"lines":[]}.',
  ].join("\n");
}

function clean(v: unknown): string {
  return typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "";
}

/** One field from the model: empty, any "?" or over the length limit = not readable (never cut down). */
function field(v: unknown, max: number): string | null {
  const s = clean(v);
  if (!s || s.includes("?") || s.length > max) return null;
  return s;
}

/** Model answer -> suggestions. Nothing is invented here; unclear fields stay empty and are listed. */
export function toRxLines(raw: Record<string, unknown>): CandidateLine[] {
  const list = Array.isArray(raw["lines"]) ? (raw["lines"] as unknown[]) : [];
  const out: CandidateLine[] = [];
  for (const item of list) {
    if (out.length >= RX_AI_MAX_LINES) break;
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const o = item as Record<string, unknown>;
    const vals = {} as Record<RxField, string | null>;
    for (const f of FIELDS) vals[f] = field(o[f], LIMIT[f]);
    // Same rule as typed lines: a name needs at least 3 letters, otherwise it is left unreadable.
    if (vals.medicine_name && (vals.medicine_name.match(/\p{L}/gu) ?? []).length < 3) vals.medicine_name = null;
    const rawText = clean(o["raw"]).slice(0, RAW_MAX) || FIELDS.map((f) => vals[f]).filter(Boolean).join(" ").slice(0, RAW_MAX);
    if (!rawText) continue;
    out.push({
      raw_text: rawText,
      ...vals,
      field_confidence: {}, // the model gives no real measure, so none is recorded
      evidence: { unreadable: FIELDS.filter((f) => vals[f] == null), script: detectScript(rawText), reader: "google_ai" },
      source: "ocr",
    });
  }
  return out;
}

export type RxAiAnswer = { ok?: boolean; lines?: CandidateLine[]; pages_read?: number; pages_left?: number; error?: string };

export const rxAiUi = {
  consent: {
    en: "The patient agrees that this prescription photo is sent to Google's AI to read it.",
    te: "ఈ ప్రిస్క్రిప్షన్ ఫోటోను చదవడానికి Google AI కి పంపడానికి రోగి అంగీకరించారు.",
  },
  read: { en: "Read with AI (Google)", te: "AI తో చదివించండి (Google)" },
  reading: { en: "Reading… this can take a minute.", te: "చదువుతోంది… ఒక నిమిషం పట్టవచ్చు." },
  needConsent: { en: "Tick the patient's agreement first.", te: "ముందు రోగి అంగీకారం టిక్ చేయండి." },
  done: {
    en: "AI filled the lines below. Check every line against the paper and confirm it; AI can be wrong.",
    te: "AI కింది వరుసలను నింపింది. ప్రతి వరుసను కాగితంతో సరిచూసి నిర్ధారించండి; AI తప్పు కావచ్చు.",
  },
  nothing: {
    en: "AI could not read any medicine line. Take a clearer photo or type the lines.",
    te: "AI ఏ మందు వరుసనూ చదవలేకపోయింది. స్పష్టమైన ఫోటో తీయండి లేదా వరుసలను టైప్ చేయండి.",
  },
  pagesLeft: {
    en: "Only the first photo pages were read. Type the lines from the other pages.",
    te: "మొదటి ఫోటో పేజీలు మాత్రమే చదవబడ్డాయి. మిగతా పేజీల వరుసలను టైప్ చేయండి.",
  },
  photosOnly: {
    en: "AI reads photos only (not PDF), up to 4 MB each. Type the lines for this one.",
    te: "AI ఫోటోలను మాత్రమే చదువుతుంది (PDF కాదు), ఒక్కొక్కటి 4 MB వరకు. దీనికి వరుసలను టైప్ చేయండి.",
  },
  notSetUp: { en: "AI reading is not set up yet. Type the lines below.", te: "AI చదవడం ఇంకా సిద్ధం కాలేదు. కింద వరుసలను టైప్ చేయండి." },
  quota: {
    en: "The free AI limit is used up for now. Try again later or type the lines.",
    te: "ఉచిత AI పరిమితి ప్రస్తుతానికి అయిపోయింది. తర్వాత ప్రయత్నించండి లేదా వరుసలను టైప్ చేయండి.",
  },
  full: { en: "This prescription already has 60 lines.", te: "ఈ ప్రిస్క్రిప్షన్‌లో ఇప్పటికే 60 వరుసలు ఉన్నాయి." },
  failed: { en: "AI could not read it this time. Try again or type the lines.", te: "ఈసారి AI చదవలేకపోయింది. మళ్ళీ ప్రయత్నించండి లేదా వరుసలను టైప్ చేయండి." },
} satisfies Record<string, T>;

/** Which message to show for a failed reading. */
export function rxAiProblem(error: string | undefined): T {
  if (error === "not_configured") return rxAiUi.notSetUp;
  if (error === "quota") return rxAiUi.quota;
  if (error === "bad_input") return rxAiUi.photosOnly;
  return rxAiUi.failed;
}
