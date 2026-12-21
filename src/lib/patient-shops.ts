// Text and pure logic for a patient joining a chemist shop (shop code; QR code when QR_JOIN_ENABLED) and medicine pre-orders.
import qrcode from "qrcode-generator";
import { QR_JOIN_ENABLED } from "./launch-flags";

type T = { en: string; te: string };

// Joining wording comes in two sets with the same keys. QR_JOIN_TEXT is the launch wording (QR code at the
// counter); CODE_JOIN_TEXT is used until launch and never mentions a QR code. QR_JOIN_ENABLED picks one.
const QR_JOIN_TEXT = {
  myShopsIntro: {
    en: "Join your chemist with the QR code or 8-letter code at their counter, then send a medicine list before you go.",
    te: "షాప్ కౌంటర్‌లోని QR కోడ్ లేదా 8 అక్షరాల కోడ్‌తో మీ మెడికల్ షాప్‌లో చేరండి, వెళ్ళే ముందే మందుల జాబితా పంపండి.",
  },
  joinCodeHint: {
    en: "8 letters/numbers, printed under the shop's QR code",
    te: "8 అక్షరాలు/అంకెలు, షాప్ QR కోడ్ కింద ఉంటాయి",
  },
  shopIntro: {
    en: "Patients scan your QR code to join your shop and send medicine lists. Check each item before marking it ready.",
    te: "రోగులు మీ QR కోడ్ స్కాన్ చేసి షాప్‌లో చేరి మందుల జాబితా పంపుతారు. సిద్ధమని గుర్తించే ముందు ప్రతి మందు సరిచూడండి.",
  },
  qrTitle: { en: "Your shop QR code", te: "మీ షాప్ QR కోడ్" },
  qrHint: {
    en: "Print or show this at the counter.",
    te: "దీన్ని ప్రింట్ చేసి కౌంటర్ వద్ద పెట్టండి.",
  },
  confirmRotate: {
    en: "Make a new code? The old QR stops working for new patients. Patients who already joined stay joined.",
    te: "కొత్త కోడ్ చేయాలా? పాత QR కొత్త రోగులకు పనిచేయదు. ఇప్పటికే చేరినవారు అలాగే ఉంటారు.",
  },
  adminOnlyQr: {
    en: "Only the shop owner or admin can show or change the QR code.",
    te: "షాప్ యజమాని లేదా అడ్మిన్ మాత్రమే QR కోడ్ చూపగలరు/మార్చగలరు.",
  },
  badCode: {
    en: "That code is not valid. Check the letters on the shop's QR card.",
    te: "ఆ కోడ్ సరైనది కాదు. షాప్ QR కార్డుపై అక్షరాలు చూడండి.",
  },
} satisfies Record<string, T>;

const CODE_JOIN_TEXT: Record<keyof typeof QR_JOIN_TEXT, T> = {
  myShopsIntro: {
    en: "Join your chemist with the 8-letter shop code they give you, then send a medicine list before you go.",
    te: "మీ మెడికల్ షాప్ ఇచ్చిన 8 అక్షరాల కోడ్‌తో షాప్‌లో చేరండి, వెళ్ళే ముందే మందుల జాబితా పంపండి.",
  },
  joinCodeHint: {
    en: "8 letters/numbers. Ask your chemist for the code.",
    te: "8 అక్షరాలు/అంకెలు. కోడ్ కోసం మీ మెడికల్ షాప్‌ను అడగండి.",
  },
  shopIntro: {
    en: "Patients join your shop with your 8-letter shop code and send medicine lists. Check each item before marking it ready.",
    te: "రోగులు మీ 8 అక్షరాల షాప్ కోడ్‌తో షాప్‌లో చేరి మందుల జాబితా పంపుతారు. సిద్ధమని గుర్తించే ముందు ప్రతి మందు సరిచూడండి.",
  },
  qrTitle: { en: "Your shop code", te: "మీ షాప్ కోడ్" },
  qrHint: {
    en: "Tell patients this code, or send them the join link on WhatsApp.",
    te: "ఈ కోడ్‌ను రోగులకు చెప్పండి, లేదా చేరే లింక్‌ను వాట్సాప్‌లో పంపండి.",
  },
  confirmRotate: {
    en: "Make a new code? The old code stops working for new patients. Patients who already joined stay joined.",
    te: "కొత్త కోడ్ చేయాలా? పాత కోడ్ కొత్త రోగులకు పనిచేయదు. ఇప్పటికే చేరినవారు అలాగే ఉంటారు.",
  },
  adminOnlyQr: {
    en: "Only the shop owner or admin can show or change the shop code.",
    te: "షాప్ యజమాని లేదా అడ్మిన్ మాత్రమే షాప్ కోడ్ చూపగలరు/మార్చగలరు.",
  },
  badCode: {
    en: "That code is not valid. Check the code your chemist gave you.",
    te: "ఆ కోడ్ సరైనది కాదు. మీ మెడికల్ షాప్ ఇచ్చిన కోడ్‌ను మళ్ళీ చూడండి.",
  },
};

