// v25 (owner, 28 Nov 2026: "the full ride must happen inside the WhatsApp bot using menus/buttons; the web page is
// optional only"): Karimnagar Auto end to end in chat, for passengers AND drivers, with reply buttons (max 3).
// v25.1 (owner, after a live ride test, 28 Nov 2026): ONE ask for pickup — a location pin, any typed place (not only
// the suggested ones), or a voice note all start the search right away; no second "village" question. Contact is
// one-way: the driver gets the passenger's number (contact card = Call), but the passenger never gets the driver's
// number — the passenger reaches the driver only by typing a message here, forwarded through the bot.
// Passenger: any message → Book auto / My ride / Cancel ride. Book → share pickup (one of the three ways above) →
// "Finding nearby auto…" → the nearest online drivers get Accept / Skip → first Accept wins, the others get "Ride
// taken" → passenger gets the driver's name (no phone) → Driver coming → Arrived → Ride started → Ride completed.
// Cancel works until the ride starts. Nobody accepts in 3 minutes → Try again.
// Driver: Go online (→ share location) / Go offline / My ride; after Accept: gets the passenger's contact card,
// Arrived → Start ride → Complete ride, then back online. One active ride per passenger and per driver (the database
// enforces both). No fares anywhere.
// Rides live in public.ride_requests (same as the auto app, which keeps working); every call goes through AutoOps
// (ka_wa_* service-role functions, migration 20261128010000_ka_wa_rides). Live replies still only reach the tester list.
import type { Inbound, Lang, Out } from "./bot.ts";

/** A ride as the bot sees it (no PIN, no token, no fare). */
export type Ride = { id: string; status: string; passenger_phone: string; village: string | null; has_pin: boolean;
  lat: number | null; lng: number | null; arrived: boolean; started: boolean;
  driver_phone: string | null; driver_name: string | null; auto_number: string | null };
export type Driver = { id: string; name: string | null; status: string; has_loc: boolean; ride: Ride | null };
export type Offer = { phone: string; name: string | null; km: number | null };
export type AutoNews = { ride_id: string; phone: string; event: string; ride_code: string; destination_name: string | null;
  driver_name: string | null; driver_name_te: string | null; auto_number: string | null; driver_phone: string | null };
export type AutoOps = {
  /** The active driver with this number (and their confirmed ride), or null. */
  driver(n: string): Promise<Driver | null>;
  /** Go online / offline; returns the status now (BUSY stays BUSY). */
  duty(n: string, on: boolean): Promise<string>;
  /** A driver's shared location pin. */
  driverLoc(n: string, lat: number, lng: number): Promise<boolean>;
  /** The passenger's active ride (waiting for details, searching or confirmed), or null. */
  myRide(n: string): Promise<Ride | null>;
  /** A new ride waiting for details; existing = there is already a searching / confirmed one (returned instead). */
  book(n: string): Promise<{ ride: Ride; existing: boolean }>;
  /** Pickup details: the pin and/or the village name. */
  pickup(rideId: string, lat: number | null, lng: number | null, village: string | null): Promise<Ride | null>;
  /** Start the 3-minute search; the drivers offered the ride, nearest first (empty = no auto nearby, ride closed). */
  search(rideId: string): Promise<Offer[]>;
  /** Try again after no auto: a new ride with the same pin and village, or null. */
  retry(n: string): Promise<Ride | null>;
  accept(n: string, rideId: string): Promise<{ ok: boolean; reason?: string; ride?: Ride; others?: string[] }>;
  skip(n: string, rideId: string): Promise<{ ok: boolean; all_declined?: boolean }>;
  step(n: string, rideId: string, step: "arrived" | "start" | "done"): Promise<{ ok: boolean; reason?: string; ride?: Ride }>;
  /** Cancel until the ride starts; driver_phone = the driver to tell. */
  cancel(n: string): Promise<{ ok: boolean; reason?: string; driver_phone?: string | null }>;
  /** Passenger → driver quick message on a confirmed ride (the driver never gets the passenger's number removed; this is
   *  the passenger's only way to reach the driver, since the passenger is not given the driver's number). */
  say(n: string, body: string): Promise<{ ok: boolean; reason?: string }>;
  /** How far drivers are searched, in km. */
  radiusKm(): Promise<number>;
  /** Voice note → words (Telugu). null when speech is not set up; "" when nothing was heard. */
  hear(mediaId: string, phoneNumberId: string | null): Promise<string | null>;
  /** App passenger code for this WhatsApp number (kept from v17). */
  register(n: string, name: string | null): Promise<{ ok: boolean; code?: string; new?: boolean; reason?: string }>;
};

