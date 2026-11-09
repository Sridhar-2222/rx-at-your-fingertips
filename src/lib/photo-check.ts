// "Check & confirm" table for product photo drafts (owner request 7 Nov 2026).
// After a batch upload the labels are read with the app's existing cloud reader (/api/gemma-read, Google Gemma,
// free tier) one product at a time, and each row fills in as its answer arrives. Reading needs the person's
// explicit choice, recorded on each draft as details.ai = { status: "queued", consent_at }. Only empty fields
// are filled; nothing reaches stock until a person taps Confirm (confirm_chemist_capture), and the Photo Desk
// review still follows. Pure logic here; the page is routes/_authenticated/photo-check.tsx.
import type { CapturePhoto } from "./chemist-capture";
import type { GemmaErrorCode } from "./gemma-core";
import { missingReaders, type AutoReader, type Readings } from "./reader-compare";

const p = (en: string, te: string) => ({ en, te });

export type AiStatus = "queued" | "reading" | "done" | "failed" | "none";
/** Which cloud reader the person chose: OpenAI (paid, the owner's default from 7 Nov 2026), Claude Haiku 5.5 (Anthropic, paid) or free Gemma (Google). */
export type Reader = "gemma" | "claude" | "openai";
export type AiMark = { status: "queued" | "done" | "failed"; consent_at?: string; at?: string; error?: string; attempts?: number; reader?: Reader; via?: "meta_ai" | "gemma" | "phone_ocr"; compare?: boolean; pilot?: boolean };

/** Drafts marked before the choice existed were all Gemma. */
export const readerOf = (mark: AiMark | undefined): Reader => (mark?.reader === "claude" || mark?.reader === "openai" ? mark.reader : "gemma");
/** The reader for the next read of a draft: a compare product goes to each cloud reader in turn. */
export function nextReader(details: Record<string, unknown>): AutoReader {
  const mark = details["ai"] as AiMark | undefined;
  if (mark?.compare) return missingReaders(details["readings"] as Readings | undefined)[0] ?? readerOf(mark);
  return readerOf(mark);
}
export const READER_ROUTE = { gemma: "/api/gemma-read", claude: "/api/claude-read", openai: "/api/openai-read", gvision: "/api/vision-read" } as const;
/** Gemma's free tier allows few reads a minute: one at a time with a pause. Paid readers read 3 at once; the
 *  phone's own OCR one at a time (it is heavy for a budget phone). */
export const READ_LANES: Record<AutoReader, number> = { gemma: 1, claude: 3, openai: 3, gvision: 3, phone_ocr: 1 };
export const READ_PAUSE_MS: Record<AutoReader, number> = { gemma: 4_000, claude: 300, openai: 300, gvision: 300, phone_ocr: 300 };

/** The reader state recorded on a draft's details. Drafts without a choice are "none" (never sent). */
export function aiStatusOf(details: Record<string, unknown> | null | undefined): AiStatus {
  const ai = details?.["ai"] as AiMark | undefined;
  if (!ai || typeof ai !== "object") return "none";
  return ai.status === "queued" || ai.status === "done" || ai.status === "failed" ? ai.status : "none";
}

/** Marks a draft as chosen for AI reading, at the moment the person said yes. */
export function queuedMark(now = new Date(), reader: Reader = "gemma"): AiMark {
  return { status: "queued", consent_at: now.toISOString(), reader };
}

/** The photos sent for one product: front first, then back; at most 2 (the reader's product limit), images only. */
export function readPaths(photos: CapturePhoto[]): string[] {
  const images = photos.filter((ph) => ph.type.startsWith("image/"));
  const order = (s: string) => (s === "front" ? 0 : s === "back" ? 1 : 2);
  return [...images].sort((a, b) => order(a.side) - order(b.side)).slice(0, 2).map((ph) => ph.path);
}

