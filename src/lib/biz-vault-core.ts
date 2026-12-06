// Customer vaults opened by a business (owner, 23 Nov 2026; database 20261123023313). Pure rules and texts only, so
// they can be tested without the app. Data calls live in lib/biz-vault.ts.
//
// HARD RULE 00 (WhatsApp Commerce Policy): the message a business sends names only the shop, "your vault is ready"
// and the link: never an item, a medicine, an amount, a bill, an order or a payment. textIsClean checks the fixed
// wording; the shop name is the shop's own.
export type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });
export type Lang = "en" | "te";
export type VaultStatus = "pending" | "active" | "off" | "ended";

/** A typed or spoken Indian mobile → 10 digits, or null. Accepts +91 / 91 / 0 in front and any spaces. */
export function cleanPhone(raw: string | null | undefined): string | null {
  let d = String(raw ?? "").replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  else if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : null;
}

/** Claim codes: 8 letters/digits without 0, O, 1, I (the database alphabet). */
export const cleanCode = (s: string | null | undefined) => String(s ?? "").replace(/[^a-z0-9]/gi, "").toUpperCase().slice(0, 12);
export const validClaimCode = (s: string | null | undefined) => /^[A-HJ-NP-Z2-9]{8}$/.test(cleanCode(s));
/** Shows a code as ABCD EFGH so it is easy to read out. */
export const showCode = (s: string) => { const c = cleanCode(s); return c.length === 8 ? `${c.slice(0, 4)} ${c.slice(4)}` : c; };

export const DEFAULT_ORIGIN = "https://rx-fingertip.lovable.app";
export const claimLink = (code: string, origin = DEFAULT_ORIGIN) => `${origin}/vault/claim/${cleanCode(code)}`;
export const vaultJoinLink = (joinCode: string, origin = DEFAULT_ORIGIN) => `${origin}/vault/join/${cleanCode(joinCode)}`;

/** Way 1: sent to the customer's phone after "Open". */
export function vaultReadyText(shop: string, link: string, lang: Lang): string {
  const s = shop.trim();
  return lang === "te"
    ? `${s}: మీ భరోసే స్టోర్ సిద్ధంగా ఉంది. ఇక్కడ తెరవండి: ${link}`
    : `${s}: your Bharose Store is ready. Open it here: ${link}`;
}
/** Way 3: invitation to join the shop with a vault. */
export function vaultInviteText(shop: string, link: string, lang: Lang): string {
  const s = shop.trim();
  return lang === "te"
    ? `${s} మిమ్మల్ని భరోసే స్టోర్‌కు ఆహ్వానిస్తోంది. ఇక్కడ తెరవండి: ${link}`
    : `${s} invites you to Bharose Store. Open it here: ${link}`;
}
/** Words the fixed message wording must never contain (rule 00). */
const NOT_IN_MESSAGES = /(medicine|medicin|tablet|capsule|syrup|drug|\bmg\b|\bml\b|order|bill|receipt|invoice|payment|paid|price|amount|₹|\brs\b|మందు|మాత్ర|బిల్లు|ఆర్డర్|చెల్లింపు)/i;
export const textIsClean = (s: string) => !NOT_IN_MESSAGES.test(s);

/** sms: and wa.me links from the business's own phone (no paid messaging). */
export function smsHref(phone: string | null, text: string): string {
  return `sms:${phone ? `+91${phone}` : ""}?body=${encodeURIComponent(text)}`;
}
export function waHref(phone: string | null, text: string): string {
  return `https://wa.me/${phone ? `91${phone}` : ""}?text=${encodeURIComponent(text)}`;
}

// ---- A claim or join started before signing in (kept on this phone so it survives the sign-in screen) ----
export const PENDING_KEY = "rxf-vault-pending";
export type Pending = { kind: "claim" | "join"; code: string; at: number };
const WEEK = 7 * 24 * 3600 * 1000;
export function pendingFrom(raw: string | null, now: number): Pending | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<Pending>;
    if ((v.kind !== "claim" && v.kind !== "join") || typeof v.code !== "string" || typeof v.at !== "number") return null;
    if (now - v.at > WEEK || v.at > now + 60_000) return null;
    const code = cleanCode(v.code);
    if (v.kind === "claim" ? !validClaimCode(code) : code.length < 6) return null;
    return { kind: v.kind, code, at: v.at };
  } catch { return null; }
}
export const pendingText = (kind: Pending["kind"], code: string, now: number) => JSON.stringify({ kind, code: cleanCode(code), at: now });