// Same places as the auto app (later.ts uses them for book-for-later).
export const PLACES: Record<string, { te: string; en: string; say: string[] }> = {
  KOTHIRAMPUR: { te: "కోతిరాంపూర్", en: "Kothirampur", say: ["కోతిరాంపూర్", "కొత్తిరాంపూర్", "కొత్తరాంపూర్", "kothirampur", "kotirampur"] },
  ALGUNUR: { te: "అలుగునూరు", en: "Algunur", say: ["అలుగునూరు", "అలుగునూర్", "అల్గునూర్", "algunur", "alugunur"] },
  BUS_STAND: { te: "కరీంనగర్ బస్ స్టాండ్", en: "Karimnagar Bus Stand", say: ["బస్ స్టాండ్", "బస్టాండ్", "బస్సు స్టాండ్", "బస్ స్టేషన్", "bus stand", "busstand", "bus station"] },
  CIVIL_HOSPITAL: { te: "సివిల్ హాస్పిటల్", en: "Civil Hospital", say: ["సివిల్ హాస్పిటల్", "సివిల్ ఆసుపత్రి", "ప్రభుత్వ ఆసుపత్రి", "పెద్దాసుపత్రి", "civil hospital", "government hospital", "govt hospital"] },
  KAMAN: { te: "కమాన్", en: "Kaman", say: ["కమాన్", "కమాను", "kaman", "kamaan"] },
  HUSNABAD: { te: "హుస్నాబాద్", en: "Husnabad", say: ["హుస్నాబాద్", "హుస్నాబాదు", "husnabad"] },
};
export const PLACE_KEYS = Object.keys(PLACES);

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
export const isAutoWord = (text: string) => /^(auto|ride|ఆటో|ఆటొ|🛺|auto kavali|ఆటో కావాలి)$/i.test(text.trim());
export const isCancel = (text: string) => { const n = norm(text); return n.length <= 30 && ["రద్దు", "క్యాన్సిల్", "cancel", "raddu"].some((w) => n.startsWith(norm(w))); };


const T = (lang: Lang, te: string, en: string) => (lang === "te" ? te : en);
const say = (lang: Lang, te: string, en: string, to?: string): Out => ({ ...(to ? { to } : {}), text: T(lang, te, en) });
type Btn = { id: string; title: string };
const btn = (id: string, lang: Lang, te: string, en: string): Btn => ({ id, title: T(lang, te, en) });

// Button ids (WhatsApp sends the id back as the message text). A ride id is a uuid.
export const ID = { book: "KA_BOOK", my: "KA_MY", cancel: "KA_CANCEL", on: "KA_ON", off: "KA_OFF", retry: "KA_RETRY", more: "KA_MORE" } as const;
const RIDE_BTN = /^KA_(ACC|SKIP|ARR|START|DONE):([0-9a-f-]{36})$/i;

const B = {
  book: (l: Lang) => btn(ID.book, l, "🛺 ఆటో బుక్", "🛺 Book auto"),
  my: (l: Lang) => btn(ID.my, l, "📍 నా రైడ్", "📍 My ride"),
  cancel: (l: Lang) => btn(ID.cancel, l, "❌ రైడ్ రద్దు", "❌ Cancel ride"),
  on: (l: Lang) => btn(ID.on, l, "🟢 ఆన్‌లైన్", "🟢 Go online"),
  off: (l: Lang) => btn(ID.off, l, "🔴 ఆఫ్‌లైన్", "🔴 Go offline"),
  retry: (l: Lang) => btn(ID.retry, l, "🔁 మళ్ళీ ప్రయత్నించు", "🔁 Try again"),
  acc: (l: Lang, id: string) => btn(`KA_ACC:${id}`, l, "✅ అంగీకరించు", "✅ Accept"),
  skip: (l: Lang, id: string) => btn(`KA_SKIP:${id}`, l, "⏭️ వద్దు", "⏭️ Skip"),
  arr: (l: Lang, id: string) => btn(`KA_ARR:${id}`, l, "📍 చేరుకున్నాను", "📍 Arrived"),
  start: (l: Lang, id: string) => btn(`KA_START:${id}`, l, "▶️ రైడ్ ప్రారంభం", "▶️ Start ride"),
  done: (l: Lang, id: string) => btn(`KA_DONE:${id}`, l, "🏁 రైడ్ పూర్తి", "🏁 Complete ride"),
};

