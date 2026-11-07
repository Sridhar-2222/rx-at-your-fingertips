// Batch photos for Photo Desk (owner request 7 Nov 2026): take many product photos first, keep them on the phone,
// then upload ALL of them only after one consent, typed or spoken ("yes", "upload", "అవును", "అప్‌లోడ్").
// Each product becomes an ordinary product capture draft (save_chemist_capture), so details, reading, confirmation
// and second-person review stay exactly as on /shop-stock. Pure logic here; the page is routes/_authenticated/photo-batch.tsx.
const p = (en: string, te: string) => ({ en, te });

/** The database accepts at most 10 photos per capture draft (save_chemist_capture). */
export const MAX_PHOTOS_PER_PRODUCT = 10;
/** Keeps one batch to what a phone can hold and upload in one sitting. */
export const MAX_PRODUCTS = 60;

export type BatchGroup = { id: string; photoIds: string[] };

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
  title: p("Batch photos", "బ్యాచ్ ఫోటోలు"),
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
  batchFull: p("60 products is the most for one batch. Upload these first.", "ఒక బ్యాచ్‌కు గరిష్ఠం 60 ఉత్పత్తులు. ముందు వీటిని అప్‌లోడ్ చేయండి."),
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
  done: p("All uploaded. Open Product photos → History to fill in each product.", "అన్నీ అప్‌లోడ్ అయ్యాయి. ప్రతి ఉత్పత్తి వివరాల కోసం ఉత్పత్తి ఫోటోలు → చరిత్ర తెరవండి."),
  openList: p("Open Product photos", "ఉత్పత్తి ఫోటోలు తెరవండి"),
  failed: p("Upload stopped. Check the internet and tap Upload again; finished products are not uploaded twice.", "అప్‌లోడ్ ఆగింది. ఇంటర్నెట్ చూసి మళ్లీ అప్‌లోడ్ నొక్కండి; పూర్తయినవి మళ్లీ అప్‌లోడ్ కావు."),
  retry: p("Upload again", "మళ్లీ అప్‌లోడ్ చేయండి"),
  restored: p("Your unsent batch photos were restored.", "పంపని బ్యాచ్ ఫోటోలు తిరిగి వచ్చాయి."),
  noShop: p("No chemist shop on this account.", "ఈ ఖాతాలో కెమిస్ట్ షాప్ లేదు."),
  openBatch: p("Many products? Use Batch photos", "చాలా ఉత్పత్తులా? బ్యాచ్ ఫోటోలు వాడండి"),
};
