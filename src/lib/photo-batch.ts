// Batch photos for Photo Desk (owner request 7 Nov 2026): take many product photos first, keep them on the phone,
// then upload ALL of them only after one consent, typed or spoken ("yes", "upload", "అవును", "అప్‌లోడ్").
// Each product becomes an ordinary product capture draft (save_chemist_capture), so details, reading, confirmation
// and second-person review stay exactly as on /shop-stock. Pure logic here; the page is routes/_authenticated/photo-batch.tsx.
import { queuedMark, type AiMark, type Reader } from "./photo-check";

const p = (en: string, te: string) => ({ en, te });

/** The reader picked for a batch, remembered on this phone. OpenAI is the default (owner decision 7 Nov 2026),
 *  also for phones that only had the old on/off switch; an explicit Gemma, Claude or "off" choice is kept. */
export type ReaderChoice = Reader | "compare" | "off";
export const READER_CHOICE_KEY = "rxf-batch-ai";
/** The consent mark saved on each product for the chosen reader; none when the person chose no cloud AI. */
export function markFor(choice: ReaderChoice, now = new Date()): AiMark | null {
  if (choice === "off") return null;
  return choice === "compare" ? { ...queuedMark(now, "claude"), compare: true } : queuedMark(now, choice);
}
export type ReaderStatus = Partial<Record<Reader, boolean>>;
/** Preference order when nothing usable was chosen: the owner's choice OpenAI, then Claude, then free Gemma. */
export const READER_ORDER: Reader[] = ["openai", "claude", "gemma"];
/**
 * The reader shown as selected. A paid reader whose key is not set up yet cannot be picked: the first working
 * reader is selected instead (so today free Gemma, and OpenAI by itself once its key is added). "off" and
 * "compare" stay as chosen. When the status is unknown (offline), the saved choice is shown unchanged.
 */
export function pickReader(choice: ReaderChoice, status: ReaderStatus | null): ReaderChoice {
  if (!status || choice === "off" || choice === "compare") return choice;
  if (status[choice]) return choice;
  return READER_ORDER.find((r) => status[r]) ?? "off";
}
export function readerChoiceFrom(stored: string | null): ReaderChoice {
  return stored === "off" || stored === "claude" || stored === "gemma" || stored === "compare" ? stored : "openai";
}

/** The database accepts at most 10 photos per capture draft (save_chemist_capture). */
export const MAX_PHOTOS_PER_PRODUCT = 10;
/** Keeps one batch to what a phone can hold and upload in one sitting. */
export const MAX_PRODUCTS = 100;

export type BatchGroup = { id: string; photoIds: string[] };

/** Resolve every side before uploading anything; a missing back photo must never be silently skipped. */
export function productFiles<T>(group: BatchGroup, files: ReadonlyMap<string, T>): T[] {
  return group.photoIds.map((id) => {
    const file = files.get(id);
    if (file === undefined) throw new Error("missing_photo");
    return file;
  });
}

/** Side names for a product's photos in capture order: front, back, then extra. */
export function sidesFor(count: number): string[] {
  return Array.from({ length: count }, (_, i) => (i === 0 ? "front" : i === 1 ? "back" : "extra"));
}

/** Products that will be uploaded: empty groups are dropped. */
export function readyGroups(groups: BatchGroup[]): BatchGroup[] {
  return groups.filter((g) => g.photoIds.length > 0);
}

export function photoCount(groups: BatchGroup[]): number {
  return groups.reduce((n, g) => n + g.photoIds.length, 0);
}

export type AddCheck = "ok" | "product_full" | "batch_full";
/** Whether one more photo may be added to the current (last) product. */
export function canAddPhoto(groups: BatchGroup[]): AddCheck {
  const last = groups[groups.length - 1];
  if (last && last.photoIds.length >= MAX_PHOTOS_PER_PRODUCT) return "product_full";
  if (readyGroups(groups).length >= MAX_PRODUCTS && (!last || last.photoIds.length === 0)) return "batch_full";
  return "ok";
}

/** Products uploaded at the same time: about three times faster on shop internet, still gentle on a budget phone. */
export const UPLOAD_AT_ONCE = 3;

/**
 * Runs work for each item with at most `limit` running at once. After the first failure no new item starts;
 * the ones already running finish, then the first error is thrown (finished items stay finished).
 */
