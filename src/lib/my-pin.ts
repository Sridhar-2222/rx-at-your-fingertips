// Permanent personal PIN (owner, 26 Nov 2026, "like Rapido"): made by the company after the first email sign-in,
// shown on the person's screen, used to open the app on that phone and told to the other party for every handover.
// Email code is still needed once per new phone (the PIN is told to delivery people, so it cannot guard an account
// alone). Database: supabase/migrations/20261126045953_my_pin.sql (my_pin, check_my_pin).
export type UnlockResult = { ok: true } | { ok: false; reason: "wrong" | "locked" | "failed"; left?: number };

const p = (en: string, te: string) => ({ en, te });
export const pinUi = {
  yourPin: p("Your PIN", "మీ PIN"),
  newPinTitle: p("This is your PIN", "ఇది మీ PIN"),
  newPinHelp: p("Remember it. Use it to open the app, and tell it to the delivery person when you receive goods.",
    "గుర్తుంచుకోండి. యాప్ తెరవడానికి, సరుకు అందినప్పుడు డెలివరీ వ్యక్తికి చెప్పడానికి ఇదే వాడండి."),
  gotIt: p("OK, I remember it", "సరే, గుర్తుంది"),
  enterPin: p("Enter your PIN", "మీ PIN టైప్ చేయండి"),
  open: p("Open", "తెరవండి"),
  wrong: p("Wrong PIN. Tries left:", "తప్పు PIN. మిగిలిన ప్రయత్నాలు:"),
  locked: p("Too many wrong tries. Sign in again with the email code.", "ఎక్కువ తప్పు ప్రయత్నాలు. ఈమెయిల్ కోడ్‌తో మళ్ళీ సైన్ ఇన్ చేయండి."),
  forgot: p("Forgot PIN? Sign in with email code", "PIN మర్చిపోయారా? ఈమెయిల్ కోడ్‌తో సైన్ ఇన్"),
  failed: p("Could not check. Try again.", "తనిఖీ కాలేదు. మళ్లీ ప్రయత్నించండి."),
  show: p("Show", "చూపు"),
  hide: p("Hide", "దాచు"),
  // One PIN (owner, 17 Dec 2026): the company code is only the delivery code; the app opens with the person's own PIN.
  deliveryCode: p("Delivery code", "డెలివరీ కోడ్"),
  oldPinOnce: p("Type your old PIN once. Then make your own PIN.", "ఒక్కసారి పాత PIN టైప్ చేయండి. తర్వాత మీ సొంత PIN పెట్టుకోండి."),
  lockedOwn: p("Too many wrong tries. Try again in 15 minutes.", "చాలా సార్లు తప్పు. 15 నిమిషాల తర్వాత ప్రయత్నించండి."),
  // Owner, 21 Dec 2026 (lost WhatsApp sign-in): forgot PIN goes to the email code, which then offers a new PIN.
  forgotOwn: p("Forgot PIN? Sign in with email code and make a new PIN", "PIN మర్చిపోయారా? ఈమెయిల్ కోడ్‌తో సైన్ ఇన్ చేసి కొత్త PIN పెట్టుకోండి"),
  newPinTitle2: p("Make a new PIN", "కొత్త PIN పెట్టుకోండి"),
  newPinNote: p("You signed in with the email code. Make a new PIN now, or keep your old one.",
    "మీరు ఈమెయిల్ కోడ్‌తో సైన్ ఇన్ చేశారు. ఇప్పుడు కొత్త PIN పెట్టుకోండి, లేదా పాతదే ఉంచుకోండి."),
  keepOld: p("Keep my old PIN", "పాత PIN నే ఉంచు"),
};

/** Set (in this browser tab) right after an email code or email link sign-in; the PIN gate then offers a new PIN once. */
export const NEW_PIN_OFFER_KEY = "rxf-new-pin-offer";

/** After an email sign-in by someone who already has a PIN: offer to replace it (they may have forgotten it). */
export function offerNewPin(flag: string | null, hasOwn: boolean, fresh: boolean): boolean {
  return flag === "1" && hasOwn && fresh;
}

/** Security correction (owner, 7 Dec 2026: "exposed authentication PIN"): the PIN is no longer printed on every page.
 *  The bar shows dots; one tap shows the digits for PEEK_MS (the PIN is still the delivery handover code), then hides. */
export const PEEK_MS = 10_000;
export const maskPin = (pin: string) => "•".repeat(pin.length);

export const cleanPin = (v: string) => v.replace(/\D/g, "").slice(0, 4);

export function parsePin(v: unknown): string | null {
  const r = v && typeof v === "object" ? v as Record<string, unknown> : {};
  return typeof r["pin"] === "string" && /^\d{4}$/.test(r["pin"]) ? r["pin"] : null;
}

export function parseUnlock(v: unknown): UnlockResult {
  const r = v && typeof v === "object" ? v as Record<string, unknown> : {};
  if (r["ok"] === true) return { ok: true };
  if (r["reason"] === "wrong") return typeof r["left"] === "number" ? { ok: false, reason: "wrong", left: r["left"] } : { ok: false, reason: "wrong" };
  if (r["reason"] === "locked") return { ok: false, reason: "locked" };
  return { ok: false, reason: "failed" };
}

/** Just signed in with the email code (within 10 minutes): show the PIN instead of asking for it. */
export const FRESH_SIGNIN_MS = 10 * 60 * 1000;
export function freshSignIn(lastSignInAt: string | null | undefined, now: number): boolean {
  if (!lastSignInAt) return false;
  const t = Date.parse(lastSignInAt);
  return Number.isFinite(t) && now - t >= 0 && now - t < FRESH_SIGNIN_MS;
}

/** Unlocked for this app session only (sessionStorage: cleared when the app or tab is closed). */
export const unlockKey = (userId: string) => `rxf-pin-open:${userId}`;
export const shownKey = (userId: string) => `rxf-pin-shown:${userId}`;
