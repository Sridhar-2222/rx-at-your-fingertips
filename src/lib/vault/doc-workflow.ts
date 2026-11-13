// Generic Vault — Phase 1 document workflow (assignment 13 Nov 2026):
// Upload → OCR → Correct → Save → Search → Retrieve → Calculate.
//
// Pure functions only: no network, no database, no storage. The screens and the OCR endpoint call these,
// so every rule below is testable and identical wherever it is used.
//
// Two safeguards the owner asked for:
//   1. The same document uploaded twice must never be counted twice in any total.
//   2. An uncertain OCR reading is never treated as verified, and never added to a total until a person
//      corrects or accepts it.

export type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

/** One batch may hold this many documents (owner: "10–20 documents in one batch"). */
export const MAX_BATCH = 20;
/** A single file above this size is refused rather than silently skipped. */
export const MAX_FILE_BYTES = 25 * 1024 * 1024;
/** A field read below this confidence is shown for correction instead of being trusted. */
export const VERIFY_BELOW = 0.8;

export type BatchFile = { name: string; size: number; type?: string };
export type BatchProblem = "too_big" | "empty" | "unsupported" | "over_limit";

export type BatchCheck<T extends BatchFile = BatchFile> = {
  accepted: T[];
  refused: { file: T; reason: BatchProblem }[];
};

const BLOCKED_EXT = /\.(exe|bat|cmd|com|scr|msi|dll|apk|jar|sh|ps1|vbs|js|hta)$/i;
const ALLOWED = /^(image\/|application\/pdf$|text\/|application\/msword|application\/vnd\.|audio\/|video\/)/i;

/** Split one chosen batch into what can be saved and what cannot, with a reason for each refusal. */
export function checkBatch<T extends BatchFile>(files: T[]): BatchCheck<T> {
  const accepted: T[] = [];
  const refused: BatchCheck<T>["refused"] = [];
  for (const file of files) {
    if (file.size <= 0) refused.push({ file, reason: "empty" });
    else if (file.size > MAX_FILE_BYTES) refused.push({ file, reason: "too_big" });
    else if (BLOCKED_EXT.test(file.name) || (file.type && !ALLOWED.test(file.type)))
      refused.push({ file, reason: "unsupported" });
    else accepted.push(file);
  }
  // Over the limit, the extra files are refused, not dropped: the person can send them next time.
  const kept = accepted.slice(0, MAX_BATCH);
  for (const file of accepted.slice(MAX_BATCH)) refused.push({ file, reason: "over_limit" });
  return { accepted: kept, refused };
}

/** Cheap, stable identity for a chosen file: the same file chosen again has the same key. */
export function fileKey(f: BatchFile): string {
  return `${f.name.trim().toLowerCase()}|${f.size}|${f.type || ""}`;
}

/**
 * Content identity once the file has been read: a SHA-256 of the bytes. Two files with different names
 * but identical bytes (a re-downloaded bill) share this key, which is what stops double counting.
 */
