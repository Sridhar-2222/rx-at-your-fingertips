// v61 — Hi is a native WhatsApp list (owner, 1 Dec 2026: "Replace the lengthy HI response with a native WhatsApp
// interactive list message ... Each option must be clickable and directly trigger its respective service without
// requiring the user to type keywords. Do not use WhatsApp Flows.").
// One short line, one list (interactive.type = list) of seven rows. A tap comes back as the row id ("hm.<what>"); it
// becomes the chat word that service already answers (KIDS, AUTO, TEMPLE, JOBS, MY PAPERS, CIRCLES, ENGLISH/TELUGU),
// so nothing new is needed inside any service. Telugu first; ENGLISH switches the list to English.
import type { Inbound, Lang, Out } from "./bot.ts";
import { CHEM_AI_ROW, isChemAi } from "./chemai.ts";

/** v70: screen buttons always open the published site (the old default pointed at a project address that shows an error page). */
const LIVE_APP = "https://rx-fingertip.lovable.app";
const T = (lang: Lang, te: string, en: string) => (lang === "te" ? te : en);

/** v81 (owner, 3 Dec 2026): the auto / ride service is switched off everywhere until RTA permission is in place (state level
 *  permission and deposit needed). Nothing is deleted: set this to false to bring it back. No auto row, entrance, word or role shows. */
export const AUTO_PAUSED = true;
/** Chat words, button ids and list rows that belong only to the paused auto service. */
export const AUTO_WORDS = /^(auto|🛺|ఆటో|ఆటొ|ఆటో కావాలి|driver|డ్రైవర్|later|ent\.a(\.[pd])?|ent\.book|hm\.auto|hm\.r\.(passenger|driver))$/iu;
export const autoPausedOut = (lang: Lang): Out => ({ text: T(lang,
  "🛺 ఆటో సేవ ప్రస్తుతం అందుబాటులో లేదు. మిగతా సేవల కోసం 0 పంపండి.",
  "🛺 The auto service is not available right now. Send 0 for the other services.") });

/** Row id → [Telugu title, English title, short note (te), short note (en), the chat word it triggers]. */
const LEGACY_ROWS: Record<string, [string, string, string, string, string]> = {
  "hm.kids": ["🧒 పిల్లల ఆటలు", "🧒 Kids", "కథలు, లెక్కలు, బొమ్మలు", "Riddles, maths, drawing", "KIDS"],
  "hm.temple": ["🛕 గుడి వాకిలి", "🛕 Temple", "దర్శనం, పూజ, ఆశీర్వాదం", "Darshan, pooja, blessings", "TEMPLE"],
  "hm.nitya": ["🪔 నిత్య భక్తి", "🪔 Nitya Bhakti", "మీ దేవుడు, మంత్రం, రోజూ ఉదయం", "Your deity, mantra, every morning", ""],
  "hm.jobs": ["💼 ఉద్యోగాలు", "💼 Jobs", "ఉద్యోగం కావాలి / ఇవ్వాలి", "Find or post a job", "JOBS"],
  "hm.papers": ["📁 నా పేపర్లు", "📁 My Papers", "ఫోటో / PDF దాచుకోండి", "Keep photos and PDFs", "MY PAPERS"],
  "hm.circle": ["🎉 యువత సర్కిల్", "🎉 Youth Circle", "ఫోటోలు, ఛాలెంజ్, చాట్", "Photos, challenges, chat", "CIRCLES"],
  "hm.family": ["🛡️ కుటుంబ భద్రత", "🛡️ Family Safety", "ప్రయాణం, చేరుకున్నా, SOS", "Journey, arrived, SOS", ""],
  "hm.fingertip": ["📱 ఫింగర్‌టిప్ స్క్రీన్", "📱 Fingertip screen", "చాట్‌లో కానివన్నీ ఇక్కడ", "All that chat cannot do", ""],
  "hm.lang": ["🌐 భాష / Language", "🌐 Language / భాష", "English / తెలుగు", "తెలుగు / English", ""],
};

/** v69 (owner, 2 Dec 2026: "remove this Hi and replace it with role-based activation ... take a role name, add it to the list,
 *  and lead everyone into the screen for operation. That is the thumb rule."): Hi asks WHO YOU ARE. A role tap records the
 *  role for that number (wa_roles, a person may hold many) and answers with that role's screen button. */
