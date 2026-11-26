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
const KEYS = Object.keys(PLACES);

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
/** "ఆటో" / "auto" anywhere in a short message, e.g. "బస్ స్టాండ్ కి ఆటో కావాలి". */
const mentionsAuto = (text: string) => text.length <= 80 && /(^|[^a-z])auto([^a-z]|$)|ఆటో|🛺/i.test(text);
export const isCancel = (text: string) => { const n = norm(text); return n.length <= 30 && ["రద్దు", "క్యాన్సిల్", "cancel", "raddu"].some((w) => n.startsWith(norm(w))); };

const T = (lang: Lang, te: string, en: string) => (lang === "te" ? te : en);
const placeName = (lang: Lang, key: string | null) => { const p = key ? PLACES[key] : null; return p ? T(lang, p.te, p.en) : T(lang, "మీరు చెప్పిన చోటు", "your place"); };

export function askPlace(lang: Lang, heardNothing = false): string {
  const list = KEYS.map((k, i) => `${i + 1} – ${PLACES[k]!.te} · ${PLACES[k]!.en}`).join("\n");
  return T(lang,
    `${heardNothing ? "క్షమించండి, వినిపించలేదు. " : ""}🛺 ఎక్కడికి వెళ్ళాలి? ఒక సంఖ్య పంపండి, లేదా చోటు పేరు టైప్ చేయండి / వాయిస్ మెసేజ్ పంపండి:\n${list}\nరద్దు చేయడానికి "రద్దు".`,
    `${heardNothing ? "Sorry, we could not hear that. " : ""}🛺 Where do you want to go? Reply a number, or type the place / send a voice note:\n${list}\nSend CANCEL to stop.`);
}
/** Where are you now? A place number (no location needed), or the "Send location" button for the exact spot. */
export const askLocation = (lang: Lang, key: string | null): Out => {
  const list = KEYS.map((k, i) => `${i + 1} – ${PLACES[k]!.te} · ${PLACES[k]!.en}`).join("\n");
  return { askLocation: true, text: T(lang,
    `🛺 ${placeName("te", key)} కి ఆటో వెతుకుతాం.\n📍 మీరు ఇప్పుడు ఎక్కడ ఉన్నారు? సంఖ్య పంపండి:\n${list}\nలేదా క్రింద "Send location" నొక్కండి (సరిగ్గా అదే చోటుకు ఆటో వస్తుంది).\nℹ️ ఆటో దొరికితే మీ నంబర్ ఆ డ్రైవర్‌కి మాత్రమే ఇస్తాం.`,
    `🛺 We'll find an auto to ${placeName("en", key)}.\n📍 Where are you now? Reply a number:\n${list}\nOr tap "Send location" below (the auto comes to that exact spot).\nℹ️ Your number goes only to the driver who accepts.`) };
};

const say = (lang: Lang, te: string, en: string): Out[] => [{ text: T(lang, te, en) }];

/** Returns the reply, or undefined when this message is not about autos (shops / seva / menu handle it). */
export async function handleAutos(m: Inbound, lang: Lang, ops: AutoOps): Promise<Out[] | undefined> {
  const n = m.from;
  const text = m.text.trim();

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
    return pick(n, lang, ops, heard, matchPlace(heard), true);
  }

  if (!text) return undefined;
  if (isAutoWord(text)) {
    const o = await ops.open(n);
    if (o?.status === "CONFIRMED") return say(lang, "మీ ఆటో ఇప్పటికే బుక్ అయింది. రద్దు చేయడానికి \"రద్దు\" పంపండి.", "Your auto is already booked. Send CANCEL to cancel.");
    if (o?.status === "SEARCHING") return say(lang, "ఇంకా ఆటో కోసం వెతుకుతున్నాం, కొద్ది సెకన్లు ఆగండి.", "Still looking for your auto, please wait a few seconds.");
    await ops.book(n, null, null);
    return [{ text: askPlace(lang) }];
  }

  const w = await ops.awaiting(n);
  if (isCancel(text)) {
    if (w || await ops.open(n)) return cancel(n, lang, ops);
    return undefined;
  }
  if (w && !w.destination_name) {
    const num = /^[1-9]$/.test(text) ? KEYS[Number(text) - 1] ?? null : null;
    const key = num ?? matchPlace(text);
    if (key) return pick(n, lang, ops, text, key, false, w);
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
  }
  // "బస్ స్టాండ్ కి ఆటో కావాలి" in one message (needs both "auto" and a known place, so shop names stay with shops).
  if (mentionsAuto(text)) {
    const key = matchPlace(text);
    if (key && !(await ops.open(n))) return pick(n, lang, ops, text, key, false);
  }
  return undefined;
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

/** News from the timer (auto_wa_due_svc): one message to the passenger. Telugu first, English second. */
export function newsText(x: AutoNews): string | null {
  const pin = x.ride_code.split("").join(" ");
  switch (x.event) {
    case "CONFIRMED":
      return [`✅ ఆటో వస్తోంది! / Auto is coming!`, `డ్రైవర్ / Driver: ${x.driver_name_te || x.driver_name || ""}`, `ఆటో నంబర్ / Auto no.: ${x.auto_number ?? ""}`,
        `📞 +${x.driver_phone ?? ""}`, "", `🔐 మీ PIN / Your PIN: *${pin}*`, "ఆటో ఎక్కినప్పుడు ఈ PIN డ్రైవర్‌కి చెప్పండి. / Tell this PIN to the driver when you get in.",
        "", `రద్దు చేయడానికి "రద్దు" పంపండి. / Send CANCEL to cancel.`].join("\n");
    case "STARTED": return "▶️ ట్రిప్ ప్రారంభమైంది. సురక్షిత ప్రయాణం! / Trip started. Have a safe ride!";
    case "COMPLETED": return "🙏 ప్రయాణం పూర్తయింది. ధన్యవాదాలు! మళ్ళీ కావాలంటే AUTO పంపండి. / Trip done. Thank you! Send AUTO for another.";
    case "NO_AUTO": return "😔 ఏ ఆటో అంగీకరించలేదు. కొద్దిసేపటి తర్వాత మళ్ళీ AUTO పంపండి. / No auto accepted. Please send AUTO again in a few minutes.";
    case "CANCELLED": return "❌ మీ రైడ్ రద్దయింది. మళ్ళీ కావాలంటే AUTO పంపండి. / Your ride was cancelled. Send AUTO to book again.";
  }
  return null;
}
