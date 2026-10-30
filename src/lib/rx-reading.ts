// Prescription reading: pure logic (parsing, OCR adapter contract, image quality, catalogue matching).
// Safety rules: nothing here guesses a medicine or dose. Unclear values become null and are shown as UNREADABLE.
// Every OCR value is a suggestion with confidence; only a person can confirm a line.

export type RxField = "medicine_name" | "strength" | "formulation" | "dosage" | "frequency" | "duration";
export const RX_FIELDS: RxField[] = ["medicine_name", "strength", "formulation", "dosage", "frequency", "duration"];

export type CandidateLine = {
  raw_text: string;
  medicine_name: string | null;
  strength: string | null;
  formulation: string | null;
  dosage: string | null;
  frequency: string | null;
  duration: string | null;
  field_confidence: Partial<Record<RxField, number>>;
  evidence: { page?: number; box?: [number, number, number, number] | undefined; unreadable?: RxField[]; script?: Script };
  source: "manual" | "ocr";
};

// ---------- OCR adapter (disabled until the owner approves a provider, cost and data terms) ----------
export type OcrWord = { text: string; confidence: number; box?: [number, number, number, number] };
export type OcrLine = { text: string; confidence: number; page: number; box?: [number, number, number, number]; words?: OcrWord[] };
export type OcrResult = { provider: string; lines: OcrLine[] };
export interface OcrAdapter {
  id: string;
  enabled: boolean;
  /** Why it is off, shown to users. */
  reason: string;
  read(pages: Blob[]): Promise<OcrResult>;
}

export const OCR_CONFIG = {
  enabled: false,
  provider: "none",
  /** Below this, a field is treated as unreadable and left empty. */
  minFieldConfidence: 0.85,
  approvalNeeded: "Needs owner approval of OCR provider, cost and patient-data terms before any prescription leaves this app.",
} as const;

export const disabledOcr: OcrAdapter = {
  id: "none",
  enabled: false,
  reason: OCR_CONFIG.approvalNeeded,
  async read() {
    throw new Error("ocr_disabled");
  },
};

export function getOcrAdapter(): OcrAdapter {
  return disabledOcr; // no paid or third-party reader is wired until approved
}

// ---------- parsing ----------
export type Script = "latin" | "telugu" | "mixed" | "none";
export function detectScript(s: string): Script {
  const te = /[\u0C00-\u0C7F]/.test(s);
  const la = /[A-Za-z]/.test(s);
  return te && la ? "mixed" : te ? "telugu" : la ? "latin" : "none";
}

const FORM_RE = /\b(tab(?:let)?s?|cap(?:sule)?s?|syr(?:up)?|syp|inj(?:ection)?|susp(?:ension)?|drops?|cream|oint(?:ment)?|gel|inhaler|sachet)\b\.?/i;
const STRENGTH_RE = /\b\d+(?:\.\d+)?\s?(?:mg|mcg|µg|g|ml|iu|%)(?:\s?\/\s?\d+(?:\.\d+)?\s?(?:mg|ml|g))?\b/i;
const FREQ_RE = /\b(\d\s?-\s?\d\s?-\s?\d(?:\s?-\s?\d)?|od|bd|bid|tds|tid|qid|hs|sos|stat|once daily|twice daily|thrice daily)\b/i;
const DUR_RE = /(?:x\s?|for\s)?\b(\d{1,3})\s?(days?|d|weeks?|wks?|w|months?|m)\b/i;
const DOSE_RE = /(?:\b|^)(\d+(?:\.\d+)?|½|1\/2)\s?(tab(?:let)?s?|caps?|ml|puffs?|drops?)\b/i;
// Timing instructions are kept in raw_text for the reviewer but must never become part of the medicine name.
const INSTR_RE = /\b(before|after|with)\s+(food|meals?|breakfast|lunch|dinner)\b|\b(empty stomach|at night|at bedtime|in the morning)\b/gi;

/** Parse one typed/OCR'd line. Only patterns that clearly match are extracted; nothing is guessed. */
export function parseLine(raw: string): Omit<CandidateLine, "source" | "field_confidence" | "evidence"> {
  let rest = raw.replace(/^\s*(?:\d+[.)]|rx[:.]?|℞)\s*/i, "").trim();
  const take = (re: RegExp) => {
    const m = rest.match(re);
    if (!m) return null;
    rest = (rest.slice(0, m.index) + " " + rest.slice((m.index ?? 0) + m[0].length)).replace(/\s+/g, " ").trim();
    return m[0].trim();
  };
  // Order matters: "1 tab" (dose) must be taken before "tab" (form), and "650mg" before durations like "5 d".
  const dosage = take(DOSE_RE);
  const strength = take(STRENGTH_RE);
  const formulation = take(FORM_RE);
  const frequency = take(FREQ_RE);
  const duration = take(DUR_RE);
  rest = rest.replace(INSTR_RE, " ").replace(/\s+/g, " ").trim();
  const name = rest.replace(/[^\p{L}\p{N}\s+\-]/gu, " ").replace(/\s+/g, " ").trim();
  // A name must contain at least 3 letters; otherwise it is left unreadable rather than guessed.
  const medicine_name = (name.match(/\p{L}/gu)?.length ?? 0) >= 3 ? name.slice(0, 120) : null;
  return { raw_text: raw.trim().slice(0, 300), medicine_name, strength, formulation, dosage, frequency, duration };
}

