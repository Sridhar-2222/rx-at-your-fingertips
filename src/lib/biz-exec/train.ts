// 🟩 BX AI Training Centre (owner "build it", 7 Dec 2026): pure rules for the owner's training screens.
// The owner answers the industry questions (industries.ts); each answer is saved under the question id, public answers
// to bz_kb (what the AI may say), private ones (escalation contact) to bz_private (never shown to customers).
import { type Industry, type Lang3, type Question, industryOfKind, questionsFor } from "./industries";
import { gaps, progress } from "./knowledge";

export type OwnerFact = { key: string; topic: string; body: string };
export type OwnerBiz = {
  word: string;
  name: string;
  kind: string;
  live: boolean;
  cap: number;
  /** Switched off by the platform owner: the business owner cannot switch live calls back on. */
  held?: boolean;
  facts: OwnerFact[];
  private: { key: string; body: string }[];
};

export const answeredKeys = (b: OwnerBiz): string[] => [...b.facts.map((f) => f.key), ...b.private.map((p) => p.key)];

export function trainState(b: OwnerBiz, lang: Lang3) {
  const industry: Industry = industryOfKind(b.kind);
  const done = answeredKeys(b);
  const open = gaps(industry, done);
  return {
    industry,
    progress: progress(industry, done),
    next: open[0] ? { q: open[0].question, text: open[0].question.ask[lang] } : null,
    openCount: open.length,
  };
}

/** The saved answer for a question, if any. */
export function answerOf(b: OwnerBiz, q: Question): string | null {
  if (q.topic === null) return b.private.find((p) => p.key === q.id)?.body ?? null;
  return b.facts.find((f) => f.key === q.id)?.body ?? null;
}

/** Every question of the business's industry with its saved answer (for the "all answers" list). */
export const allAnswers = (b: OwnerBiz) =>
  questionsFor(industryOfKind(b.kind)).map((q) => ({ q, answer: answerOf(b, q) }));

/** Cleans a spoken or typed answer before it is shown for checking: spaces tidied, at most 600 characters. */
export function cleanAnswer(raw: string): string {
  return raw.replace(/\s+/g, " ").trim().slice(0, 600);
}

/** A business word for the setup page: lowercase letters and digits only, 3–20 long. */
export function wordFrom(raw: string): string {
  return raw.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "").slice(0, 20);
}

/** What the database's bz_owner_go_live checks (20261207150000): these public answers plus the private escalation contact.
 *  The screen asks for every required question of the industry (stricter), so a "ready" business always passes. */
export const GO_LIVE_PUBLIC = ["profile", "address", "hours", "contact", "services", "prices"] as const;
export const GO_LIVE_PRIVATE = "escalation";

/** Most businesses one account may register itself (bz_register). */
export const SELF_LIMIT = 2;

/** What the owner's card shows about live calls. */
export function liveStatus(b: OwnerBiz, ready: boolean): "on" | "held" | "can_go_live" | "train_first" {
  if (b.held) return "held";
  if (b.live) return "on";
  return ready ? "can_go_live" : "train_first";
}

/** Setup page link word: follows the name until the person types in the word box themselves. */
export const autoWord = (name: string, word: string, touched: boolean) => (touched ? word : wordFrom(name));

export const SITE = "https://rx-fingertip.lovable.app";
export const talkLink = (word: string) => `${SITE}/talk/${word}`;

export const KINDS = [
  { id: "hospital", te: "హాస్పిటల్", en: "Hospital" },
  { id: "clinic", te: "క్లినిక్", en: "Clinic" },
  { id: "diagnostic", te: "డయాగ్నస్టిక్ సెంటర్", en: "Diagnostic centre" },
  { id: "pharmacy", te: "ఫార్మసీ", en: "Pharmacy" },
  { id: "hotel", te: "హోటల్ / ఫంక్షన్ హాల్", en: "Hotel / function hall" },
  { id: "education", te: "స్కూల్ / కాలేజ్ / కోచింగ్", en: "School / college / coaching" },
  { id: "realestate", te: "రియల్ ఎస్టేట్", en: "Real estate" },
  { id: "automobile", te: "ఆటోమొబైల్ షోరూమ్", en: "Automobile showroom" },
  { id: "shop", te: "షాప్ / హోల్‌సేల్", en: "Shop / wholesale" },
  { id: "general", te: "ఇతర సేవలు", en: "Other services" },
] as const;