/** Passenger menu (any message). */
export const passengerMenu = (lang: Lang): Out => ({
  text: T(lang, "🛺 కరీంనగర్ ఆటో\nఏం కావాలి? ఒక బటన్ నొక్కండి.\n(ఇతర సేవల కోసం MORE పంపండి.)",
    "🛺 Karimnagar Auto\nWhat do you need? Tap a button.\n(Send MORE for other services.)"),
  buttons: [B.book(lang), B.my(lang), B.cancel(lang)] });
/** Driver menu. */
export const driverMenu = (lang: Lang, d: Pick<Driver, "status" | "name">): Out => {
  const st = d.status === "AVAILABLE" ? T(lang, "🟢 ఆన్‌లైన్", "🟢 online") : d.status === "BUSY" ? T(lang, "🛺 రైడ్‌లో ఉన్నారు", "🛺 on a ride") : T(lang, "🔴 ఆఫ్‌లైన్", "🔴 offline");
  return { text: T(lang, `🛺 డ్రైవర్ ${d.name ?? ""}\nఇప్పుడు: ${st}`, `🛺 Driver ${d.name ?? ""}\nNow: ${st}`),
    buttons: [B.on(lang), B.off(lang), B.my(lang)] };
};

/** Words that belong to the rest of the bot: never taken as a village name. */
const BOT_WORD = /^(0|hi|hii|hello|hey|menu|more|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు|demo|hdemo|shop|my ?shop|seva|సేవ|hotel|register|later|my bookings|cancel booking|jobs?|vault|my papers|health jobs|\d+)$/i;
const isRegister = (text: string) => /^(register|రిజిస్టర్|join auto|ఆటో యాప్)(?:\s+(.{2,40}))?$/i.exec(text.trim());
export const APK_URL = "https://github.com/Sridhar-2222/fingertip-auto-dispatch/releases/download/test-app/fingertip-auto.apk";
const isBookWord = (t: string) => isAutoWord(t) || /^(book|book auto|ఆటో బుక్)$/i.test(t);
const isMyRide = (t: string) => /^(my ride|నా రైడ్)$/i.test(t);
const isOnline = (t: string) => /^(online|go online|ఆన్‌లైన్|ఆన్ లైన్)$/i.test(t);
const isOffline = (t: string) => /^(offline|go offline|ఆఫ్‌లైన్|ఆఫ్ లైన్)$/i.test(t);
/** A village name: 2–60 letters, not a bot word. */
export const villageOf = (t: string): string | null => {
  const s = t.replace(/\s+/g, " ").trim();
  if (s.length < 2 || s.length > 60 || BOT_WORD.test(s) || !/\p{L}/u.test(s) || /https?:|www\./i.test(s)) return null;
  return s;
};
const tel = (p: string | null | undefined) => (p ? `+${p}` : "");

/** One ask, nothing after it: a pin, a typed place (any place, not only the suggested ones), or a voice note all
 *  start the search immediately — no second question. */
function askLocation(lang: Lang): Out {
  return { askLocation: true, text: T(lang,
    `📍 మీ లొకేషన్ షేర్ చేయండి.\nక్రింద "Send location" నొక్కండి.\nపని చేయకపోతే: 📎 → Location.\n(లేదా మీరు ఉన్న చోటు పేరు టైప్ చేయండి లేదా వాయిస్ మెసేజ్ పంపండి — ఏ ఊరి పేరైనా పర్వాలేదు.)`,
    `📍 Share your location.\nTap "Send location" below.\nIf that doesn't work: 📎 → Location.\n(Or type where you are, or send a voice note — any place name works.)`) };
}