export async function inParallel<T>(items: T[], limit: number, work: (item: T) => Promise<void>): Promise<void> {
  let next = 0;
  let failure: { error: unknown } | null = null;
  const lane = async () => {
    while (!failure && next < items.length) {
      const item = items[next++]!;
      try { await work(item); } catch (error) { failure ??= { error }; }
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, lane));
  if (failure) throw (failure as { error: unknown }).error;
}

export type Arrange = "one" | "two" | "current";

/**
 * Puts photos picked together (e.g. 90 from the gallery or Files) into products.
 * "one": one product per photo; "two": front + back pairs in order (an odd last photo becomes its own product);
 * "current": all into the product being photographed (only when they fit in it).
 * New products start after the current one unless it is still empty. Returns null when they do not fit.
 */
export function arrangeSelection(groups: BatchGroup[], photoIds: string[], mode: Arrange, newId: () => string): BatchGroup[] | null {
  if (!photoIds.length) return groups;
  const base = groups.length ? groups : [{ id: newId(), photoIds: [] }];
  const last = base[base.length - 1]!;
  if (mode === "current") {
    if (last.photoIds.length + photoIds.length > MAX_PHOTOS_PER_PRODUCT) return null;
    return [...base.slice(0, -1), { ...last, photoIds: [...last.photoIds, ...photoIds] }];
  }
  const size = mode === "one" ? 1 : 2;
  const chunks: string[][] = [];
  for (let i = 0; i < photoIds.length; i += size) chunks.push(photoIds.slice(i, i + size));
  const keepLast = last.photoIds.length > 0;
  const head = keepLast ? base : base.slice(0, -1);
  const added = chunks.map((ids, i) => ({ id: i === 0 && !keepLast ? last.id : newId(), photoIds: ids }));
  if (readyGroups(head).length + added.length > MAX_PRODUCTS) return null;
  return [...head, ...added];
}

/** Gallery pickers do not promise an order; sort by when each photo was taken so front/back pairs stay together. */
export function inTakenOrder<T extends { lastModified: number; name: string }>(files: T[]): T[] {
  return [...files].sort((a, b) => a.lastModified - b.lastModified || a.name.localeCompare(b.name, undefined, { numeric: true }));
}

const norm = (s: string) =>
  s.toLowerCase().normalize("NFC").replace(/[‌‍]/g, "").replace(/[.!,?।\s]+/g, " ").trim();

const YES = ["yes", "yes upload", "upload", "upload all", "ok", "okay", "ok upload", "go", "send", "confirm", "haan", "ha",
  "అవును", "సరే", "అప్లోడ్", "అప్లోడ్ చేయి", "అప్లోడ్ చేయండి", "పంపు", "పంపండి", "ఓకే", "హా"];
const NO = ["no", "cancel", "stop", "wait", "వద్దు", "ఆపు", "ఆగు", "రద్దు", "కాదు"];

export type Consent = "yes" | "no" | "unclear";
/** Reads a typed or spoken reply strictly: only clear yes-words count; anything with a no-word is refused. */
export function consentFromText(text: string): Consent {
  const s = norm(text);
  if (!s) return "unclear";
  if (NO.some((w) => s === w || s.split(" ").includes(w))) return "no";
  if (YES.includes(s)) return "yes";
  return "unclear";
}

