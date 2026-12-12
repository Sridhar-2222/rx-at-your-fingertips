// v17 (owner, 26 Nov 2026: "quick messages, passenger self registration"): during a confirmed ride the passenger's
// replies (1–5 or own words) go to the driver's app; REGISTER gives an app passenger code (auto_wa_register_svc).
// v15 (owner, 26 Nov 2026: "Without bot support, there is no fun in trying app" → "Same number"): book an auto on the
// shops WhatsApp number. AUTO / ఆటో / 🛺 → where to? (number, typed place, or voice note) → "Send location" button →
// nearby drivers' apps ring → the passenger hears back here (driver coming + PIN, trip started, done, no auto).
// Rides only: nothing medicine-related. Pure logic: every database / Meta / speech call goes through AutoOps.
// The ride state lives in the ride itself (public.ride_requests), so no wa_pending row is used.
import type { Inbound, Lang, Out } from "./bot.ts";

export type Ride = { id: string; status: string; destination_name: string | null; ride_code: string };
export type AutoNews = { ride_id: string; phone: string; event: string; ride_code: string; destination_name: string | null;
  driver_name: string | null; driver_name_te: string | null; auto_number: string | null; driver_phone: string | null };
export type AutoOps = {
  /** Ride waiting for a destination or a location pin (AWAITING_LOCATION), or null. */
  awaiting(n: string): Promise<Ride | null>;
  /** Ride already searching or confirmed (last 30 minutes), or null. */
  open(n: string): Promise<Ride | null>;
  book(n: string, said: string | null, place: string | null): Promise<Ride>;
  setPlace(rideId: string, place: string): Promise<Ride | null>;
  /** Number of drivers alerted (0 = no auto nearby; the ride is closed). */
  search(rideId: string, lat: number, lng: number): Promise<number>;
  /** Pickup by place name (no location needed): search from that place's map point (auto_places). null = unknown place. */
  fromPlace(rideId: string, place: string): Promise<number | null>;
  /** How far drivers are searched (dispatch_settings.search_radius_m), in km. */
  radiusKm(): Promise<number>;
  cancel(n: string): Promise<boolean>;
  /** Voice note → words (Telugu). null when speech is not set up; "" when nothing was heard. */
  hear(mediaId: string, phoneNumberId: string | null): Promise<string | null>;
  /** v17: a message to the driver of this number's confirmed ride. */
  say(n: string, body: string): Promise<{ ok: boolean; reason?: string }>;
  /** v17: app passenger code for this WhatsApp number (new or existing). */
  register(n: string, name: string | null): Promise<{ ok: boolean; code?: string; new?: boolean; reason?: string }>;
  /** v36d: this number has booked an auto before (ride_requests.passenger_phone), so it is a passenger. */
  isPassenger?(n: string): Promise<boolean>;
  /** v51: the published full-screen booking page (WhatsApp Flow "auto_book"), or null = the chat question as before. */
  flowId?(name: "auto_book" | "auto_page"): Promise<string | null>;
};

// Same places as the auto app (fingertip-auto-dispatch android-driver/www/app.js PLACES and the dispatch function).
export const PLACES: Record<string, { te: string; en: string; say: string[] }> = {
  KOTHIRAMPUR: { te: "కోతిరాంపూర్", en: "Kothirampur", say: ["కోతిరాంపూర్", "కొత్తిరాంపూర్", "కొత్తరాంపూర్", "kothirampur", "kotirampur"] },
  ALGUNUR: { te: "అలుగునూరు", en: "Algunur", say: ["అలుగునూరు", "అలుగునూర్", "అల్గునూర్", "algunur", "alugunur"] },
  BUS_STAND: { te: "కరీంనగర్ బస్ స్టాండ్", en: "Karimnagar Bus Stand", say: ["బస్ స్టాండ్", "బస్టాండ్", "బస్సు స్టాండ్", "బస్ స్టేషన్", "bus stand", "busstand", "bus station"] },
  CIVIL_HOSPITAL: { te: "సివిల్ హాస్పిటల్", en: "Civil Hospital", say: ["సివిల్ హాస్పిటల్", "సివిల్ ఆసుపత్రి", "ప్రభుత్వ ఆసుపత్రి", "పెద్దాసుపత్రి", "civil hospital", "government hospital", "govt hospital"] },
  KAMAN: { te: "కమాన్", en: "Kaman", say: ["కమాన్", "కమాను", "kaman", "kamaan"] },
  HUSNABAD: { te: "హుస్నాబాద్", en: "Husnabad", say: ["హుస్నాబాద్", "హుస్నాబాదు", "husnabad"] },
};
export const PLACE_KEYS = Object.keys(PLACES);
const KEYS = PLACE_KEYS;