/** Both joining wordings, exported for tests. */
export const joinTextSets = { qr: QR_JOIN_TEXT, code: CODE_JOIN_TEXT };
const JOIN_TEXT = QR_JOIN_ENABLED ? QR_JOIN_TEXT : CODE_JOIN_TEXT;

export const psUi = {
  // patient side
  myShops: { en: "My chemist shops", te: "నా మెడికల్ షాపులు" },
  myShopsIntro: {
    en: "Browse and use your own health space without joining a pharmacy. Joining is optional.",
    te: "మెడికల్ షాప్‌లో చేరకుండానే వెతకండి, మీ ఆరోగ్య స్థలాన్ని వాడండి. షాప్‌లో చేరడం ఐచ్ఛికం.",
  },
  patientHome: {
    en: "Back to my health — search and upload",
    te: "నా ఆరోగ్యానికి తిరిగి — వెతకండి, అప్‌లోడ్ చేయండి",
  },
  browse: { en: "Browse hospitals and emergency services", te: "ఆసుపత్రులు, అత్యవసర సేవలు చూడండి" },
  joinOptional: { en: "Join a pharmacy (optional)", te: "మెడికల్ షాప్‌లో చేరండి (ఐచ్ఛికం)" },
  joinTitle: { en: "Join a chemist shop", te: "మెడికల్ షాప్‌లో చేరండి" },
  joinCode: { en: "Shop code", te: "షాప్ కోడ్" },
  joinCodeHint: JOIN_TEXT.joinCodeHint,
  joinConsent: {
    en: "I agree that this shop can see my name and phone number on the pre-orders I send to them. I can leave the shop at any time.",
    te: "నేను పంపే ప్రీ-ఆర్డర్లలో నా పేరు, ఫోన్ నంబర్ ఈ షాప్ చూడటానికి అంగీకరిస్తున్నాను. ఎప్పుడైనా షాప్ నుండి వైదొలగవచ్చు.",
  },
  join: { en: "Join shop", te: "షాప్‌లో చేరండి" },
  joined: { en: "Joined", te: "చేరారు" },
  joinedOk: { en: "You joined {shop}.", te: "మీరు {shop}లో చేరారు." },
  shopFor: { en: "This code belongs to:", te: "ఈ కోడ్ ఈ షాప్‌ది:" },
  checking: { en: "Checking code…", te: "కోడ్ చూస్తున్నాం…" },
  signInToJoin: { en: "Sign in with email", te: "ఈమెయిల్‌తో సైన్ ఇన్" },
  joinOnWhatsApp: { en: "Join on WhatsApp", te: "WhatsApp తో చేరండి" },
  weekAsked: { en: "This week: {n} asked", te: "ఈ వారం: {n} అడిగారు" },
  leave: { en: "Leave shop", te: "షాప్ నుండి వైదొలగండి" },
  confirmLeave: {
    en: "Leave this shop? Open pre-orders will be cancelled and the shop will no longer see your name or phone.",
    te: "ఈ షాప్ నుండి వైదొలగాలా? ఓపెన్ ప్రీ-ఆర్డర్లు రద్దవుతాయి, షాప్ మీ పేరు/ఫోన్ ఇక చూడదు.",
  },
  left: { en: "Left", te: "వైదొలిగారు" },
  noShops: {
    en: "No linked pharmacies. You can still search and use your own private documents.",
    te: "లింక్ చేసిన మెడికల్ షాపులు లేవు. అయినా వెతకవచ్చు, మీ సొంత ప్రైవేట్ పత్రాలను వాడవచ్చు.",
  },
  preorderTitle: {
    en: "Send a medicine list (pre-order)",
    te: "మందుల జాబితా పంపండి (ప్రీ-ఆర్డర్)",
  },
  preorderHint: {
    en: "Type names as written on your prescription or strip. The pharmacist checks every item; this is not a confirmed sale.",
    te: "ప్రిస్క్రిప్షన్ లేదా స్ట్రిప్‌పై ఉన్నట్లు పేర్లు రాయండి. ఫార్మసిస్ట్ ప్రతి మందు సరిచూస్తారు; ఇది కన్ఫర్మ్ అయిన అమ్మకం కాదు.",
  },
  shop: { en: "Shop", te: "షాప్" },
  medicine: { en: "Medicine name", te: "మందు పేరు" },
  qty: { en: "Qty", te: "సంఖ్య" },
  addLine: { en: "+ Add another medicine", te: "+ ఇంకో మందు చేర్చండి" },
  removeLine: { en: "Remove", te: "తీసివేయండి" },
  note: { en: "Note for the shop (optional)", te: "షాప్‌కు గమనిక (ఐచ్ఛికం)" },
  send: { en: "Send pre-order", te: "ప్రీ-ఆర్డర్ పంపండి" },
  sent: { en: "Sent. The shop will mark it ready.", te: "పంపబడింది. షాప్ సిద్ధమని గుర్తిస్తుంది." },
  rxAttach: { en: "Prescription (optional)", te: "ప్రిస్క్రిప్షన్ (ఐచ్ఛికం)" },
  rxAttachNote: {
    en: "Sending saves it in your private records and lets only this shop see it for 3 days.",
    te: "పంపితే ఇది మీ ప్రైవేట్ రికార్డుల్లో సేవ్ అవుతుంది, 3 రోజులు ఈ షాప్ మాత్రమే చూడగలదు.",
  },
  asPerRx: { en: "Medicines as per prescription", te: "ప్రిస్క్రిప్షన్ ప్రకారం మందులు" },
  rxBad: {
    en: "Choose a photo or a PDF (up to 10 MB).",
    te: "ఫోటో లేదా PDF ఎంచుకోండి (10 MB వరకు).",
  },
  myPreorders: { en: "My pre-orders", te: "నా ప్రీ-ఆర్డర్లు" },
  cancel: { en: "Cancel", te: "రద్దు చేయండి" },
  confirmCancel: { en: "Cancel this pre-order?", te: "ఈ ప్రీ-ఆర్డర్ రద్దు చేయాలా?" },
  shopSays: { en: "Shop says:", te: "షాప్ సందేశం:" },
  // shop side
  shopTitle: { en: "Patient pre-orders", te: "రోగుల ప్రీ-ఆర్డర్లు" },
  shopIntro: JOIN_TEXT.shopIntro,
  qrTitle: JOIN_TEXT.qrTitle,
  qrHint: JOIN_TEXT.qrHint,
  // Alt text for the QR image; only shown when QR_JOIN_ENABLED.
  qrAlt: { en: "QR code to join {shop}", te: "{shop}లో చేరడానికి QR కోడ్" },
  print: { en: "Print", te: "ప్రింట్" },
  rotate: { en: "Make a new code", te: "కొత్త కోడ్ చేయండి" },
  confirmRotate: JOIN_TEXT.confirmRotate,
  adminOnlyQr: JOIN_TEXT.adminOnlyQr,
  noChemist: {
    en: "You are not a member of any chemist shop.",
    te: "మీరు ఏ మెడికల్ షాప్‌లోనూ సభ్యులు కాదు.",
  },
  incoming: { en: "Pre-orders", te: "ప్రీ-ఆర్డర్లు" },
  patient: { en: "Patient", te: "రోగి" },
  patientLeft: { en: "Patient left the shop", te: "రోగి షాప్ నుండి వైదొలిగారు" },
  reply: { en: "Message to patient (optional)", te: "రోగికి సందేశం (ఐచ్ఛికం)" },
  markReady: { en: "✅ Available", te: "✅ ఉంది" },
  markArranging: { en: "🔄 Can arrange", te: "🔄 తెప్పిస్తాం" },
  markUnavailable: { en: "❌ Not available", te: "❌ లేదు" },
  price: { en: "Final price ₹ (optional)", te: "మొత్తం ధర ₹ (ఐచ్ఛికం)" },
  collectBy: { en: "Collect by (optional)", te: "ఎప్పుడు తీసుకోవచ్చు (ఐచ్ఛికం)" },
  today_eve: { en: "Today 6 pm", te: "ఈరోజు సాయంత్రం 6" },
  tmrw_am: { en: "Tomorrow 11 am", te: "రేపు ఉదయం 11" },
  tmrw_eve: { en: "Tomorrow 6 pm", te: "రేపు సాయంత్రం 6" },
  dayafter_am: { en: "Day after 11 am", te: "ఎల్లుండి ఉదయం 11" },
  badPrice: { en: "Price: numbers only, like 185 or 185.50", te: "ధర: అంకెలు మాత్రమే, ఉదా. 185 లేదా 185.50" },
  priceIs: { en: "Price", te: "ధర" },
  collectAt: { en: "Collect by", te: "తీసుకోవచ్చు" },
  markCollected: { en: "Collected", te: "తీసుకెళ్ళారు" },
  // shared
  loading: { en: "Loading…", te: "లోడ్ అవుతోంది…" },
  empty: { en: "Nothing here yet.", te: "ఇక్కడ ఇంకా ఏమీ లేదు." },
  loadFailed: {
    en: "Could not load. Check your connection and try again.",
    te: "లోడ్ కాలేదు. కనెక్షన్ చూసి మళ్ళీ ప్రయత్నించండి.",
  },
  retry: { en: "Try again", te: "మళ్ళీ ప్రయత్నించండి" },
} satisfies Record<string, T>;