/** A ride waiting for pickup got its first useful detail (a pin OR a place name): start the search right away. */
async function detailsOrSearch(lang: Lang, ops: AutoOps, r: Ride | null): Promise<Out[]> {
  if (!r) return [passengerMenu(lang)];
  if (!r.has_pin && !r.village) return [askLocation(lang)];
  const offers = await ops.search(r.id);
  if (!offers.length) {
    const km = await ops.radiusKm();
    return [{ text: T(lang, `😔 ఇప్పుడు ${km} కి.మీ. లోపల ఖాళీ ఆటోలు లేవు.`, `😔 No free autos within ${km} km right now.`),
      buttons: [B.retry(lang), B.my(lang)] }];
  }
  const out: Out[] = [{ text: T(lang, "🔎 దగ్గరలో ఆటో కోసం వెతుకుతున్నాం… (3 నిమిషాల వరకు)", "🔎 Finding nearby auto… (up to 3 minutes)"), buttons: [B.cancel(lang)] }];
  for (const o of offers) out.push(offerFor(o, r));
  return out;
}

/** The Accept / Skip message to one driver (Telugu first, English second: we do not know the driver's language). */
export function offerFor(o: Offer, r: Ride): Out {
  const km = o.km != null ? `\n↔️ ~${Math.round(o.km * 10) / 10} km` : "";
  return { to: o.phone, text: `🛺 కొత్త రైడ్ / New ride\n🏘️ ${r.village ?? "-"}${km}\nముందు నొక్కినవారికే / First to accept gets it.`,
    buttons: [{ id: `KA_ACC:${r.id}`, title: "✅ Accept" }, { id: `KA_SKIP:${r.id}`, title: "⏭️ Skip" }] };
}

const contact = (to: string, name: string, phone: string): Out => ({ to, contact: { name, phone } });

/** Passenger's view of their ride (My ride). No driver phone number here: the passenger reaches the driver only by
 *  typing a message (forwarded through the bot); the driver can call the passenger directly. */
function rideView(lang: Lang, r: Ride): Out {
  const s = r.status === "AWAITING_LOCATION" ? T(lang, "వివరాలు కావాలి", "waiting for your details")
    : r.status === "SEARCHING" ? T(lang, "🔎 ఆటో కోసం వెతుకుతున్నాం", "🔎 finding an auto")
    : r.started ? T(lang, "▶️ రైడ్ జరుగుతోంది", "▶️ ride started")
    : r.arrived ? T(lang, "📍 ఆటో వచ్చింది", "📍 auto has arrived") : T(lang, "🛺 డ్రైవర్ వస్తున్నారు", "🛺 driver coming");
  const drv = r.driver_phone ? T(lang, `\nడ్రైవర్: ${r.driver_name ?? ""}${r.auto_number ? ` · ${r.auto_number}` : ""}${r.started ? "" : "\n💬 డ్రైవర్‌కి చెప్పాలంటే ఇక్కడే టైప్ చేయండి."}`,
    `\nDriver: ${r.driver_name ?? ""}${r.auto_number ? ` · ${r.auto_number}` : ""}${r.started ? "" : "\n💬 Type here to tell the driver something."}`) : "";
  return { text: T(lang, `📍 మీ రైడ్: ${s}${r.village ? `\n🏘️ ${r.village}` : ""}${drv}`, `📍 Your ride: ${s}${r.village ? `\n🏘️ ${r.village}` : ""}${drv}`),
    ...(r.started ? {} : { buttons: [B.cancel(lang)] }) };
}

/** Driver's next button for their ride. */
function driverNext(lang: Lang, r: Ride): Out {
  if (r.started) return { text: T(lang, "▶️ రైడ్ జరుగుతోంది. దిగగానే నొక్కండి.", "▶️ Ride on. Tap when the passenger gets off."), buttons: [B.done(lang, r.id)] };
  if (r.arrived) return { text: T(lang, "📍 చేరుకున్నారు. ప్రయాణికుడు ఎక్కగానే నొక్కండి.", "📍 Arrived. Tap when the passenger is in."), buttons: [B.start(lang, r.id)] };
  return { text: T(lang, `🛺 ప్రయాణికుడి దగ్గరికి వెళ్ళండి${r.village ? ` (${r.village})` : ""}.`, `🛺 Go to the passenger${r.village ? ` (${r.village})` : ""}.`),
    buttons: [B.arr(lang, r.id), B.start(lang, r.id)] };
}

/** The menu for this number: driver menu for drivers, passenger menu for everyone else. */
export async function menuFor(n: string, lang: Lang, ops: AutoOps): Promise<Out[]> {
  const d = await ops.driver(n);
  return [d ? driverMenu(lang, d) : passengerMenu(lang)];
}

