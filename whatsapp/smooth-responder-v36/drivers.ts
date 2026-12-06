// v25 (owner, 28 Nov 2026: "complete ride through bot … they get menu in bot and they finish completing ride through chat
// bot"): a registered auto DRIVER does the whole ride in WhatsApp. DRIVER / ఆటో డ్రైవర్ → menu with buttons:
// Go online (share location) → offers arrive with Accept / Skip → Arrived → PIN from the passenger → Complete ride.
// A driver is a drivers row whose phone is the WhatsApp number (the owner adds drivers; JOIN DRIVER makes the app code).
// Rides only, no fares, nothing medicine-related. Pure logic: every database call goes through DriverOps.
// Needs the auto repo migration 20261128060000_whatsapp_drivers (the auto_wa_driver_* functions).
import type { Inbound, Lang, Out } from "./bot.ts";
import { START as HJ_START } from "./hjres.ts";
import { isJobsWord } from "./wajobs.ts";

export type DriverMe = {
  name: string; status: string; online: boolean;
  offer: { ride_id: string; distance_km: number; destination_name: string | null; expires_at: string } | null;
  ride: { ride_id: string; passenger_phone: string; destination_name: string | null; pickup_place: string | null;
    arrived: boolean; started: boolean; pickup_lat: number | null; pickup_lng: number | null } | null;
};
export type DriverNews = { kind: string; phone: string; ride_id: string | null; distance_km: number | null; destination_name: string | null;
  pickup_place: string | null; expires_at: string | null; body: string | null };
export type Accepted = { ok: boolean; reason?: string; passenger_phone?: string; destination_name?: string | null; pickup_place?: string | null;
  pickup_lat?: number | null; pickup_lng?: number | null };
export type DriverOps = {
  /** null = this number is not an active driver. */
  me(n: string): Promise<DriverMe | null>;
  loc(n: string, lat: number, lng: number): Promise<{ ok: boolean; reason?: string; hours?: number }>;
  off(n: string): Promise<{ ok: boolean; reason?: string }>;
  accept(n: string, rideId: string | null): Promise<Accepted>;
  skip(n: string, rideId: string | null): Promise<{ ok: boolean }>;
  arrived(n: string): Promise<{ ok: boolean; reason?: string }>;
  start(n: string, code: string): Promise<{ ok: boolean; reason?: string; left?: number; already?: boolean }>;
  done(n: string): Promise<{ ok: boolean; reason?: string; online?: boolean }>;
  say(n: string, body: string): Promise<{ ok: boolean; reason?: string }>;
  /** v51: the full-screen driver home picture (bot_assets "drv_home", phone-shaped 1080×2340) as a Meta media id — only the
   *  first time today for this driver (null otherwise, or when it cannot load). */
  homeScreen?(n: string, phoneNumberId: string | null): Promise<string | null>;
  /** v54: a one-time link that opens the driver page signed in on this phone (10 minutes, single use), or null. */
  screenLink?(n: string): Promise<string | null>;
};

// Owner, 1 Dec 2026: "Telugu only" for the driver's WhatsApp screens. English lines are kept in the code but never sent.
const T = (_l: Lang, te: string, _en: string) => te;
const norm = (s: string) => (s || "").normalize("NFC").toLowerCase().trim();

// Button ids (WhatsApp sends the id back as the message text). Offer buttons carry the ride id.
export const B = { online: "DRV_ONLINE", offline: "DRV_OFFLINE", ride: "DRV_RIDE", arrived: "DRV_ARRIVED", start: "DRV_START", done: "DRV_DONE", menu: "DRV_MENU", screen: "DRV_SCREEN" } as const;
const OFFER_BTN = /^DRV_(ACCEPT|SKIP)(?::([0-9a-f-]{36}))?$/i;

