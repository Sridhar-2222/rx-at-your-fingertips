// Text and pure logic for time-limited sharing of a vault record with a joined chemist shop.
type T = { en: string; te: string };

export const vsUi = {
  share: { en: "Share with my chemist", te: "నా మెడికల్ షాప్‌తో పంచుకోండి" },
  chooseShop: { en: "Choose the chemist…", te: "కెమిస్ట్‌ను ఎంచుకోండి…" },
  pickFirst: {
    en: "Choose the chemist and how long, then tick the consent box.",
    te: "కెమిస్ట్‌ను, ఎంత కాలమో ఎంచుకుని, అంగీకార పెట్టెను టిక్ చేయండి.",
  },
  notEligible: {
    en: "This chemist is no longer an active linked shop. Nothing was shared. Choose again.",
    te: "ఈ కెమిస్ట్ ఇప్పుడు యాక్టివ్ లింక్ షాప్ కాదు. ఏదీ పంచుకోలేదు. మళ్ళీ ఎంచుకోండి.",
  },
  shareTitle: { en: "Share this with a shop", te: "దీన్ని షాప్‌తో పంచుకోండి" },
  noShops: {
    en: "Join a chemist shop first (My chemist shops page).",
    te: "ముందు మెడికల్ షాప్‌లో చేరండి (నా మెడికల్ షాపులు పేజీ).",
  },
  shop: { en: "Shop", te: "షాప్" },
  howLong: { en: "For how long?", te: "ఎంత కాలం?" },
  days1: { en: "1 day", te: "1 రోజు" },
  days3: { en: "3 days", te: "3 రోజులు" },
  days7: { en: "7 days", te: "7 రోజులు" },
  consent: {
    en: "I agree that staff of this shop can open this file until the time ends. I can stop sharing at any time.",
    te: "సమయం ముగిసే వరకు ఈ షాప్ సిబ్బంది ఈ ఫైల్ తెరవడానికి అంగీకరిస్తున్నాను. ఎప్పుడైనా పంచుకోవడం ఆపవచ్చు.",
  },
  confirm: { en: "Share", te: "పంచుకోండి" },
  close: { en: "Close", te: "మూసివేయండి" },
  sharedWith: { en: "Shared with {shop}", te: "{shop}తో పంచుకున్నారు" },
  endsIn: { en: "ends in {t}", te: "{t}లో ముగుస్తుంది" },
  viewed: { en: "opened {n} times", te: "{n} సార్లు తెరిచారు" },
  viewedOnce: { en: "opened {n} time", te: "{n} సారి తెరిచారు" },
  notViewed: { en: "not opened yet", te: "ఇంకా తెరవలేదు" },
  stop: { en: "Stop sharing", te: "పంచుకోవడం ఆపండి" },
  confirmStop: {
    en: "Stop sharing now? The shop will no longer be able to open it.",
    te: "ఇప్పుడే ఆపాలా? షాప్ ఇక దీన్ని తెరవలేదు.",
  },
  dayUnit: { en: "{n} d", te: "{n} రో" },
  hourUnit: { en: "{n} h", te: "{n} గం" },
  minuteUnit: { en: "{n} min", te: "{n} ని" },
  // shop side
  shopTitle: { en: "Prescriptions shared with you", te: "మీతో పంచుకున్న ప్రిస్క్రిప్షన్లు" },
  shopHint: {
    en: "Patients choose what to share and for how long. Every opening is recorded and shown to the patient.",
    te: "ఏది, ఎంత కాలం పంచుకోవాలో రోగులే ఎంచుకుంటారు. ప్రతి తెరవడం నమోదై రోగికి కనిపిస్తుంది.",
  },
  open: { en: "Open", te: "తెరవండి" },
  openFailed: {
    en: "Could not open. The patient may have stopped sharing.",
    te: "తెరవలేకపోయాం. రోగి పంచుకోవడం ఆపి ఉండవచ్చు.",
  },
  nothing: { en: "Nothing shared right now.", te: "ప్రస్తుతం ఏమీ పంచుకోలేదు." },
} satisfies Record<string, T>;

export const SHARE_DAYS = [1, 3, 7] as const;
export type ShareDays = (typeof SHARE_DAYS)[number];
export const daysLabel: Record<ShareDays, T> = { 1: vsUi.days1, 3: vsUi.days3, 7: vsUi.days7 };

/** Largest whole unit left until expiry, for "ends in …". Returns null once expired. */
export function timeLeft(
  expiresAt: string,
  now: number,
): { unit: "d" | "h" | "m"; n: number } | null {
  const ms = Date.parse(expiresAt) - now;
  if (!(ms > 0)) return null;
  const min = Math.ceil(ms / 60_000);
  if (min >= 48 * 60) return { unit: "d", n: Math.floor(min / (24 * 60)) };
  if (min >= 60) return { unit: "h", n: Math.floor(min / 60) };
  return { unit: "m", n: min };
}
export function timeLeftText(expiresAt: string, now: number, t: (s: T) => string): string | null {
  const r = timeLeft(expiresAt, now);
  if (!r) return null;
  const u = r.unit === "d" ? vsUi.dayUnit : r.unit === "h" ? vsUi.hourUnit : vsUi.minuteUnit;
  return t(vsUi.endsIn).replace("{t}", t(u).replace("{n}", String(r.n)));
}

/** Openings read as "1 time" but "2 times"; the count never gets the wrong form. */
export function viewedText(n: number, t: (s: T) => string): string {
  return t(n === 1 ? vsUi.viewedOnce : vsUi.viewed).replace("{n}", String(n));
}

/** Signed URLs for shared files live only this long (seconds). */
export const SHARED_URL_SECONDS = 60;

type ShopRow = { business_id: string; status: string };
/**
 * A share needs an explicitly chosen, currently active joined shop and consent given for that exact
 * recipient and duration (#63). Returns null when anything is missing — never a default recipient.
 */
export function shareRequest(input: {
  recipient: string;
  shops: readonly ShopRow[];
  days: number;
  consentFor: string | null;
}): { business: string; days: ShareDays } | null {
  const { recipient, shops, days, consentFor } = input;
  if (!recipient || !(SHARE_DAYS as readonly number[]).includes(days)) return null;
  if (!shops.some((s) => s.business_id === recipient && s.status === "active")) return null;
  if (consentFor !== consentKey(recipient, days)) return null;
  return { business: recipient, days: days as ShareDays };
}
/** Consent is bound to one recipient + duration; changing either clears it. */
export const consentKey = (recipient: string, days: number) => `${recipient}:${days}`;