/** True while this passenger's ride waits for a village name (so a voice note is heard as the name itself). */
export async function wantsVillage(n: string, ops: AutoOps): Promise<boolean> {
  const r = await ops.myRide(n).catch(() => null);
  return !!r && r.status === "AWAITING_LOCATION" && !r.village;
}

/** Returns the reply, or undefined when this message is not about autos (the rest of the bot handles it). */
export async function handleAutos(m: Inbound, lang: Lang, ops: AutoOps): Promise<Out[] | undefined> {
  const n = m.from;
  const text = m.text.trim();

  // Driver ride buttons.
  const rb = RIDE_BTN.exec(text);
  if (rb) return rideButton(n, lang, ops, rb[1]!.toUpperCase(), rb[2]!.toLowerCase());

  if (text === ID.book || isBookWord(text)) return book(n, lang, ops);
  if (text === ID.my || isMyRide(text)) return myRide(n, lang, ops);
  if (text === ID.cancel || isCancel(text)) return cancel(n, lang, ops, text === ID.cancel);
  if (text === ID.retry) return retry(n, lang, ops);
  if (text === ID.on || isOnline(text)) return duty(n, lang, ops, true);
  if (text === ID.off || isOffline(text)) return duty(n, lang, ops, false);

  // A location pin: the passenger's waiting ride first, else a driver's position.
  if (m.kind === "location" && m.loc) {
    const r = await ops.myRide(n);
    if (r?.status === "AWAITING_LOCATION") return detailsOrSearch(lang, ops, await ops.pickup(r.id, m.loc.lat, m.loc.lng, null));
    const d = await ops.driver(n);
    if (d) {
      await ops.driverLoc(n, m.loc.lat, m.loc.lng);
      if (d.status === "OFFLINE") return [{ ...say(lang, "📍 చోటు సేవ్ అయింది. రైడ్‌లు రావాలంటే ఆన్‌లైన్ నొక్కండి.", "📍 Location saved. Tap Go online to get rides."), buttons: [B.on(lang)] }];
      return [say(lang, "🟢 చోటు సేవ్ అయింది. మీరు ఆన్‌లైన్‌లో ఉన్నారు, దగ్గరి రైడ్‌లు ఇక్కడికి వస్తాయి.", "🟢 Location saved. You're online; nearby rides will come here.")];
    }
    if (r) return [rideView(lang, r)];
    return [passengerMenu(lang)];
  }

  // A voice note while the ride waits for the village name (when the general voice service did not turn it into text).
  if (m.kind === "audio" && m.media) {
    const r = await ops.myRide(n);
    if (r?.status !== "AWAITING_LOCATION") return undefined;
    const heard = await ops.hear(m.media.id, m.phoneNumberId);
    if (heard === null) return [say(lang, "🏘️ మీ ఊరి పేరు టైప్ చేయండి.", "🏘️ Please type your village name.")];
    const v = heard ? villageOf(heard) : null;
    if (!v) return [say(lang, "🎤 వినిపించలేదు. మీ ఊరి పేరు మళ్ళీ చెప్పండి లేదా టైప్ చేయండి.", "🎤 Could not hear that. Say or type your village name again.")];
    return [say(lang, `🎤 ఊరు: ${v}`, `🎤 Village: ${v}`), ...(await detailsOrSearch(lang, ops, await ops.pickup(r.id, null, null, v)))];
  }

  if (!text) return undefined;
  const reg = isRegister(text);
  if (reg) return register(n, lang, ops, reg[2]?.trim() || m.name || null);

  // Typed place name while the ride waits for pickup: any place works, not only the suggested ones; starts the
  // search right away (no second question).
  const r = await ops.myRide(n);
  if (r?.status === "AWAITING_LOCATION") {
    const v = villageOf(text);
    if (v) return detailsOrSearch(lang, ops, await ops.pickup(r.id, null, null, v));
  }
  // Confirmed ride, not yet started: the passenger has no driver number, so any plain message goes to the driver.
  if (r?.status === "CONFIRMED" && !r.started) {
    const sent = await ops.say(n, text);
    if (sent.ok) return [say(lang, `✅ డ్రైవర్‌కి పంపాం: "${text.slice(0, 120)}"`, `✅ Sent to your driver: "${text.slice(0, 120)}"`)];
    if (sent.reason === "too_many") return [say(lang, "చాలా మెసేజ్‌లు పంపారు. డ్రైవర్‌కి కాల్ వచ్చే వరకు వేచి ఉండండి.", "Too many messages sent. Please wait for your driver.")];
    return undefined;
  }
  return undefined;
}