const norm = (s: string) => (s || "").normalize("NFC").toLowerCase().replace(/[​-‍﻿]/g, "").replace(/[^\p{L}\p{M}\p{N}]+/gu, "");
/** A place key from typed or spoken words ("బస్ స్టాండ్ కి ఆటో", "kaman"), or null. */
export function matchPlace(text: string): string | null {
  const t = norm(text);
  if (!t) return null;
  let best: { key: string; pos: number } | null = null;
  for (const [key, p] of Object.entries(PLACES)) {
    for (const a of p.say) {
      const pos = t.lastIndexOf(norm(a));
      if (pos >= 0 && (!best || pos > best.pos)) best = { key, pos };
    }
  }
  return best?.key ?? null;
}
export const isAutoWord = (text: string) => /^(auto|auto ?ai|ఆటో ?ai|ఆటో ?ఏఐ|auto friend|ride|ఆటో|ఆటొ|🛺|auto kavali|ఆటో కావాలి)$/i.test(text.trim());
/** "ఆటో" / "auto" anywhere in a short message, e.g. "బస్ స్టాండ్ కి ఆటో కావాలి". */
const mentionsAuto = (text: string) => text.length <= 80 && /(^|[^a-z])auto([^a-z]|$)|ఆటో|🛺/i.test(text);
export const isCancel = (text: string) => { const n = norm(text); return n.length <= 30 && ["రద్దు", "క్యాన్సిల్", "cancel", "raddu"].some((w) => n.startsWith(norm(w))); };

const T = (lang: Lang, te: string, en: string) => (lang === "te" ? te : en);
// v36b: a destination is a known key OR the person's own words (any place: owner, 30 Nov 2026 "Destinations are limited").
const placeName = (lang: Lang, key: string | null) => { const p = key ? PLACES[key] : null; return p ? T(lang, p.te, p.en) : key || T(lang, "మీరు చెప్పిన చోటు", "your place"); };

/** Words that are never a destination (they belong to the rest of the bot). */
const NOT_A_PLACE = /^(0|hi|hello|hey|menu|namaste|నమస్తే|హాయ్|stop|start|help|english|telugu|తెలుగు|demo|hdemo|hotel|shop|my ?shop|myshop|seva|సేవ|jobs?|post job|my jobs|health jobs|today|money|dues|staff|gst|my papers|vault|my store|file ?bank|ఫైల్ బ్యాంక్|hospitals?|ambulance|108|102|later|register|link.*|yes|no|ok|okay|sare|సరే|bharos[ea]( ?ai)?|భరోసే( ?ai)?|భరోసా|sanat?han?a?( ?ai)?|bhakth?ula sthalam|bhakth?ulu|games?|fun|ananda( vedika)?|temple|gudi)$/i;
const FILLER = /\s*(?:కి|కు|కీ|ki|ku|to|ఆటో|auto|కావాలి|kavali|please|వెళ్ళాలి|వెళ్లాలి|వెళ్ళాలి\.?)\s*$/i;
/** v36b: the person's own words as a destination ("Manakondur", "రేకుర్తి కి ఆటో"), or null when it is not a place. */
export function freePlace(text: string): string | null {
  let t = (text || "").normalize("NFC").replace(/[\u200B-\u200D\uFEFF]/g, "").replace(/\s+/g, " ").trim();
  if (NOT_A_PLACE.test(t)) return null;
  for (let i = 0; i < 3 && FILLER.test(t); i++) t = t.replace(FILLER, "").trim();
  t = t.replace(/^(?:to|go to|ఆటో|auto)\s+/i, "").trim();
  if (t.length < 2 || t.length > 40 || !/\p{L}/u.test(t) || /https?:|www\.|@/i.test(t) || NOT_A_PLACE.test(t)) return null;
  return t;
}