/** Manual transcription: one medicine per line. */
export function parseTranscription(text: string): CandidateLine[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0)
    .slice(0, 60)
    .map((l) => ({ ...parseLine(l), source: "manual" as const, field_confidence: {}, evidence: { script: detectScript(l) } }));
}

/**
 * Turn OCR output into suggestions. A field whose words fall below the threshold is emptied and listed
 * as unreadable. A whole line below threshold keeps only its raw text.
 */
export function ocrToCandidates(res: OcrResult, min = OCR_CONFIG.minFieldConfidence): CandidateLine[] {
  return res.lines.slice(0, 60).map((ln) => {
    const p = parseLine(ln.text);
    const conf: Partial<Record<RxField, number>> = {};
    const unreadable: RxField[] = [];
    const out = { ...p } as CandidateLine;
    for (const f of RX_FIELDS) {
      const v = p[f];
      if (v == null) { unreadable.push(f); continue; }
      // A word belongs to a field only if it is exactly one of the field's tokens (ignoring case and
      // punctuation). Loose substring matching let "5" in "5 days" borrow the confidence of "650mg".
      const tok = (x: string) => x.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
      const parts = new Set(v.split(/\s+/).map(tok).filter(Boolean));
      const ws = (ln.words ?? []).filter((w) => parts.has(tok(w.text)));
      const c = ws.length ? Math.min(...ws.map((w) => w.confidence)) : ln.confidence;
      conf[f] = Math.round(c * 100) / 100;
      if (c < min || ln.confidence < min) { (out as Record<RxField, string | null>)[f] = null; unreadable.push(f); }
    }
    return { ...out, source: "ocr", field_confidence: conf, evidence: { page: ln.page, box: ln.box, unreadable, script: detectScript(ln.text) } };
  });
}

/** A prescription can be marked reviewed only when every line is confirmed or marked unreadable. */
export function canMarkReviewed(lines: { verify_status: string }[]): boolean {
  return lines.length > 0 && lines.every((l) => l.verify_status === "confirmed" || l.verify_status === "unreadable");
}
export function canConfirmLine(l: { medicine_name: string | null }): boolean {
  return !!l.medicine_name && l.medicine_name.trim().length >= 2;
}

// ---------- image quality guidance (deterministic, runs on the phone) ----------
export type Quality = { brightness: number; sharpness: number; issues: ("dark" | "bright" | "blurry" | "sideways" | "small")[] };
/** gray: 0..255 per pixel, row-major. */
export function assessQuality(g0: ArrayLike<number>, w: number, h: number): Quality {
  const gray = Array.from(g0) as number[] & { [k: number]: number };
  let sum = 0;
  for (let i = 0; i < gray.length; i++) sum += gray[i]!;
  const brightness = sum / Math.max(1, gray.length);
  // variance of Laplacian = sharpness
  let n = 0, m = 0, m2 = 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    const v = 4 * gray[i]! - gray[i - 1]! - gray[i + 1]! - gray[i - w]! - gray[i + w]!;
    n++; const d = v - m; m += d / n; m2 += d * (v - m);
  }
  const sharpness = n > 1 ? m2 / (n - 1) : 0;
  const issues: Quality["issues"] = [];
  if (brightness < 60) issues.push("dark");
  if (brightness > 235) issues.push("bright");
  if (sharpness < 100) issues.push("blurry");
  if (w > h * 1.15) issues.push("sideways");
  if (Math.min(w, h) < 300) issues.push("small");
  return { brightness: Math.round(brightness), sharpness: Math.round(sharpness), issues };
}