async function book(n: string, lang: Lang, ops: AutoOps): Promise<Out[]> {
  const { ride, existing } = await ops.book(n);
  if (existing) return [{ ...rideView(lang, ride), text: T(lang, "మీకు ఇప్పటికే ఒక రైడ్ ఉంది (ఒకేసారి ఒకటే).\n", "You already have a ride (one at a time).\n") + rideView(lang, ride).text }];
  return [askLocation(lang)];
}

async function myRide(n: string, lang: Lang, ops: AutoOps): Promise<Out[]> {
  const d = await ops.driver(n);
  if (d?.ride) {
    const r = d.ride;
    return [{ text: T(lang, `🛺 మీ రైడ్: 🏘️ ${r.village ?? "-"}\n📞 ప్రయాణికుడు ${tel(r.passenger_phone)}`, `🛺 Your ride: 🏘️ ${r.village ?? "-"}\n📞 Passenger ${tel(r.passenger_phone)}`) },
      ...(r.lat != null && r.lng != null ? [{ location: { lat: r.lat, lng: r.lng, name: r.village ?? "Pickup" } } as Out] : []), driverNext(lang, r)];
  }
  const r = await ops.myRide(n);
  if (r) return [rideView(lang, r)];
  if (d) return [say(lang, "ఇప్పుడు మీకు రైడ్ లేదు.", "You have no ride right now."), driverMenu(lang, d)];
  return [{ text: T(lang, "మీకు ఇప్పుడు రైడ్ లేదు.", "You have no ride right now."), buttons: [B.book(lang)] }];
}

async function cancel(n: string, lang: Lang, ops: AutoOps, pressed: boolean): Promise<Out[] | undefined> {
  const c = await ops.cancel(n);
  if (!c.ok && c.reason === "started") return [say(lang, "▶️ రైడ్ ఇప్పటికే ప్రారంభమైంది, ఇప్పుడు రద్దు కుదరదు.", "▶️ The ride has started; it can't be cancelled now.")];
  if (!c.ok) return pressed ? [{ text: T(lang, "రద్దు చేయడానికి రైడ్ ఏదీ లేదు.", "You have no ride to cancel."), buttons: [B.book(lang)] }] : undefined;
  const out: Out[] = [{ text: T(lang, "❌ మీ రైడ్ రద్దు చేశాము.", "❌ Your ride is cancelled."), buttons: [B.book(lang)] }];
  if (c.driver_phone) {
    out.push({ to: c.driver_phone, text: "❌ ప్రయాణికుడు రైడ్ రద్దు చేశారు. మీరు మళ్ళీ ఆన్‌లైన్‌లో ఉన్నారు. / The passenger cancelled. You're online again.",
      buttons: [{ id: ID.off, title: "🔴 Go offline" }, { id: ID.my, title: "📍 My ride" }] });
  }
  return out;
}

async function retry(n: string, lang: Lang, ops: AutoOps): Promise<Out[]> {
  const cur = await ops.myRide(n);
  if (cur) return cur.status === "AWAITING_LOCATION" ? [askLocation(lang)] : [rideView(lang, cur)];
  const r = await ops.retry(n);
  if (!r) return book(n, lang, ops);
  return detailsOrSearch(lang, ops, r);
}

async function duty(n: string, lang: Lang, ops: AutoOps, on: boolean): Promise<Out[] | undefined> {
  const d = await ops.driver(n);
  if (!d) return [say(lang, "ఈ నంబర్ డ్రైవర్‌గా నమోదు కాలేదు. ఆటో యజమానిని అడగండి.", "This number is not registered as a driver. Please ask the Karimnagar Auto team.")];
  const st = await ops.duty(n, on);
  if (st === "BUSY") return [say(lang, "🛺 మీరు రైడ్‌లో ఉన్నారు. ముందు రైడ్ పూర్తి చేయండి.", "🛺 You're on a ride. Finish it first."), ...(d.ride ? [driverNext(lang, d.ride)] : [])];
  if (!on) return [{ text: T(lang, "🔴 మీరు ఆఫ్‌లైన్. రైడ్‌లు రావు.", "🔴 You're offline. No rides will come."), buttons: [B.on(lang)] }];
  return [{ askLocation: true, text: T(lang, "🟢 మీరు ఆన్‌లైన్! దగ్గరి రైడ్‌ల కోసం క్రింద \"Send location\" నొక్కి మీ చోటు పంపండి.",
    "🟢 You're online! Tap \"Send location\" below so nearby rides find you.") }];
}

