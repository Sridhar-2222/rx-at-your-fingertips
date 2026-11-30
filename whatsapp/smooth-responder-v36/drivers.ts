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
};

const T = (l: Lang, te: string, en: string) => (l === "te" ? te : en);
const norm = (s: string) => (s || "").normalize("NFC").toLowerCase().trim();

// Button ids (WhatsApp sends the id back as the message text). Offer buttons carry the ride id.
export const B = { online: "DRV_ONLINE", offline: "DRV_OFFLINE", ride: "DRV_RIDE", arrived: "DRV_ARRIVED", start: "DRV_START", done: "DRV_DONE", menu: "DRV_MENU" } as const;
const OFFER_BTN = /^DRV_(ACCEPT|SKIP)(?::([0-9a-f-]{36}))?$/i;

/** Words that open the driver menu (typed or voice). */
const isMenuWord = (t: string) => /^(driver|డ్రైవర్|డ్రైవరు|ఆటో డ్రైవర్|auto driver|duty)$/i.test(t.trim());
const wordOnline = (t: string) => /^(online|ఆన్‌లైన్|ఆన్లైన్|go online|duty on)$/i.test(t.trim());
const wordOffline = (t: string) => /^(offline|ఆఫ్‌లైన్|ఆఫ్లైన్|go offline|duty off)$/i.test(t.trim());
const wordAccept = (t: string) => /^(accept|ok|yes|అంగీకరించు|సరే)$/i.test(t.trim());
const wordSkip = (t: string) => /^(skip|no|వద్దు|స్కిప్)$/i.test(t.trim());
const wordArrived = (t: string) => /^(arrived|reached|వచ్చాను|చేరుకున్నాను)$/i.test(t.trim());
const wordDone = (t: string) => /^(done|complete|completed|finish|trip done|పూర్తి|పూర్తయింది)$/i.test(t.trim());
/** Words that belong to the rest of the bot: never relayed to the passenger. */
const NOT_FOR_PASSENGER = /^(0|hi|hello|hey|menu|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు|demo|hdemo|shop|my ?shop|seva|సేవ|hotel|register|later|auto|my bookings|cancel booking|jobs|vault|my papers)$/i;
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

/** The driver menu for the driver's own state: Telugu first, English second. */
export function menuFor(lang: Lang, me: DriverMe): Out {
  if (me.ride) {
    const r = me.ride;
    const to = r.destination_name ?? "";
    const map = mapLink(r.pickup_lat, r.pickup_lng);
    const head = T(lang, `🛺 మీ రైడ్ – ${to}\n📞 ప్రయాణికుడు: +${r.passenger_phone}${r.pickup_place ? `\n📍 పికప్: ${r.pickup_place}` : ""}${map ? `\n🗺️ ${map}` : ""}`,
      `🛺 Your ride – ${to}\n📞 Passenger: +${r.passenger_phone}${r.pickup_place ? `\n📍 Pickup: ${r.pickup_place}` : ""}${map ? `\n🗺️ ${map}` : ""}`);
    if (r.started) return withButtons(`${head}\n\n${T(lang, "▶️ ట్రిప్ జరుగుతోంది. గమ్యం చేరాక నొక్కండి.", "▶️ Trip is on. Tap when you reach the destination.")}`,
      [{ id: B.done, title: T(lang, "✅ రైడ్ పూర్తి", "✅ Complete ride") }]);
    if (r.arrived) return withButtons(`${head}\n\n${T(lang, "🔐 ప్రయాణికుడు చెప్పే 4 అంకెల PIN ఇక్కడ పంపండి.", "🔐 Send the 4-digit PIN the passenger tells you.")}`,
      [{ id: B.start, title: T(lang, "🔐 PIN ఇవ్వండి", "🔐 Enter PIN") }]);
    return withButtons(`${head}\n\n${T(lang, "పికప్ చోటుకు చేరాక \"చేరుకున్నాను\" నొక్కండి. ప్రయాణికుడికి చెప్పడానికి 1–3 పంపండి:", "Tap Arrived when you reach the pickup. Reply 1–3 to tell the passenger:")}\n${DRIVER_QUICK.map(([te, en], i) => `${i + 1} – ${T(lang, te, en)}`).join("\n")}`,
      [{ id: B.arrived, title: T(lang, "📍 చేరుకున్నాను", "📍 I've arrived") }]);
  }
  if (me.online) return withButtons(T(lang, `🛺 ${me.name}, మీరు ఆన్‌లైన్‌లో ఉన్నారు. రైడ్ వస్తే ఇక్కడ చెబుతాం – Accept నొక్కండి.\n📍 మీరు కదిలితే "Go online" మళ్ళీ నొక్కి లొకేషన్ పంపండి.`,
    `🛺 ${me.name}, you are online. When a ride comes you'll see it here – tap Accept.\n📍 If you move far, tap Go online again and share your location.`),
  [{ id: B.online, title: T(lang, "📍 లొకేషన్ అప్‌డేట్", "📍 Update location") }, { id: B.offline, title: T(lang, "⏹ ఆఫ్‌లైన్", "⏹ Go offline") }, CIRCLE_BTN(lang)]);
  return withButtons(T(lang, `🛺 ${me.name}, మీరు ఆఫ్‌లైన్‌లో ఉన్నారు. రైడ్లు రావడానికి ఆన్‌లైన్ అవ్వండి.`, `🛺 ${me.name}, you are offline. Go online to get rides.`),
    [{ id: B.online, title: T(lang, "🟢 ఆన్‌లైన్ అవ్వండి", "🟢 Go online") }, CIRCLE_BTN(lang)]);
}
/** v37: the Stand Circle button on the driver menu (circle.ts takes its id CIRCLE_MENU). */
const CIRCLE_BTN = (lang: Lang) => ({ id: "CIRCLE_MENU", title: T(lang, "👥 స్టాండ్ సర్కిల్", "👥 Stand Circle") });