// ---- Files ----
export const VAULT_FILE_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"] as const;
export const VAULT_FILE_MAX = 20 * 1024 * 1024;
const EXT: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "image/heif": "heif" };
export const extFor = (mime: string) => EXT[mime] ?? "bin";
/** Why a file cannot go into a vault, or null when it can (photos and PDF only, 20 MB). */
export function fileProblem(f: { type: string; size: number }): "type" | "big" | "empty" | null {
  if (!(VAULT_FILE_TYPES as readonly string[]).includes(f.type)) return "type";
  if (f.size <= 0) return "empty";
  if (f.size > VAULT_FILE_MAX) return "big";
  return null;
}
/** A title from a file name ("IMG_2031.jpg" → "IMG_2031"), never empty. */
export const titleFromName = (name: string, fallback: string) => name.replace(/\.[a-z0-9]{1,5}$/i, "").replace(/[_-]+/g, " ").trim().slice(0, 120) || fallback;

// ---- Screen text ----
export const STATUS: Record<VaultStatus, T> = {
  pending: p("Waiting", "వేచి ఉంది"),
  active: p("Active", "పని చేస్తోంది"),
  off: p("Off", "ఆపారు"),
  ended: p("Stopped by you", "మీరు ఆపారు"),
};
export type ClaimStatus = "ok" | "bad_code" | "too_many_tries" | "own_business";
export const CLAIM_TEXT: Record<Exclude<ClaimStatus, "ok">, T> = {
  bad_code: p("This code does not work. It may be used, old or typed wrong. Ask the shop to send it again.", "ఈ కోడ్ పని చేయడం లేదు. వాడేసినది, పాతది లేదా తప్పుగా టైప్ చేసినది కావచ్చు. షాప్‌ను మళ్లీ పంపమని అడగండి."),
  too_many_tries: p("Too many wrong codes. Try again after an hour.", "చాలా తప్పు కోడ్‌లు. గంట తర్వాత మళ్లీ ప్రయత్నించండి."),
  own_business: p("This Bharose Store is from your own shop. The customer opens it on their phone.", "ఇది మీ స్వంత షాప్ భరోసే స్టోర్. కస్టమర్ తమ ఫోన్‌లో తెరవాలి."),
};
const ERRORS: Record<string, T> = {
  bad_phone: p("Type a 10-digit mobile number.", "10 అంకెల మొబైల్ నంబర్ టైప్ చేయండి."),
  too_many_waiting: p("200 Bharose Stores are still waiting to be opened. Ask customers to open theirs first.", "200 భరోసే స్టోర్‌లు ఇంకా తెరవడానికి వేచి ఉన్నాయి. ముందు కస్టమర్లు తెరవాలి."),
  customer_not_linked: p("This customer has not joined your shop. Send them “Invite with Bharose Store”.", "ఈ కస్టమర్ మీ షాప్‌లో చేరలేదు. “భరోసే స్టోర్‌తో ఆహ్వానించండి” పంపండి."),
  customer_stopped: p("The customer stopped this Bharose Store. It opens again only if they join again.", "కస్టమర్ ఈ భరోసే స్టోర్ ఆపారు. వారు మళ్లీ చేరితేనే తెరుచుకుంటుంది."),
  still_waiting: p("The customer has not opened this Bharose Store yet.", "కస్టమర్ ఇంకా ఈ భరోసే స్టోర్ తెరవలేదు."),
  not_allowed: p("Only the owner or a manager can do this.", "యజమాని లేదా మేనేజర్ మాత్రమే ఇది చేయగలరు."),
  consent_required: p("Tick “I agree” first.", "ముందు “నేను అంగీకరిస్తున్నాను” టిక్ చేయండి."),
  bad_code: p("No shop with that code.", "ఆ కోడ్‌తో షాప్ లేదు."),
};
export const failText = (message: string): T => {
  const key = Object.keys(ERRORS).find((k) => message.includes(k));
  return key ? ERRORS[key]! : p("Could not do that. Check the internet and try again.", "కాలేదు. ఇంటర్నెట్ చూసి మళ్లీ ప్రయత్నించండి.");
};