/** Words that open the driver menu (typed or voice). */
const isMenuWord = (t: string) => /^(driver|డ్రైవర్|డ్రైవరు|ఆటో డ్రైవర్|auto driver|duty)$/i.test(t.trim());
/** v54: the driver page (owner, 1 Dec 2026: "the whole screen should turn into driver screen for the driver"). */
const isScreenWord = (t: string) => /^(screen|స్క్రీన్|స్క్రీన్‌|డ్యూటీ స్క్రీన్|driver screen|driver page)$/i.test(t.trim());
const wordOnline = (t: string) => /^(online|ఆన్‌లైన్|ఆన్లైన్|go online|duty on)$/i.test(t.trim());
const wordOffline = (t: string) => /^(offline|ఆఫ్‌లైన్|ఆఫ్లైన్|go offline|duty off)$/i.test(t.trim());
const wordAccept = (t: string) => /^(accept|ok|yes|అంగీకరించు|సరే)$/i.test(t.trim());
const wordSkip = (t: string) => /^(skip|no|వద్దు|స్కిప్)$/i.test(t.trim());
const wordArrived = (t: string) => /^(arrived|reached|వచ్చాను|చేరుకున్నాను)$/i.test(t.trim());
const wordDone = (t: string) => /^(done|complete|completed|finish|trip done|పూర్తి|పూర్తయింది)$/i.test(t.trim());
/** Words that belong to the rest of the bot: never relayed to the passenger. */
const NOT_FOR_PASSENGER = /^(0|hi|hello|hey|menu|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు|demo|hdemo|shop|my ?shop|seva|సేవ|hotel|register|later|auto|my bookings|cancel booking|jobs|vault|file ?bank|ఫైల్ బ్యాంక్|my papers)$/i;
// v28 (28 Nov 2026: the owner's own "Health jobs", sent from a test driver number with a ride still open, was
// relayed to the passenger): words another bot service owns are never passed on during a ride.
const OTHER_BOT_WORDS = /^(jobs?|ఉద్యోగం|ఉద్యోగాలు|ఉద్యోగాలు కావాలి|naukri|नौकरी|jobs? login\b.*|help|undo|తీసేయి|తీసేయండి)$/i;
const isBotWord = (t: string) => NOT_FOR_PASSENGER.test(t) || HJ_START.test(t.trim()) || OTHER_BOT_WORDS.test(t.trim()) || isJobsWord(t);
/** tests only */
export const isBotWordForTest = isBotWord;

/** Quick messages a driver can send the passenger during the ride (reply 1–3). */
export const DRIVER_QUICK: [string, string][] = [
  ["నేను వస్తున్నాను", "I'm on my way"],
  ["నేను పికప్ దగ్గర ఉన్నాను", "I'm at the pickup point"],
  ["దయచేసి కాల్ చేయండి", "Please call me"],
];

const mapLink = (lat: number | null | undefined, lng: number | null | undefined) =>
  typeof lat === "number" && typeof lng === "number" ? `https://maps.google.com/?q=${lat.toFixed(5)},${lng.toFixed(5)}` : null;
const ten = (p: string) => p.replace(/^91/, "");
const place = (te: string | null, en: string | null) => te ?? en ?? "";

type Btn = { id: string; title: string };
const withButtons = (text: string, buttons: Btn[]): Out => ({ text, buttons });

/** The driver menu for the driver's own state. Clean pattern (owner, 1 Dec 2026): short Telugu lines, no emoji, one- or two-word buttons.
 *  v51: off a ride, the full-page driver home screen (owner, 1 Dec 2026: "full page screen for auto driver … home screen for his
 *  bot page") sits on top of the online / offline menu as the picture header of the same message. Never during a ride. */
