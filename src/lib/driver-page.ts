// Driver page (owner, 1 Dec 2026: "the whole screen should turn into driver screen for the driver" → "build drivers page").
// A registered auto driver taps "స్క్రీన్" in the WhatsApp bot, gets a one-time link (/driver?c=…), and this page keeps a device
// key on that phone. Every action goes through ONE checked database function (drv_web_do), which calls the same
// auto_wa_driver_*_svc functions the chat uses — so the page and the chat can never disagree. Migration 20261201123000_driver_page.
// Owner rules: Telugu only, clean letters, NO emoji (test below), rides only: no fares, nothing medicine-related.
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type Offer = { ride_id: string; distance_km: number | null; destination_name: string | null; expires_at: string };
export type Ride = {
  ride_id: string;
  passenger_phone: string;
  destination_name: string | null;
  pickup_place: string | null;
  arrived: boolean;
  started: boolean;
  pickup_lat: number | null;
  pickup_lng: number | null;
};
export type Me = {
  ok: boolean;
  reason?: string;
  name: string;
  status: string;
  online: boolean;
  online_until?: string | null;
  offer: Offer | null;
  ride: Ride | null;
};
export type View = "offline" | "online" | "offer" | "going" | "arrived" | "started";

/** Which big screen the driver sees. A ride beats an offer; an offer beats online/offline. */
export function viewOf(me: Me | null, now = Date.now()): View {
  if (!me) return "offline";
  if (me.ride) return me.ride.started ? "started" : me.ride.arrived ? "arrived" : "going";
  if (me.offer && Date.parse(me.offer.expires_at) > now) return "offer";
  return me.online ? "online" : "offline";
}

export const secondsLeft = (expiresAt: string, now = Date.now()) => Math.max(0, Math.ceil((Date.parse(expiresAt) - now) / 1000));
export const validPin = (s: string) => /^[0-9]{4}$/.test(s.replace(/[\s-]/g, ""));
export const cleanPin = (s: string) => s.replace(/[^0-9]/g, "").slice(0, 4);
export const mapUrl = (lat: number | null | undefined, lng: number | null | undefined) =>
  typeof lat === "number" && typeof lng === "number" ? `https://maps.google.com/?q=${lat.toFixed(5)},${lng.toFixed(5)}` : null;
/** A phone number for a tel: link — digits only, with the country code the chat already shows. */
export const telUrl = (phone: string | null | undefined) => (phone && /^[0-9]{6,15}$/.test(phone) ? `tel:+${phone}` : null);

// ---------- words: Telugu only, no emoji ----------
export const dt = {
  title: "డ్రైవర్ స్క్రీన్",
  offline: "మీరు ఆఫ్‌లైన్‌లో ఉన్నారు",
  online: "మీరు ఆన్‌లైన్‌లో ఉన్నారు",
  onlineHint: "రైడ్ వస్తే ఇక్కడే కనిపిస్తుంది",
  goOnline: "ఆన్‌లైన్",
  goOffline: "ఆఫ్‌లైన్",
  newLocation: "లొకేషన్ మార్చు",
  newRide: "కొత్త రైడ్",
  away: "కి.మీ. దూరం",
  seconds: "సెకన్లు",
  accept: "అంగీకరించు",
  skip: "వద్దు",
  yourRide: "మీ రైడ్",
  passenger: "ప్రయాణికుడు",
  pickup: "పికప్",
  map: "మ్యాప్",
  call: "కాల్",
  arrived: "చేరుకున్నాను",
  tellPassenger: "ప్రయాణికుడికి చెప్పండి",
  quick: ["నేను వస్తున్నాను", "నేను పికప్ దగ్గర ఉన్నాను", "దయచేసి కాల్ చేయండి"],
  sent: "పంపాం",
  pinAsk: "ప్రయాణికుడి PIN ఇవ్వండి",
  pinGo: "రైడ్ మొదలుపెట్టు",
  rideOn: "రైడ్ జరుగుతోంది",
  done: "పూర్తయింది",
  thanks: "రైడ్ పూర్తయింది. ధన్యవాదాలు.",
  signOut: "బయటకు వెళ్ళు",
  loading: "ఒక్క నిమిషం…",
  retry: "మళ్ళీ ప్రయత్నించండి",
  // not signed in / link problems
  openChat: "WhatsApp లో తెరవండి",
  needLink: "WhatsApp లో 'స్క్రీన్' బటన్ నొక్కండి. ఇక్కడ తెరుచుకుంటుంది.",
  badLink: "ఈ లింక్ పనిచేయదు. WhatsApp లో మళ్ళీ 'స్క్రీన్' నొక్కండి.",
  // errors
  noLoc: "లొకేషన్ దొరకలేదు. ఫోన్‌లో లొకేషన్ ఆన్ చేయండి.",
  locDenied: "లొకేషన్ అనుమతి ఇవ్వండి. అప్పుడే ఆన్‌లైన్ అవ్వగలరు.",
  offline2: "ఇంటర్నెట్ లేదు. మళ్ళీ ప్రయత్నించండి.",
  failed: "కుదరలేదు. మళ్ళీ ప్రయత్నించండి.",
  busy: "రైడ్ నడుస్తోంది. ముందు పూర్తి చేయండి.",
  taken: "ఈ రైడ్ ఇప్పటికే వేరే ఆటోకు వెళ్ళింది.",
  expired: "ఈ రైడ్ సమయం ముగిసింది.",
  cancelled: "ప్రయాణికుడు రైడ్ రద్దు చేశారు.",
  notFree: "మీరు ఇప్పుడు ఖాళీగా లేరు.",
  wrongPin: (left?: number) => `PIN తప్పు.${left !== undefined ? ` ${left} ప్రయత్నాలు మిగిలాయి.` : ""}`,
  locked: "చాలా తప్పు PINలు. 15 నిమిషాల తర్వాత ప్రయత్నించండి.",
  notStarted: "ముందు PIN తో రైడ్ మొదలుపెట్టండి.",
  signedOut: "మళ్ళీ లాగిన్ అవ్వండి. WhatsApp లో 'స్క్రీన్' నొక్కండి.",
} as const;