export async function contentKey(blob: Blob): Promise<string> {
  const buf = await blob.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export type KnownDoc = { id: string; key: string };
/** Documents in a batch that already exist, matched by content key. */
export function findDuplicates(known: KnownDoc[], incomingKeys: string[]): string[] {
  const have = new Set(known.map((k) => k.key));
  return [...new Set(incomingKeys.filter((k) => have.has(k)))];
}

export type FieldName = "supplier" | "date" | "amountPaise" | "category";
export type Extracted = {
  supplier?: { value: string; confidence: number };
  date?: { value: string; confidence: number };
  amountPaise?: { value: number; confidence: number };
  category?: { value: string; confidence: number };
};

export type DocStatus = "verified" | "needs_review";
export type VaultDoc = {
  id: string;
  /** Content key from contentKey(); two rows with the same key are the same document. */
  key: string;
  name: string;
  savedAt: number;
  /** What the OCR read, kept exactly as read. */
  extracted: Extracted;
  /** Corrections and acceptances made by the person. */
  corrected: Partial<Record<FieldName, string | number>>;
  accepted: FieldName[];
  text?: string;
};

const low = (f?: { confidence: number }) => !!f && f.confidence < VERIFY_BELOW;

/** Fields the person must look at: unreadable, uncertain, or still not accepted/corrected. */
export function reviewFields(doc: VaultDoc): FieldName[] {
  const out: FieldName[] = [];
  for (const name of ["supplier", "date", "amountPaise", "category"] as FieldName[]) {
    const f = doc.extracted[name];
    const done = doc.accepted.includes(name) || doc.corrected[name] !== undefined;
    if (!f || low(f) || !done) out.push(name);
  }
  return out;
}

/** A document is verified only when every field has been accepted or corrected. */
export const statusOf = (doc: VaultDoc): DocStatus => (reviewFields(doc).length === 0 ? "verified" : "needs_review");

/** Apply a person's correction; the OCR value stays in `extracted` for audit. */
export function correct(doc: VaultDoc, field: FieldName, value: string | number): VaultDoc {
  return { ...doc, corrected: { ...doc.corrected, [field]: value }, accepted: doc.accepted.filter((f) => f !== field) };
}

/** Accept the OCR reading as it stands. */
export function accept(doc: VaultDoc, field: FieldName): VaultDoc {
  return { ...doc, accepted: doc.accepted.includes(field) ? doc.accepted : [...doc.accepted, field] };
}

/** The value in force: a correction wins over the OCR reading. */
export function valueOf(doc: VaultDoc, field: "supplier" | "date" | "category"): string | null {
  const c = doc.corrected[field];
  if (c !== undefined) return String(c);
  return doc.extracted[field]?.value ?? null;
}
export function amountOf(doc: VaultDoc): number | null {
  const c = doc.corrected.amountPaise;
  if (c !== undefined) return Number(c);
  return doc.extracted.amountPaise?.value ?? null;
}

export type Totals = {
  /** Sum in paise of verified documents, each document counted once. */
  totalPaise: number;
  counted: string[];
  skippedUnverified: string[];
  skippedDuplicate: string[];
};

/**
 * Totals for confirmed records only.
 * - A document still needing review is excluded (never guessed).
 * - The same content key is counted once, even if it was uploaded several times.
 */
export function verifiedTotals(docs: VaultDoc[]): Totals {
  const seen = new Set<string>();
  const t: Totals = { totalPaise: 0, counted: [], skippedUnverified: [], skippedDuplicate: [] };
  for (const d of docs) {
    if (statusOf(d) !== "verified") {
      t.skippedUnverified.push(d.id);
      continue;
    }
    if (seen.has(d.key)) {
      t.skippedDuplicate.push(d.id);
      continue;
    }
    const amount = amountOf(d);
    if (amount === null) {
      t.skippedUnverified.push(d.id);
      continue;
    }
    seen.add(d.key);
    t.totalPaise += amount;
    t.counted.push(d.id);
  }
  return t;
}

export type SearchHit = { doc: VaultDoc; why: "text" | "supplier" | "category" | "date" | "amount" };

const day = (s: string | null) => (s ? s.slice(0, 10) : "");

/**
 * Search saved documents. Understands plain words, and simple phrases such as
 * "supplier ravi", "category bills", "from 2026-10-01 to 2026-10-31", "above 500", "below 1000".
 * Returns newest first. An empty query returns everything.
 */
export function searchDocs(docs: VaultDoc[], query: string): SearchHit[] {
  const q = query.trim().toLowerCase();
  const sorted = [...docs].sort((a, b) => b.savedAt - a.savedAt);
  if (!q) return sorted.map((doc) => ({ doc, why: "text" as const }));

  let rest = q;
  let from = "";
  let to = "";
  let above: number | null = null;
  let below: number | null = null;
  const range = rest.match(/from\s+(\d{4}-\d{2}-\d{2})\s+(?:to|until)\s+(\d{4}-\d{2}-\d{2})/);
  if (range) {
    from = range[1]!;
    to = range[2]!;
    rest = rest.replace(range[0], " ");
  }
  const ab = rest.match(/(?:above|over|more than)\s+(\d+(?:\.\d+)?)/);
  if (ab) {
    above = Math.round(Number(ab[1]) * 100);
    rest = rest.replace(ab[0], " ");
  }
  const be = rest.match(/(?:below|under|less than)\s+(\d+(?:\.\d+)?)/);
  if (be) {
    below = Math.round(Number(be[1]) * 100);
    rest = rest.replace(be[0], " ");
  }
  let field: "supplier" | "category" | null = null;
  const f = rest.match(/(supplier|vendor|category)\s+(\S+)/);
  if (f) {
    field = f[1] === "category" ? "category" : "supplier";
    rest = rest.replace(f[0], ` ${f[2]} `);
  }
  const words = rest.split(/\s+/).filter((w) => w.length > 1);

  const hits: SearchHit[] = [];
  for (const doc of sorted) {
    const supplier = (valueOf(doc, "supplier") ?? "").toLowerCase();
    const category = (valueOf(doc, "category") ?? "").toLowerCase();
    const text = `${doc.name} ${doc.text ?? ""}`.toLowerCase();
    const date = day(valueOf(doc, "date"));
    const amount = amountOf(doc);
    if (from && (!date || date < from)) continue;
    if (to && (!date || date > to)) continue;
    if (above !== null && (amount === null || amount < above)) continue;
    if (below !== null && (amount === null || amount > below)) continue;
    if (field && !words.every((w) => (field === "supplier" ? supplier : category).includes(w))) continue;
    if (!field && words.length && !words.every((w) => text.includes(w) || supplier.includes(w) || category.includes(w)))
      continue;
    const why: SearchHit["why"] = field ?? (range ? "date" : above !== null || below !== null ? "amount" : "text");
    hits.push({ doc, why });
  }
  return hits;
}

export const docUi = {
  title: p("My documents", "నా పత్రాలు"),
  intro: p("Save bills, receipts, photos and PDFs. Nothing is deleted; the original stays on this phone.", "బిల్లులు, రసీదులు, ఫోటోలు, PDF భద్రపరచండి. ఏదీ తొలగించబడదు; అసలు ఫైల్ ఈ ఫోన్‌లో ఉంటుంది."),
  pick: p("Choose up to 20 documents", "గరిష్ఠం 20 పత్రాలు ఎంచుకోండి"),
  search: p("Search: name, supplier, category, date or amount", "వెతకండి: పేరు, సరఫరాదారు, రకం, తేదీ లేదా మొత్తం"),
  empty: p("No documents yet. Choose files to start.", "ఇంకా పత్రాలు లేవు. ఫైల్స్ ఎంచుకోండి."),
  none: p("Nothing matched that search.", "ఆ వెతుకులాటకు ఏదీ దొరకలేదు."),
  refused: p("Not saved", "భద్రపరచలేదు"),
  duplicate: p("Already saved — counted once", "ఇప్పటికే ఉంది — ఒకసారే లెక్కిస్తాము"),
  needsReview: p("Needs checking", "సరిచూడాలి"),
  verified: p("Checked", "సరిచూసినది"),
  verifiedTotal: p("Total of checked documents", "సరిచూసిన పత్రాల మొత్తం"),
  notCounted: p("Documents still to check are not added to the total.", "ఇంకా సరిచూడాల్సిన పత్రాలు మొత్తంలో కలపబడవు."),
  retry: p("Send again", "మళ్లీ పంపండి"),
  reasons: {
    too_big: p("Larger than 25 MB", "25 MB కంటే పెద్దది"),
    empty: p("Empty file", "ఖాళీ ఫైల్"),
    unsupported: p("This file type is not allowed", "ఈ ఫైల్ రకం అనుమతించబడదు"),
    over_limit: p("More than 20 at once — send in the next batch", "ఒకేసారి 20 కంటే ఎక్కువ — తర్వాత బ్యాచ్‌లో పంపండి"),
  } satisfies Record<BatchProblem, T>,
};

/** OCR answer from the existing Gemma bill reader (src/lib/vault/bill-read.ts) → a document needing review.
 *  A field the reader listed as unclear, or could not read at all, gets a low confidence so it is never trusted. */
export function billToDoc(
  bill: { supplier?: string; date?: string; totalPaise?: number; unclear?: string[] },
  meta: { id: string; key: string; name: string; savedAt: number; category?: string },
): VaultDoc {
  const unclear = new Set((bill.unclear ?? []).map((u) => u.toLowerCase()));
  const conf = (key: string, present: boolean) => (present && !unclear.has(key) ? 0.95 : 0.3);
  const supplier = (bill.supplier ?? "").trim();
  const date = (bill.date ?? "").trim();
  const total = Number(bill.totalPaise ?? 0);
  return {
    id: meta.id,
    key: meta.key,
    name: meta.name,
    savedAt: meta.savedAt,
    extracted: {
      supplier: { value: supplier, confidence: conf("supplier", supplier.length > 0) },
      date: { value: date, confidence: conf("date", /^\d{4}-\d{2}-\d{2}$/.test(date)) },
      amountPaise: { value: total, confidence: conf("total", total > 0) },
      category: { value: meta.category ?? "bills", confidence: 0.95 },
    },
    corrected: {},
    accepted: [],
  };
}

/** A document a person typed in themselves: already checked, so it is verified without OCR. */
export function manualDoc(input: {
  id: string;
  key: string;
  name: string;
  savedAt: number;
  amountPaise: number;
  supplier?: string;
  date?: string;
  category?: string;
}): VaultDoc {
  return {
    id: input.id,
    key: input.key,
    name: input.name,
    savedAt: input.savedAt,
    extracted: {
      supplier: { value: input.supplier ?? "", confidence: 1 },
      date: { value: input.date ?? "", confidence: 1 },
      amountPaise: { value: input.amountPaise, confidence: 1 },
      category: { value: input.category ?? "bills", confidence: 1 },
    },
    corrected: {},
    accepted: ["supplier", "date", "amountPaise", "category"],
  };
}
