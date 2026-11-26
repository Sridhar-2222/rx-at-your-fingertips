// Admin live view of Fingertip Auto (owner, 26 Nov 2026: "check both activities live"). Data: auto_admin_live()
// (platform owner only; no pair codes, device keys or ride PINs). Pure helpers here; screen in routes/_authenticated/auto-live.tsx.
export type LiveDriver = { name: string; phone: string; auto_number: string; status: string; active: boolean; joined: boolean;
  last_ping_at: string | null; lat: number | null; lng: number | null };
export type LivePassenger = { name: string; phone: string; joined: boolean; active: boolean };
export type LiveRide = { id: string; created_at: string; status: string; source: string; passenger_phone: string; destination: string | null;
  cancel_reason: string | null; confirmed_at: string | null; started_at: string | null; closed_at: string | null;
  driver: string | null; auto_number: string | null; pinged: number; pickup_lat: number | null; pickup_lng: number | null };
export type Live = { at: string; radius_m: number; drivers: LiveDriver[]; passengers: LivePassenger[]; rides: LiveRide[] };

const p = (en: string, te: string) => ({ en, te });
export const liveUi = {
  title: p("Autos live", "ఆటోలు – లైవ్"),
  refresh: p("Updates every 5 seconds", "ప్రతి 5 సెకన్లకు తాజా"),
  drivers: p("Drivers", "డ్రైవర్లు"), passengers: p("App passengers", "యాప్ ప్రయాణికులు"), rides: p("Rides (last 24 hours)", "రైడ్‌లు (గత 24 గంటలు)"),
  radius: p("Search distance", "వెతికే దూరం"), none: p("None yet", "ఇంకా ఏమీ లేవు"),
  notJoined: p("Not joined", "ఇంకా చేరలేదు"), removed: p("Removed", "తీసివేశారు"), joined: p("Joined", "చేరారు"),
  gpsNever: p("location never sent", "లొకేషన్ ఎప్పుడూ రాలేదు"), gpsAgo: p("location", "లొకేషన్"),
  map: p("Map", "మ్యాప్"), notOwner: p("Only the Fingertip owner can see this page.", "ఈ పేజీ Fingertip యజమానికి మాత్రమే."),
};

/** "12 s ago" / "3 min ago" / "2 h ago". */
export function ago(iso: string | null, now: number): string {
  if (!iso) return "";
  const s = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  if (s < 60) return `${s} s ago`;
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  return `${Math.round(s / 3600)} h ago`;
}
/** GPS counts as fresh for 3 minutes (dispatch_settings.gps_fresh_seconds = 180): only then can the driver be rung. */
export const gpsFresh = (iso: string | null, now: number) => !!iso && now - Date.parse(iso) < 180_000;

/** Ride state in plain words (Telugu / English) and a colour. */
export function rideState(r: Pick<LiveRide, "status" | "started_at" | "destination" | "cancel_reason">): { en: string; te: string; tone: "wait" | "go" | "done" | "bad" } {
  switch (r.status) {
    case "AWAITING_LOCATION": return r.destination
      ? { en: "Waiting for passenger's location", te: "ప్రయాణికుడి లొకేషన్ కోసం", tone: "wait" }
      : { en: "Waiting for passenger to pick a place", te: "చోటు ఎంచుకోవాలి", tone: "wait" };
    case "SEARCHING": return { en: "Ringing drivers", te: "డ్రైవర్లకు మోగుతోంది", tone: "wait" };
    case "CONFIRMED": return r.started_at
      ? { en: "Trip started", te: "ట్రిప్ ప్రారంభమైంది", tone: "go" }
      : { en: "Driver coming", te: "డ్రైవర్ వస్తున్నారు", tone: "go" };
    case "COMPLETED": return { en: "Trip done", te: "ట్రిప్ పూర్తి", tone: "done" };
    case "NO_AUTO": return { en: "No auto found", te: "ఆటో దొరకలేదు", tone: "bad" };
    case "CANCELLED": return { en: `Cancelled (${r.cancel_reason ?? "—"})`, te: `రద్దు (${r.cancel_reason ?? "—"})`, tone: "bad" };
    default: return { en: r.status, te: r.status, tone: "wait" };
  }
}
export const mapLink = (lat: number | null, lng: number | null) => lat == null || lng == null ? null : `https://www.google.com/maps?q=${lat},${lng}`;
export const phoneShow = (p: string) => (/^91\d{10}$/.test(p) ? `${p.slice(2, 7)} ${p.slice(7)}` : p);

