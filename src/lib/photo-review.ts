// Photo Desk review: text and pure rules for /photo-review (data rules in supabase/AGENTS.md).
const p = (en: string, te: string) => ({ en, te });

export type ReviewState = "pending_review" | "approved" | "correction_requested";
export const REVIEW_STATES: readonly ReviewState[] = ["pending_review", "correction_requested", "approved"];
export const NOTE_MIN = 3;
export const NOTE_MAX = 500;

export const reviewUi = {
  title: p("Photo Desk review", "ఫోటో డెస్క్ సమీక్ష"),
  intro: p(
    "Check each product entry against its photos. Approve it, or send it back with a note saying what to fix. You cannot review your own entries.",
    "ప్రతి ఉత్పత్తి నమోదును దాని ఫోటోలతో సరిచూడండి. ఆమోదించండి, లేదా ఏమి సరిచేయాలో నోట్‌తో తిరిగి పంపండి. మీ స్వంత నమోదులను మీరు సమీక్షించలేరు.",
  ),
  tabs: {
    pending_review: p("Waiting", "వేచి ఉన్నవి"),
    correction_requested: p("Sent back", "తిరిగి పంపినవి"),
    approved: p("Approved", "ఆమోదించినవి"),
  } as Record<ReviewState, { en: string; te: string }>,
  empty: p(
    "Nothing here. Only shop owners/admins and platform reviewers see entries on this page.",
    "ఇక్కడ ఏమీ లేదు. షాప్ యజమానులు/అడ్మిన్‌లు మరియు ప్లాట్‌ఫారమ్ సమీక్షకులు మాత్రమే ఈ పేజీలో నమోదులను చూస్తారు.",
  ),
  by: p("Entered by", "నమోదు చేసినవారు"),
  submitted: p("Submitted", "సమర్పించారు"),
  inStockNow: p("In stock now", "ఇప్పుడు స్టాక్‌లో"),
  notInStock: p("Stock row not found (it may have been removed).", "స్టాక్ వరుస కనిపించలేదు (తొలగించి ఉండవచ్చు)."),
  readText: p("Text read from the photo", "ఫోటో నుండి చదివిన వచనం"),
  previousNote: p("Last review note", "చివరి సమీక్ష నోట్"),
  note: p("Note for the chemist (needed to send back)", "కెమిస్ట్‌కు నోట్ (తిరిగి పంపడానికి అవసరం)"),
  approve: p("Approve", "ఆమోదించండి"),
  sendBack: p("Send back for correction", "సరిచేయడానికి తిరిగి పంపండి"),
  own: p("You entered this one, so another reviewer must check it.", "ఇది మీరు నమోదు చేసినది, కాబట్టి మరొక సమీక్షకుడు తనిఖీ చేయాలి."),
  done: p("Saved.", "సేవ్ అయింది."),
  photoMissing: p("Photo unavailable", "ఫోటో అందుబాటులో లేదు"),
  fields: {
    product_name: p("Product name", "ఉత్పత్తి పేరు"),
    brand: p("Brand / company", "బ్రాండ్ / కంపెనీ"),
    strength: p("Strength", "శక్తి (స్ట్రెంత్)"),
    pack: p("Pack", "ప్యాక్"),
    batch: p("Batch", "బ్యాచ్"),
    expiry_date: p("Expiry", "గడువు"),
    mrp: p("MRP", "ఎంఆర్‌పి"),
    quantity: p("Quantity", "పరిమాణం"),
  },
};

export const REVIEW_FIELDS = ["product_name", "brand", "strength", "pack", "batch", "expiry_date", "mrp", "quantity"] as const;

/** A send-back note must say what to fix; approval may have none. Returns an error key or null. */
export function noteProblem(approve: boolean, note: string): "note_required" | "note_too_long" | null {
  const n = note.trim();
  if (n.length > NOTE_MAX) return "note_too_long";
  if (!approve && n.length < NOTE_MIN) return "note_required";
  return null;
}

const errors: Record<string, { en: string; te: string }> = {
  note_required: p("Write what needs fixing (at least 3 letters).", "ఏమి సరిచేయాలో రాయండి (కనీసం 3 అక్షరాలు)."),
  note_too_long: p("Keep the note under 500 letters.", "నోట్ 500 అక్షరాల లోపు ఉంచండి."),
  own_submission: p("You cannot review your own entry.", "మీ స్వంత నమోదును మీరు సమీక్షించలేరు."),
  not_pending: p("Someone already reviewed this entry. The list has been refreshed.", "ఈ నమోదును ఇప్పటికే ఎవరో సమీక్షించారు. జాబితా రిఫ్రెష్ అయింది."),
  not_allowed: p("You are not allowed to review this shop's entries.", "ఈ షాప్ నమోదులను సమీక్షించడానికి మీకు అనుమతి లేదు."),
};
export const reviewFailed = p("Could not save. Check the connection and try again.", "సేవ్ కాలేదు. కనెక్షన్ చూసి మళ్లీ ప్రయత్నించండి.");

/** Maps a server/RPC error to a clear message; unknown errors get the generic retry text. */
export function reviewErrorText(e: unknown): { en: string; te: string } {
  const msg = e && typeof e === "object" && "message" in e ? String((e as { message: unknown }).message) : String(e ?? "");
  const key = Object.keys(errors).find((k) => msg.includes(k));
  return key ? errors[key]! : reviewFailed;
}

/** Chemist-facing label for a capture's review state (history list). Null = recorded before review existed. */
export const chemistReviewLabel: Record<ReviewState, { en: string; te: string }> = {
  pending_review: p("Waiting for review", "సమీక్ష కోసం వేచి ఉంది"),
  approved: p("Approved", "ఆమోదించబడింది"),
  correction_requested: p("Sent back: fix it in Stock records", "తిరిగి పంపారు: స్టాక్ రికార్డుల్లో సరిచేయండి"),
};

/** Value shown for a details field; empty strings and missing values become a dash. */
export function shown(v: unknown): string {
  if (v == null) return "—";
  const s = String(v).trim();
  return s ? s : "—";
}