async function rideButton(n: string, lang: Lang, ops: AutoOps, kind: string, id: string): Promise<Out[]> {
  if (kind === "ACC") {
    const a = await ops.accept(n, id);
    if (!a.ok || !a.ride) {
      if (a.reason === "taken") return [say(lang, "🙏 ఈ రైడ్ వేరే డ్రైవర్ తీసుకున్నారు.", "🙏 Ride taken by another driver.")];
      if (a.reason === "driver_not_available") return [say(lang, "ముందు ఆన్‌లైన్‌లో ఉండాలి, మరియు ఒకేసారి ఒక రైడ్ మాత్రమే.", "You must be online, and only one ride at a time.")];
      return [say(lang, "ఈ రైడ్ ఇప్పుడు అందుబాటులో లేదు.", "This ride is no longer available.")];
    }
    const r = a.ride;
    const out: Out[] = [];
    // Passenger: driver name (no phone number) + "Driver coming"; message the driver by typing here.
    out.push({ to: r.passenger_phone, text: `✅ ఆటో దొరికింది! / Auto found!\n👤 ${r.driver_name ?? ""}${r.auto_number ? `\n🛺 ${r.auto_number}` : ""}\n🛺 డ్రైవర్ వస్తున్నారు. / Driver coming.\n💬 డ్రైవర్‌కి చెప్పాలంటే ఇక్కడే టైప్ చేయండి. / Type here to message the driver.`,
      buttons: [{ id: ID.my, title: "📍 My ride" }, { id: ID.cancel, title: "❌ Cancel ride" }] });
    // Driver: where to go, the passenger to call, and the next buttons.
    out.push(say(lang, `✅ రైడ్ మీదే! 🏘️ ${r.village ?? "-"}`, `✅ The ride is yours! 🏘️ ${r.village ?? "-"}`));
    if (r.lat != null && r.lng != null) out.push({ location: { lat: r.lat, lng: r.lng, name: r.village ?? "Pickup" } });
    out.push(contact(n, T(lang, "ప్రయాణికుడు", "Passenger"), r.passenger_phone));
    out.push(driverNext(lang, r));
    for (const o of a.others ?? []) if (o !== n) out.push({ to: o, text: "🙏 రైడ్ వేరే డ్రైవర్ తీసుకున్నారు. / Ride taken." });
    return out;
  }
  if (kind === "SKIP") {
    await ops.skip(n, id);
    return [say(lang, "⏭️ సరే, వదిలేశాం.", "⏭️ Skipped.")];
  }
  const step = kind === "ARR" ? "arrived" : kind === "START" ? "start" : "done";
  const s = await ops.step(n, id, step);
  if (!s.ok || !s.ride) {
    if (s.reason === "started") return [say(lang, "▶️ రైడ్ ఇప్పటికే ప్రారంభమైంది.", "▶️ The ride has already started.")];
    if (s.reason === "not_started") return [say(lang, "ముందు రైడ్ ప్రారంభం నొక్కండి.", "Tap Start ride first.")];
    return [say(lang, "ఈ రైడ్ ఇప్పుడు మీది కాదు (రద్దయి ఉండవచ్చు).", "This ride is not yours now (it may have been cancelled).")];
  }
  const r = s.ride;
  if (step === "arrived") return [{ to: r.passenger_phone, text: "📍 మీ ఆటో వచ్చింది! / Your auto has arrived!" }, driverNext(lang, r)];
  if (step === "start") return [{ to: r.passenger_phone, text: "▶️ రైడ్ ప్రారంభమైంది. సురక్షిత ప్రయాణం! / Ride started. Have a safe ride!" }, driverNext(lang, r)];
  const d = await ops.driver(n);
  return [{ to: r.passenger_phone, text: "🏁 రైడ్ పూర్తయింది. ధన్యవాదాలు! / Ride completed. Thank you!", buttons: [{ id: ID.book, title: "🛺 Book auto" }] },
    say(lang, "🏁 రైడ్ పూర్తి. మీరు మళ్ళీ ఆన్‌లైన్‌లో ఉన్నారు.", "🏁 Ride complete. You're back online."),
    ...(d ? [driverMenu(lang, d)] : [])];
}