export const HOME_ROWS: Record<string, [string, string, string, string]> = {
  // v119 (owner, 12 Dec 2026): first row — workers see their door before every other role.
  "hm.r.worker": ["👷 నాకు పని కావాలి", "👷 I want work", "రోజు కూలీ పని: నొక్కితే చాలు", "Daily work: just tap"],
  // v120 (owner, 12 Dec 2026): people who need a worker, right under the workers' row.
  "hm.r.needworker": ["🙋 పనివారు కావాలి", "🙋 I need a worker", "ప్లంబర్, ఎలక్ట్రీషియన్, కూలీ…", "Plumber, electrician, labour…"],
  // v87 (owner, 5 Dec 2026: "the WhatsApp role selection menu does not visibly provide a Chemist option"): first row.
  "hm.r.chemist": ["💊 కెమిస్ట్ AI", "💊 Chemist AI", "మీ షాప్ డెస్క్: యజమాని, ఉద్యోగులు", "Your shop desk: owner and staff"],
  // v104 (owner, 7 Dec 2026, issue #682 one loop: "every function opens with a button named after it"): a patient's row —
  // the tap is the MY CHEMIST word (one signed-in link to /my-shops, handler.ts).
  "hm.r.mychemist": ["💊 నా కెమిస్ట్", "💊 My chemist", "వెళ్ళే ముందే అడగండి: ఉందా, ధర, ఎప్పుడు", "Ask before you go: there? price? when?"],
  "hm.r.devotee": ["🛕 Temple", "🛕 Temple", "గుడి, యాత్రలు, సనాతన ధర్మం, సర్కిల్స్", "Temple, pilgrimage, dharma, circles"],
  "hm.r.pujari": ["🪔 పూజారి", "🪔 Pujari", "గుడి సేవలు, ప్రకటనలు", "Temple services, notices"],
  // v101 (owner, 7 Dec 2026): the owner's names for the two job doors, plus the Business door.
  // v117 (owner, 12 Dec 2026): the old job-seeker row is gone; workers get only the simple tap flow (👷 row below).
  "hm.r.employer": ["🏢 ఉద్యోగాలు ఇచ్చేవారు", "🏢 Employers", "ఉద్యోగం ఇవ్వండి", "Post a job"],
  // v116 (owner, 12 Dec 2026): daily work for workers with no qualifications, all in chat by taps (pani.ts). No screen.
  "hm.r.business": ["🏪 బిజినెస్", "🏪 Business", "క్యాటలాగ్, కస్టమర్లు, ఖాతా", "Catalogue, customers, khata"],
  "hm.r.youth": ["🎉 యువత", "🎉 Youth", "సర్కిల్స్, ఫోటోలు, ఛాలెంజ్", "Circles, photos, challenges"],
};

/** Where each role goes: a page path, or a chat word whose reply carries a one-time screen link (with a fallback). */
export const ROLE_SCREENS: Record<string, { path: string; word?: string; label: [string, string]; fallback?: [string, string] }> = {
  "hm.r.devotee": { path: "/temple/space", word: "SANATANA", label: ["Temple", "Temple"] },
  "hm.r.pujari": { path: "/temple?p=1", word: "TEMPLE SCREEN", label: ["పూజారి స్క్రీన్", "Pujari screen"] },
  "hm.r.chemist": { path: "/rx-desk", label: ["Rx డెస్క్", "Rx Desk"] },
  "hm.r.employer": { path: "/jobzone", label: ["యజమాని స్క్రీన్", "Employer screen"] },
  "hm.r.mychemist": { path: "/my-shops", label: ["నా కెమిస్ట్", "My chemist"] },
  "hm.r.youth": { path: "/screens", word: "SCREEN CIRCLE", label: ["సర్కిల్స్ స్క్రీన్", "Circles screen"] },
  // v101: normally answered earlier by the entrance (one signed-in link); this is the plain page if that is not set up.
  "hm.r.business": { path: "/business-app", label: ["బిజినెస్ పేజీ", "Business page"] },
};
/** v86: typed chemist words. CHEMIST_MENU_WORD already opens the chat chemist menu (bot.ts intent "chemist"); it now also gets the Rx Desk
 *  button. CHEMIST_DESK_WORD is new and answers with the Rx Desk button alone. ("shop" stays the shop-code word, never matched here.) */
export const CHEMIST_MENU_WORD = /^(chemist|chemists|pharmacy|medical shop|మెడికల్ షాప్|కెమిస్ట్|కెమిస్టు)$/iu;
export const CHEMIST_DESK_WORD = /^(rx|rx desk|rxdesk|rx డెస్క్|రెక్స్ డెస్క్)$/iu;
export const roleOf = (id: string) => (ROLE_SCREENS[id] ? id.slice(5) : null);

