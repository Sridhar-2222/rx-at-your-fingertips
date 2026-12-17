import { supabase } from "@/integrations/supabase/client";

// Chemist activation code (owner, 8 Dec 2026: "revoke any right for any chemist with a customer. We will tell him it
// is just a login source, and we can give him a provision to display his name"; "chemist will generate the PIN
// through me"; header "equal sized mega pharmacy @bharosa.com").
// The platform owner issues one code per chemist shop (MEGA-4821). A customer may enter it once; the shop's NAME
// then shows in the customer's header. The code is not a secret and never a sign-in PIN: every customer keeps their
// own PIN. The chemist gets no list of customers and no right over them (database: …_chemist_codes.sql, cc_*).

type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

/** The platform's tag after the shop name. ONE place to change it (ownership of the address and the spelling
 *  Bharosa / Bharose are not confirmed yet). It is plain text, never a link or an email address. */
export const PLATFORM_TAG = "@bharosa.com";
export const MAX_CHEMISTS = 5;
export const PENDING_KEY = "rxf-chemist-code";
const SITE = "https://rx-fingertip.lovable.app";

export type MyChemist = { business_id: string; business_name: string; showing: boolean; last_used_at: string };
export type OwnerRow = { business_id: string; business_name: string; code: string | null; status: string | null; issued_at: string | null; customers: number };

/** "mega 4821", "MEGA4821", "mega-4821" → "MEGA-4821"; anything else → "". Same rule as cc_norm in the database. */
export function normCode(raw: string): string {
  const c = (raw ?? "").replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  return /^[A-Z]{3,10}[0-9]{4}$/.test(c) ? `${c.slice(0, -4)}-${c.slice(-4)}` : "";
}
/** The word the owner types for a shop: letters only, 3 to 10. */
export function normWord(raw: string): string {
  const w = (raw ?? "").replace(/[^A-Za-z]/g, "").toUpperCase();
  return w.length >= 3 && w.length <= 10 ? w : "";
}
/** A word suggestion from the shop name: its first word with 3+ letters. */
export function wordFrom(name: string): string {
  for (const part of (name ?? "").split(/[^A-Za-z]+/)) { const w = normWord(part.slice(0, 10)); if (w) return w; }
  return "";
}

/** The chemist whose name the header carries: the one used last whose code is still active. */
export function headerChemist(rows: MyChemist[] | null | undefined): MyChemist | null {
  return (rows ?? []).find((r) => r.showing) ?? null;
}
/** Header words, two equal lines: shop name, then the platform tag. */
export function headerLines(shop: string): [string, string] {
  return [shop.trim().replace(/\s+/g, " ").slice(0, 40), PLATFORM_TAG];
}

export const codeLink = (code: string) => `${SITE}/c/${code}`;
/** What the chemist sends to a customer from his own phone. Names no medicine (rule 00), no promise of service. */
export function shareWords(shop: string, code: string, lang: "en" | "te"): string {
  return lang === "te"
    ? `${shop} ఇప్పుడు Fingertip లో ఉంది. మా కోడ్ ${code}. ఒకసారి నమోదు చేస్తే మీ పేజీలో మా షాపు పేరు కనిపిస్తుంది. మీ PIN మీ సొంతం.\n${codeLink(code)}`
    : `${shop} is on Fingertip. Our code is ${code}. Enter it once and our shop's name shows on your page. Your PIN stays your own.\n${codeLink(code)}`;
}

export function savePending(code: string) { try { localStorage.setItem(PENDING_KEY, code); } catch { /* private window */ } }
export function readPending(): string { try { return normCode(localStorage.getItem(PENDING_KEY) ?? ""); } catch { return ""; } }
export function clearPending() { try { localStorage.removeItem(PENDING_KEY); } catch { /* nothing kept */ } }