export const statusText: Record<string, T> = {
  requested: { en: "Waiting for shop", te: "షాప్ కోసం వేచి ఉంది" },
  arranging: { en: "Shop is arranging it", te: "షాప్ తెప్పిస్తోంది" },
  ready: { en: "Available — ready for pickup", te: "ఉంది — తీసుకెళ్ళడానికి సిద్ధం" },
  unavailable: { en: "Not available", te: "అందుబాటులో లేదు" },
  collected: { en: "Collected", te: "తీసుకెళ్ళారు" },
  cancelled: { en: "Cancelled", te: "రద్దయింది" },
};

/** Server error codes raised by the RPCs -> friendly text. */
export const psErrors: Record<string, T> = {
  consent_required: {
    en: "Please tick the consent box first.",
    te: "ముందు అంగీకార పెట్టెను టిక్ చేయండి.",
  },
  share_ended: {
    en: "This sharing has ended or was stopped by the patient.",
    te: "ఈ పంచుకోవడం ముగిసింది లేదా రోగి ఆపేశారు.",
  },
  bad_code: JOIN_TEXT.badCode,
  not_joined: { en: "Join this shop first.", te: "ముందు ఈ షాప్‌లో చేరండి." },
  bad_items: {
    en: "Each medicine needs a name and a whole-number quantity (1–1000). Up to 20 medicines.",
    te: "ప్రతి మందుకు పేరు, 1–1000 మధ్య పూర్ణసంఖ్య కావాలి. గరిష్ఠం 20 మందులు.",
  },
  too_many_open: {
    en: "You already have 5 pre-orders waiting at this shop.",
    te: "ఈ షాప్‌లో మీకు ఇప్పటికే 5 ప్రీ-ఆర్డర్లు వేచి ఉన్నాయి.",
  },
  text_too_long: {
    en: "Note is too long (300 characters max).",
    te: "గమనిక చాలా పెద్దది (గరిష్ఠం 300 అక్షరాలు).",
  },
  bad_status: {
    en: "This pre-order was already updated. Refresh the list.",
    te: "ఈ ప్రీ-ఆర్డర్ ఇప్పటికే మారింది. జాబితా రిఫ్రెష్ చేయండి.",
  },
  not_allowed: { en: "You are not allowed to do this.", te: "మీకు దీనికి అనుమతి లేదు." },
  bad_price: { en: "Price: numbers only, like 185 or 185.50", te: "ధర: అంకెలు మాత్రమే, ఉదా. 185 లేదా 185.50" },
  bad_time: { en: "Pick a collect time within 14 days.", te: "14 రోజుల్లోపు సమయం ఎంచుకోండి." },
  generic: {
    en: "Something went wrong. Please try again.",
    te: "ఏదో తప్పు జరిగింది. మళ్ళీ ప్రయత్నించండి.",
  },
};
export function psErrorText(message: string | undefined): T {
  const key = Object.keys(psErrors).find((k) => k !== "generic" && (message ?? "").includes(k));
  return psErrors[key ?? "generic"]!;
}