/** v87 (owner, 5 Dec 2026: "a link providing the particular app name with hi, landing on the same page"): "Hi <role name>"
 *  as one message — what a wa.me link like https://wa.me/917842449808?text=Hi%20Chemist%20AI fills in, or what a person
 *  types or says — opens that role exactly like a tap on its Hi-list row. Plain "Hi" still shows the list, and a name
 *  WITHOUT the greeting keeps whatever it did before (Chemist AI words open Rx Desk on their own; see chemai.ts). */
const GREETING = /^(hi+|hai|hello|helo|hey|namaste|namaskar|namaskaram|నమస్తే|నమస్కారం|హాయ్|హలో)(?:[\s,!.:\-]|$)+/iu;
const ROLE_NAMES: Record<string, string[]> = {
  "hm.r.devotee": ["temple", "temple circles", "temple ai", "temple circle", "sanatana ai", "sanatana", "sanathana", "సనాతన ai", "సనాతన ఏఐ", "సనాతన"],
  "hm.r.pujari": ["pujari", "poojari", "priest", "పూజారి"],
  "hm.r.employer": ["employer", "employers", "యజమాని", "ఉద్యోగం ఇవ్వాలి", "ఉద్యోగాలు ఇచ్చేవారు"],
  "hm.r.business": ["business", "బిజినెస్", "my business", "నా బిజినెస్"],
  "hm.r.mychemist": ["my chemist", "mychemist", "నా కెమిస్ట్", "నా మెడికల్ షాప్"],
  "hm.r.youth": ["youth", "circles", "youth circle", "యువత", "సర్కిల్స్"],
  "hm.r.needworker": ["need worker", "need a worker", "i need a worker", "పనివారు కావాలి", "పని అవసరం", "मजदूर चाहिए"],
  "hm.r.worker": ["i want work", "want work", "daily work", "worker", "నాకు పని కావాలి", "పని కావాలి", "కూలీ పని", "పనివారు",
    "ఉద్యోగాలు / పని కొరకు", "ఉద్యోగాలు/పని కొరకు", "मुझे काम चाहिए", "काम चाहिए", "work"],
  // v126 (owner, 12 Dec 2026: page and bot menu the same): job seekers have their own row.
  "hm.r.job": ["job seeker", "jobseeker", "job", "jobs", "i want a job", "ఉద్యోగార్థి", "ఉద్యోగం కావాలి"],
  "hm.r.bizopp": ["business opportunities", "business opportunity", "వ్యాపార అవకాశాలు", "వ్యాపార అవకాశం"],
};
/** "Hi <name>" → the Hi-list row id it stands for, else null. Emoji and end marks are ignored. */
export function roleFromWords(text: string | undefined | null): string | null {
  const t = (text ?? "").trim();
  if (t.length > 60 || !GREETING.test(t)) return null;
  const rest = t.replace(GREETING, "").replace(/\p{Extended_Pictographic}|\uFE0F/gu, "").replace(/[.!?।,]+$/u, "").replace(/\s+/g, " ").trim().toLowerCase();
  if (!rest) return null;
  if (isChemAi(rest)) return CHEM_AI_ROW in HOME_ROWS ? CHEM_AI_ROW : null;
  for (const [id, names] of Object.entries(ROLE_NAMES)) if ((id in HOME_ROWS || id in WORK_ROWS) && names.includes(rest)) return id;
  return null;
}
/** v89 (owner, 5 Dec 2026: "create all"): each role's own picture on top of its screen button (public files in /posters; no personal data). */
export const ROLE_POSTER: Record<string, string> = {
  "hm.r.devotee": "sanatana", "hm.r.pujari": "sanatana", "hm.r.chemist": "chemist",
  "hm.r.employer": "jobs", "hm.r.youth": "youth", "hm.r.business": "work-fest",
};
export const posterUrl = (id: string): string | undefined => (ROLE_POSTER[id] ? `${LIVE_APP}/posters/${ROLE_POSTER[id]}.jpg` : undefined);
/** v116: rows answered inside the chat (no page, no screen button). */
export const CHAT_ROWS = new Set(["hm.r.worker", "hm.r.needworker"]);
/** The role's screen button (null for an unknown id, or a driver-only role that has no page path). */
export function roleScreen(id: string, lang: Lang, _appUrl?: string): Out[] | null {
  const r = ROLE_SCREENS[id];
  if (!r || !r.path) return null;
  const base = LIVE_APP;
  return [{ text: T(lang, `${r.label[0]} తెరవండి. అన్ని పనులు ఇక్కడే.`, `Open the ${r.label[1]}. All the work happens there.`), cta: { button: T(lang, r.label[0], r.label[1]).slice(0, 20), url: base + r.path, ...(posterUrl(id) ? { image: posterUrl(id) } : {}) } }];
}