export const trainUi = {
  title: { te: "AI శిక్షణ కేంద్రం", en: "AI Training Centre" },
  mine: { te: "నా వ్యాపారాలు", en: "My businesses" },
  none: { te: "మీ ఖాతాకు ఇంకా వ్యాపారం లేదు. క్రింద మీ వ్యాపారాన్ని నమోదు చేయండి.", en: "No business on your account yet. Register yours below." },
  notFound: { te: "ఈ వ్యాపారం మీ ఖాతాలో లేదు.", en: "This business is not on your account." },
  register: { te: "➕ నా వ్యాపారం నమోదు", en: "➕ Register my business" },
  registerHint: {
    te: "పేరు, రకం చెప్పండి. తర్వాత AI మిమ్మల్ని ప్రశ్నలు అడుగుతుంది. ముఖ్యమైన జవాబులు ఇచ్చాక మీరే లైవ్ కాల్ ఆన్ చేయవచ్చు (రోజుకు 10 కాల్స్).",
    en: "Give the name and type. The AI then asks you questions. Once the required answers are in, you switch live calls on yourself (10 calls a day).",
  },
  bizName: { te: "వ్యాపారం పేరు", en: "Business name" },
  bizKind: { te: "వ్యాపారం రకం", en: "Type of business" },
  create: { te: "నమోదు చేయండి", en: "Register" },
  limitNote: { te: "ఒక ఖాతాకు 2 వ్యాపారాలు మాత్రమే.", en: "Up to 2 businesses per account." },
  goLive: { te: "📞 లైవ్ కాల్ ఆన్ చేయండి", en: "📞 Switch live calls on" },
  goLiveDone: { te: "లైవ్ కాల్ ఆన్ అయింది. లింక్/QR కస్టమర్లకు పంపండి.", en: "Live calls are on. Send the link or QR to your customers." },
  trainFirst: { te: "ముఖ్యమైన జవాబులు ఇచ్చాక లైవ్ కాల్ ఆన్ చేయవచ్చు.", en: "Live calls can be switched on once the required answers are in." },
  held: { te: "⏸️ Fingertip టీమ్ ఆపింది. వారిని సంప్రదించండి.", en: "⏸️ Paused by the Fingertip team. Please contact them." },
  rename: { te: "✏️ పేరు మార్చండి", en: "✏️ Change name" },
  saveName: { te: "పేరు సేవ్", en: "Save name" },
  cancel: { te: "వద్దు", en: "Cancel" },
  linkLabel: { te: "కస్టమర్ల లింక్", en: "Customer link" },
  train: { te: "🎓 AI కి నేర్పండి", en: "🎓 Train the AI" },
  live: { te: "📞 లైవ్ కాల్ ఆన్", en: "📞 Live call on" },
  notLive: { te: "లైవ్ కాల్ ఆఫ్", en: "Live call off" },
  liveOff: { te: "లైవ్ కాల్ ఆపండి", en: "Stop live calls" },
  copy: { te: "🔗 లింక్ కాపీ", en: "🔗 Copy link" },
  copied: { te: "కాపీ అయింది", en: "Copied" },
  open: { te: "పేజీ తెరవండి", en: "Open page" },
  ready: { te: "అన్నీ ముఖ్యమైన వివరాలు ఉన్నాయి", en: "All required details are in" },
  needed: { te: "ఇంకా కావాల్సినవి", en: "Still needed" },
  speak: { te: "🎤 చెప్పండి", en: "🎤 Speak" },
  stop: { te: "■ ఆపండి", en: "■ Stop" },
  typeHere: { te: "ఇక్కడ రాయండి లేదా చెప్పండి", en: "Type here or speak" },
  check: { te: "ఇది సరైనదేనా?", en: "Is this right?" },
  save: { te: "✅ సరే, సేవ్", en: "✅ OK, save" },
  skip: { te: "తర్వాత", en: "Later" },
  saved: { te: "సేవ్ అయింది", en: "Saved" },
  failed: { te: "సేవ్ కాలేదు. మళ్లీ ప్రయత్నించండి.", en: "Could not save. Please try again." },
  allDone: { te: "అన్ని ప్రశ్నలకు జవాబులు ఉన్నాయి. మార్చాలంటే క్రింద ఎంచుకోండి.", en: "Every question has an answer. Pick one below to change it." },
  answers: { te: "అన్ని జవాబులు", en: "All answers" },
  change: { te: "మార్చండి", en: "Change" },
  remove: { te: "తీసేయండి", en: "Remove" },
  privateNote: { te: "🔒 కస్టమర్లకు కనిపించదు", en: "🔒 Never shown to customers" },
  required: { te: "ముఖ్యం", en: "Required" },
  empty: { te: "— ఇంకా లేదు —", en: "— not yet —" },
  admin: { te: "వ్యాపారాల సెటప్", en: "Business setup" },
} as const;