const CODE_RE = /^[A-HJ-NP-Z2-9]{8}$/;
/** Normalise a typed or scanned shop code: upper-case, drop spaces/dashes. Returns null if not a valid code. */
export function normalizeCode(raw: string): string | null {
  const c = raw.toUpperCase().replace(/[\s-]/g, "");
  return CODE_RE.test(c) ? c : null;
}
/** Only an explicitly consented, valid invitation may be sent to the existing join RPC. */
export function buildShopJoin(
  raw: string,
  consent: boolean,
): { p_code: string; p_consent: true } | { error: "consent_required" | "bad_code" } {
  if (!consent) return { error: "consent_required" };
  const code = normalizeCode(raw);
  return code ? { p_code: code, p_consent: true } : { error: "bad_code" };
}
/** Show a code in two groups of four for easy reading aloud: "ABCD-EFGH". */
export const prettyCode = (c: string) => `${c.slice(0, 4)}-${c.slice(4)}`;
/** Public join URL: shared on WhatsApp, and what the QR code points at when QR_JOIN_ENABLED. */
export const joinUrl = (origin: string, code: string) =>
  `${origin.replace(/\/$/, "")}/join/${code}`;

export type PreorderLine = { name: string; qty: string };
export type PreorderItem = { name: string; qty: number };
/** Validate the patient's draft lines. Blank rows are ignored; returns items or the first problem. */
export function buildPreorder(
  lines: PreorderLine[],
  note: string,
): { items: PreorderItem[] } | { error: "bad_items" | "text_too_long" } {
  if (note.trim().length > 300) return { error: "text_too_long" };
  const items: PreorderItem[] = [];
  for (const l of lines) {
    const name = l.name.trim().replace(/\s+/g, " ");
    const qtyRaw = l.qty.trim();
    if (!name && !qtyRaw) continue;
    const qty = Number(qtyRaw);
    if (!name || name.length > 120 || !/^\d+$/.test(qtyRaw) || qty < 1 || qty > 1000)
      return { error: "bad_items" };
    items.push({ name, qty });
  }
  if (items.length < 1 || items.length > 20) return { error: "bad_items" };
  return { items };
}