/** v125 (owner, 12 Dec 2026: "only menu that is related to employee, professional, non-skilled work, business and emergency";
 *  "take decision independently"): the Hi list shows only work, business and emergency. "full" brings the old list back
 *  (every row above is kept). Typed words for the other services (TEMPLE, CHEMIST, …) still work; they are only off the list. */
export const MENU_MODE: "work" | "full" = "work";
export const WORK_ROWS: Record<string, [string, string, string, string]> = {
  "hm.r.worker": ["👷 నాకు పని కావాలి", "👷 I want work", "కూలీ, రోజు పని: నొక్కితే చాలు", "Daily / labour work: just tap"],
  "hm.r.job": ["🎓 ఉద్యోగం కావాలి", "🎓 I want a job", "చదువుతో / ప్రొఫెషనల్ ఉద్యోగం", "Qualified or professional job"],
  // v132 (owner, 13 Dec 2026): hospital, clinic and pharmacy jobs live in the Bharose Health Jobs app (healthjobs.ts answers the tap).
  "hm.r.health": ["🏥 ఆసుపత్రి ఉద్యోగాలు", "🏥 Hospital jobs", "భరోసే హెల్త్ జాబ్స్: నర్స్, ఫార్మసిస్ట్, ల్యాబ్…", "Bharose Health Jobs: nurse, pharmacist, lab…"],
  "hm.r.needworker": HOME_ROWS["hm.r.needworker"],
  "hm.r.employer": ["🏢 ఉద్యోగం ఇస్తాను", "🏢 I give jobs", "ఉద్యోగం పోస్ట్ చేయండి", "Post a job"],
  "hm.r.business": HOME_ROWS["hm.r.business"],
  // v126 (owner, 12 Dec 2026: "make sure business opportunities. Mention it"): shown now, honestly marked coming soon.
  "hm.r.bizopp": ["💡 వ్యాపార అవకాశాలు", "💡 Biz opportunities", "కొనేవారు, అమ్మేవారు, భాగస్వాములు", "Buyers, sellers, partners"],
  "hm.sos": ["🚨 అత్యవసరం", "🚨 Emergency", "108 అంబులెన్స్, పోలీస్, ఫైర్", "108 ambulance, police, fire"],
};
/** v126: business opportunities is not built yet: say so plainly and point to what works today. */
export const bizOppOut = (lang: Lang): Out => ({ text: T(lang,
  "💡 వ్యాపార అవకాశాలు త్వరలో వస్తున్నాయి: కొనేవారు, అమ్మేవారు, భాగస్వాములు ఒకరినొకరు కలుసుకునే చోటు.\n\nఇప్పటికి మీ షాప్ / బిజినెస్ కోసం 'Hi business' పంపండి. మెనూ కోసం Hi పంపండి.",
  "💡 Business opportunities is coming soon: a place where buyers, sellers and partners meet.\n\nFor now, send 'Hi business' for your shop or business. Send Hi for the menu.") });

/** v125: emergency numbers only (national numbers; nothing stored, nothing asked). */
export const sosOut = (lang: Lang): Out => ({ text: T(lang,
  "🚨 అత్యవసరం — వెంటనే call చేయండి:\n\n🚑 అంబులెన్స్: 108\n🤰 తల్లి-బిడ్డ అంబులెన్స్: 102\n👮 పోలీస్: 100\n🔥 ఫైర్: 101\n📞 అన్నింటికీ ఒకటే: 112\n👩 మహిళల సహాయం: 181\n\nనంబర్ మీద నొక్కితే call అవుతుంది.",
  "🚨 Emergency — call now:\n\n🚑 Ambulance: 108\n🤰 Mother & child ambulance: 102\n👮 Police: 100\n🔥 Fire: 101\n📞 All emergencies: 112\n👩 Women helpline: 181\n\nTap a number to call.") });