// v39 (owner, 30 Nov 2026: "keep it as simple as the chatbot's statements"): one line, no lists. Place numbers 1–6 and
// CANCEL still work; they are just not printed.
export function askPlace(lang: Lang, heardNothing = false): string {
  return T(lang, `${heardNothing ? "🙉 వినిపించలేదు. " : ""}🛺 ఎక్కడికి వెళ్ళాలి? టైప్ చేయండి లేదా 🎤 చెప్పండి.`,
    `${heardNothing ? "🙉 Didn't catch that. " : ""}🛺 Where to? Type it or 🎤 say it.`);
}
/** Where are you now? A place number (no location needed), or the "Send location" button for the exact spot. */
export const askLocation = (lang: Lang, key: string | null): Out => ({ askLocation: true, text: T(lang,
  `📍 ${placeName("te", key)} కి ఆటో. క్రింద "Send location" నొక్కండి. (మీ నంబర్ డ్రైవర్‌కి మాత్రమే)`,
  `📍 Auto to ${placeName("en", key)}. Tap "Send location" below. (Your number goes only to your driver)`) });

const say = (lang: Lang, te: string, en: string): Out[] => [{ text: T(lang, te, en) }];

/** v17: ready messages a passenger can send the driver during the ride (reply the number). */
export const QUICK: [string, string][] = [
  ["నేను కింద / బయట ఉన్నాను", "I'm downstairs / outside"],
  ["5 నిమిషాల్లో వస్తాను", "Coming in 5 minutes"],
  ["మీరు ఎక్కడ ఉన్నారు?", "Where are you?"],
  ["గేట్ దగ్గర ఉన్నాను", "I'm at the gate"],
  ["దయచేసి కాల్ చేయండి", "Please call me"],
];
/** Words that belong to the rest of the bot, never relayed to the driver. */
const NOT_FOR_DRIVER = /^(0|hi|hello|hey|menu|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు|demo|hdemo|shop|my ?shop|seva|సేవ|hotel|register|later|my bookings|cancel booking)$/i;
const isRegister = (text: string) => /^(register|రిజిస్టర్|join auto|ఆటో యాప్)(?:\s+(.{2,40}))?$/i.exec(text.trim());
export const APK_URL = "https://github.com/Sridhar-2222/fingertip-auto-dispatch/releases/download/test-app/fingertip-auto.apk";

