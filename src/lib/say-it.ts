// "Say it" window: one place to speak, type or snap a photo, and the app works out what the person wants.
// Pure rules (English, Telugu, common Hinglish words) — no AI and nothing leaves the phone here. Actions that change
// data (send a prescription, send an order) are only proposed; the person confirms with a tap.
import { sliceGroups, type JobSlice } from "./job-slices";
import { parseItems } from "./wa-ops";
import { conditionIn, isDietQuestion } from "./diet-plan";
import { areaBenefit, itemBenefit, itemSearch } from "./benefit-navigation";
import { reachAreasFor, type ReachPath } from "./reach-home";

type AppAction = { to: ReachPath | "/hospital-desk"; title: T; search?: JobSlice["search"] };
type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export type SayShop = { business_id: string; shop_name: string };
export type PlaceKind =
  "hospital" | "lab" | "pharmacy" | "doctor" | "blood bank" | "scan centre" | "ambulance";

/** Where a free question goes: addresses/phones → Justdial, medicines → Gemini (Google AI), anything else → Google. */
export type AskTarget = "justdial" | "gemini" | "google";

export type Understood =
  | { t: "send_rx"; shop: SayShop | null }
  | { t: "order"; items: { name: string; qty: number }[]; shop: SayShop | null }
  | { t: "join"; code: string }
  | { t: "emergency" }
  | { t: "diet"; condition: string | null }
  | { t: "near"; place: PlaceKind }
  | ({ t: "open" } & AppAction)
  | { t: "ask"; text: string; to: AskTarget };