async function register(n: string, lang: Lang, ops: AutoOps, name: string | null): Promise<Out[]> {
  const r = await ops.register(n, name);
  if (!r.ok) return [say(lang, "ఈ నంబర్‌తో నమోదు కుదరదు (భారత మొబైల్ నంబర్ కావాలి).", "This number can't be registered (an Indian mobile number is needed).")];
  const ten = n.replace(/^91/, "");
  return [say(lang,
    `✅ ${r.new ? "నమోదు అయింది" : "మీ కోడ్"}! Fingertip ఆటో యాప్ (ఐచ్ఛికం):\n1. యాప్: ${APK_URL}\n2. "🧍 ప్రయాణికుడు"\n3. ఫోన్: *${ten}* · కోడ్: *${r.code}*\n(వాట్సాప్‌లోనే బుక్ చేయవచ్చు: AUTO పంపండి.)`,
    `✅ ${r.new ? "Registered" : "Your code"}! Fingertip Auto app (optional):\n1. App: ${APK_URL}\n2. Choose "🧍 Passenger"\n3. Phone: *${ten}* · Code: *${r.code}*\n(You can book right here: send AUTO.)`)];
}

/** v17: a driver's message to the passenger (from the driver app). */
export function driverMsgText(driver: string | null, body: string): string {
  return `🛺 ${driver || "డ్రైవర్ / Driver"}: ${body}`.slice(0, 1000);
}

/** News from the database timer (auto_wa_due_svc): rides changed outside the bot (auto app drivers, the 3-minute
 *  timeout, everyone skipped). Telugu first, English second. No fares. */
export function newsOut(x: AutoNews): Out[] {
  const to = x.phone;
  switch (x.event) {
    case "CONFIRMED": {
      // Accepted in the auto app: that app still asks the passenger's PIN at pickup. No driver phone number here:
      // the passenger reaches the driver only by typing a message.
      const pin = x.ride_code.split("").join(" ");
      return [{ to, text: [`✅ ఆటో దొరికింది! / Auto found!`, `👤 ${x.driver_name_te || x.driver_name || ""}`, x.auto_number ? `🛺 ${x.auto_number}` : "",
        `🛺 డ్రైవర్ వస్తున్నారు. / Driver coming.`, "", `🔐 PIN: *${pin}* (ఆటో ఎక్కినప్పుడు చెప్పండి / tell the driver when you get in)`,
        "", `💬 డ్రైవర్‌కి చెప్పాలంటే ఇక్కడే టైప్ చేయండి. / Type here to message the driver.`].filter(Boolean).join("\n"),
        buttons: [{ id: ID.my, title: "📍 My ride" }, { id: ID.cancel, title: "❌ Cancel ride" }] }];
    }
    case "ARRIVED": return [{ to, text: "📍 మీ ఆటో వచ్చింది! / Your auto has arrived!" }];
    case "STARTED": return [{ to, text: "▶️ రైడ్ ప్రారంభమైంది. సురక్షిత ప్రయాణం! / Ride started. Have a safe ride!" }];
    case "COMPLETED": return [{ to, text: "🏁 రైడ్ పూర్తయింది. ధన్యవాదాలు! / Ride completed. Thank you!", buttons: [{ id: ID.book, title: "🛺 Book auto" }] }];
    case "NO_AUTO": return [{ to, text: "😔 3 నిమిషాల్లో ఏ ఆటో అంగీకరించలేదు. / No auto accepted in 3 minutes.",
      buttons: [{ id: ID.retry, title: "🔁 Try again" }, { id: ID.cancel, title: "❌ Cancel ride" }] }];
    case "CANCELLED": return [{ to, text: "❌ మీ రైడ్ రద్దయింది. / Your ride was cancelled.", buttons: [{ id: ID.book, title: "🛺 Book auto" }] }];
  }
  return [];
}
/** Kept for older callers and tests: the first message's text. */
export const newsText = (x: AutoNews): string | null => newsOut(x)[0]?.text ?? null;