/**
 * Items for a medicine request when a prescription may be attached (owner, 8 Nov 2026): rows without a name are
 * skipped, and a request with only a prescription becomes one line "As per prescription" so the shop sees it.
 */
export function preorderItems(
  lines: PreorderLine[],
  note: string,
  hasPrescription: boolean,
  asPerPrescription: string,
): { items: PreorderItem[] } | { error: "bad_items" | "text_too_long" } {
  const named = lines.filter((l) => l.name.trim());
  if (named.length === 0 && hasPrescription) {
    if (note.trim().length > 300) return { error: "text_too_long" };
    return { items: [{ name: asPerPrescription.slice(0, 120), qty: 1 }] };
  }
  return buildPreorder(named.length ? named : lines, note);
}

/** Next allowed shop actions for a pre-order status (mirrors respond_preorder in the database).
 *  Patient Connect answers (issue #682 Stage 1.1): Available (ready), Can arrange (arranging), Not available. */
export type ShopAction = "ready" | "arranging" | "unavailable" | "collected";
export function shopActions(status: string): ShopAction[] {
  if (status === "requested") return ["ready", "arranging", "unavailable"];
  if (status === "arranging") return ["ready", "unavailable"];
  if (status === "ready") return ["collected", "unavailable"];
  return [];
}
export const patientCanCancel = (status: string) => status === "requested" || status === "arranging" || status === "ready";
export const isOpen = (status: string) => status === "requested" || status === "arranging" || status === "ready";