// ---------- files ----------
export const RX_MIME = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
export function rxFileOk(f: { type: string; size: number }) {
  return RX_MIME.includes(f.type) && f.size > 0 && f.size <= 10 * 1024 * 1024;
}
export function rxPath(scope: { businessId: string | null; userId: string }, rxId: string, page: number, mime: string) {
  const ext = mime === "application/pdf" ? "pdf" : (mime.split("/")[1] ?? "bin").replace("jpeg", "jpg");
  return `${scope.businessId ? `b/${scope.businessId}` : `u/${scope.userId}`}/${rxId}/${page}.${ext}`;
}
/** One fingerprint for the whole upload (order-sensitive), used to block duplicate uploads. */
export async function combinedSha256(buffers: ArrayBuffer[]): Promise<string> {
  const hashes = await Promise.all(buffers.map((b) => crypto.subtle.digest("SHA-256", b)));
  const joined = new Uint8Array(hashes.length * 32);
  hashes.forEach((h, i) => joined.set(new Uint8Array(h), i * 32));
  const all = await crypto.subtle.digest("SHA-256", joined);
  return [...new Uint8Array(all)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// ---------- catalogue matching (verified products only; never auto-selected) ----------
export const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
export function matchScore(query: string, product: string): number {
  const a = norm(query), b = norm(product);
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (b.startsWith(a) || a.startsWith(b)) return 0.8;
  const grams = (s: string) => new Set(Array.from({ length: Math.max(0, s.length - 1) }, (_, i) => s.slice(i, i + 2)));
  const ga = grams(a), gb = grams(b);
  let inter = 0; ga.forEach((g) => gb.has(g) && inter++);
  return Math.round(((2 * inter) / (ga.size + gb.size || 1)) * 100) / 100;
}
export function catalogCandidates<T extends { product_name: string; catalog_status: string }>(q: string, products: T[], limit = 5) {
  return products
    .filter((p) => p.catalog_status === "verified")
    .map((p) => ({ product: p, score: matchScore(q, p.product_name) }))
    .filter((c) => c.score >= 0.5)
    .sort((x, y) => y.score - x.score)
    .slice(0, limit);
}

type T = { en: string; te: string };
export const rxUi = {
  title: { en: "Prescription reading", te: "ప్రిస్క్రిప్షన్ చదవడం" },
  safety: { en: "Everything here is UNVERIFIED until a pharmacist or you confirm each line. This does not dispense, prescribe or order medicine.", te: "ప్రతి వరుసను ఫార్మసిస్ట్ లేదా మీరు నిర్ధారించే వరకు ఇక్కడ ఉన్నదంతా ధృవీకరించబడలేదు. ఇది మందు ఇవ్వదు, సూచించదు, ఆర్డర్ చేయదు." },
  scope: { en: "Save in", te: "ఎక్కడ సేవ్ చేయాలి" },
  mine: { en: "My private space (only me)", te: "నా ప్రైవేట్ స్థలం (నాకు మాత్రమే)" },
  shop: { en: "Shop", te: "షాప్" },
  name: { en: "Title (e.g. patient first name + date)", te: "శీర్షిక (ఉదా. రోగి పేరు + తేదీ)" },
  pages: { en: "Photos or PDF (up to 10 pages)", te: "ఫోటోలు లేదా PDF (10 పేజీల వరకు)" },
  camera: { en: "Take photo", te: "ఫోటో తీయండి" },
  tips: { en: "Tips: flat paper, good light, no shadow, whole page in frame, hold steady.", te: "సూచనలు: కాగితం చదునుగా, మంచి వెలుతురు, నీడ లేకుండా, మొత్తం పేజీ ఫ్రేమ్‌లో, కదలకుండా." },
  consent: { en: "I have the patient's consent to store this prescription privately here.", te: "ఈ ప్రిస్క్రిప్షన్‌ను ఇక్కడ ప్రైవేట్‌గా ఉంచడానికి రోగి అనుమతి ఉంది." },
  upload: { en: "Upload", te: "అప్‌లోడ్" },
  duplicate: { en: "This exact prescription was already uploaded here.", te: "ఇదే ప్రిస్క్రిప్షన్ ఇక్కడ ఇప్పటికే అప్‌లోడ్ అయింది." },
  needConsent: { en: "Please tick consent first.", te: "ముందు అనుమతి టిక్ చేయండి." },
  badFile: { en: "Use JPG, PNG, WEBP or PDF under 10 MB, max 10 files.", te: "10 MB లోపు JPG, PNG, WEBP లేదా PDF, గరిష్ఠం 10 ఫైళ్ళు." },
  failed: { en: "Could not save. Try again.", te: "సేవ్ కాలేదు. మళ్ళీ ప్రయత్నించండి." },
  list: { en: "Saved prescriptions", te: "సేవ్ చేసిన ప్రిస్క్రిప్షన్లు" },
  empty: { en: "None yet.", te: "ఇంకా ఏమీ లేవు." },
  open: { en: "Open", te: "తెరవండి" },
  back: { en: "Back to list", te: "జాబితాకు తిరిగి" },
  needsReview: { en: "Needs review", te: "సమీక్ష అవసరం" },
  reviewed: { en: "Reviewed", te: "సమీక్షించబడింది" },
  ocr: { en: "Read automatically (OCR)", te: "ఆటోమేటిక్‌గా చదవండి (OCR)" },
  ocrOff: { en: "Automatic reading is OFF. It needs owner approval of provider, cost and patient-data terms. Type the lines below instead.", te: "ఆటోమేటిక్ చదవడం ఆఫ్‌లో ఉంది. ప్రొవైడర్, ఖర్చు, రోగి డేటా నిబంధనలకు యజమాని అనుమతి కావాలి. కింద వరుసలను టైప్ చేయండి." },
  transcribe: { en: "Type what you read — one medicine per line", te: "మీరు చదివినది టైప్ చేయండి — ఒక్కో వరుసకు ఒక మందు" },
  addLines: { en: "Add lines", te: "వరుసలు చేర్చండి" },
  lines: { en: "Lines", te: "వరుసలు" },
  raw: { en: "Raw text", te: "అసలు వచనం" },
  medicine_name: { en: "Medicine", te: "మందు" },
  strength: { en: "Strength", te: "బలం" },
  formulation: { en: "Form", te: "రూపం" },
  dosage: { en: "Dose", te: "మోతాదు" },
  frequency: { en: "Frequency", te: "ఎన్నిసార్లు" },
  duration: { en: "Duration", te: "ఎన్ని రోజులు" },
  unreadable: { en: "UNREADABLE", te: "చదవలేనిది" },
  unverified: { en: "Unverified", te: "ధృవీకరించలేదు" },
  confirmed: { en: "Confirmed", te: "నిర్ధారించబడింది" },
  save: { en: "Save", te: "సేవ్" },
  confirm: { en: "Confirm line", te: "వరుస నిర్ధారించండి" },
  markUnreadable: { en: "Mark unreadable", te: "చదవలేనిదిగా గుర్తించండి" },
  undo: { en: "Back to unverified", te: "మళ్ళీ ధృవీకరించనిదిగా" },
  remove: { en: "Remove", te: "తొలగించండి" },
  match: { en: "Verified catalogue match (pick only if sure)", te: "ధృవీకరించిన కేటలాగ్ సరిపోలిక (ఖచ్చితమైతేనే ఎంచుకోండి)" },
  noMatch: { en: "No verified catalogue product matches. Catalogue is still empty.", te: "ధృవీకరించిన కేటలాగ్‌లో సరిపోలేది లేదు. కేటలాగ్ ఇంకా ఖాళీ." },
  none: { en: "— none —", te: "— ఏదీ కాదు —" },
  markReviewed: { en: "Mark prescription reviewed", te: "ప్రిస్క్రిప్షన్ సమీక్షించినట్లు గుర్తించండి" },
  reviewHint: { en: "Every line must be confirmed or marked unreadable first.", te: "ముందు ప్రతి వరుస నిర్ధారించాలి లేదా చదవలేనిదిగా గుర్తించాలి." },
  reopen: { en: "Reopen review", te: "సమీక్ష మళ్ళీ తెరవండి" },
  prescriber: { en: "Doctor (only if legible)", te: "డాక్టర్ (స్పష్టంగా ఉంటేనే)" },
  rxDate: { en: "Date (only if legible)", te: "తేదీ (స్పష్టంగా ఉంటేనే)" },
  del: { en: "Delete prescription", te: "ప్రిస్క్రిప్షన్ తొలగించండి" },
  delConfirm: { en: "Delete this prescription and its photos permanently?", te: "ఈ ప్రిస్క్రిప్షన్ మరియు ఫోటోలను శాశ్వతంగా తొలగించాలా?" },
  shopNoDelete: { en: "Shop prescriptions are kept for the audit trail and cannot be deleted.", te: "షాప్ ప్రిస్క్రిప్షన్లు ఆడిట్ కోసం ఉంచబడతాయి, తొలగించలేరు." },
  q_dark: { en: "Too dark", te: "చాలా చీకటి" },
  q_bright: { en: "Too bright / glare", te: "చాలా వెలుతురు / మెరుపు" },
  q_blurry: { en: "Blurry — hold steady", te: "అస్పష్టం — కదలకుండా పట్టుకోండి" },
  q_sideways: { en: "Looks sideways — rotate", te: "పక్కకు ఉంది — తిప్పండి" },
  q_small: { en: "Too small — move closer", te: "చాలా చిన్నది — దగ్గరగా తీయండి" },
  q_ok: { en: "Photo looks clear", te: "ఫోటో స్పష్టంగా ఉంది" },
  page: { en: "Page", te: "పేజీ" },
  openPdf: { en: "Open PDF", te: "PDF తెరవండి" },
} satisfies Record<string, T>;
