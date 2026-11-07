// Reader comparison test (owner request 7 Nov 2026: "which among all provides better results?").
// The same products are read by Gemma and Claude (and, if the chemist pastes it, Meta AI). Each reader's answer is
// kept unchanged in details.readings. To stay fair, a field is pre-filled only where every reader that answered
// agrees; anything they disagree on stays empty for the chemist to type from the photo. When the product is
// confirmed, each reading is scored against the confirmed values. Pure logic; tested in reader-compare.test.ts.
import type { ReadFields } from "./chemist-capture";

const p = (en: string, te: string) => ({ en, te });

/** Readers that read every compare product by themselves (cloud ones on the server, phone_ocr on this phone). */
export type AutoReader = "claude" | "gemma" | "openai" | "gvision" | "phone_ocr";
export type CompareReader = AutoReader | "meta_ai";
export const AUTO_READERS: AutoReader[] = ["claude", "gemma", "openai", "gvision", "phone_ocr"];
export const COMPARE_READERS: CompareReader[] = [...AUTO_READERS, "meta_ai"];
/** skipped = that reader is not set up (no key): left out of the scores instead of counted as wrong. */
export type Reading = ({ fields: ReadFields } | { failed: string } | { skipped: string }) & { ms?: number };
export type Readings = Partial<Record<CompareReader, Reading>>;

/** The fields scored: name (with strength), batch, expiry month, MRP. Quantity is never on a label. */
export const SCORED = ["name", "batch", "expiry", "mrp"] as const;
export type Scored = (typeof SCORED)[number];

const str = (v: unknown) => (v == null ? "" : String(v)).trim();
const squash = (v: string) => v.toLowerCase().replace(/[^a-z0-9.]/g, "");

/** Name as the card shows it: the name plus its strength, unless the name already carries that number. */
export function fullName(f: ReadFields): string {
  const base = str(f.product_name), strength = str(f.strength);
  const digits = strength.match(/\d+(?:\.\d+)?/)?.[0] ?? "";
  const already = !digits || new RegExp(`(^|[^0-9.])${digits.replace(".", "\\.")}([^0-9]|$)`).test(base);
  return (already ? base : `${base} ${strength}`).replace(/\s+/g, " ").trim();
}

/** Each scored field in a comparable form ("" = not given). */
export function normal(f: ReadFields): Record<Scored, string> {
  const mrp = Number(str(f.mrp).replace(/[^0-9.]/g, ""));
  const exp = /^(\d{4})-(\d{2})/.exec(str(f.expiry_date));
  return {
    name: squash(fullName(f)).replace(/(\d)mg/g, "$1").replace(/mg$/, ""),
    batch: str(f.batch).toUpperCase().replace(/\s+/g, ""),
    expiry: exp ? `${exp[1]}-${exp[2]}` : "",
    mrp: str(f.mrp) && Number.isFinite(mrp) && mrp > 0 ? mrp.toFixed(2) : "",
  };
}

const ok = (r: Reading | undefined): r is { fields: ReadFields } => !!r && "fields" in r;

/** Readers still to run on a compare product, in order. */
export function missingReaders(readings: Readings | undefined): AutoReader[] {
  return AUTO_READERS.filter((r) => !readings?.[r]);
}

/**
 * What to pre-fill once the cloud readers have answered: only fields where at least two readers answered and all
 * the answers agree (after normalising). Returns raw values from the first agreeing reader, ready for applyReading.
 */
export function agreedFields(readings: Readings): ReadFields {
  const answered = AUTO_READERS.map((r) => readings[r]).filter(ok);
  if (answered.length < 2) return {};
  const ns = answered.map((a) => normal(a.fields));
  const same = (k: Scored) => !!ns[0]![k] && ns.every((n) => n[k] === ns[0]![k]);
  const first = answered[0]!.fields;
  const out: ReadFields = {};
  if (same("name")) { out.product_name = str(first.product_name); if (str(first.strength)) out.strength = str(first.strength); }
  if (same("batch")) out.batch = str(first.batch);
  if (same("expiry")) out.expiry_date = str(first.expiry_date);
  if (same("mrp")) out.mrp = str(first.mrp);
  return out;
}

export type Score = { products: number; failed: number; right: number; total: number; skipped: number; ms: number; timed: number };
const empty = (): Score => ({ products: 0, failed: 0, right: 0, total: 0, skipped: 0, ms: 0, timed: 0 });

/**
 * Scores confirmed compare products. Truth is what the chemist confirmed; a field the chemist left empty is not
 * scored. A reader that failed, or left a field empty that the chemist filled, gets that field wrong.
 */