export type ErrorPlan = "stop_all" | "retry_later" | "skip_row";
/** What the table does after a reader error: stop for everyone, wait and retry the same product, or give up on it. */
export function planForError(code: GemmaErrorCode): ErrorPlan {
  if (code === "not_configured" || code === "quota" || code === "unauthorized" || code === "shop_limit") return "stop_all";
  if (code === "timeout" || code === "provider_error") return "retry_later";
  return "skip_row";
}
/** Waiting before a retry grows with each try; after 3 tries the product is left for typing. */
export const RETRY_WAIT_MS = [15_000, 30_000, 60_000] as const;
/** A short pause between products keeps the free tier's per-minute limit happy. */
export const BETWEEN_READS_MS = 4_000;

/** A label the reader could not use is tried again quietly, up to this many times in all (across visits). */
export const MAX_AUTO_ATTEMPTS = 3;
/** Wait before the next quiet try within the same visit: 1 minute, then 2. */
export const QUIET_RETRY_MS = 60_000;

/** On opening the page, a label that failed fewer than MAX_AUTO_ATTEMPTS times goes back in the queue by itself. */
export function retryQuietly(mark: AiMark | undefined): boolean {
  if (!mark || mark.status !== "failed") return false;
  if (mark.error && planForError(mark.error as GemmaErrorCode) === "stop_all") return false;
  return (mark.attempts ?? 1) < MAX_AUTO_ATTEMPTS;
}

export type ErrorStep =
  | { kind: "stop" } // quota or key problem: pause all reading until the page is opened again
  | { kind: "wait"; ms: number } // reader busy or slow: same product again after a growing wait (not counted)
  | { kind: "later"; ms: number; mark: AiMark } // answer not usable: counted, tried again quietly later
  | { kind: "aside"; mark: AiMark }; // tried MAX_AUTO_ATTEMPTS times: kept aside for typing
/** One rule for every reader (page or background): what happens to a product after a reader error. */
export function stepAfterError(mark: AiMark | undefined, code: GemmaErrorCode, busyTries: number, now = new Date()): ErrorStep {
  const plan = planForError(code);
  if (plan === "stop_all") return { kind: "stop" };
  if (plan === "retry_later" && busyTries < RETRY_WAIT_MS.length) return { kind: "wait", ms: RETRY_WAIT_MS[busyTries]! };
  const attempts = (mark?.attempts ?? 0) + 1;
  const next: AiMark = { ...(mark ?? { status: "failed" }), status: "failed", at: now.toISOString(), error: code, attempts };
  return attempts < MAX_AUTO_ATTEMPTS ? { kind: "later", ms: QUIET_RETRY_MS * attempts, mark: next } : { kind: "aside", mark: next };
}

/** Drafts the background reader works on, oldest first: chosen for AI and not yet read (or due a quiet retry). */
export function readQueue<T extends { id: string; photos: CapturePhoto[]; details: Record<string, unknown> }>(drafts: T[]): T[] {
  return drafts.filter((d) => d.photos.length > 0 && (aiStatusOf(d.details) === "queued" || retryQuietly(d.details["ai"] as AiMark | undefined)));
}

export type Section = "ready" | "reading" | "aside";
/** Ready: read by AI or already typed in. Reading: in the queue. Aside: could not be read; waits quietly for typing. */
export function sectionOf(status: AiStatus, d: Partial<RowFields>): Section {
  if (status === "queued" || status === "reading") return d.product_name?.trim() ? "ready" : "reading";
  if (status === "done" || d.product_name?.trim()) return "ready";
  return "aside";
}

export type RowFields = { product_name: string; strength: string; batch: string; expiry_date: string; mrp: string; quantity: string };
export const TABLE_FIELDS: (keyof RowFields)[] = ["product_name", "strength", "batch", "expiry_date", "mrp", "quantity"];