// ---- People (owner, 26 Nov 2026: "We have to keep on adding to Supabase" → "without you") ----
// The owner adds drivers / WhatsApp customers here; the page makes the ready WhatsApp message to forward.
export type Replies = { open_all: boolean; numbers: { number: string; name: string | null; added_at: string; last_message_at: string | null }[] };
export type Added = { phone: string; name: string; code: string };
export const APK_URL = "https://github.com/Sridhar-2222/fingertip-auto-dispatch/releases/download/test-app/fingertip-auto.apk";
export const BOOK_URL = "https://wa.me/917842449808?text=AUTO";
export const peopleUi = {
  people: p("Add people", "వ్యక్తులను చేర్చండి"),
  addDriver: p("Add a driver", "డ్రైవర్‌ను చేర్చండి"), addCustomer: p("Add a WhatsApp customer", "వాట్సాప్ ప్రయాణికుడిని చేర్చండి"),
  name: p("Name", "పేరు"), phone: p("Phone (10 digits)", "ఫోన్ (10 అంకెలు)"), autoNo: p("Auto number", "ఆటో నంబర్"),
  add: p("Add", "చేర్చు"), sendWa: p("Send on WhatsApp", "వాట్సాప్‌లో పంపండి"), code: p("Join code", "చేరే కోడ్"),
  newCode: p("Code", "కోడ్"), remove: p("Remove", "తీసివేయి"), back: p("Bring back", "మళ్ళీ చేర్చు"),
  replies: p("Bot answers these numbers", "బాట్ ఈ నంబర్లకు జవాబిస్తుంది"),
  repliesNote: p("Numbers you add here get bot replies. Drivers and customers you add above are added here too.",
    "ఇక్కడ చేర్చిన నంబర్లకు బాట్ జవాబిస్తుంది. పైన చేర్చిన డ్రైవర్లు, ప్రయాణికులు కూడా ఇక్కడ చేరతారు."),
  openAll: p("Answer everyone (public launch)", "అందరికీ జవాబివ్వు (పబ్లిక్ లాంచ్)"),
  openAllOn: p("ON – the bot answers anyone who messages it", "ON – మెసేజ్ పంపిన అందరికీ బాట్ జవాబిస్తుంది"),
  openAllOff: p("OFF – only the numbers below", "OFF – కింది నంబర్లకు మాత్రమే"),
  openAllAsk: p("Turn on replies to EVERYONE who messages the bot? This is the public launch.", "బాట్‌కు మెసేజ్ పంపే అందరికీ జవాబులు ఆన్ చేయాలా? ఇది పబ్లిక్ లాంచ్."),
  lastMsg: p("last message", "చివరి మెసేజ్"), never: p("no message yet", "ఇంకా మెసేజ్ లేదు"),
};
/** Plain words for the database refusals. */
export function addError(msg: string): { en: string; te: string } {
  if (msg.includes("bad_phone")) return p("Check the phone number (10 digits).", "ఫోన్ నంబర్ సరిచూడండి (10 అంకెలు).");
  if (msg.includes("bad_name")) return p("Enter a name (2 to 40 letters).", "పేరు రాయండి (2–40 అక్షరాలు).");
  if (msg.includes("bad_auto_number")) return p("Enter the auto number (like TS02AB1234).", "ఆటో నంబర్ రాయండి (ఉదా: TS02AB1234).");
  if (msg.includes("already_added")) return p("Already added. Use the Code button on their card.", "ఇప్పటికే చేర్చారు. వారి కార్డ్‌పై కోడ్ బటన్ నొక్కండి.");
  return p("Could not save. Try again.", "సేవ్ కాలేదు. మళ్ళీ ప్రయత్నించండి.");
}
/** 10 digits → 91…; already 91… stays. */
export const waNumber = (s: string) => { const d = s.replace(/\D/g, ""); return d.length === 10 ? `91${d}` : d; };
/** Ready message for a new driver (Telugu), with the app link, phone and join code. */
export function driverInvite(name: string, phone: string, code: string): string {
  const ten = phone.replace(/^91/, "");
  return [`నమస్తే ${name} 🙏 Fingertip ఆటోకి స్వాగతం.`, "",
    "*1. యాప్ వేసుకో* (పాత Fingertip Driver యాప్ ఉంటే ముందు Uninstall చెయ్యి):", APK_URL, "",
    "*2. యాప్‌లో చేరు (ఒక్కసారి)*", `• ఫోన్: *${ten}*`, `• కోడ్: *${code}*`, "• Location అడిగితే Allow నొక్కు.", "",
    "*3.* *ON DUTY* నొక్కు. 6 కి.మీ. లోపల రైడ్ వస్తే ఫోన్ మోగుతుంది.",
    "*4.* Accept → ప్యాసింజర్‌కి కాల్ చేసి చోటు కనుక్కో → ఎక్కాక వారి *PIN* అడిగి యాప్‌లో టైప్ చేసి Start trip → చేరాక Trip done.",
    "💰 ఛార్జీ నేరుగా ప్యాసింజర్ నుంచి నగదు / UPI. యాప్ ద్వారా డబ్బు వెళ్ళదు."].join("\n");
}
/** Ready message for a new WhatsApp customer (Telugu), with the booking link. */
export function customerInvite(name: string): string {
  return [`నమస్తే ${name} 🙏 ఆటో కావాలంటే యాప్ అవసరం లేదు, వాట్సాప్‌లోనే.`, "",
    "*1.* ఈ లింక్ నొక్కి AUTO పంపండి:", BOOK_URL,
    "*2.* ఎక్కడికి వెళ్ళాలో సంఖ్య పంపండి.", "*3.* మీరు ఇప్పుడు ఎక్కడ ఉన్నారో సంఖ్య పంపండి (లేదా Send location).",
    "*4.* డ్రైవర్ పేరు, ఆటో నంబర్, ఫోన్, మీ *PIN* వాట్సాప్‌లో వస్తాయి.", "*5.* ఆటో ఎక్కాక PIN డ్రైవర్‌కి చెప్పండి.", "",
    "రద్దు చేయాలంటే \"రద్దు\" పంపండి. 💰 ఛార్జీ నేరుగా డ్రైవర్‌కి."].join("\n");
}
/** wa.me link that opens the owner's WhatsApp chat with this person, message ready to send. */
export const waSend = (phone: string, text: string) => `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(text)}`;
