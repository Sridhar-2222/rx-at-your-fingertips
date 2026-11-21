/** Public invitation data only. Never accept a sender/account object or pilot code. */
export const SHARE_ROLES = ["chemist", "distributor", "hospital", "doctor", "patient"] as const;
export type ShareRole = (typeof SHARE_ROLES)[number];
export type RequestRole = ShareRole | "other";
export const PUBLISHED_APP_URL = "https://rx-fingertip.lovable.app";
export function parseShareRole(value: unknown): ShareRole | undefined {
  return typeof value === "string" && (SHARE_ROLES as readonly string[]).includes(value) ? value as ShareRole : undefined;
}
/** Accept only an explicitly permitted non-private referral token, never arbitrary names or full codes. */
export function parseReferral(value: unknown): string | undefined {
  // TanStack's JSON-first search parser reads ?ref=123 as a number.
  if (typeof value === "number" && Number.isInteger(value) && value >= 100 && value <= 999) return String(value);
  return typeof value === "string" && (/^\d{3}$/.test(value) || value === "pilot") ? value : undefined;
}
export function parseInvitation(search: Record<string, unknown>): { role?: ShareRole | undefined; ref?: string | undefined } {
  const role = parseShareRole(search["role"]), ref = parseReferral(search["ref"]);
  return { role, ref };
}
export function buildShareLink(role: unknown): string {
  const url = new URL(PUBLISHED_APP_URL);
  const valid = parseShareRole(role);
  if (valid) url.searchParams.set("role", valid);
  // Referrals are deliberately omitted: the app does not retain a sender's pilot code.
  return url.toString();
}
export const sharingUi = {
  title: { en: "Share Fingertip", te: "Fingertip పంచుకోండి" },
  recipient: { en: "Who are you sharing with?", te: "ఎవరితో పంచుకుంటున్నారు?" },
  share: { en: "Share", te: "పంచుకోండి" },
  whatsapp: { en: "WhatsApp", te: "WhatsApp" },
  copy: { en: "Copy link", te: "లింక్ కాపీ చేయండి" },
  copied: { en: "Link copied.", te: "లింక్ కాపీ అయింది." },
  copyFailed: { en: "Could not copy. Select the link below to copy it.", te: "కాపీ కాలేదు. కింద లింక్‌ను ఎంచుకుని కాపీ చేయండి." },
  message: { en: "Fingertip is an app for chemists, distributors, hospitals, doctors and patients. Explore as a guest. Sign in with an email code to use your account.", te: "Fingertip కెమిస్ట్‌లు, డిస్ట్రిబ్యూటర్లు, ఆసుపత్రులు, డాక్టర్లు, రోగుల కోసం ఒక యాప్. లాగిన్ లేకుండా యాప్ చూడవచ్చు. మీ ఖాతాను ఉపయోగించడానికి ఈమెయిల్ కోడ్‌తో లాగిన్ అవ్వండి." },
  ask: { en: "Don't have a code? Ask for one", te: "కోడ్ లేదా? ఒక కోడ్ అడగండి" },
  name: { en: "Name (required)", te: "పేరు (తప్పనిసరి)" },
  role: { en: "Business type", te: "వ్యాపార రకం" },
  phone: { en: "Phone (optional)", te: "ఫోన్ (ఐచ్ఛికం)" },
  city: { en: "City (optional)", te: "నగరం (ఐచ్ఛికం)" },
  submit: { en: "Request a code", te: "కోడ్ కోరండి" },
  sending: { en: "Sending…", te: "పంపుతోంది…" },
  received: { en: "Request received. We will send your code on your phone/WhatsApp.", te: "మీ అభ్యర్థన అందింది. మీ ఫోన్/WhatsAppకు కోడ్ పంపుతాము." },
  withoutPhone: { en: "No phone was provided. Contact the pilot owner to receive your code.", te: "ఫోన్ నంబర్ ఇవ్వలేదు. కోడ్ కోసం పైలట్ యజమానిని సంప్రదించండి." },
  failed: { en: "Request was not received. Please try again later.", te: "అభ్యర్థన అందలేదు. తర్వాత మళ్లీ ప్రయత్నించండి." },
  invalid: { en: "Enter your name and choose a valid business type. Check the optional fields are not too long.", te: "మీ పేరు నమోదు చేసి సరైన వ్యాపార రకం ఎంచుకోండి. ఐచ్ఛిక వివరాలు మరీ పొడవుగా లేకుండా చూసుకోండి." },
};
export const sharingRoles = {
  chemist: { en: "Chemist", te: "కెమిస్ట్" }, distributor: { en: "Distributor", te: "డిస్ట్రిబ్యూటర్" },
  hospital: { en: "Hospital", te: "ఆసుపత్రి" }, doctor: { en: "Doctor", te: "డాక్టర్" },
  patient: { en: "Patient", te: "రోగి" }, other: { en: "Other", te: "ఇతర" },
};
export const invitedRole = {
  chemist: { en: "Invited as a Chemist", te: "కెమిస్ట్‌గా మీకు ఆహ్వానం వచ్చింది" },
  distributor: { en: "Invited as a Distributor", te: "డిస్ట్రిబ్యూటర్‌గా మీకు ఆహ్వానం వచ్చింది" },
  hospital: { en: "Invited as a Hospital", te: "ఆసుపత్రి తరఫున మీకు ఆహ్వానం వచ్చింది" },
  doctor: { en: "Invited as a Doctor", te: "డాక్టర్‌గా మీకు ఆహ్వానం వచ్చింది" },
  patient: { en: "Invited as a Patient", te: "రోగిగా మీకు ఆహ్వానం వచ్చింది" },
};
export function shareMessage(lang: "en" | "te", role: unknown): string {
  return `${sharingUi.message[lang]}\n${buildShareLink(role)}`;
}
export function whatsappShareUrl(lang: "en" | "te", role: unknown): string {
  return `https://wa.me/?text=${encodeURIComponent(shareMessage(lang, role))}`;
}
/** Column limits of public.pilot_access_requests (live CHECK constraints). */
export const PILOT_LIMITS = { nameMin: 2, nameMax: 80, phoneMin: 6, phoneMax: 20, cityMax: 60 } as const;
export function validatePilotRequest(values: { name: string; role: unknown; phone: string; city: string; ref?: unknown }) {
  const name = values.name.trim(), phone = values.phone.trim(), city = values.city.trim();
  const role = values.role === "other" ? "other" : parseShareRole(values.role);
  // Same limits as the pilot_access_requests table, so a request the form accepts is never refused by the database.
  if (name.length < PILOT_LIMITS.nameMin || name.length > PILOT_LIMITS.nameMax || !role) return null;
  if (phone && (phone.length < PILOT_LIMITS.phoneMin || phone.length > PILOT_LIMITS.phoneMax)) return null;
  if (city.length > PILOT_LIMITS.cityMax) return null;
  const ref = parseReferral(values.ref);
  return { p_name: name, p_role: role, ...(phone ? { p_phone: phone } : {}), ...(city ? { p_city: city } : {}), ...(ref ? { p_referred_by: ref } : {}) };
}
export function pilotRequestSucceeded(data: unknown, error: unknown): boolean { return !error && data === true; }