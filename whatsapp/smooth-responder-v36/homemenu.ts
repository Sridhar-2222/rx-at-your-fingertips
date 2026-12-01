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
  "hm.jobs": ["💼 ఉద్యోగాలు", "💼 Jobs", "ఉద్యోగం కావాలి / ఇవ్వాలి", "Find or post a job", "JOBS"],
  "hm.papers": ["📁 నా పేపర్లు", "📁 My Papers", "ఫోటో / PDF దాచుకోండి", "Keep photos and PDFs", "MY PAPERS"],
  "hm.circle": ["🎉 యువత సర్కిల్", "🎉 Youth Circle", "ఫోటోలు, ఛాలెంజ్, చాట్", "Photos, challenges, chat", "CIRCLES"],
  "hm.screen": ["🖥️ స్క్రీన్", "🖥️ Screen", "మీ పాత్ర స్క్రీన్ తెరవండి", "Open your role's screen", ""],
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

/** Screen role rows: id → [Telugu, English, the chat word that sends that role's one-button screen]. */
export const SCREEN_ROWS: Record<string, [string, string, string, string, string]> = {
  "hm.s.driver": ["🛺 డ్రైవర్ స్క్రీన్", "🛺 Driver screen", "ఆటో డ్రైవర్లకు", "For auto drivers", "స్క్రీన్"],
  "hm.s.circle": ["🎉 సర్కిల్స్ స్క్రీన్", "🎉 Circles screen", "యువత సర్కిల్ సభ్యులకు", "For Youth Circle members", "SCREEN CIRCLE"],
  "hm.s.temple": ["🛕 గుడి స్క్రీన్", "🛕 Temple screen", "గుడి వాకిలి", "Temple Doorway", "TEMPLE SCREEN"],
};
/** "Screen" row → which role? (a second list; each row sends a one-button screen, no link shown). */
export function screenMenu(lang: Lang): Out[] {
  return [{
    text: T(lang, "ఏ స్క్రీన్ కావాలి? మీ పాత్ర ఎంచుకోండి.", "Which screen? Pick your role."),
    list: { button: T(lang, "పాత్ర ఎంచుకోండి", "Pick role"), rows: Object.entries(SCREEN_ROWS).map(([id, r]) => ({
      id, title: T(lang, r[0], r[1]).slice(0, 24), description: T(lang, r[2], r[3]).slice(0, 72) })) },
  }];
}

/** A row tap → the chat word it stands for (null for anything that is not one of our rows). */
export function homeTap(m: Pick<Inbound, "text" | "media">, lang: Lang): string | null {
  if (m.media) return null;
  const id = (m.text || "").trim();
  const sr = SCREEN_ROWS[id];
  if (sr) return sr[4];
  const r = HOME_ROWS[id];
  if (!r || id === "hm.screen") return null;
  return id === "hm.lang" ? (lang === "te" ? "ENGLISH" : "TELUGU") : r[4];
}