export const ccUi = {
  title: p("My chemist", "నా కెమిస్ట్"),
  what: p("Got a code from your chemist? Enter it once. The shop's name then shows at the top of your page.", "మీ కెమిస్ట్ కోడ్ ఇచ్చారా? ఒకసారి నమోదు చేయండి. అప్పుడు ఆ షాపు పేరు మీ పేజీ పైన కనిపిస్తుంది."),
  optional: p("This is optional. The shop cannot see you, your records or your PIN.", "ఇది ఐచ్ఛికం. షాపు మిమ్మల్ని, మీ రికార్డులను, మీ PIN ను చూడలేదు."),
  codeLabel: p("Chemist's code", "కెమిస్ట్ కోడ్"),
  check: p("Check", "సరిచూడండి"),
  thisIs: p("This code is from", "ఈ కోడ్ ఇచ్చినది"),
  add: p("Yes, show this shop", "అవును, ఈ షాపును చూపించు"),
  added: p("Done. The shop's name now shows at the top.", "అయింది. షాపు పేరు ఇప్పుడు పైన కనిపిస్తుంది."),
  mine: p("My chemists", "నా కెమిస్టులు"),
  none: p("No chemist added yet.", "ఇంకా కెమిస్ట్‌ను చేర్చలేదు."),
  showingNow: p("Showing now", "ఇప్పుడు కనిపిస్తోంది"),
  show: p("Show this one", "దీన్ని చూపించు"),
  remove: p("Remove", "తీసివేయి"),
  stopped: p("This shop's code was stopped; its name is not shown.", "ఈ షాపు కోడ్ ఆపివేయబడింది; దాని పేరు కనిపించదు."),
  pin: p("Your PIN is your own. Never tell it to a shop.", "మీ PIN మీ సొంతం. షాపుకు ఎప్పుడూ చెప్పకండి."),
  shopTitle: p("My shop's code", "నా షాపు కోడ్"),
  shopWhat: p("Give this code to your customers. It only shows your shop's name on their page. You do not get a list of who used it.", "ఈ కోడ్ మీ కస్టమర్లకు ఇవ్వండి. ఇది వారి పేజీలో మీ షాపు పేరును మాత్రమే చూపిస్తుంది. ఎవరు వాడారో జాబితా మీకు రాదు."),
  shopNone: p("No code yet. Fingertip gives each chemist a code; please ask us.", "ఇంకా కోడ్ లేదు. ప్రతి కెమిస్ట్‌కు Fingertip కోడ్ ఇస్తుంది; దయచేసి మమ్మల్ని అడగండి."),
  shopStopped: p("Your code is stopped. Please ask Fingertip for a new one.", "మీ కోడ్ ఆపివేయబడింది. కొత్తది కోసం Fingertip ను అడగండి."),
  send: p("Send to a customer", "కస్టమర్‌కు పంపండి"),
  copied: p("Copied. Paste it in a message.", "కాపీ అయింది. మెసేజ్‌లో పేస్ట్ చేయండి."),
  ownerTitle: p("Codes for chemists (owner)", "కెమిస్టుల కోడ్‌లు (ఓనర్)"),
  word: p("Word (3–10 letters)", "పదం (3–10 అక్షరాలు)"),
  issue: p("Give code", "కోడ్ ఇవ్వు"),
  reissue: p("New code", "కొత్త కోడ్"),
  cancel: p("Stop code", "కోడ్ ఆపు"),
  noCode: p("No code", "కోడ్ లేదు"),
  cancelled: p("Stopped", "ఆపబడింది"),
  used: p("customers used it", "కస్టమర్లు వాడారు"),
  reissueAsk: p("The old code will stop working for new customers. Continue?", "పాత కోడ్ కొత్త కస్టమర్లకు పనిచేయదు. కొనసాగించాలా?"),
  badCode: p("That code is not right. Check with your chemist.", "ఆ కోడ్ సరైనది కాదు. మీ కెమిస్ట్‌ను అడగండి."),
  badShape: p("A code looks like MEGA-4821.", "కోడ్ MEGA-4821 లా ఉంటుంది."),
  badWord: p("Type a word of 3 to 10 English letters.", "3 నుండి 10 ఇంగ్లీష్ అక్షరాల పదం టైప్ చేయండి."),
  tooMany: p("You can keep 5 chemists. Remove one first.", "మీరు 5 కెమిస్టులను ఉంచుకోవచ్చు. ముందు ఒకరిని తీసివేయండి."),
  notReady: p("Chemist codes are not switched on yet.", "కెమిస్ట్ కోడ్‌లు ఇంకా ప్రారంభం కాలేదు."),
  failed: p("That did not work. Please try again.", "అది జరగలేదు. మళ్లీ ప్రయత్నించండి."),
  opening: p("Opening…", "తెరుస్తోంది…"),
} as const;

export function ccProblem(message: string | undefined): T {
  const m = message ?? "";
  if (/cc_[a-z_]+.*(does not exist|not find|schema cache)|PGRST202/i.test(m)) return ccUi.notReady;
  if (m.includes("bad_code")) return ccUi.badCode;
  if (m.includes("bad_word")) return ccUi.badWord;
  if (m.includes("too_many")) return ccUi.tooMany;
  return ccUi.failed;
}

type Rpc = (fn: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message: string; code?: string } | null }>;
const rpc = ((fn: string, args?: Record<string, unknown>) => (supabase.rpc as unknown as Rpc)(fn, args)) as Rpc;
async function call<R>(fn: string, args?: Record<string, unknown>): Promise<R> {
  const { data, error } = await rpc(fn, args);
  if (error) throw new Error(`${fn} ${error.code ?? ""} ${error.message}`);
  return data as R;
}

export const chemistCodes = {
  mine: () => call<MyChemist[]>("cc_mine").then((r) => r ?? []),
  preview: (code: string) => call<{ business_id: string; business_name: string }[]>("cc_preview", { p_code: code }).then((r) => r?.[0] ?? null),
  activate: (code: string) => call<string>("cc_activate", { p_code: code }),
  use: (business: string) => call<string>("cc_use", { p_business: business }),
  remove: (business: string) => call<string>("cc_remove", { p_business: business }),
  myCode: (business: string) => call<{ code: string; status: string }[]>("cc_my_code", { p_business: business }).then((r) => r?.[0] ?? null),
  list: () => call<OwnerRow[]>("cc_list").then((r) => r ?? []),
  issue: (business: string, word: string) => call<string>("cc_issue", { p_business: business, p_word: word }),
  cancel: (business: string) => call<string>("cc_cancel", { p_business: business }),
};