/** Telugu/Hindi words (any letter outside plain English) are matched inside the text, not as whole words. */
const NON_ASCII = /[^\u0020-\u007E]/;
const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFC")
    .replace(/[.,!?;:"'()\-–]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
const has = (text: string, words: string[]) =>
  words.some(
    (w) =>
      new RegExp(`(^|\\s)${w}(\\s|$)`, "i").test(text) || (NON_ASCII.test(w) && text.includes(w)),
  );

// Words that are part of almost every shop name and so do not tell shops apart.
const SHOP_FILLER = new Set([
  "medical",
  "medicals",
  "medicine",
  "medicines",
  "pharmacy",
  "pharma",
  "store",
  "stores",
  "shop",
  "the",
  "and",
  "pilot",
  "general",
  "agencies",
  "agency",
  "chemist",
  "chemists",
  "drug",
  "drugs",
  "house",
  "centre",
  "center",
]);

/** The joined shop whose name was said. One shop only → that shop. No clear match → null (the person picks). */
export function matchShop(text: string, shops: SayShop[]): SayShop | null {
  if (shops.length === 1) return shops[0]!;
  const said = new Set(norm(text).split(" "));
  let best: SayShop | null = null,
    bestScore = 0,
    tie = false;
  for (const s of shops) {
    const words = norm(s.shop_name)
      .split(" ")
      .filter((w) => w && !SHOP_FILLER.has(w));
    const score = words.filter((w) => said.has(w)).length / Math.max(1, words.length);
    if (score > bestScore) {
      best = s;
      bestScore = score;
      tie = false;
    } else if (score === bestScore && score > 0) tie = true;
  }
  return bestScore > 0 && !tie ? best : null;
}

const RX = [
  "prescription",
  "prescriptions",
  "rx",
  "chit",
  "doctor slip",
  "ప్రిస్క్రిప్షన్",
  "చీటీ",
  "మందుల చీటీ",
  "पर्ची",
  "प्रिस्क्रिप्शन",
];
const SEND = [
  "send",
  "share",
  "forward",
  "give",
  "పంపు",
  "పంపండి",
  "పంపించు",
  "పంపించండి",
  "షేర్",
  "ఇవ్వు",
  "भेजो",
  "भेजें",
];
const ORDER = [
  "order",
  "need",
  "want",
  "book",
  "buy",
  "ఆర్డర్",
  "కావాలి",
  "కొనాలి",
  "मंगाओ",
  "चाहिए",
  "ऑर्डर",
];
const EMERGENCY = [
  "emergency",
  "ambulance",
  "108",
  "accident",
  "help me",
  "అత్యవసరం",
  "అత్యవసర",
  "అంబులెన్స్",
  "ప్రమాదం",
  "आपातकाल",
  "एम्बुलेंस",
];
const NEAR = [
  "near",
  "nearby",
  "near me",
  "nearest",
  "close by",
  "around",
  "దగ్గర",
  "దగ్గరలో",
  "సమీప",
  "సమీపంలో",
  "పక్కన",
  "पास",
  "नज़दीक",
  "नजदीक",
];
const PLACES: [PlaceKind, string[]][] = [
  ["blood bank", ["blood bank", "blood", "రక్త నిధి", "బ్లడ్ బ్యాంక్", "ब्लड बैंक"]],
  [
    "scan centre",
    ["scan", "scanning", "x ray", "xray", "mri", "ct", "ultrasound", "స్కాన్", "स्कैन"],
  ],
  [
    "lab",
    [
      "lab",
      "labs",
      "laboratory",
      "test",
      "tests",
      "blood test",
      "diagnostic",
      "diagnostics",
      "ల్యాబ్",
      "పరీక్ష",
      "టెస్ట్",
      "लैब",
      "जांच",
    ],
  ],
  [
    "pharmacy",
    [
      "pharmacy",
      "medical shop",
      "medical store",
      "chemist",
      "medicals",
      "మెడికల్ షాప్",
      "మెడికల్",
      "మందుల షాప్",
      "मेडिकल",
      "दवा की दुकान",
    ],
  ],
  [
    "doctor",
    [
      "doctor",
      "doctors",
      "clinic",
      "physician",
      "specialist",
      "డాక్టర్",
      "వైద్యుడు",
      "క్లినిక్",
      "डॉक्टर",
    ],
  ],
  ["hospital", ["hospital", "hospitals", "ఆసుపత్రి", "హాస్పిటల్", "దవాఖాన", "अस्पताल"]],
  ["ambulance", ["ambulance service"]],
];

const NUMBER_WORDS: Record<string, string> = {
  one: "1",
  two: "2",
  three: "3",
  four: "4",
  five: "5",
  six: "6",
  seven: "7",
  eight: "8",
  nine: "9",
  ten: "10",
  ఒకటి: "1",
  ఒక: "1",
  రెండు: "2",
  మూడు: "3",
  నాలుగు: "4",
  ఐదు: "5",
  ఆరు: "6",
  ఏడు: "7",
  ఎనిమిది: "8",
  తొమ్మిది: "9",
  పది: "10",
  एक: "1",
  दो: "2",
  तीन: "3",
  चार: "4",
  पांच: "5",
  पाँच: "5",
  छह: "6",
  सात: "7",
  आठ: "8",
  नौ: "9",
  दस: "10",
};
const UNIT =
  /^(strips?|tablets?|tabs?|bottles?|boxes?|packs?|స్ట్రిప్స్?|స్ట్రిప్‌లు|బాటిల్స్?|डिब्बे|पत्ते)$/i;

/** "dolo 650 two strips" → "dolo 650 x2"; "crocin 3" → "crocin x3"; "pan 40" stays (40 is a strength, not a count). */
export function spokenQty(segment: string): string {
  const words = segment
    .trim()
    .split(" ")
    .filter(Boolean)
    .map((w) => NUMBER_WORDS[w] ?? w)
    .filter((w) => !UNIT.test(w));
  const last = words[words.length - 1];
  if (words.length >= 2 && last && /^\d{1,2}$/.test(last)) {
    const before = words.slice(0, -1);
    const otherNumber = before.some((w) => /\d/.test(w));
    if (otherNumber || Number(last) <= 20) return `${before.join(" ")} x${last}`;
  }
  return words.join(" ");
}

const ADDRESS = [
  "address",
  "addresses",
  "location",
  "located",
  "where is",
  "contact",
  "phone number",
  "mobile number",
  "number of",
  "timings",
  "timing",
  "open now",
  "directions",
  "route to",
  "near",
  "nearby",
  "nearest",
  "చిరునామా",
  "అడ్రస్",
  "ఎక్కడ",
  "ఫోన్ నంబర్",
  "నంబర్",
  "దారి",
  "సమయాలు",
  "पता",
  "कहाँ",
  "कहां",
  "नंबर",
];
const DRUG = [
  "medicine",
  "medicines",
  "tablet",
  "tablets",
  "tab",
  "syrup",
  "capsule",
  "capsules",
  "injection",
  "drug",
  "drugs",
  "dose",
  "dosage",
  "side effect",
  "side effects",
  "uses",
  "use of",
  "used for",
  "composition",
  "salt",
  "generic",
  "brand",
  "brands",
  "substitute",
  "alternative",
  "price",
  "cost",
  "mrp",
  "interaction",
  "overdose",
  "contraindication",
  "మందు",
  "మందులు",
  "టాబ్లెట్",
  "సిరప్",
  "ఇంజెక్షన్",
  "డోస్",
  "దుష్ప్రభావాలు",
  "సైడ్ ఎఫెక్ట్స్",
  "ఉపయోగాలు",
  "ధర",
  "బ్రాండ్",
  "दवा",
  "दवाई",
  "गोली",
  "खुराक",
  "साइड इफेक्ट",
  "उपयोग",
  "कीमत",
];
/** What to look up on Justdial: the place/name without "address", "phone number", "where is"… */
export function addressSubject(q: string): string {
  let out = ` ${q} `;
  for (const w of [...ADDRESS].sort((x, y) => y.length - x.length)) {
    const re = NON_ASCII.test(w)
      ? new RegExp(w, "gi")
      : new RegExp(`\\s${w.replace(/ /g, "\\s+")}(?=\\s)`, "gi");
    out = out.replace(re, " ");
  }
  out = out
    .replace(/\s(of|for|the|ka|ki|ke|కి|కు|का|की)\s/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  return out || q.trim();
}

/** A medicine question: medicine words, or a strength like 650 mg / 5 ml. */
export function isDrugQuestion(text: string): boolean {
  return has(text, DRUG) || /\b\d+(\.\d+)?\s?(mg|mcg|ml|gm|g|iu)\b/i.test(text);
}

/** Spoken/typed text → what to do. `kind` is the person's role (patient, chemist, hospital, clinic, distributor). */
export function understand(raw: string, kind: string, shops: SayShop[] = []): Understood {
  const text = norm(raw);
  if (!text) return { t: "ask", text: "", to: "google" };
  if (has(text, EMERGENCY)) return { t: "emergency" };
  // "diet for diabetes", "షుగర్ ఉన్నవారికి ఆహారం" → Diet plan page (Meta AI), condition picked when said.
  if (isDietQuestion(text)) return { t: "diet", condition: conditionIn(text) };

  const page = exactAction(text, kind);
  if (page) return { t: "open", ...page };

  const join =
    /(?:^|\s)(?:join|code|shop code|చేరండి|కోడ్)?\s*([a-z0-9]{4})\s?([a-z0-9]{4})$/i.exec(text);
  if (
    kind === "patient" &&
    join &&
    /\d/.test(join[1]! + join[2]!) &&
    /[a-z]/i.test(join[1]! + join[2]!)
  )
    return { t: "join", code: (join[1]! + join[2]!).toUpperCase() };

  if (kind === "patient") {
    if (has(text, RX) && (has(text, SEND) || (shops.length > 1 && matchShop(text, shops))))
      return { t: "send_rx", shop: matchShop(text, shops) };
    const orderWord = ORDER.find((w) => has(text, [w]));
    if (orderWord) {
      // "order dolo 650 2 strips and pan 40 from sai medicals" → items + shop
      const shop = matchShop(text, shops);
      let body = text.slice(text.indexOf(orderWord) + orderWord.length);
      body = body
        .replace(/\s(from|at|to|in|కి|కు|నుండి|నుంచి|से|को)\s.*$/i, "")
        .replace(/\s(and|మరియు|और)\s/gi, ", ");
      const items = parseItems(body.split(",").map(spokenQty).join(","));
      if (items.length) return { t: "order", items, shop };
    }
  }

  if (has(text, NEAR) || /where is|ఎక్కడ|कहाँ|कहां/.test(text)) {
    const place = PLACES.find(([, words]) => has(text, words));
    if (place) return { t: "near", place: place[0] };
  }

  // Master search: an address or a medicine question goes straight to the right site, before page names.
  const q = raw.trim().slice(0, 200);
  if (has(text, ADDRESS)) return { t: "ask", text: q, to: "justdial" };
  if (isDrugQuestion(text)) return { t: "ask", text: q, to: "gemini" };
  const open = bestAction(text, kind);
  if (open) return { t: "open", ...open };
  return { t: "ask", text: q, to: "google" };
}

/** A button or button group named exactly as said ("Medicines", "Shortage list"): its first working page. */
export function exactAction(text: string, kind: string): AppAction | null {
  const said = norm(text);
  // Browser transcripts often add polite navigation words around the visible button name.
  const command = said
    .replace(/^(please\s+)?(open|show|go to)\s+/, "")
    .replace(/\s+(please|తెరవండి|తెరువు|చూపించండి)$/, "").trim();
  for (const group of sliceGroups(kind)) {
    const job = group.jobs.find((j) => j.to && [j.title.en, j.title.te].some((name) => [said, command].includes(norm(name))));
    const first = group.jobs.find((j) => j.to);
    const chosen = job ?? (first && [group.title.en, group.title.te].some((name) => [said, command].includes(norm(name))) ? first : null);
    if (chosen?.to) return { to: chosen.to, title: chosen.title, search: chosen.search };
  }
  for (const area of reachAreasFor(kind)) {
    for (const item of area.items)
      if (item.to && [item.title.en, item.title.te, itemBenefit(item).en, itemBenefit(item).te].some((name) => norm(name) === said))
        return { to: item.to, title: item.title, search: itemSearch(area, item) };
    const first = area.items.find((i) => i.to);
    if (first?.to && [area.title.en, area.title.te, areaBenefit(area).en, areaBenefit(area).te].some((name) => norm(name) === said))
      return { to: first.to, title: area.title, search: itemSearch(area, first) };
  }
  return null;
}

/** The role's button whose name best matches what was said (all words of a short name, or most of a long one). */
export function bestAction(text: string, kind: string): AppAction | null {
  const said = norm(text);
  const saidWords = new Set(said.split(" "));
  let best: AppAction | null = null,
    bestScore = 0;
  for (const area of reachAreasFor(kind)) {
    for (const item of area.items) {
      if (!item.to) continue;
      for (const name of [item.title.en, item.title.te, itemBenefit(item).en, itemBenefit(item).te, area.title.en, area.title.te]) {
        const words = norm(name)
          .split(" ")
          .filter((w) => w.length > 1 && w !== "&" && w !== "and");
        if (!words.length) continue;
        const hit = words.filter(
          (w) => saidWords.has(w) || (NON_ASCII.test(w) && said.includes(w)),
        ).length;
        const score =
          hit / words.length + (name === item.title.en || name === item.title.te ? 0.01 : 0);
        if (hit > 0 && score >= 0.5 && score > bestScore) {
          best = exactAction(itemBenefit(item).en, kind) ?? { to: item.to, title: item.title, search: itemSearch(area, item) };
          bestScore = score;
        }
      }
    }
  }
  return best;
}

export const mapsUrl = (place: PlaceKind) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${place} near me`)}`;
export const googleUrl = (q: string) => `https://www.google.com/search?q=${encodeURIComponent(q)}`;
/** Gemini answer for a medicine question: Google's AI Mode (Gemini), no sign-in needed. */
export const geminiUrl = (q: string) =>
  `https://www.google.com/search?udm=50&q=${encodeURIComponent(q)}`;
/** Justdial listing for a search in a town, e.g. ("hospitals", "Karimnagar") → justdial.com/Karimnagar/Hospitals. */
export function justdialUrl(q: string, town: string): string {
  const slug = (x: string) =>
    x
      .trim()
      .replace(/[^\p{L}\p{N}\s&]/gu, " ")
      .replace(/\s+/g, "-")
      .replace(/^-|-$/g, "");
  const cap = (x: string) =>
    x.replace(/(^|-)(\p{L})/gu, (_, d: string, c: string) => d + c.toUpperCase());
  const t = cap(slug(town || DEFAULT_TOWN)),
    what = cap(slug(q));
  return what
    ? `https://www.justdial.com/${encodeURIComponent(t)}/${encodeURIComponent(what)}`
    : `https://www.justdial.com/${encodeURIComponent(t)}`;
}
/** Pilot town; each phone can change it (remembered on the phone only). */
export const DEFAULT_TOWN = "Karimnagar";
export const TOWN_KEY = "rxf-town";
export function savedTown(): string {
  try {
    return localStorage.getItem(TOWN_KEY)?.trim() || DEFAULT_TOWN;
  } catch {
    return DEFAULT_TOWN;
  }
}
export function saveTown(town: string) {
  try {
    localStorage.setItem(TOWN_KEY, town.trim().slice(0, 40));
  } catch {
    /* storage blocked */
  }
}

export const PLACE_NAME: Record<PlaceKind, T> = {
  hospital: p("hospitals", "ఆసుపత్రులు"),
  lab: p("labs", "ల్యాబ్‌లు"),
  pharmacy: p("medical shops", "మెడికల్ షాపులు"),
  doctor: p("doctors", "డాక్టర్లు"),
  "blood bank": p("blood banks", "బ్లడ్ బ్యాంకులు"),
  "scan centre": p("scan centres", "స్కాన్ సెంటర్లు"),
  ambulance: p("ambulance services", "అంబులెన్స్ సేవలు"),
};

export const sayUi = {
  title: p("Say it", "చెప్పండి"),
  hintPatient: p(
    'Tap the mic and say what you need: "Send my prescription to Sai Medicals", "Order Dolo 650 2 strips", "Lab near me".',
    'మైక్ నొక్కి మీకు కావాల్సింది చెప్పండి: "నా ప్రిస్క్రిప్షన్ సాయి మెడికల్స్‌కి పంపు", "Dolo 650 2 ఆర్డర్", "దగ్గరలో ల్యాబ్".',
  ),
  hintVisitor: p(
    'Tap the mic and ask: "Apollo hospital address", "Dolo 650 uses", "Lab near me".',
    'మైక్ నొక్కి అడగండి: "అపోలో ఆసుపత్రి చిరునామా", "Dolo 650 ఉపయోగాలు", "దగ్గరలో ల్యాబ్".',
  ),
  hintBusiness: p(
    'Tap the mic and say the job: "GST invoice", "Shortage list", "Stock". The right page opens.',
    'మైక్ నొక్కి పని చెప్పండి: "GST ఇన్వాయిస్", "కొరత జాబితా", "స్టాక్". సరైన పేజీ తెరుచుకుంటుంది.',
  ),
  speak: p("Speak", "మాట్లాడండి"),
  listening: p("Listening… speak now", "వింటోంది… ఇప్పుడు మాట్లాడండి"),
  typeHere: p("Or type here", "లేదా ఇక్కడ టైప్ చేయండి"),
  go: p("Go", "వెళ్ళు"),
  photo: p("Prescription photo", "ప్రిస్క్రిప్షన్ ఫోటో"),
  camera: p("Camera", "కెమెరా"),
  fromPhone: p("PDF / Files", "PDF / ఫైల్స్"),
  gallery: p("Gallery", "గ్యాలరీ"),
  badFile: p("Choose a photo or a PDF (up to 10 MB).", "ఫోటో లేదా PDF ఎంచుకోండి (10 MB వరకు)."),
  photoReady: p(
    "Photo ready. Say or pick the shop.",
    "ఫోటో సిద్ధం. షాప్ పేరు చెప్పండి లేదా ఎంచుకోండి.",
  ),
  noVoice: p(
    "This phone's browser cannot listen. Please type instead.",
    "ఈ ఫోన్ బ్రౌజర్ వినలేదు. దయచేసి టైప్ చేయండి.",
  ),
  voiceFailed: p(
    "Did not catch that. Tap the mic and try again.",
    "వినిపించలేదు. మైక్ నొక్కి మళ్ళీ ప్రయత్నించండి.",
  ),
  heard: p("You said:", "మీరు చెప్పింది:"),
  pickShop: p("Which shop?", "ఏ షాప్?"),
  noShops: p(
    "You have not joined a shop yet. Ask your chemist for their shop code.",
    "మీరు ఇంకా ఏ షాప్‌లోనూ చేరలేదు. మీ కెమిస్ట్‌ను షాప్ కోడ్ అడగండి.",
  ),
  myShops: p("My shops", "నా షాపులు"),
  sendRxQ: p(
    "Send this prescription to {shop} for {days}?",
    "ఈ ప్రిస్క్రిప్షన్‌ను {shop}కి {days} పంపాలా?",
  ),
  needPhoto: p(
    "Take or choose the prescription photo first.",
    "ముందు ప్రిస్క్రిప్షన్ ఫోటో తీయండి లేదా ఎంచుకోండి.",
  ),
  rxConsent: p(
    "Tapping Send saves this photo in your private records and lets only this shop see it for the days chosen. You can stop sharing any time in My Records.",
    "పంపండి నొక్కితే ఈ ఫోటో మీ ప్రైవేట్ రికార్డుల్లో సేవ్ అవుతుంది, ఎంచుకున్న రోజులు ఈ షాప్ మాత్రమే చూడగలదు. నా రికార్డుల్లో ఎప్పుడైనా ఆపవచ్చు.",
  ),
  send: p("Send", "పంపండి"),
  sending: p("Sending…", "పంపుతోంది…"),
  rxSent: p(
    "Sent ✅ {shop} can see your prescription now.",
    "పంపాం ✅ {shop} ఇప్పుడు మీ ప్రిస్క్రిప్షన్ చూడగలదు.",
  ),
  orderQ: p("Send this medicine request to {shop}?", "ఈ మందుల అభ్యర్థనను {shop}కి పంపాలా?"),
  orderSent: p(
    "Request sent ✅ {shop} will reply in the app (My shops).",
    "అభ్యర్థన పంపాం ✅ {shop} యాప్‌లో జవాబిస్తుంది (నా షాపులు).",
  ),
  emergency: p("Emergency? Call 108 now.", "అత్యవసరమా? ఇప్పుడే 108కి కాల్ చేయండి."),
  call108: p("Call 108", "108కి కాల్"),
  near: p("Showing {place} near you on the map.", "మీ దగ్గర {place} మ్యాప్‌లో చూపిస్తోంది."),
  openMap: p("Open map", "మ్యాప్ తెరవండి"),
  opening: p("Opening {page}…", "{page} తెరుస్తోంది…"),
  open: p("Open", "తెరవండి"),
  ask: p("Look it up:", "వెతకండి:"),
  google: p("Google", "Google"),
  gemini: p("Gemini (Google AI)", "Gemini (Google AI)"),
  sendingTo: p("Search {site}", "{site}లో వెతకండి"),
  noTask: p("I could not match an app task. Try a button name, or choose a job on this page.", "యాప్ పని గుర్తించలేకపోయాను. బటన్ పేరు చెప్పండి లేదా ఈ పేజీలో పని ఎంచుకోండి."),
  outside: p("Search outside the app (optional)", "యాప్ బయట వెతకండి (ఐచ్ఛికం)"),
  justdial: p("Justdial", "Justdial"),
  town: p("Town for Justdial", "Justdial కోసం ఊరు"),
  failed: p(
    "Could not send. Check the internet and try again.",
    "పంపలేకపోయాం. ఇంటర్నెట్ చూసి మళ్ళీ ప్రయత్నించండి.",
  ),
  cancel: p("Cancel", "రద్దు"),
  privacy: p(
    "Your voice is turned into text by your phone's browser (Google). Photos are never sent to AI.",
    "మీ మాటను మీ ఫోన్ బ్రౌజర్ (Google) టెక్స్ట్‌గా మారుస్తుంది. ఫోటోలు ఏ AIకీ పంపబడవు.",
  ),
};
export const fill = (s: string, v: Record<string, string>) =>
  s.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? "");


/** Examples must belong to the selected role and resolve to real task buttons. */
export const ROLE_VOICE_EXAMPLES: Record<string, readonly T[]> = {
  hospital: [
    p("Update hospital details", "ఆసుపత్రి వివరాలు మార్చండి"),
    p("Complete a lab test", "ల్యాబ్ పరీక్ష పూర్తి చేయండి"),
  ],
  clinic: [
    p("Update my public details", "నా వివరాలు మార్చండి"),
    p("Add or find a patient", "పేషెంట్ చేర్చండి, వెతకండి"),
  ],
  distributor: [
    p("Collect my dues", "నా బాకీలు వసూలు"),
    p("Share my stock file", "నా సరుకు ఫైల్ పంచండి"),
  ],
};
export function sayHint(kind: string): T {
  const examples = ROLE_VOICE_EXAMPLES[kind];
  if (examples) return p(
    "Tap the mic and say a task: " + examples.map((x) => "“" + x.en + "”").join(", ") + ".",
    "మైక్ నొక్కి పని చెప్పండి: " + examples.map((x) => "“" + x.te + "”").join(", ") + ".",
  );
  return kind === "patient" ? sayUi.hintPatient : kind === "visitor" ? sayUi.hintVisitor : sayUi.hintBusiness;
}