/** Every sentence the page can show (for the Telugu-only / no-emoji test). */
export function allWords(): string[] {
  const out: string[] = [];
  for (const v of Object.values(dt)) {
    if (typeof v === "string") out.push(v);
    else if (Array.isArray(v)) out.push(...v);
  }
  out.push(dt.wrongPin(), dt.wrongPin(2));
  return out;
}

/** The refusal reasons the chat's functions return → one Telugu line. */
export function reasonText(reason?: string, left?: number): string {
  switch (reason) {
    case "taken": case "no_offer": return dt.taken;
    case "expired": return dt.expired;
    case "cancelled": return dt.cancelled;
    case "driver_not_available": return dt.notFree;
    case "busy": return dt.busy;
    case "locked": return dt.locked;
    case "wrong": return dt.wrongPin(left);
    case "not_started": return dt.notStarted;
    default: return dt.failed;
  }
}
/** A database error (exception text) → one Telugu line. */
export function errorText(message: string): string {
  if (/not_signed_in/.test(message)) return dt.signedOut;
  if (/bad_code/.test(message)) return dt.badLink;
  if (/fetch|network|Failed to fetch|load failed/i.test(message)) return dt.offline2;
  return dt.failed;
}

// ---------- device key (this phone only) ----------
const KEY = "rxf-driver-key";
export function readKey(): string | null {
  try {
    const k = localStorage.getItem(KEY);
    return k && /^[0-9a-f]{64}$/.test(k) ? k : null;
  } catch {
    return null;
  }
}
export function keepKey(k: string | null) {
  try {
    if (k) localStorage.setItem(KEY, k);
    else localStorage.removeItem(KEY);
  } catch {
    /* private mode */
  }
}

// ---------- data ----------
const db = () => supabase as unknown as SupabaseClient;
async function call<R>(fn: string, args: Record<string, unknown> = {}): Promise<R> {
  const { data, error } = await db().rpc(fn, args);
  if (error) throw new Error(error.message || "failed");
  return data as R;
}
type Do = { ok: boolean; reason?: string; left?: number; hours?: number; already?: boolean; passenger_phone?: string };
const act = (key: string, action: string, extra: Record<string, unknown> = {}) =>
  call<Do>("drv_web_do", { p_token: key, p_action: action, ...extra });

export const claim = (code: string) => call<{ token: string; name: string | null }>("drv_web_claim", { p_code: code });
export const signOut = (key: string) => call<boolean>("drv_web_signout", { p_token: key });
export const loadMe = (key: string) => call<Me>("drv_web_do", { p_token: key, p_action: "me" });
export const sendLocation = (key: string, lat: number, lng: number) => act(key, "loc", { p_lat: lat, p_lng: lng });
export const goOffline = (key: string) => act(key, "off");
export const acceptRide = (key: string, ride: string) => act(key, "accept", { p_ride: ride });
export const skipRide = (key: string, ride: string) => act(key, "skip", { p_ride: ride });
export const arrived = (key: string) => act(key, "arrived");
export const startRide = (key: string, pin: string) => act(key, "start", { p_code: cleanPin(pin) });
/** One of the chat's three fixed quick messages to the passenger (1–3); the database holds the words. */
export const sayQuick = (key: string, n: 1 | 2 | 3) => act(key, "say", { p_code: String(n) });
export const finishRide = (key: string) => act(key, "done");
