// Expiry Register, step 1: the shelf walk (owner, 8 Dec 2026: "the chemist expiry register should start from taking
// photos of entire shop, shelf stock and building the data"). One photo per box END FLAP (where batch and expiry are
// printed), shelf by shelf. Each photo becomes an ordinary product photo draft (save_chemist_capture) with the shelf as
// its rack place (bin), read in the background by the existing label reader (Gemma, then this phone). Nothing reaches
// stock until a person checks the row against its photo and taps Add (confirm_chemist_capture). No database change.
import { blankDetails, type CaptureDetails } from "./chemist-capture";
import { pilotMark, pilotState, type PilotState } from "./photo-pilot";
import type { AiMark } from "./photo-check";

const p = (en: string, te: string) => ({ en, te });

/** Shelf number kept on this phone, per account and shop. */
export const walkKey = (user: string, biz: string) => `rxf-shelf-walk:${user}:${biz}`;
export const MAX_SHELF = 200;
export function clampShelf(n: number): number {
  return Number.isFinite(n) ? Math.min(MAX_SHELF, Math.max(1, Math.round(n))) : 1;
}
export const shelfLabel = (n: number) => `Shelf ${clampShelf(n)}`;

export type WalkDetails = CaptureDetails & { walk: true; ai: AiMark };

/** Details of a new shelf-walk photo: one end-flap photo (no back side), quantity 1 until counted, read in the background. */
export function walkDetails(shelf: number, now = new Date()): WalkDetails {
  return { ...blankDetails(), bin: shelfLabel(shelf), back_not_applicable: true, quantity: "1", walk: true, ai: pilotMark(now) };
}
export const isWalk = (details: Record<string, unknown> | null | undefined) => details?.["walk"] === true;

/** A retaken photo is read again from the start; what was typed stays. */
export function requeue(details: Record<string, unknown>, now = new Date()): Record<string, unknown> {
  return { ...details, ai: pilotMark(now) };
}

export type WalkRow = { id: string; details: Record<string, unknown> };
export function walkCounts(rows: WalkRow[]): Record<PilotState, number> {
  const c: Record<PilotState, number> = { saving: 0, reading: 0, read: 0, redo: 0 };
  for (const r of rows) c[pilotState(r.details)]++;
  return c;
}

/** Days from `today` (YYYY-MM-DD, India date) to an ISO expiry date; null when the date is missing or not a date. */
export function daysLeft(expiry: string, today: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(expiry) || !/^\d{4}-\d{2}-\d{2}$/.test(today)) return null;
  const e = Date.parse(`${expiry}T00:00:00Z`), t = Date.parse(`${today}T00:00:00Z`);
  if (!Number.isFinite(e) || !Number.isFinite(t)) return null;
  return Math.round((e - t) / 86_400_000);
}
export type Band = "expired" | "soon" | "ok" | "unknown";
/** Soon = within 3 months (90 days). */
export function band(expiry: string, today: string): Band {
  const d = daysLeft(expiry, today);
  return d === null ? "unknown" : d < 0 ? "expired" : d <= 90 ? "soon" : "ok";
}
/** Today's date in India. */
export function indiaToday(now = new Date()): string {
  return new Date(now.getTime() + 330 * 60_000).toISOString().slice(0, 10);
}

export type CheckFields = { product_name: string; batch: string; expiry_date: string; quantity: string };
export type CheckProblem = "name" | "expiry" | "quantity" | null;
/** What still blocks Add: the Expiry Register needs a name, an expiry date and a quantity of at least 1. */
export function checkProblem(f: CheckFields): CheckProblem {
  if (!f.product_name.trim()) return "name";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.expiry_date.trim())) return "expiry";
  const q = Number(f.quantity);
  if (!f.quantity.trim() || !Number.isFinite(q) || q < 1) return "quantity";
  return null;
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");
/** Same product and same batch already in stock (a second photo of the same box would count it twice). */
export function sameInStock(f: CheckFields, entries: { product_name: string; batch: string | null }[]): boolean {
  const n = norm(f.product_name), b = norm(f.batch);
  if (n.length < 3 || !b) return false;
  return entries.some((e) => norm(e.product_name) === n && norm(e.batch ?? "") === b);
}

/** The details sent with Add: the saved draft with the checked fields on top. */
export function confirmDetails(details: Record<string, unknown>, f: CheckFields): Record<string, unknown> {
  return {
    ...details,
    product_name: f.product_name.trim(), batch: f.batch.trim(), expiry_date: f.expiry_date.trim(), quantity: String(Number(f.quantity)),
    back_not_applicable: true,
  };
}
export function fieldsOf(details: Record<string, unknown>): CheckFields {
  const s = (k: string) => (details[k] == null ? "" : String(details[k]));
  return { product_name: s("product_name"), batch: s("batch"), expiry_date: s("expiry_date"), quantity: s("quantity") || "1" };
}

export const walkUi = {
  title: p("Expiry Register", "ఎక్స్‌పైరీ రిజిస్టర్"),
  walk: p("Shelf walk", "షెల్ఫ్ వాక్"),
  check: p("Check", "సరిచూడండి"),
  shelf: p("Shelf", "షెల్ఫ్"),
  photos: p("Photos", "ఫోటోలు"),
  read: p("Read", "చదివినవి"),
  reading: p("Reading", "చదువుతోంది"),
  retake: p("Retake", "మళ్లీ తీయండి"),
  take: p("Take photo", "ఫోటో తీయండి"),
  gallery: p("Gallery", "గ్యాలరీ"),
  next: p("Next shelf", "తర్వాతి షెల్ఫ్"),
  prev: p("Previous shelf", "ముందు షెల్ఫ్"),
  added: p("Added to stock", "స్టాక్‌లో చేరింది"),
  add: p("Checked — add", "సరిచూశాను — చేర్చండి"),
  saving: p("Saving…", "సేవ్ అవుతోంది…"),
  saved: p("Photo saved", "ఫోటో సేవ్ అయింది"),
  failed: p("Not saved — try again", "సేవ్ కాలేదు — మళ్లీ ప్రయత్నించండి"),
  tryAgain: p("Try again", "మళ్లీ ప్రయత్నించండి"),
  name: p("Name", "పేరు"),
  batch: p("Batch", "బ్యాచ్"),
  expiry: p("Expiry", "ఎక్స్‌పైరీ"),
  qty: p("Quantity", "సంఖ్య"),
  soon: p("Within 3 months", "3 నెలల్లోపు"),
  expired: p("Expired", "ఎక్స్‌పైర్ అయింది"),
  dup: p("Already in stock", "ఇప్పటికే స్టాక్‌లో ఉంది"),
  needName: p("Name needed", "పేరు కావాలి"),
  needExpiry: p("Expiry needed", "ఎక్స్‌పైరీ కావాలి"),
  needQty: p("Quantity needed", "సంఖ్య కావాలి"),
  nothing: p("Nothing to check", "సరిచూడాల్సినవి లేవు"),
  notMember: p("No chemist shop on this account.", "ఈ ఖాతాలో కెమిస్ట్ షాప్ లేదు."),
  stock: p("Stock & expiry list", "స్టాక్, ఎక్స్‌పైరీ జాబితా"),
};