export const bvUi = {
  title: p("🔐 Customer Bharose Stores", "🔐 కస్టమర్ భరోసే స్టోర్‌లు"),
  byPhone: p("📱 Open by phone number", "📱 ఫోన్ నంబర్‌తో తెరవండి"),
  switches: p("🔁 Customers: Bharose Store on / off", "🔁 కస్టమర్లు: భరోసే స్టోర్ ఆన్ / ఆఫ్"),
  invite: p("✉️ Invite with Bharose Store", "✉️ భరోసే స్టోర్‌తో ఆహ్వానించండి"),
  list: p("📂 All Bharose Stores", "📂 అన్ని భరోసే స్టోర్‌లు"),
  back: p("← Back", "← వెనక్కి"),
  phone: p("Customer's mobile number", "కస్టమర్ మొబైల్ నంబర్"),
  name: p("Name (optional)", "పేరు (ఐచ్ఛికం)"),
  say: p("🎤 Say the number", "🎤 నంబర్ చెప్పండి"),
  open: p("Open Bharose Store", "భరోసే స్టోర్ తెరవండి"),
  opened: p("Bharose Store opened. Send the link to the customer:", "భరోసే స్టోర్ తెరిచారు. కస్టమర్‌కు లింక్ పంపండి:"),
  code: p("Code", "కోడ్"),
  sms: p("Send by SMS", "SMS తో పంపండి"),
  wa: p("Send on WhatsApp", "WhatsApp లో పంపండి"),
  copy: p("Copy", "కాపీ"),
  copied: p("Copied.", "కాపీ అయింది."),
  addNow: p("Add papers now", "ఇప్పుడు పత్రాలు చేర్చండి"),
  sendAgain: p("New code & send again", "కొత్త కోడ్ & మళ్లీ పంపండి"),
  noCustomers: p("No customers have joined yet. Use “Invite with Bharose Store”.", "ఇంకా కస్టమర్లు చేరలేదు. “భరోసే స్టోర్‌తో ఆహ్వానించండి” వాడండి."),
  noVaults: p("No Bharose Stores yet.", "ఇంకా భరోసే స్టోర్‌లు లేవు."),
  on: p("On", "ఆన్"),
  off: p("Off", "ఆఫ్"),
  inviteSend: p("Customer's number (optional)", "కస్టమర్ నంబర్ (ఐచ్ఛికం)"),
  items: p("papers", "పత్రాలు"),
  addNote: p("Add note", "నోట్ చేర్చండి"),
  noteTitle: p("Title (optional)", "శీర్షిక (ఐచ్ఛికం)"),
  note: p("Note", "నోట్"),
  save: p("Save", "సేవ్"),
  saved: p("Saved.", "సేవ్ అయింది."),
  uploading: p("Saving…", "సేవ్ అవుతోంది…"),
  fileType: p("Only photos and PDF can go into a Bharose Store.", "భరోసే స్టోర్‌లో ఫోటోలు, PDF మాత్రమే వెళ్తాయి."),
  fileBig: p("This file is over 20 MB.", "ఈ ఫైల్ 20 MB కంటే పెద్దది."),
  view: p("View", "చూడండి"),
  nothing: p("Nothing here yet.", "ఇక్కడ ఇంకా ఏమీ లేదు."),
  offNote: p("Off: you cannot see or add papers. The customer keeps everything.", "ఆఫ్: మీరు పత్రాలు చూడలేరు, చేర్చలేరు. కస్టమర్ దగ్గర అన్నీ ఉంటాయి."),
  // Customer side
  fromShops: p("From my shops", "నా షాపుల నుండి"),
  myShopVaults: p("🔐 Bharose Stores from my shops", "🔐 నా షాపుల భరోసే స్టోర్‌లు"),
  claimTitle: p("A shop opened a Bharose Store for you", "ఒక షాప్ మీ కోసం భరోసే స్టోర్ తెరిచింది"),
  claimYes: p("Yes, this is my Bharose Store", "అవును, ఇది నా భరోసే స్టోర్"),
  claimDone: p("Your Bharose Store is open.", "మీ భరోసే స్టోర్ తెరుచుకుంది."),
  joinTitle: p("Join this shop with a Bharose Store", "భరోసే స్టోర్‌తో ఈ షాప్‌లో చేరండి"),
  joinAgree: p("I agree: this shop can keep papers for me in my Bharose Store and see my name. I can stop any time.", "నేను అంగీకరిస్తున్నాను: ఈ షాప్ నా భరోసే స్టోర్‌లో నాకోసం పత్రాలు ఉంచవచ్చు, నా పేరు చూడవచ్చు. నేను ఎప్పుడైనా ఆపగలను."),
  join: p("Join", "చేరండి"),
  signIn: p("Sign in to open", "తెరవడానికి లాగిన్ అవ్వండి"),
  finish: p("Finish opening your Bharose Store", "మీ భరోసే స్టోర్ తెరవడం పూర్తి చేయండి"),
  stop: p("Stop this shop", "ఈ షాప్‌ను ఆపండి"),
  stopAsk: p("Stop this shop? It can no longer add or see papers. You keep everything.", "ఈ షాప్‌ను ఆపాలా? అది ఇక పత్రాలు చేర్చలేదు, చూడలేదు. మీ దగ్గర అన్నీ ఉంటాయి."),
  noShopVaults: p("No shop has opened a Bharose Store for you yet.", "ఇంకా ఏ షాప్ మీకు భరోసే స్టోర్ తెరవలేదు."),
  shopNotFound: p("No shop with that code. Check the link with the shop.", "ఆ కోడ్‌తో షాప్ లేదు. షాప్‌తో లింక్ సరిచూడండి."),
};