/** The Hi message: one native list. */
export function homeMenu(lang: Lang): Out[] {
  const rows = MENU_MODE === "work" ? WORK_ROWS : HOME_ROWS;
  return [{
    text: T(lang, "నమస్తే 🙏\nమీకు ఏది కావాలి? ఒకటి ఎంచుకోండి.", "Hello 🙏\nWhat do you need? Pick one."),
    list: { button: T(lang, "ఎంచుకోండి", "Choose"), rows: Object.entries(rows).map(([id, r]) => ({
      id, title: T(lang, r[0], r[1]).slice(0, 24), description: T(lang, r[2], r[3]).slice(0, 72) })) },
  }];
}

/** v64 (owner, 1 Dec 2026): Nitya Bhakti is a private page — photos and audio never leave the person's phone — opened
 *  from one button, link not shown. Used by the Hi list row and by the Temple menu. */
export const NITYA_URL = "https://rx-fingertip.lovable.app/temple?tab=nitya";
export function nityaScreen(lang: Lang): Out[] {
  return [{
    text: T(lang, "🪔 నిత్య భక్తి: మీ దేవుని ఫోటో, మంత్రం మీ ఫోన్‌లోనే ఉంటాయి. కింద నొక్కండి.", "🪔 Nitya Bhakti: your deity photos and mantra stay on your phone. Tap below."),
    cta: { button: T(lang, "నిత్య భక్తి", "Nitya Bhakti"), url: NITYA_URL },
  }];
}

/** v65 (contract #507): Family Safety is a private page (consented family, tap-to-share location, SOS handoff). */
export const FAMILY_URL = "https://rx-fingertip.lovable.app/family";
export function familyScreen(lang: Lang): Out[] {
  return [{
    text: T(lang, "కుటుంబ భద్రత: ప్రయాణం, చేరుకున్నా, SOS. మీ సమాచారం మీ ఫోన్‌లోనే. కింద నొక్కండి.", "Family Safety: journey, arrived, SOS. Your data stays on your phone. Tap below."),
    cta: { button: T(lang, "కుటుంబ భద్రత", "Family Safety"), url: FAMILY_URL },
  }];
}

/** v63 (owner, 1 Dec 2026: "whatever can be done on the WhatsApp screen stays there; whatever cannot gets one Fingertip
 *  screen, and a click leads into the app"): one button, the link is not shown. */
export function appScreen(lang: Lang, _appUrl?: string): Out[] {
  const base = LIVE_APP;
  return [{
    text: T(lang, "ఫింగర్‌టిప్ స్క్రీన్: చాట్‌లో చేయలేనివన్నీ ఇక్కడ. కింద నొక్కండి.", "Fingertip screen: everything the chat cannot do is here. Tap below."),
    cta: { button: T(lang, "ఫింగర్‌టిప్ తెరవండి", "Open Fingertip"), url: `${base}/screens` },
  }];
}

/** A row tap → the chat word it stands for (null for anything that is not one of our rows). */
export function homeTap(m: Pick<Inbound, "text" | "media">, lang: Lang): string | null {
  if (m.media) return null;
  const id = (m.text || "").trim();
  const r = LEGACY_ROWS[id];
  if (!r || id === "hm.fingertip" || id === "hm.nitya" || id === "hm.family") return null;
  return id === "hm.lang" ? (lang === "te" ? "ENGLISH" : "TELUGU") : r[4];
}

/** v66: the screen button that goes with a Hi-list row (null where that service has no screen yet: Jobs, My Papers). */
export function screenButton(id: string, lang: Lang, _appUrl?: string): Out[] | null {
  const base = LIVE_APP;
  const map: Record<string, [string, string, string, string, string]> = {
    "hm.kids": ["/kids", "పిల్లల స్క్రీన్", "Kids screen", "పిల్లల స్క్రీన్ తెరవండి.", "Open the Kids screen."],
    "hm.auto": ["/passenger", "ప్రయాణికుడి స్క్రీన్", "Passenger screen", "ప్రయాణికుడి స్క్రీన్ తెరవండి.", "Open the Passenger screen."],
    "hm.jobs": ["/jobzone", "ఉద్యోగాల స్క్రీన్", "Jobs screen", "ఉద్యోగాల స్క్రీన్ తెరవండి.", "Open the Jobs screen."],
    "hm.temple": ["/temple", "గుడి స్క్రీన్", "Temple screen", "గుడి స్క్రీన్ తెరవండి.", "Open the Temple screen."],
  };
  const r = map[id];
  if (!r) return null;
  return [{ text: T(lang, r[3], r[4]), cta: { button: T(lang, r[1], r[2]).slice(0, 20), url: base + r[0] } }];
}