export function scoreReaders(products: { details: Record<string, unknown> }[]): Record<CompareReader, Score> {
  const out = Object.fromEntries(COMPARE_READERS.map((r) => [r, empty()])) as Record<CompareReader, Score>;
  for (const pr of products) {
    const readings = pr.details["readings"] as Readings | undefined;
    if (!readings) continue;
    const truth = normal({
      product_name: str(pr.details["product_name"]), batch: str(pr.details["batch"]),
      expiry_date: str(pr.details["expiry_date"]), mrp: str(pr.details["mrp"]),
    });
    // The confirmed name already includes strength, so compare names without re-adding it.
    const fields = SCORED.filter((k) => truth[k]);
    for (const r of COMPARE_READERS) {
      const reading = readings[r];
      if (!reading) continue;
      if ("skipped" in reading) { out[r].skipped++; continue; }
      const s = out[r];
      s.products++;
      s.total += fields.length;
      if (typeof reading.ms === "number" && reading.ms >= 0) { s.ms += reading.ms; s.timed++; }
      if (!ok(reading)) { s.failed++; continue; }
      const got = normal(reading.fields);
      for (const k of fields) if (got[k] === truth[k]) s.right++;
    }
  }
  return out;
}

export const percent = (s: Score) => (s.total ? Math.round((100 * s.right) / s.total) : 0);
/** Average seconds one product took to read (null when not timed, e.g. Meta AI by hand). */
export const secondsEach = (s: Score) => (s.timed ? Math.round(s.ms / s.timed / 100) / 10 : null);
/** Products per minute when reading back to back, allowing for how many it reads at once and its pause. */
export function perMinute(s: Score, lanes: number, pauseMs: number): number | null {
  const each = secondsEach(s);
  if (each === null) return null;
  return Math.round((60 / (each + pauseMs / 1000)) * lanes);
}

export const compareUi = {
  choice: p(
    "Compare readers (test about 20 products): each label goes to Anthropic (Claude), Google (Gemma and Cloud Vision) and OpenAI, and is also read on this phone; you can paste Meta AI's answer on Check & confirm. Uses the shop's paid share 3 times per product.",
    "రీడర్లను పోల్చండి (సుమారు 20 ఉత్పత్తుల పరీక్ష): ప్రతి లేబుల్ Anthropic (Claude), Google (Gemma, Cloud Vision), OpenAIకి వెళ్తుంది, ఈ ఫోన్‌లో కూడా చదవబడుతుంది; తనిఖీ పేజీలో Meta AI జవాబు పేస్ట్ చేయవచ్చు. ఒక్కో ఉత్పత్తికి షాప్ చెల్లింపు వాటా 3 సార్లు వాడుతుంది.",
  ),
  fairNote: p(
    "Comparison product: only details all readers agreed on are filled. Type the rest from the photo; every reader is scored against what you confirm.",
    "పోలిక ఉత్పత్తి: అన్ని రీడర్లు అంగీకరించిన వివరాలు మాత్రమే నిండాయి. మిగతావి ఫోటో చూసి టైప్ చేయండి; మీరు నిర్ధారించిన దానితో ప్రతి రీడర్‌కు మార్కులు.",
  ),
  said: p("answers", "జవాబులు"),
  failedRead: p("could not read", "చదవలేకపోయింది"),
  resultsTitle: p("Reader comparison", "రీడర్ పోలిక"),
  resultsHint: p(
    "Fields right out of fields checked (name with strength, batch, expiry month, MRP), on products you confirmed. Grows as you confirm more.",
    "మీరు నిర్ధారించిన ఉత్పత్తులపై, తనిఖీ చేసిన వివరాల్లో సరైనవి (పేరు-శక్తి, బ్యాచ్, గడువు నెల, ఎంఆర్‌పి). మీరు ఇంకా నిర్ధారించిన కొద్దీ పెరుగుతుంది.",
  ),
  products: p("products", "ఉత్పత్తులు"),
  fieldsRight: p("fields right", "సరైన వివరాలు"),
  failures: p("not read", "చదవలేదు"),
  none: p("No compared products confirmed yet.", "పోల్చిన ఉత్పత్తులు ఇంకా నిర్ధారించలేదు."),
  names: {
    claude: p("Claude Haiku", "Claude Haiku"), gemma: p("Gemma", "Gemma"), openai: p("OpenAI", "OpenAI"),
    gvision: p("Google Vision OCR", "Google Vision OCR"), phone_ocr: p("Phone OCR (free)", "ఫోన్ OCR (ఉచితం)"), meta_ai: p("Meta AI app", "Meta AI యాప్"),
  } as Record<CompareReader, { en: string; te: string }>,
  notSetUp: p("not set up", "సిద్ధం కాలేదు"),
  secEach: p("s per product", "సె. ఒక్కో ఉత్పత్తికి"),
  perMin: p("per minute", "నిమిషానికి"),
  byHand: p("by hand", "చేతితో"),
};