export function menuFor(lang: Lang, me: DriverMe, home?: string | null): Out {
  if (me.ride) {
    const r = me.ride;
    const head = rideHead(lang, T(lang, "మీ రైడ్", "Your ride"), r.destination_name, r.passenger_phone, r.pickup_place, r.pickup_lat, r.pickup_lng);
    if (r.started) return withButtons(`${head}\n\n${T(lang, "రైడ్ జరుగుతోంది.", "Ride is on.")}`, [{ id: B.done, title: T(lang, "పూర్తయింది", "Done") }, SCREEN_BTN(lang)]);
    if (r.arrived) return withButtons(`${head}\n\n${T(lang, "ప్రయాణికుడి PIN పంపండి.", "Send the passenger's PIN.")}`, [{ id: B.start, title: T(lang, "PIN ఇవ్వండి", "Enter PIN") }, SCREEN_BTN(lang)]);
    return withButtons(`${head}\n\n${T(lang, "ప్రయాణికుడికి చెప్పడానికి:", "To tell the passenger:")}\n${DRIVER_QUICK.map(([te, en], i) => `${i + 1} – ${T(lang, te, en)}`).join("\n")}`,
      [{ id: B.arrived, title: T(lang, "చేరుకున్నాను", "Arrived") }, SCREEN_BTN(lang)]);
  }
  const pic = home ? { header: { image: home } } : {};
  if (me.online) return { ...pic, ...withButtons(T(lang, `${me.name}, మీరు ఆన్‌లైన్‌లో ఉన్నారు.\nరైడ్ వస్తే ఇక్కడ వస్తుంది.`, `${me.name}, you are online.\nRides come here.`),
    [SCREEN_BTN(lang), { id: B.offline, title: T(lang, "ఆఫ్‌లైన్", "Offline") }, CIRCLE_BTN(lang)]) };
  return { ...pic, ...withButtons(T(lang, `${me.name}, మీరు ఆఫ్‌లైన్‌లో ఉన్నారు.`, `${me.name}, you are offline.`),
    [{ id: B.online, title: T(lang, "ఆన్‌లైన్", "Online") }, SCREEN_BTN(lang), CIRCLE_BTN(lang)]) };
}
/** "<title> → place / passenger / pickup / map" lines, shared by the accept reply and the ride menu. */
function rideHead(lang: Lang, title: string, to: string | null | undefined, phone: string | undefined, pickup: string | null | undefined, lat?: number | null, lng?: number | null): string {
  const map = mapLink(lat, lng);
  return `${title} → ${to ?? ""}\n${T(lang, "ప్రయాణికుడు", "Passenger")}: +${phone ?? ""}${pickup ? `\n${T(lang, "పికప్", "Pickup")}: ${pickup}` : ""}${map ? `\n${map}` : ""}`;
}
/** v54: opens the driver page (the whole phone screen becomes the driver's screen). A new location is still just a location pin. */
const SCREEN_BTN = (lang: Lang) => ({ id: B.screen, title: T(lang, "స్క్రీన్", "Screen") });
/** v37: the Stand Circle button on the driver menu (circle.ts takes its id CIRCLE_MENU). */
const CIRCLE_BTN = (lang: Lang) => ({ id: "CIRCLE_MENU", title: T(lang, "స్టాండ్ సర్కిల్", "Stand Circle") });

const askLoc = (lang: Lang): Out => ({ askLocation: true, text: T(lang, "ఆన్‌లైన్ అవ్వడానికి మీ లొకేషన్ పంపండి.", "Send your location to go online.") });

const plain = (lang: Lang, te: string, en: string): Out[] => [{ text: T(lang, te, en) }];
const refusal = (lang: Lang, reason?: string): Out[] => {
  switch (reason) {
    case "taken": case "no_offer": return plain(lang, "ఈ రైడ్ ఇప్పటికే వేరే ఆటోకు వెళ్ళింది.", "This ride already went to another auto.");
    case "expired": return plain(lang, "ఈ రైడ్ సమయం ముగిసింది.", "This ride has timed out.");
    case "cancelled": return plain(lang, "ప్రయాణికుడు రైడ్ రద్దు చేశారు.", "The passenger cancelled this ride.");
    case "driver_not_available": return plain(lang, "మీరు ఇప్పుడు ఖాళీగా లేరు.", "You are not free right now.");
    default: return plain(lang, "కుదరలేదు. మళ్ళీ ప్రయత్నించండి.", "That didn't work. Try again.");
  }
};