/** Returns the reply, or undefined when this message is not about autos (shops / seva / menu handle it). */
export async function handleAutos(m: Inbound, lang: Lang, ops: AutoOps): Promise<Out[] | undefined> {
  const n = m.from;
  const text = m.text.trim();

  // v51: the full-screen booking page came back with "where to" → same as typing the place.
  if (m.flow?.token === BOOK_TOKEN) {
    const said = (m.flow.data.to ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
    const o = await ops.open(n);
    if (o?.status === "CONFIRMED") return say(lang, "మీ ఆటో ఇప్పటికే బుక్ అయింది. రద్దు చేయడానికి \"రద్దు\" పంపండి.", "Your auto is already booked. Send CANCEL to cancel.");
    if (o?.status === "SEARCHING") return say(lang, "ఇంకా ఆటో కోసం వెతుకుతున్నాం, కొద్ది సెకన్లు ఆగండి.", "Still looking for your auto, please wait a few seconds.");
    return pick(n, lang, ops, said, said ? matchPlace(said) ?? freePlace(said) : null, false);
  }

  // A location pin: start the search for the ride waiting for it.
  if (m.kind === "location" && m.loc) {
    const w = await ops.awaiting(n);
    if (!w) {
      const o = await ops.open(n);
      if (o?.status === "SEARCHING") return say(lang, "ఇంకా ఆటో కోసం వెతుకుతున్నాం, కొద్ది సెకన్లు ఆగండి.", "Still looking for your auto, please wait a few seconds.");
      if (o?.status === "CONFIRMED") return say(lang, "మీ ఆటో ఇప్పటికే బుక్ అయింది. రద్దు చేయడానికి \"రద్దు\" పంపండి.", "Your auto is already booked. Send CANCEL to cancel.");
      return [{ text: askPlace(lang) }];
    }
    if (!w.destination_name) return [{ text: askPlace(lang) }];
    return searched(lang, ops, await ops.search(w.id, m.loc.lat, m.loc.lng));
  }

  // A voice note: the place they said (voice notes are only used for autos).
  if (m.kind === "audio" && m.media) {
    const heard = await ops.hear(m.media.id, m.phoneNumberId);
    if (heard === null) return say(lang, "🛺 ఆటో కోసం AUTO అని టైప్ చేయండి, తర్వాత చోటు సంఖ్య పంపండి.", "🛺 For an auto, type AUTO, then reply with the place number.");
    if (isCancel(heard)) return cancel(n, lang, ops);
    return pick(n, lang, ops, heard, matchPlace(heard) ?? freePlace(heard), true);
  }

  if (!text) return undefined;
  // v17: REGISTER [name] → this number's app passenger code.
  const reg = isRegister(text);
  if (reg) {
    const r = await ops.register(n, reg[2]?.trim() || m.name || null);
    if (!r.ok) return say(lang, "ఈ నంబర్‌తో నమోదు కుదరదు (భారత మొబైల్ నంబర్ కావాలి).", "This number can't be registered (an Indian mobile number is needed).");
    const ten = n.replace(/^91/, "");
    return say(lang,
      `✅ ${r.new ? "నమోదు అయింది" : "మీ కోడ్"}! Fingertip ఆటోలో ప్రయాణికుడిగా చేరండి:\n1. లింక్: ${APK_URL}\n2. "🧍 ప్రయాణికుడు" ఎంచుకోండి\n3. ఫోన్: *${ten}* · కోడ్: *${r.code}*\n(వాట్సాప్‌లో బుక్ చేయడానికి AUTO పంపితే చాలు.)`,
      `✅ ${r.new ? "Registered" : "Your code"}! Join Fingertip Auto as a passenger:\n1. Link: ${APK_URL}\n2. Choose "🧍 Passenger"\n3. Phone: *${ten}* · Code: *${r.code}*\n(To book on WhatsApp, just send AUTO.)`);
  }
  if (isAutoWord(text)) {
    const o = await ops.open(n);
    if (o?.status === "CONFIRMED") return say(lang, "మీ ఆటో ఇప్పటికే బుక్ అయింది. రద్దు చేయడానికి \"రద్దు\" పంపండి.", "Your auto is already booked. Send CANCEL to cancel.");
    if (o?.status === "SEARCHING") return say(lang, "ఇంకా ఆటో కోసం వెతుకుతున్నాం, కొద్ది సెకన్లు ఆగండి.", "Still looking for your auto, please wait a few seconds.");
    await ops.book(n, null, null);
    return [await askWhere(lang, ops)];
  }

  const w = await ops.awaiting(n);
  if (isCancel(text)) {
    if (w || await ops.open(n)) return cancel(n, lang, ops);
    return undefined;
  }
  // v17: during a confirmed ride, 1–5 or the passenger's own short words go to the driver's app.
  if (!w && !NOT_FOR_DRIVER.test(text) && text.length <= 200 && !(/^\d+$/.test(text) && !/^[1-5]$/.test(text))) {
    const o = await ops.open(n);
    if (o?.status === "CONFIRMED") {
      const q = /^[1-5]$/.test(text) ? QUICK[Number(text) - 1]! : null;
      const body = q ? `${q[0]} · ${q[1]}` : text;
      const r = await ops.say(n, body);
      if (r.ok) return say(lang, `✅ డ్రైవర్‌కి పంపాం: "${q ? q[0] : text}"`, `✅ Sent to your driver: "${q ? q[1] : text}"`);
      if (r.reason === "too_many") return say(lang, "చాలా మెసేజ్‌లు పంపారు. డ్రైవర్‌కి కాల్ చేయండి.", "Too many messages. Please call the driver.");
    }
  }
  if (w && !w.destination_name) {
    const num = /^[1-9]$/.test(text) ? KEYS[Number(text) - 1] ?? null : null;
    const key = num ?? matchPlace(text) ?? (/^\d+$/.test(text) ? null : freePlace(text));
    if (key) return pick(n, lang, ops, text, key, false, w);
    // Bot words (Hi, menu, JOBS …) leave the auto question and go to the rest of the bot.
    if (NOT_A_PLACE.test(text.trim())) return undefined;
    return [{ text: askPlace(lang) }];
  }
  // Pickup by place name: the destination is set and the ride waits for where the passenger is.
  if (w && w.destination_name) {
    const num = /^[1-9]$/.test(text) ? KEYS[Number(text) - 1] ?? null : null;
    const key = num ?? matchPlace(text);
    if (key) {
      const k = await ops.fromPlace(w.id, key);
      if (k !== null) return searched(lang, ops, k);
    }
    // A wrong number gets the question again; other words (menu, shop words) go to the rest of the bot.
    if (/^\d{1,2}$/.test(text)) return [askLocation(lang, w.destination_name)];
    // v36b: a pickup place we have no map point for → the location pin works anywhere.
    if (freePlace(text)) return [{ askLocation: true, text: T(lang,
      `📍 "${freePlace(text)}" మా జాబితాలో లేదు. క్రింద "Send location" నొక్కండి.`,
      `📍 "${freePlace(text)}" isn't on our map. Tap "Send location" below.`) }];
  }
  // "బస్ స్టాండ్ కి ఆటో కావాలి" in one message (needs both "auto" and a known place, so shop names stay with shops).
  if (mentionsAuto(text)) {
    // v36c: any place in one line ("auto to busstand", "రేకుర్తి కి ఆటో") → straight to "Send location".
    const key = matchPlace(text) ?? oneLinePlace(text);
    if (key) {
      const o = await ops.open(n);
      if (o?.status === "CONFIRMED") return say(lang, "మీ ఆటో ఇప్పటికే బుక్ అయింది. రద్దు చేయడానికి \"రద్దు\" పంపండి.", "Your auto is already booked. Send CANCEL to cancel.");
      if (o?.status === "SEARCHING") return say(lang, "ఇంకా ఆటో కోసం వెతుకుతున్నాం, కొద్ది సెకన్లు ఆగండి.", "Still looking for your auto, please wait a few seconds.");
      return pick(n, lang, ops, text, key, false, w);
    }
  }
  return undefined;
}

/** v36c (owner, 30 Nov 2026: "auto to busstand" as one message): the place in a one-line auto request, or null.
 *  Only clear shapes count — "auto to X", "auto for X", "ఆటో X కి", "X కి ఆటో (కావాలి)", "X to auto" — so a shop
 *  name that merely contains "auto" (e.g. "Sri Auto Parts") is never taken as a ride. */
export function oneLinePlace(text: string): string | null {
  const t = (text || "").normalize("NFC").replace(/[​-‍﻿]/g, "").replace(/\s+/g, " ").trim();
  if (t.length > 80) return null;
  const shapes = [
    /^(?:i\s+)?(?:need|want)?\s*(?:an?\s+)?(?:auto|ఆటో|🛺)\s+(?:to|for|till)\s+(.+?)(?:\s+please)?$/i,
    /^(?:auto|ఆటో|🛺)\s+(.+?)\s*(?:కి|కు|కీ|ki|ku)(?:\s+(?:కావాలి|kavali|వెళ్ళాలి|వెళ్లాలి))?$/i,
    /^(.+?)\s*(?:కి|కు|కీ|ki|ku|to)\s+(?:auto|ఆటో|🛺)(?:\s+(?:కావాలి|kavali|please|వెళ్ళాలి|వెళ్లాలి))?$/i,
  ];
  for (const re of shapes) {
    const m = re.exec(t);
    if (m) return freePlace(m[1]!);
  }
  return null;
}

async function pick(n: string, lang: Lang, ops: AutoOps, said: string, key: string | null, spoken: boolean, waiting?: Ride | null): Promise<Out[]> {
  if (!key) {
    if (said) await ops.book(n, said, null);   // keep the words, to add place names later
    return [{ text: askPlace(lang, spoken && !said) }];
  }
  const w = waiting === undefined ? await ops.awaiting(n) : waiting;
  const r = w && !w.destination_name ? await ops.setPlace(w.id, key) : await ops.book(n, said || null, key);
  return [askLocation(lang, r?.destination_name ?? key)];
}

async function searched(lang: Lang, ops: AutoOps, k: number): Promise<Out[]> {
  if (!k) {
    const km = await ops.radiusKm();
    return say(lang, `😔 క్షమించండి, ఇప్పుడు ${km} కి.మీ. లోపల ఖాళీ ఆటోలు లేవు. కొద్దిసేపటి తర్వాత మళ్ళీ AUTO పంపండి.`,
      `😔 Sorry, no free autos within ${km} km right now. Send AUTO again in a few minutes.`);
  }
  return say(lang, `🔔 దగ్గరలో ఉన్న ${k} ఆటోలకు చెప్పాము. 30 సెకన్లలో తెలియజేస్తాం.`, `🔔 We alerted ${k} nearby auto${k === 1 ? "" : "s"}. We'll tell you within 30 seconds.`);
}

async function cancel(n: string, lang: Lang, ops: AutoOps): Promise<Out[]> {
  const ok = await ops.cancel(n);
  return say(lang, ok ? "❌ మీ రైడ్ రద్దు చేశాము." : "రద్దు చేయడానికి రైడ్ ఏదీ లేదు.", ok ? "❌ Your ride is cancelled." : "You have no ride to cancel.");
}

/** v17: a driver's message to the passenger (from the driver app). */
export function driverMsgText(driver: string | null, body: string): string {
  return `🛺 ${driver || "డ్రైవర్ / Driver"}: ${body}`.slice(0, 1000);
}

/** News from the timer (auto_wa_due_svc): one message to the passenger. Telugu first, English second. */
/** News from the timer (auto_wa_due_svc): one short message to the passenger, Telugu and English together (the timer
 *  does not know the language). v39: no lists — quick replies 1–5 and any typed words still reach the driver. */
export function newsText(x: AutoNews): string | null {
  const pin = x.ride_code.split("").join(" ");
  const who = x.driver_name_te || x.driver_name || "";
  const auto = x.auto_number ?? "";
  const join = (...parts: string[]) => parts.filter(Boolean).join(" · ");
  switch (x.event) {
    case "CONFIRMED":
      return [join("✅ ఆటో వస్తోంది / Auto coming", who, auto, x.driver_phone ? `📞 +${x.driver_phone}` : ""),
        `🔐 PIN *${pin}* — ఎక్కినప్పుడు చెప్పండి / tell it when you get in`].join("\n");
    case "ARRIVED": return join("📍 డ్రైవర్ వచ్చారు / Driver is here", auto, `🔐 PIN *${pin}*`);
    case "STARTED": return [join("🛣️ ట్రిప్ మొదలైంది / Trip started", who, auto), "↪️ కుటుంబానికి ఫార్వర్డ్ చేయండి / Forward this to family"].join("\n");
    case "COMPLETED": return "🙏 చేరుకున్నారు, ధన్యవాదాలు! / Reached, thank you!";
    case "NO_AUTO": return "😔 ఆటో దొరకలేదు, కొద్దిసేపటికి మళ్ళీ చెప్పండి. / No auto free, try again in a few minutes.";
    case "CANCELLED": return "❌ రైడ్ రద్దయింది. / Ride cancelled.";
  }
  return null;
}

// v36d (owner, 30 Nov 2026: "if our customer has logged in as auto search, that is passenger, he'll keep logging in as a
// passenger, and next service he will be able to get through direct voice or type search for auto services instead of a
// generic menu"). A number that has booked before gets the auto question on Hi, and a place in its own words (typed, or
// a voice note that became words) books at once. 0 / MENU still shows every service.
const HOME_GREET = /^(hi+|hello|hey|hai|namaste|namaskaram|start|నమస్తే|నమస్కారం|హాయ్|హలో|హాయ్ అండి)[.!\s]*$/i;
const NOT_HOME = /^(save|unlink|order|register|undo|stop|help|join|cancel|later|apply|post|close|shortlist|share|yes|no)\b|^(?=.*\d)[A-Z0-9]{4}-?[A-Z0-9]{4}$/i;
export function askHome(lang: Lang): string {
  return T(lang,
    "🛺 నమస్తే! ఎక్కడికి వెళ్ళాలి? టైప్ చేయండి లేదా 🎤 చెప్పండి. (అన్ని సేవలు: 0)",
    "🛺 Hello! Where to? Type it or 🎤 say it. (All services: 0)");
}
/** v36d: the passenger's own home. Runs late in the chain, after every other service has had its chance. */
export async function passengerHome(m: Inbound, lang: Lang, ops: AutoOps): Promise<Out[] | undefined> {
  const text = (m.text || "").trim();
  if (!text || !ops.isPassenger || NOT_HOME.test(text) || /^\d+$/.test(text)) return undefined;
  const greet = HOME_GREET.test(text);
  const place = greet ? null : matchPlace(text) ?? freePlace(text);
  if (!greet && !place) return undefined;
  if (!(await ops.isPassenger(m.from))) return undefined;
  if (await ops.open(m.from)) return undefined;   // a ride in progress keeps its own replies
  if (greet) return undefined;   // v61: Hi is the native list (homemenu.ts); a place in its own words still books
  return pick(m.from, lang, ops, text, place, false);
}

/** v51 (owner, 1 Dec 2026: "It should be a completely different experience … A full screen option"): when the booking
 *  page is published and switched on (temple_flows row "auto_book"), AUTO and Hi open it full screen — poster, "where
 *  to", one button. Its answer comes back as flow token auto:book. Otherwise (or if the lookup fails) the chat question. */
export const BOOK_TOKEN = "auto:book";
export const POSTER_URL = "https://raw.githubusercontent.com/Sridhar-2222/rx-at-your-fingertips/main/whatsapp/flows/auto-poster-big.jpg";
export const PAGE_URL = "https://rx-fingertip.lovable.app/auto-book.html";
export async function askWhere(lang: Lang, ops: AutoOps, home = false): Promise<Out> {
  const id = ops.flowId ? await ops.flowId("auto_book").catch(() => null) : null;
  // v56 (owner, 1 Dec 2026: "try it for now"): until the Flow can be published, a button opens our own full-screen booking
  // page inside WhatsApp; it comes back to this chat with "<place> కి ఆటో" (the existing one-line shape). Switch: an enabled temple_flows row "auto_page".
  if (!id && ops.flowId && await ops.flowId("auto_page").catch(() => null))
    return { text: T(lang, home ? "నమస్తే! ఆటో కోసం క్రింద నొక్కండి." : "ఆటో కోసం క్రింద నొక్కండి.", home ? "Hello! Tap below for an auto." : "Tap below for an auto."),
      cta: { button: T(lang, "ఆటో బుక్", "Book auto"), url: PAGE_URL, image: POSTER_URL } };
  // v51c (owner, 1 Dec 2026: "not to change the screen, but to fill the screen with a larger poster"): until the page can be
  // published, the question comes as the caption of a large 4:5 poster (fills the chat width; tap = full screen).
  if (!id) return { image: { link: POSTER_URL, caption: home ? askHome(lang) : askPlace(lang) } };
  return { text: T(lang, home ? "నమస్తే! ఆటో కోసం క్రింద నొక్కండి." : "ఆటో కోసం క్రింద నొక్కండి.", home ? "Hello! Tap below for an auto." : "Tap below for an auto."),
    flow: { id, token: BOOK_TOKEN, cta: T(lang, "ఆటో బుక్", "Book auto"), screen: "BOOK",
      data: { note: T(lang, "మీ నంబర్ మీ డ్రైవర్‌కి మాత్రమే. (అన్ని సేవలు: 0)", "Your number goes only to your driver. (All services: 0)") } } };
}