/** What still blocks Confirm: the database needs a product name and a quantity of 0 or more. */
export function missingToConfirm(d: Partial<RowFields>): (keyof RowFields)[] {
  const out: (keyof RowFields)[] = [];
  if (!d.product_name?.trim()) out.push("product_name");
  const q = d.quantity?.trim() ?? "";
  if (q === "" || !Number.isFinite(Number(q)) || Number(q) < 0 || Number(q) > 1_000_000) out.push("quantity");
  return out;
}

/** Confirm is offered only when the row is complete; no error message is ever needed. */
export function canConfirm(d: Partial<RowFields>): boolean {
  return missingToConfirm(d).length === 0;
}

export const checkUi = {
  title: p("Check & confirm", "తనిఖీ చేసి నిర్ధారించండి"),
  intro: p(
    "Each product's label is read by AI and its row fills in by itself. Check each row against its photo, fix anything wrong, add the quantity, then tap ✓ Confirm. Nothing goes into stock until you confirm.",
    "ప్రతి ఉత్పత్తి లేబుల్‌ను AI చదువుతుంది, దాని వరుస దానంతట అదే నిండుతుంది. ప్రతి వరుసను ఫోటోతో సరిచూడండి, తప్పు ఉంటే సరిచేయండి, పరిమాణం జోడించి ✓ నిర్ధారించండి నొక్కండి. మీరు నిర్ధారించే వరకు ఏదీ స్టాక్‌లోకి వెళ్ళదు.",
  ),
  empty: p("No product photos are waiting. Add some with Batch photos.", "వేచి ఉన్న ఉత్పత్తి ఫోటోలు లేవు. బ్యాచ్ ఫోటోలతో జోడించండి."),
  toBatch: p("Batch photos", "బ్యాచ్ ఫోటోలు"),
  waiting: p("waiting", "వేచి ఉన్నాయి"),
  progress: p("Read by AI", "AI చదివింది"),
  fields: {
    product_name: p("Product", "ఉత్పత్తి"),
    strength: p("Strength", "శక్తి"),
    batch: p("Batch", "బ్యాచ్"),
    expiry_date: p("Expiry", "గడువు"),
    mrp: p("MRP", "ఎంఆర్‌పి"),
    quantity: p("Qty", "పరిమాణం"),
  } as Record<keyof RowFields, { en: string; te: string }>,
  status: {
    queued: p("Waiting to read…", "చదవడానికి వేచి ఉంది…"),
    reading: p("Reading…", "చదువుతోంది…"),
    done: p("Read by AI: check it", "AI చదివింది: సరిచూడండి"),
    failed: p("Could not read: please type", "చదవలేకపోయింది: టైప్ చేయండి"),
    none: p("Not read: type, or tap Read with AI", "చదవలేదు: టైప్ చేయండి లేదా AIతో చదవండి నొక్కండి"),
  } as Record<AiStatus, { en: string; te: string }>,
  readOne: p("Read with AI", "AIతో చదవండి"),
  readAll: p("Read all unread with AI", "చదవనివన్నీ AIతో చదవండి"),
  aiNote: p("Only product label photos are sent to the reader you chose (OpenAI or Anthropic Claude Haiku, paid, or Google Gemma, free). Prescriptions and bills are never sent.", "మీరు ఎంచుకున్న రీడర్‌కు (OpenAI లేదా Anthropic Claude Haiku చెల్లింపు, లేదా Google Gemma ఉచితం) ఉత్పత్తి లేబుల్ ఫోటోలు మాత్రమే వెళ్తాయి. ప్రిస్క్రిప్షన్లు, బిల్లులు ఎప్పుడూ పంపబడవు."),
  pausedWhy: {
    not_configured: p("the reader is not set up yet (its key is missing or has no credit). Photos are safe; type, or use another reader.", "రీడర్ ఇంకా సిద్ధం కాలేదు (కీ లేదు లేదా క్రెడిట్ లేదు). ఫోటోలు సురక్షితం; టైప్ చేయండి లేదా వేరే రీడర్ వాడండి."),
    quota: p("today's free limit is used up. It carries on when you open this page later.", "ఈ రోజు ఉచిత పరిమితి అయిపోయింది. తర్వాత ఈ పేజీ తెరిచినప్పుడు కొనసాగుతుంది."),
    unauthorized: p("please sign in again.", "దయచేసి మళ్ళీ సైన్ ఇన్ చేయండి."),
    shop_limit: p("this shop's monthly share of paid AI reading is used up. Photos are safe; choose Gemma (free) or the Meta AI app for the rest.", "ఈ షాప్ నెలవారీ చెల్లింపు AI చదవడం వాటా అయిపోయింది. ఫోటోలు సురక్షితం; మిగతావాటికి Gemma (ఉచితం) లేదా Meta AI యాప్ ఎంచుకోండి."),
  } as Record<string, { en: string; te: string }>,
  confirm: p("✓ Confirm", "✓ నిర్ధారించండి"),
  confirmed: p("Saved to stock. It now waits for the reviewer.", "స్టాక్‌లో సేవ్ అయింది. ఇప్పుడు సమీక్షకుడి కోసం వేచి ఉంది."),
  needs: p("Needed before confirming", "నిర్ధారించే ముందు అవసరం"),
  saveFailed: p("Could not save. Check the internet and try again.", "సేవ్ కాలేదు. ఇంటర్నెట్ చూసి మళ్లీ ప్రయత్నించండి."),
  stopped: p("AI reading has stopped", "AI చదవడం ఆగింది"),
  retrying: p("Reader busy; trying again shortly…", "రీడర్ బిజీగా ఉంది; కాసేపట్లో మళ్లీ ప్రయత్నిస్తోంది…"),
  openPhoto: p("Open photo", "ఫోటో తెరవండి"),
  edit: p("✎ Edit details", "✎ వివరాలు సరిచేయండి"),
  readyTitle: p("Ready to check", "తనిఖీకి సిద్ధం"),
  readingTitle: p("Being read by AI", "AI చదువుతోంది"),
  readingHint: p("These fill in by themselves while the app is open, even on other screens. Nothing to do.", "యాప్ తెరిచి ఉన్నంత వరకు, వేరే స్క్రీన్‌లో ఉన్నా, ఇవి వాటంతట అవే నిండుతాయి. మీరు ఏమీ చేయనవసరం లేదు."),
  asideTitle: p("Kept aside: could not be read", "పక్కన ఉంచినవి: చదవలేకపోయింది"),
  asideHint: p("Type these when you have time, or try AI again. They wait here; nothing is lost.", "సమయం ఉన్నప్పుడు టైప్ చేయండి, లేదా AIతో మళ్లీ ప్రయత్నించండి. ఇవి ఇక్కడే ఉంటాయి; ఏదీ పోదు."),
  tryAgain: p("Try AI again", "AIతో మళ్లీ ప్రయత్నించండి"),
  confirmHint: p("Add product name and quantity to confirm", "నిర్ధారించడానికి ఉత్పత్తి పేరు, పరిమాణం జోడించండి"),
  paused: p("AI reading is paused", "AI చదవడం ఆగింది"),
  hideEdit: p("Hide edit boxes", "సవరణ పెట్టెలు దాచండి"),
  background: p("AI is reading labels in the background", "AI నేపథ్యంలో లేబుళ్లు చదువుతోంది"),
  left: p("left", "మిగిలాయి"),
  openCheck: p("Open", "తెరవండి"),
  readWithAi: p("Also read the labels with AI (free). Only product label photos are sent to Google's Gemma reader.", "లేబుళ్లను AIతో కూడా చదవండి (ఉచితం). ఉత్పత్తి లేబుల్ ఫోటోలు మాత్రమే Google Gemma రీడర్‌కు వెళ్తాయి."),
  goCheck: p("Check & confirm details", "వివరాలు తనిఖీ చేసి నిర్ధారించండి"),
};