/** A driver's message. Returns the reply, or undefined when it is not about the driver's job (the rest of the bot handles it). */
export async function handleDriver(m: Inbound, lang: Lang, ops: DriverOps): Promise<Out[] | undefined> {
  const n = m.from;
  const text = m.text.trim();
  const isLoc = m.kind === "location" && !!m.loc;
  const isBtn = /^DRV_[A-Z]+(:|$)/.test(text);
  // Only text, buttons and location pins; voice notes, photos and files belong to the rest of the bot.
  if (!isLoc && m.kind !== "text" && m.kind !== "interactive" && m.kind !== "button") return undefined;
  if (!isLoc && !text) return undefined;
  // Cheap exit: anything that cannot be a driver action never asks the database.
  const maybe = isLoc || isBtn || isMenuWord(text) || isScreenWord(text) || wordOnline(text) || wordOffline(text) || wordAccept(text) || wordSkip(text)
    || wordArrived(text) || wordDone(text) || /^\d{1,4}$/.test(text.replace(/[\s-]/g, "")) || (text.length <= 200 && !isBotWord(text));
  if (!maybe) return undefined;
  const me = await ops.me(n);
  if (!me) return undefined;
  const menu = async (): Promise<Out> => { const x = await ops.me(n); return menuFor(lang, x ?? me); };

  // ---- location pin: go online / refresh position ----
  if (isLoc) {
    const r = await ops.loc(n, m.loc!.lat, m.loc!.lng);
    if (r.reason === "passenger") return undefined;   // the pin belongs to this number's own auto booking
    if (!r.ok) return plain(lang, "లొకేషన్ అందలేదు. మళ్ళీ పంపండి.", "Location not received. Send it again.");
    return [{ text: T(lang, `మీరు ఆన్‌లైన్ అయ్యారు (${r.hours ?? 4} గంటలు).`, `You're online (${r.hours ?? 4} hours).`) }, await menu()];
  }

  // ---- offer buttons ----
  const ob = OFFER_BTN.exec(text);
  if (ob || (me.offer && !me.ride && (wordAccept(text) || wordSkip(text)))) {
    const accept = ob ? ob[1]!.toUpperCase() === "ACCEPT" : wordAccept(text);
    const rideId = ob?.[2]?.toLowerCase() ?? null;
    if (!accept) { await ops.skip(n, rideId); return plain(lang, "సరే, వదిలేశాం.", "OK, skipped."); }
    const r = await ops.accept(n, rideId);
    if (!r.ok) return refusal(lang, r.reason);
    return [withButtons(rideHead(lang, T(lang, "రైడ్ మీది", "Ride is yours"), r.destination_name, r.passenger_phone, r.pickup_place, r.pickup_lat, r.pickup_lng),
      [{ id: B.arrived, title: T(lang, "చేరుకున్నాను", "Arrived") }])];
  }

  // ---- v54: the driver page — a one-time link that opens it signed in (Telugu only, no emoji) ----
  if (text === B.screen || isScreenWord(text)) {
    const link = ops.screenLink ? await ops.screenLink(n).catch(() => null) : null;
    if (!link) return [{ text: T(lang, "స్క్రీన్ ఇప్పుడు అందుబాటులో లేదు. కొంచెం తర్వాత ప్రయత్నించండి.", "The screen is not available right now. Try a little later.") }, await menu()];
    // v61 (owner, 1 Dec 2026: "the link must not show, the person just shifts into the screen"): one button, no visible link.
    return [{ text: "డ్రైవర్ స్క్రీన్ తెరవడానికి కింద నొక్కండి. ఈ బటన్ 10 నిమిషాలు, ఒక్కసారే పనిచేస్తుంది.", cta: { button: "డ్రైవర్ స్క్రీన్", url: link } }, await menu()];
  }

  // ---- menu / online / offline ----
  if (isMenuWord(text) || text === B.menu || text === B.ride) {
    // v51 (owner, 1 Dec 2026: "full page screen for auto driver … home screen for his bot page", "fill whole screen" → "సరే లైవ్
    // చేయి"): once a day, off a ride, the phone-shaped home picture comes first (tap = whole screen), then the usual menu.
    const pic = !me.ride && text !== B.ride && ops.homeScreen ? await ops.homeScreen(n, m.phoneNumberId).catch(() => null) : null;
    return pic ? [{ image: { id: pic } }, await menu()] : [await menu()];
  }
  if (text === B.online || wordOnline(text)) return [askLoc(lang)];
  if (text === B.offline || wordOffline(text)) {
    const r = await ops.off(n);
    if (r.reason === "busy") return [{ text: T(lang, "రైడ్ నడుస్తోంది. ముందు పూర్తి చేయండి.", "A ride is on. Finish it first.") }, await menu()];
    return [await menu()];
  }

  // ---- ride steps (only while the driver has a ride) ----
  if (me.ride) {
    if (text === B.arrived || wordArrived(text)) {
      const r = await ops.arrived(n);
      if (!r.ok) return [{ text: T(lang, "రైడ్ ఇప్పటికే మొదలైంది.", "The ride has already started.") }, await menu()];
      return [withButtons(T(lang, "ప్రయాణికుడికి చెప్పాం.\nవారి PIN పంపండి.", "Passenger told.\nSend their PIN."), [{ id: B.start, title: T(lang, "PIN ఇవ్వండి", "Enter PIN") }])];
    }
    if (text === B.start) return plain(lang, "ప్రయాణికుడి PIN పంపండి.", "Send the passenger's PIN.");
    const pin = text.replace(/[\s-]/g, "");
    if (/^\d{4}$/.test(pin) && !me.ride.started) {
      const r = await ops.start(n, pin);
      if (r.ok) return [withButtons(r.already ? T(lang, "రైడ్ ఇప్పటికే మొదలైంది.", "The ride had already started.") : T(lang, "రైడ్ మొదలైంది", "Ride started"),
        [{ id: B.done, title: T(lang, "పూర్తయింది", "Done") }])];
      if (r.reason === "locked") return plain(lang, "చాలా తప్పు PINలు. 15 నిమిషాల తర్వాత ప్రయత్నించండి.", "Too many wrong PINs. Try again in 15 minutes.");
      if (r.reason === "wrong") return plain(lang, `PIN తప్పు. ${r.left ?? ""} ప్రయత్నాలు మిగిలాయి.`, `Wrong PIN. ${r.left ?? ""} tries left.`);
      return refusal(lang, r.reason);
    }
    if (text === B.done || wordDone(text)) {
      const r = await ops.done(n);
      if (r.reason === "not_started") return plain(lang, "ముందు PIN తో రైడ్ మొదలుపెట్టండి.", "Start the ride with the PIN first.");
      if (!r.ok) return [await menu()];
      return [{ text: T(lang, "రైడ్ పూర్తయింది. ధన్యవాదాలు.", "Ride done. Thank you.") }, await menu()];
    }
    // 1–3 or the driver's own short words go to the passenger.
    if (!isBotWord(text) && text.length <= 200 && !(/^\d+$/.test(text) && !/^[1-3]$/.test(text))) {
      const q = /^[1-3]$/.test(text) ? DRIVER_QUICK[Number(text) - 1]! : null;
      const r = await ops.say(n, q ? `${q[0]} · ${q[1]}` : text);
      if (r.ok) return plain(lang, `ప్రయాణికుడికి పంపాం: "${q ? q[0] : text}"`, `Sent to the passenger: "${q ? q[1] : text}"`);
      if (r.reason === "too_many") return plain(lang, "చాలా మెసేజ్‌లు. ప్రయాణికుడికి కాల్ చేయండి.", "Too many messages. Call the passenger.");
    }
  }
  return undefined;
}

