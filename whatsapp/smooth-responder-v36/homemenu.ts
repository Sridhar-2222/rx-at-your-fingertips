// v61 — Hi is a native WhatsApp list (owner, 1 Dec 2026: "Replace the lengthy HI response with a native WhatsApp
// interactive list message ... Each option must be clickable and directly trigger its respective service without
// requiring the user to type keywords. Do not use WhatsApp Flows.").
// One short line, one list (interactive.type = list) of seven rows. A tap comes back as the row id ("hm.<what>"); it
// becomes the chat word that service already answers (KIDS, AUTO, TEMPLE, JOBS, MY PAPERS, CIRCLES, ENGLISH/TELUGU),
// so nothing new is needed inside any service. Telugu first; ENGLISH switches the list to English.
import type { Inbound, Lang, Out } from "./bot.ts";

const T = (lang: Lang, te: string, en: string) => (lang === "te" ? te : en);

/** Row id → [Telugu title, English title, short note (te), short note (en), the chat word it triggers]. */
export const HOME_ROWS: Record<string, [string, string, string, string, string]> = {
  "hm.kids": ["🧒 పిల్లల ఆటలు", "🧒 Kids", "కథలు, లెక్కలు, బొమ్మలు", "Riddles, maths, drawing", "KIDS"],
  "hm.auto": ["🛺 ఆటో", "🛺 Auto", "ఆటో బుక్ చేయండి", "Book an auto", "AUTO"],
  "hm.temple": ["🛕 గుడి వాకిలి", "🛕 Temple", "దర్శనం, పూజ, ఆశీర్వాదం", "Darshan, pooja, blessings", "TEMPLE"],
  "hm.nitya": ["🪔 నిత్య భక్తి", "🪔 Nitya Bhakti", "మీ దేవుడు, మంత్రం, రోజూ ఉదయం", "Your deity, mantra, every morning", ""],
  "hm.jobs": ["💼 ఉద్యోగాలు", "💼 Jobs", "ఉద్యోగం కావాలి / ఇవ్వాలి", "Find or post a job", "JOBS"],
  "hm.papers": ["📁 నా పేపర్లు", "📁 My Papers", "ఫోటో / PDF దాచుకోండి", "Keep photos and PDFs", "MY PAPERS"],
  "hm.circle": ["🎉 యువత సర్కిల్", "🎉 Youth Circle", "ఫోటోలు, ఛాలెంజ్, చాట్", "Photos, challenges, chat", "CIRCLES"],
  "hm.family": ["🛡️ కుటుంబ భద్రత", "🛡️ Family Safety", "ప్రయాణం, చేరుకున్నా, SOS", "Journey, arrived, SOS", ""],
  "hm.fingertip": ["📱 ఫింగర్‌టిప్ స్క్రీన్", "📱 Fingertip screen", "చాట్‌లో కానివన్నీ ఇక్కడ", "All that chat cannot do", ""],
  "hm.lang": ["🌐 భాష / Language", "🌐 Language / భాష", "English / తెలుగు", "తెలుగు / English", ""],
};

/** The Hi message: one line and the list. */
export function homeMenu(lang: Lang): Out[] {
  return [{
    text: T(lang, "భరోసే AI కు స్వాగతం 🙏\nకింద బటన్ నొక్కి ఒకటి ఎంచుకోండి.", "Welcome to Bharose AI 🙏\nTap the button below and pick one."),
    list: { button: T(lang, "మెనూ తెరవండి", "Open menu"), rows: Object.entries(HOME_ROWS).map(([id, r]) => ({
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
export function appScreen(lang: Lang, appUrl: string): Out[] {
  const base = (appUrl || "https://rx-fingertip.lovable.app").replace(/\/$/, "");
  return [{
    text: T(lang, "ఫింగర్‌టిప్ స్క్రీన్: చాట్‌లో చేయలేనివన్నీ ఇక్కడ. కింద నొక్కండి.", "Fingertip screen: everything the chat cannot do is here. Tap below."),
    cta: { button: T(lang, "ఫింగర్‌టిప్ తెరవండి", "Open Fingertip"), url: `${base}/screens` },
  }];
}

/** A row tap → the chat word it stands for (null for anything that is not one of our rows). */
export function homeTap(m: Pick<Inbound, "text" | "media">, lang: Lang): string | null {
  if (m.media) return null;
  const id = (m.text || "").trim();
  const r = HOME_ROWS[id];
  if (!r || id === "hm.fingertip" || id === "hm.nitya" || id === "hm.family") return null;
  return id === "hm.lang" ? (lang === "te" ? "ENGLISH" : "TELUGU") : r[4];
}

/** v66: the screen button that goes with a Hi-list row (null where that service has no screen yet: Jobs, My Papers). */
export function screenButton(id: string, lang: Lang, appUrl: string): Out[] | null {
  const base = (appUrl || "https://rx-fingertip.lovable.app").replace(/\/$/, "");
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