/** Patient Connect tile counts: requests waiting for an answer, and ones the shop is arranging. */
export function patientConnectCounts(rows: readonly { status: string }[]): { waiting: number; arranging: number } {
  return { waiting: rows.filter((r) => r.status === "requested").length, arranging: rows.filter((r) => r.status === "arranging").length };
}

/** Rupees typed by the shop -> paise, or null when empty. Refuses negatives, letters and more than 2 decimals. */
export function rupeesToPaise(text: string): number | null | "bad" {
  const t = text.replace(/[₹,\s]/g, "");
  if (!t) return null;
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(t)) return "bad";
  return Math.round(Number(t) * 100);
}
export const paiseText = (p: number) => `₹${(p / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

/** Collect-by choices in India time: today 6 pm (only before 5 pm), tomorrow 11 am, tomorrow 6 pm, day after 11 am. */
export type CollectChoice = { key: "today_eve" | "tmrw_am" | "tmrw_eve" | "dayafter_am"; at: string };
export function collectChoices(now = new Date()): CollectChoice[] {
  const ist = new Date(now.getTime() + 5.5 * 3600_000);
  const y = ist.getUTCFullYear(), m = ist.getUTCMonth(), d = ist.getUTCDate();
  const at = (addDays: number, hour: number) => new Date(Date.UTC(y, m, d + addDays, hour, 0) - 5.5 * 3600_000).toISOString();
  const out: CollectChoice[] = [];
  if (ist.getUTCHours() < 17) out.push({ key: "today_eve", at: at(0, 18) });
  out.push({ key: "tmrw_am", at: at(1, 11) }, { key: "tmrw_eve", at: at(1, 18) }, { key: "dayafter_am", at: at(2, 11) });
  return out;
}
export const collectText = (iso: string, te: boolean) =>
  new Date(iso).toLocaleString(te ? "te-IN" : "en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

/** Parse the items JSON returned by list_* RPCs defensively. */
export function parseItems(v: unknown): PreorderItem[] {
  if (!Array.isArray(v)) return [];
  return v.flatMap((x) =>
    x &&
    typeof x === "object" &&
    typeof (x as { name?: unknown }).name === "string" &&
    typeof (x as { qty?: unknown }).qty === "number"
      ? [{ name: (x as PreorderItem).name, qty: (x as PreorderItem).qty }]
      : [],
  );
}

/** SVG markup for a QR code of the given text (medium error correction, 4-module quiet zone). */
export function qrSvg(text: string, cellSize = 6): string {
  const q = qrcode(0, "M");
  q.addData(text);
  q.make();
  return q.createSvgTag({ cellSize, margin: cellSize * 4, scalable: true });
}

/** The WhatsApp word that sends a patient a signed-in link to My shops (bot: whatsapp/smooth-responder-v36/entry.ts). */
/** The customer app: "భరోసే మెడిసిన్ · Bharose Medicine", dark, Telugu first. Set on /my-shops and /join/$code so
 *  "Add to home screen" installs it; the Play Store app (com.bharose.medicine) starts at /my-shops with it too. */
export const MEDICINE_MANIFEST = "/apps/medicine.webmanifest";
export const CHEMIST_DOOR_WORD = "MY CHEMIST";

/** Pending code saved while a signed-out visitor goes through sign-in. */
export const PENDING_CODE_KEY = "rxf-pending-join";

/** One loop (owner, Approve G, 7 Dec 2026): sign-in goes through WhatsApp, and the signed-in link comes back in a new
 *  tab, so the shop code is kept on this phone (localStorage) for one day, not only in this tab. Storage may be blocked
 *  (private mode): then the patient types the code. */
const PENDING_DAY_MS = 24 * 60 * 60 * 1000;
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;
const store = (): Store | null => { try { return window.localStorage; } catch { return null; } };
export function savePendingCode(code: string, s: Store | null = store(), now = Date.now()): void {
  try { s?.setItem(PENDING_CODE_KEY, JSON.stringify({ code, at: now })); } catch { /* blocked */ }
}
export function readPendingCode(s: Store | null = store(), now = Date.now()): string | null {
  try {
    const raw = s?.getItem(PENDING_CODE_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as { code?: unknown; at?: unknown };
    const code = typeof v.code === "string" ? normalizeCode(v.code) : null;
    if (!code || typeof v.at !== "number" || now - v.at > PENDING_DAY_MS || v.at > now + 60_000) { s?.removeItem(PENDING_CODE_KEY); return null; }
    return code;
  } catch { return null; }
}
export function clearPendingCode(s: Store | null = store()): void {
  try { s?.removeItem(PENDING_CODE_KEY); } catch { /* blocked */ }
}

/** Requests this shop received in the last 7 days (the one number the owner watches: issue #682 one loop). */
export function requestsThisWeek(rows: readonly { created_at: string }[], now = Date.now()): number {
  const from = now - 7 * 24 * 60 * 60 * 1000;
  return rows.filter((r) => { const t = Date.parse(r.created_at); return Number.isFinite(t) && t >= from && t <= now + 60_000; }).length;
}

/** One loop (issue #682): a customer just asked their chemist "Is it available?". The shop's own phones get an alert,
 *  so the chemist does not have to keep Rx Desk open. Only the customer who asked may trigger it, only while the
 *  request is still waiting, and only within 10 minutes of asking (no replays). */
export const NEW_REQUEST_ALERT_WINDOW_MS = 10 * 60_000;
export function newRequestAlertBlock(
  po: { patient_id: string; status: string; created_at: string },
  callerId: string,
  now = Date.now(),
): "not_yours" | "not_waiting" | "too_old" | null {
  if (po.patient_id !== callerId) return "not_yours";
  if (po.status !== "requested") return "not_waiting";
  const t = Date.parse(po.created_at);
  if (!Number.isFinite(t) || now - t > NEW_REQUEST_ALERT_WINDOW_MS || t - now > 60_000) return "too_old";
  return null;
}

/** The alert text. It names no medicine and no customer (rule 00: nothing medicine-related leaves the app). */
export function newRequestAlertText(lang: string | null | undefined): { title: string; body: string; url: string } {
  const te = lang !== "en";
  return {
    title: te ? "🔔 కొత్త ప్రశ్న" : "🔔 New question",
    body: te ? "కస్టమర్ అడిగారు: ఉందా? జవాబు ఇవ్వడానికి నొక్కండి." : "A customer asked: is it available? Tap to answer.",
    url: "/patient-orders",
  };
}