/** News from the timer (auto_wa_driver_due_svc) → the message for that driver. Telugu only (owner, 1 Dec 2026). */
export function driverNewsOut(x: DriverNews): Out | null {
  if (!/^\d{6,15}$/.test(x.phone)) return null;
  const to = x.phone;
  switch (x.kind) {
    case "OFFER": {
      const id = x.ride_id ?? "";
      const km = x.distance_km === null ? "" : `${x.distance_km} కి.మీ. దూరం `;
      return { to, text: `కొత్త రైడ్: ${km}→ ${x.destination_name ?? ""}${x.pickup_place ? `\nపికప్: ${x.pickup_place}` : ""}`,
        buttons: [{ id: `DRV_ACCEPT:${id}`, title: "అంగీకరించు" }, { id: `DRV_SKIP:${id}`, title: "వద్దు" }] };
    }
    case "CLOSED": return { to, text: x.body === "TAKEN" ? "ఆ రైడ్ వేరే ఆటోకు వెళ్ళింది." : "ఆ రైడ్ ముగిసింది." };
    case "CANCELLED": return { to, text: "ప్రయాణికుడు రైడ్ రద్దు చేశారు." };
    case "MSG": return { to, text: `ప్రయాణికుడు: ${(x.body ?? "").slice(0, 300)}` };
  }
  return null;
}