const askLoc = (lang: Lang): Out => ({ askLocation: true, text: T(lang,
  "📍 ఆన్‌లైన్ అవ్వడానికి మీ ప్రస్తుత లొకేషన్ పంపండి (క్రింద \"Send location\" నొక్కండి). దగ్గరలో ఉన్న రైడ్లు మీకు వస్తాయి.",
  "📍 To go online, share your current location (tap \"Send location\" below). You'll get rides near you.") });

const plain = (lang: Lang, te: string, en: string): Out[] => [{ text: T(lang, te, en) }];
const refusal = (lang: Lang, reason?: string): Out[] => {
  switch (reason) {
    case "taken": case "no_offer": return plain(lang, "ఈ రైడ్ ఇప్పటికే వేరే ఆటోకు వెళ్ళింది లేదా ముగిసింది.", "This ride was already taken or has ended.");
    case "expired": return plain(lang, "ఈ రైడ్ సమయం ముగిసింది.", "This ride has timed out.");
    case "cancelled": return plain(lang, "ప్రయాణికుడు రైడ్ రద్దు చేశారు.", "The passenger cancelled this ride.");
    case "driver_not_available": return plain(lang, "మీరు ఇప్పుడు ఖాళీగా లేరు (ఆన్‌లైన్ అవ్వండి లేదా ప్రస్తుత రైడ్ పూర్తి చేయండి).", "You are not free right now (go online, or finish your current ride).");
    default: return plain(lang, "ఇప్పుడు కుదరలేదు. మళ్ళీ ప్రయత్నించండి.", "That didn't work. Please try again.");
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
  const maybe = isLoc || isBtn || isMenuWord(text) || wordOnline(text) || wordOffline(text) || wordAccept(text) || wordSkip(text)
    || wordArrived(text) || wordDone(text) || /^\d{1,4}$/.test(text.replace(/[\s-]/g, "")) || (text.length <= 200 && !isBotWord(text));
  if (!maybe) return undefined;
  const me = await ops.me(n);
  if (!me) return undefined;
  const menu = async (): Promise<Out> => { const x = await ops.me(n); return menuFor(lang, x ?? me); };

  // ---- location pin: go online / refresh position ----
  if (isLoc) {
    const r = await ops.loc(n, m.loc!.lat, m.loc!.lng);
    if (r.reason === "passenger") return undefined;   // the pin belongs to this number's own auto booking
    if (!r.ok) return plain(lang, "లొకేషన్ అందలేదు. మళ్ళీ పంపండి.", "We couldn't use that location. Please send it again.");
    return [{ text: T(lang, `🟢 మీరు ఆన్‌లైన్ అయ్యారు (${r.hours ?? 4} గంటలు). దగ్గరలో రైడ్ వస్తే ఇక్కడ చెబుతాం.`, `🟢 You're online for ${r.hours ?? 4} hours. We'll tell you here when a ride comes near you.`) }, await menu()];
  }

  // ---- offer buttons ----
  const ob = OFFER_BTN.exec(text);
  if (ob || (me.offer && !me.ride && (wordAccept(text) || wordSkip(text)))) {
    const accept = ob ? ob[1]!.toUpperCase() === "ACCEPT" : wordAccept(text);
    const rideId = ob?.[2]?.toLowerCase() ?? null;
    if (!accept) { await ops.skip(n, rideId); return plain(lang, "సరే, ఈ రైడ్ వదిలేశాం.", "OK, skipped this ride."); }
    const r = await ops.accept(n, rideId);
    if (!r.ok) return refusal(lang, r.reason);
    const map = mapLink(r.pickup_lat, r.pickup_lng);
    return [{ text: T(lang, `✅ రైడ్ మీది! ${r.destination_name ?? ""}\n📞 ప్రయాణికుడు: +${r.passenger_phone}${r.pickup_place ? `\n📍 పికప్: ${r.pickup_place}` : ""}${map ? `\n🗺️ ${map}` : ""}\nప్రయాణికుడికి మీ వివరాలు పంపాం.`,
      `✅ Ride is yours! ${r.destination_name ?? ""}\n📞 Passenger: +${r.passenger_phone}${r.pickup_place ? `\n📍 Pickup: ${r.pickup_place}` : ""}${map ? `\n🗺️ ${map}` : ""}\nWe've sent your details to the passenger.`) }, await menu()];
  }

  // ---- menu / online / offline ----
  if (isMenuWord(text) || text === B.menu || text === B.ride) return [await menu()];
  if (text === B.online || wordOnline(text)) return [askLoc(lang)];
  if (text === B.offline || wordOffline(text)) {
    const r = await ops.off(n);
    if (r.reason === "busy") return [{ text: T(lang, "రైడ్ నడుస్తోంది – ముందు పూర్తి చేయండి.", "A ride is on – finish it first.") }, await menu()];
    return plain(lang, "⏹ మీరు ఆఫ్‌లైన్ అయ్యారు. మళ్ళీ \"DRIVER\" పంపండి.", "⏹ You're offline. Send DRIVER to come back.");
  }

  // ---- ride steps (only while the driver has a ride) ----
  if (me.ride) {
    if (text === B.arrived || wordArrived(text)) {
      const r = await ops.arrived(n);
      if (!r.ok) return [{ text: T(lang, "ట్రిప్ ఇప్పటికే మొదలైంది.", "The trip has already started.") }, await menu()];
      return [{ text: T(lang, "📍 ప్రయాణికుడికి చెప్పాం. వారు చెప్పే 4 అంకెల PIN ఇక్కడ పంపండి.", "📍 Passenger told. Send the 4-digit PIN they say to you here.") }, await menu()];
    }
    if (text === B.start) return plain(lang, "🔐 ప్రయాణికుడు చెప్పే 4 అంకెల PIN పంపండి.", "🔐 Send the 4-digit PIN the passenger tells you.");
    const pin = text.replace(/[\s-]/g, "");
    if (/^\d{4}$/.test(pin) && !me.ride.started) {
      const r = await ops.start(n, pin);
      if (r.ok) return [{ text: r.already ? T(lang, "ట్రిప్ ఇప్పటికే మొదలైంది.", "The trip had already started.") : T(lang, "▶️ ట్రిప్ మొదలైంది. సురక్షిత ప్రయాణం!", "▶️ Trip started. Drive safe!") }, await menu()];
      if (r.reason === "locked") return plain(lang, "🔒 చాలా తప్పు PINలు. 15 నిమిషాల తర్వాత మళ్ళీ ప్రయత్నించండి లేదా ప్రయాణికుడికి కాల్ చేయండి.", "🔒 Too many wrong PINs. Try again in 15 minutes, or call the passenger.");
      if (r.reason === "wrong") return plain(lang, `❌ PIN తప్పు. ${r.left ?? ""} ప్రయత్నాలు మిగిలాయి. ప్రయాణికుడిని మళ్ళీ అడగండి.`, `❌ Wrong PIN. ${r.left ?? ""} tries left. Ask the passenger again.`);
      return refusal(lang, r.reason);
    }
    if (text === B.done || wordDone(text)) {
      const r = await ops.done(n);
      if (r.reason === "not_started") return plain(lang, "ముందు ప్రయాణికుడి PIN తో ట్రిప్ మొదలుపెట్టండి.", "Start the trip with the passenger's PIN first.");
      if (!r.ok) return [await menu()];
      return [{ text: T(lang, `🙏 రైడ్ పూర్తయింది. ధన్యవాదాలు! ${r.online ? "మీరు ఇంకా ఆన్‌లైన్‌లోనే ఉన్నారు." : "మళ్ళీ రైడ్లకు \"DRIVER\" పంపి ఆన్‌లైన్ అవ్వండి."}`,
        `🙏 Ride completed. Thank you! ${r.online ? "You're still online." : "Send DRIVER to go online for more rides."}`) }, await menu()];
    }
    // 1–3 or the driver's own short words go to the passenger.
    if (!isBotWord(text) && text.length <= 200 && !(/^\d+$/.test(text) && !/^[1-3]$/.test(text))) {
      const q = /^[1-3]$/.test(text) ? DRIVER_QUICK[Number(text) - 1]! : null;
      const r = await ops.say(n, q ? `${q[0]} · ${q[1]}` : text);
      if (r.ok) return plain(lang, `✅ ప్రయాణికుడికి పంపాం: "${q ? q[0] : text}"`, `✅ Sent to the passenger: "${q ? q[1] : text}"`);
      if (r.reason === "too_many") return plain(lang, "చాలా మెసేజ్‌లు పంపారు. ప్రయాణికుడికి కాల్ చేయండి.", "Too many messages. Please call the passenger.");
    }
  }
  return undefined;
}

/** News from the timer (auto_wa_driver_due_svc) → the message for that driver. Telugu first, English second. */
export function driverNewsOut(x: DriverNews): Out | null {
  if (!/^\d{6,15}$/.test(x.phone)) return null;
  const to = x.phone;
  switch (x.kind) {
    case "OFFER": {
      const id = x.ride_id ?? "";
      const km = x.distance_km === null ? "" : `${x.distance_km} కి.మీ. / km`;
      const secs = x.expires_at ? Math.max(0, Math.round((new Date(x.expires_at).getTime() - Date.now()) / 1000)) : 0;
      return { to, text: `🔔 కొత్త రైడ్! / New ride!\n📍 ${km ? `${km} · ` : ""}${x.pickup_place ?? ""}\n➡️ ${x.destination_name ?? ""}\n⏱️ ${secs ? `${secs} సెకన్లు / sec` : ""}`.trim(),
        buttons: [{ id: `DRV_ACCEPT:${id}`, title: "✅ Accept / అంగీకరించు".slice(0, 20) }, { id: `DRV_SKIP:${id}`, title: "⏭ Skip / వద్దు".slice(0, 20) }] };
    }
    case "CLOSED": return { to, text: x.body === "TAKEN" ? "ℹ️ ఆ రైడ్ వేరే ఆటోకు వెళ్ళింది. / That ride went to another auto." : "ℹ️ ఆ రైడ్ ముగిసింది. / That ride has ended." };
    case "CANCELLED": return { to, text: "❌ ప్రయాణికుడు రైడ్ రద్దు చేశారు. మీరు మళ్ళీ ఖాళీ. / The passenger cancelled the ride. You're free again." };
    case "MSG": return { to, text: `💬 ప్రయాణికుడు / Passenger: ${(x.body ?? "").slice(0, 300)}` };
  }
  return null;
}
