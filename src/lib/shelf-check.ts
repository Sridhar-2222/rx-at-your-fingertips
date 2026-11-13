// 25-product shelf check (owner directive on #203, 13 Nov 2026). Each week the app picks 25 products from the
// shop's stock records; staff find each one on its shelf, count it blind (the record's quantity is hidden until the
// count is saved) and may take a shelf photo. Results go into the existing stock_checks table (no new table):
// "Not on shelf" = counted 0 (short). "Can't tell" saves nothing, so an uncertain product stays open.
// Records are never changed here; a count never edits stock by itself.
import { checkResult, type CheckResult } from "./shop-stock";

export const SHELF_SAMPLE = 25;

/** Small seeded random (mulberry32) so the same shop sees the same 25 all week, even after closing the app. */
function seeded(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Picks up to n ids at random, fixed for this shop and week. Order of the input does not matter. */
export function weeklySample(ids: string[], shop: string, week: string, n = SHELF_SAMPLE): string[] {
  const pool = [...new Set(ids)].sort();
  const rnd = seeded(`${shop}:${week}`);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [pool[i], pool[j]] = [pool[j]!, pool[i]!];
  }
  return pool.slice(0, n);
}

export type ShelfEntry = { id: string; product_name: string; batch: string | null; quantity: number; bin: string | null; expiry_date: string | null };

const norm = (s: string | null | undefined) => (s ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Products recorded more than once (same name and batch): one shelf box counted against two records. */
export function duplicateGroups(entries: ShelfEntry[]): ShelfEntry[][] {
  const by = new Map<string, ShelfEntry[]>();
  for (const e of entries) {
    const k = `${norm(e.product_name)}|${norm(e.batch)}`;
    if (!norm(e.product_name)) continue;
    by.set(k, [...(by.get(k) ?? []), e]);
  }
  return [...by.values()].filter((g) => g.length > 1);
}

export type ShelfOutcome = "matched" | "short" | "missing" | "extra" | "expiring_soon";
export function shelfOutcome(expected: number, counted: number, expiry: string | null, today: string): { result: CheckResult; outcome: ShelfOutcome } {
  const result = checkResult(expected, counted, expiry, today);
  return { result, outcome: counted === 0 && expected > 0 ? "missing" : result };
}

/** Typed count -> number, or null when it is not a whole, non-negative count. */
export function parseCount(s: string): number | null {
  const t = s.trim();
  if (!/^\d{1,6}$/.test(t)) return null;
  return Number(t);
}

/** Shelf photo path in the shop-photos bucket (first folder = shop, as its storage policy requires). */
export const shelfPhotoPath = (shop: string, week: string, checkId: string) => `${shop}/shelf-check/${week}/${checkId}.jpg`;
/** stock_checks has no photo column: the photo path is kept in the note as "photo=<path>". */
export const photoNote = (path: string | null) => (path ? `photo=${path}` : null);
export const notePhoto = (note: string | null | undefined) => (note?.startsWith("photo=") ? note.slice(6) : null);

export function shelfSummary(outcomes: (ShelfOutcome | undefined)[]) {
  const s = { matched: 0, short: 0, missing: 0, extra: 0, open: 0 };
  for (const o of outcomes) {
    if (!o) s.open++;
    else if (o === "expiring_soon" || o === "matched") s.matched++;
    else s[o]++;
  }
  return s;
}

const p = (en: string, te: string) => ({ en, te });
export const shelfUi = {
  title: p("Shelf check — 25 products", "షెల్ఫ్ తనిఖీ — 25 ఉత్పత్తులు"),
  bin: p("Place", "స్థలం"),
  count: p("Count on shelf", "షెల్ఫ్‌పై లెక్క"),
  save: p("Save count", "లెక్క సేవ్ చేయండి"),
  missing: p("Not on shelf", "షెల్ఫ్‌పై లేదు"),
  unsure: p("Can't tell", "చెప్పలేను"),
  photo: p("Shelf photo", "షెల్ఫ్ ఫోటో"),
  retake: p("Retake", "మళ్లీ తీయండి"),
  record: p("Record", "రికార్డు"),
  saved: p("Saved", "సేవ్ అయింది"),
  failed: p("Not saved. Try again", "సేవ్ కాలేదు. మళ్లీ ప్రయత్నించండి"),
  photoFailed: p("Photo not saved. Count not saved. Try again", "ఫోటో సేవ్ కాలేదు. లెక్క సేవ్ కాలేదు. మళ్లీ ప్రయత్నించండి"),
  badCount: p("Type a whole number", "పూర్ణ సంఖ్య టైప్ చేయండి"),
  matched: p("Matches", "సరిపోయింది"), short: p("Less", "తక్కువ"), missingN: p("Missing", "లేవు"), extra: p("More", "ఎక్కువ"), open: p("Left", "మిగిలినవి"),
  twice: p("Recorded twice", "రెండుసార్లు నమోదు"),
  none: p("No stock records yet", "ఇంకా స్టాక్ రికార్డులు లేవు"),
  allDone: p("All 25 checked this week", "ఈ వారం 25 తనిఖీ అయ్యాయి"),
  noShop: p("Join a chemist shop to check shelves.", "షెల్ఫ్ తనిఖీకి ఒక కెమిస్ట్ షాప్‌లో చేరండి."),
};
export const outcomeText: Record<ShelfOutcome, { en: string; te: string }> = {
  matched: shelfUi.matched, expiring_soon: p("Matches · expiring soon", "సరిపోయింది · త్వరలో గడువు"),
  short: shelfUi.short, missing: shelfUi.missingN, extra: shelfUi.extra,
};