export const batchUi = {
  title: p("Product Gallery", "మందుల ఫోటో గ్యాలరీ"),
  uploadAll: p("Upload all", "అన్నీ అప్‌లోడ్ చేయండి"),
  addMore: p("Add more product photos", "మరిన్ని మందుల ఫోటోలు జోడించండి"),
  waitingProducts: p("products waiting to upload", "ఉత్పత్తులు అప్‌లోడ్‌కు సిద్ధంగా ఉన్నాయి"),
  intro: p(
    "Take photos of many products first. Nothing leaves this phone until you say or type “yes” to upload. Then fill in each product's details from the list on Product photos.",
    "ముందు చాలా ఉత్పత్తుల ఫోటోలు తీయండి. మీరు “అవును” అని చెప్పే లేదా టైప్ చేసే వరకు ఏదీ ఈ ఫోన్ దాటదు. తర్వాత ఉత్పత్తి ఫోటోలు పేజీలోని జాబితా నుండి ప్రతి ఉత్పత్తి వివరాలు నింపండి.",
  ),
  product: p("Product", "ఉత్పత్తి"),
  takePhoto: p("Take photo", "ఫోటో తీయండి"),
  fromGallery: p("From gallery", "గ్యాలరీ నుండి"),
  nextProduct: p("Next product", "తదుపరి ఉత్పత్తి"),
  remove: p("Remove", "తీసివేయండి"),
  photosOf: p("photos", "ఫోటోలు"),
  ready: p("ready on this phone", "ఈ ఫోన్‌లో సిద్ధంగా ఉన్నాయి"),
  productFull: p("10 photos is the most for one product. Tap Next product.", "ఒక ఉత్పత్తికి గరిష్ఠం 10 ఫోటోలు. తదుపరి ఉత్పత్తి నొక్కండి."),
  batchFull: p("100 products is the most for one batch. Upload these first.", "ఒక బ్యాచ్‌కు గరిష్ఠం 100 ఉత్పత్తులు. ముందు వీటిని అప్‌లోడ్ చేయండి."),
  fromFiles: p("Choose many: Gallery, Photos, Files", "చాలా ఎంచుకోండి: గ్యాలరీ, ఫోటోలు, ఫైల్స్"),
  arrangeTitle: p("How are these photos arranged?", "ఈ ఫోటోలు ఎలా ఉన్నాయి?"),
  picked: p("photos picked", "ఫోటోలు ఎంచుకున్నారు"),
  arrangeOne: p("One photo per product", "ఒక్కో ఉత్పత్తికి ఒక ఫోటో"),
  arrangeTwo: p("Two photos per product (front, then back)", "ఒక్కో ఉత్పత్తికి రెండు ఫోటోలు (ముందు, తర్వాత వెనుక)"),
  arrangeCurrent: p("All for the product I am on now", "ఇప్పుడున్న ఉత్పత్తికే అన్నీ"),
  makesProducts: p("products", "ఉత్పత్తులు"),
  cancel: p("Cancel", "రద్దు"),
  tooMany: p("That is more than this batch can hold (100 products, 10 photos each). Pick fewer or upload these first.", "ఈ బ్యాచ్‌లో పట్టే దానికంటే ఎక్కువ (100 ఉత్పత్తులు, ఒక్కోదానికి 10 ఫోటోలు). తక్కువ ఎంచుకోండి లేదా ముందు ఇవి అప్‌లోడ్ చేయండి."),
  preparing: p("Preparing photos", "ఫోటోలు సిద్ధం చేస్తోంది"),
  shareHelp: p(
    "Photos in Google Photos, WhatsApp or another app? Select them there, tap Share, then choose Rx Fingertip → Product photos (batch). Works when Rx Fingertip is added to the home screen.",
    "ఫోటోలు Google Photos, WhatsApp లేదా వేరే యాప్‌లో ఉన్నాయా? అక్కడే ఎంచుకుని, షేర్ నొక్కి, Rx Fingertip → ఉత్పత్తి ఫోటోలు (బ్యాచ్) ఎంచుకోండి. Rx Fingertip హోమ్ స్క్రీన్‌కి జోడించినప్పుడు పనిచేస్తుంది.",
  ),
  consentTitle: p("Upload all?", "అన్నీ అప్‌లోడ్ చేయాలా?"),
  consentHelp: p(
    "Type “yes” or “upload” and tap Send, or tap the microphone and say it. Say or type “no” to wait.",
    "“అవును” లేదా “అప్‌లోడ్” అని టైప్ చేసి పంపండి నొక్కండి, లేదా మైక్ నొక్కి చెప్పండి. ఆగాలంటే “వద్దు” అనండి.",
  ),
  replyPlaceholder: p("yes / upload / అవును", "అవును / అప్‌లోడ్ / yes"),
  send: p("Send", "పంపండి"),
  speak: p("Speak", "మాట్లాడండి"),
  listening: p("Listening…", "వింటోంది…"),
  heard: p("Heard", "విన్నది"),
  unclear: p("Not sure what that meant. Type or say “yes” to upload, or “no” to wait.", "అర్థం కాలేదు. అప్‌లోడ్ చేయడానికి “అవును”, ఆగడానికి “వద్దు” అనండి."),
  waiting: p("OK, nothing uploaded. Your photos stay on this phone.", "సరే, ఏదీ అప్‌లోడ్ కాలేదు. ఫోటోలు ఈ ఫోన్‌లోనే ఉన్నాయి."),
  noVoice: p("Voice is not available on this phone or needs internet. Please type instead.", "ఈ ఫోన్‌లో వాయిస్ అందుబాటులో లేదు లేదా ఇంటర్నెట్ కావాలి. దయచేసి టైప్ చేయండి."),
  uploading: p("Uploading", "అప్‌లోడ్ అవుతోంది"),
  done: p("All uploaded. Check each product's details and confirm.", "అన్నీ అప్‌లోడ్ అయ్యాయి. ప్రతి ఉత్పత్తి వివరాలు తనిఖీ చేసి నిర్ధారించండి."),
  openList: p("Open Product photos", "ఉత్పత్తి ఫోటోలు తెరవండి"),
  failed: p("Upload stopped. Check the internet and tap Upload again; finished products are not uploaded twice.", "అప్‌లోడ్ ఆగింది. ఇంటర్నెట్ చూసి మళ్లీ అప్‌లోడ్ నొక్కండి; పూర్తయినవి మళ్లీ అప్‌లోడ్ కావు."),
  missingPhoto: p("A selected photo is missing from this phone. Check the product previews and add that photo again before uploading.", "ఎంచుకున్న ఫోటో ఈ ఫోన్‌లో లేదు. ఉత్పత్తి ఫోటోలు చూసి, అప్‌లోడ్ చేసే ముందు ఆ ఫోటోను మళ్లీ జోడించండి."),
  prepareFailed: p("Could not prepare this photo. Keep the originals, check phone storage and choose it again. Photos already prepared are still listed.", "ఈ ఫోటోను సిద్ధం చేయలేకపోయాం. అసలు ఫోటోలు ఉంచి, ఫోన్ నిల్వ చూసి మళ్లీ ఎంచుకోండి. సిద్ధమైన ఫోటోలు జాబితాలో ఉన్నాయి."),
  uploadedProduct: p("This product is already uploaded. Tap Next product to add another photo.", "ఈ ఉత్పత్తి ఇప్పటికే అప్‌లోడ్ అయింది. మరో ఫోటో జోడించడానికి తదుపరి ఉత్పత్తి నొక్కండి."),
  replaceMissing: p("Choose this photo again", "ఈ ఫోటోను మళ్లీ ఎంచుకోండి"),
  localSaveFailed: p("Could not keep these photos safely on this phone. Keep the originals, check free storage and try again before closing the app.", "ఈ ఫోటోలను ఈ ఫోన్‌లో సురక్షితంగా ఉంచలేకపోయాం. అసలు ఫోటోలు ఉంచి, ఖాళీ నిల్వ చూసి యాప్ మూసే ముందు మళ్లీ ప్రయత్నించండి."),
  retry: p("Upload again", "మళ్లీ అప్‌లోడ్ చేయండి"),
  restored: p("Your unsent batch photos were restored.", "పంపని బ్యాచ్ ఫోటోలు తిరిగి వచ్చాయి."),
  noShop: p("No chemist shop on this account.", "ఈ ఖాతాలో కెమిస్ట్ షాప్ లేదు."),
  readerTitle: p("Read the labels with", "లేబుళ్లను ఎవరితో చదవాలి"),
  notSetUp: p("not set up yet", "ఇంకా సిద్ధం కాలేదు"),
  readerOpenai: p("OpenAI: fast, small cost. Photos go to OpenAI.", "OpenAI: వేగంగా, చిన్న ఖర్చు. ఫోటోలు OpenAIకి వెళ్తాయి."),
  readerClaude: p("Claude Haiku: paid reading. Photos go to Anthropic.", "Claude Haiku: చెల్లింపు చదవడం. ఫోటోలు Anthropicకు వెళ్తాయి."),
  readerGemma: p("Gemma: free, slower (one product at a time). Photos go to Google.", "Gemma: ఉచితం, నెమ్మదిగా (ఒక్కోసారి ఒక ఉత్పత్తి). ఫోటోలు Googleకు వెళ్తాయి."),
  readerOff: p("No cloud AI: I will type, or use my Meta AI app on Check & confirm.", "క్లౌడ్ AI వద్దు: నేను టైప్ చేస్తాను, లేదా తనిఖీ పేజీలో నా Meta AI యాప్ వాడతాను."),
  readerNote: p("Only product label photos are sent. Nothing goes into stock until you confirm.", "ఉత్పత్తి లేబుల్ ఫోటోలు మాత్రమే పంపబడతాయి. మీరు నిర్ధారించే వరకు ఏదీ స్టాక్‌లోకి వెళ్ళదు."),
  openBatch: p("Many products? Use Batch photos", "చాలా ఉత్పత్తులా? బ్యాచ్ ఫోటోలు వాడండి"),
};
