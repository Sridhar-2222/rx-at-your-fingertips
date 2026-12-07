// Mock interview IN THE APP (owner, 7 Dec 2026: "first click on WhatsApp and next activity only on app screen").
// Questions and scoring are copied byte for byte from the bot (whatsapp/smooth-responder-v36/mock.ts; a bun test
// keeps them equal). Plain rules, no AI: answers stay on this phone and are never sent anywhere.
export const SECTORS = [
  { emoji: "🏥", te: "ఆసుపత్రి ఉద్యోగాలు", en: "Hospital & health" },
  { emoji: "🎓", te: "చదువుతో ఉద్యోగాలు", en: "Qualified / office jobs" },
  { emoji: "🔧", te: "నైపుణ్య పనులు", en: "Skilled trades" },
  { emoji: "🚗", te: "డ్రైవింగ్ & డెలివరీ", en: "Driving & delivery" },
  { emoji: "💪", te: "కూలి / ఇంటి పని", en: "Daily work & home help" },
  { emoji: "🪔", te: "వృత్తి పని", en: "Traditional crafts" },
  { emoji: "🎨", te: "కళలు", en: "Arts & creative" },
  { emoji: "⚽", te: "క్రీడలు & ఫిట్‌నెస్", en: "Sports & fitness" },
];
export const OTHER_SECTOR = -1;

export type Q = { te: string; en: string };
const GENERAL: Q[] = [
  { te: "మీ గురించి చెప్పండి: పేరు, చదువు, అనుభవం.", en: "Tell me about yourself: name, education, experience." },
  { te: "ఈ రంగంలో మీకు ఎంత అనుభవం ఉంది? ఒక పని ఉదాహరణ చెప్పండి.", en: "How much experience do you have in this line? Give one work example." },
  { te: "మీ బలం ఏమిటి? ఒక సందర్భం చెప్పండి.", en: "What is your strength? Give one situation." },
  { te: "పని మధ్యలో సమస్య వస్తే ఏం చేస్తారు? ఒక ఉదాహరణ చెప్పండి.", en: "What do you do when a problem comes up at work? Give an example." },
  { te: "మేము మిమ్మల్ని ఎందుకు తీసుకోవాలి? మీరు ఎప్పుడు చేరగలరు?", en: "Why should we hire you? When can you join?" },
];
/** One sector's own first questions (index = GROUPS index); the rest of the five come from GENERAL. */
const SECTOR: Q[][] = [
  [{ te: "రోగితో కోపంగా మాట్లాడే బంధువును ఎలా సంభాళిస్తారు?", en: "How do you handle a relative who is angry with a patient?" },
   { te: "డ్యూటీలో శుభ్రత, భద్రత కోసం మీరు ఏం చేస్తారు?", en: "What do you do for hygiene and safety on duty?" }],
  [{ te: "మీకు వచ్చిన కంప్యూటర్ లేదా ఆఫీస్ పనులు ఏమిటి? (Tally, Excel, టైపింగ్)", en: "Which computer or office work do you know? (Tally, Excel, typing)" },
   { te: "ఒకే రోజు చాలా పనులు వస్తే ఏది ముందు చేస్తారు?", en: "If many tasks come in one day, which do you do first?" }],
  [{ te: "మీ పనిలో భద్రత కోసం ఏ జాగ్రత్తలు తీసుకుంటారు?", en: "What safety care do you take in your work?" },
   { te: "ఒక పనికి ఎంత సమయం, ఎంత ఖర్చు అవుతుందో ఎలా చెప్తారు?", en: "How do you tell the time and cost of a job?" }],
  [{ te: "వాహనం నడిపేటప్పుడు రూల్స్, భద్రతకు ఏం చేస్తారు? లైసెన్స్ ఉందా?", en: "What rules and safety do you follow while driving? Do you have a licence?" },
   { te: "ఆలస్యం అయితే కస్టమర్‌కు ఎలా చెప్తారు?", en: "How do you tell a customer when you are late?" }],
  [{ te: "రోజంతా కష్టమైన పని చేయగలరా? ఏ పనులు చేశారు?", en: "Can you do hard work all day? Which jobs have you done?" },
   { te: "ఇంట్లో లేదా షాప్‌లో నమ్మకంగా పని చేసిన ఉదాహరణ చెప్పండి.", en: "Give an example of trusted work at a home or shop." }],
  [{ te: "మీ వృత్తి పనిలో నైపుణ్యం ఎలా నేర్చుకున్నారు? ఎవరి దగ్గర?", en: "How did you learn your craft? From whom?" },
   { te: "ఒక వస్తువు తయారు చేయడానికి మీరు వేసే దశలు చెప్పండి.", en: "Tell the steps you follow to make one item." }],
  [{ te: "మీ కళ లేదా ప్రతిభలో ఇప్పటి వరకు ఏం చేశారు? ప్రదర్శనలు ఉన్నాయా?", en: "What have you done in your art so far? Any shows?" },
   { te: "మీ పనిని ఎలా చూపిస్తారు? ఫోటో, వీడియో ఉందా?", en: "How do you show your work? Photos or video?" }],
  [{ te: "మీ ఆట లేదా ఫిట్‌నెస్‌లో సాధించినవి ఏమిటి?", en: "What have you achieved in your sport or fitness?" },
   { te: "ఇతరులకు నేర్పించడం లేదా టీమ్‌గా ఆడడం ఎలా చేస్తారు?", en: "How do you teach others or play as a team?" }],
];
export function questions(g: number): Q[] {
  const own = SECTOR[g];
  if (!own) return GENERAL;
  return [GENERAL[0]!, ...own, GENERAL[3]!, GENERAL[4]!].slice(0, 5);
}
/** 0–3: a real answer (length), an example or a number, and no empty words. Words of the sector are not required. */
export function scoreAnswer(text: string): { pts: number; long: boolean; example: boolean; polite: boolean } {
  const t = text.trim();
  const long = t.length >= 40;
  const example = /\d/.test(t) || /(ఉదాహరణ|example|for instance|ఒకసారి|సంవత్స|years?|months?|నెల)/iu.test(t);
  const polite = t.length >= 15 && !/^(ok|yes|no|అవును|కాదు|తెలీదు|తెలియదు|idk)$/iu.test(t);
  return { pts: (long ? 1 : 0) + (example ? 1 : 0) + (polite ? 1 : 0), long, example, polite };
}
/** Professional speech, 0–5 over all answers (from PR #611, owner's "communication and professional speech evaluation"):
 *  respectful words (2), whole sentences in most answers (2), no slang (1). Plain rules; answers never leave the bot. */
export function speechPoints(answers: string[]): { pts: number; polite: boolean; sentences: boolean; slang: boolean } {
  const all = answers.join(" ");
  const polite = /(sir|madam|ma'am|thank|please|respect|అండి|గారు|ధన్యవాదాలు|దయచేసి|నమస్కారం)/iu.test(all);
  const sentences = answers.length > 0 && answers.filter((a) => (a.match(/[.!?।]|\n/g)?.length ?? 0) >= 1 || a.trim().split(/\s+/).length >= 8).length >= Math.ceil(answers.length * 0.6);
  const slang = /(\bbro\b|\bmacha\b|\bra\b|\bduh\b|\blol\b|ఒరేయ్|మామ)/iu.test(all);
  return { pts: (polite ? 2 : 0) + (sentences ? 2 : 0) + (slang ? 0 : 1), polite, sentences, slang };
}

export type Result = { total: number; good: { te: string; en: string }; better: { te: string; en: string }; speech: ReturnType<typeof speechPoints> };
/** Same verdict rules as the bot's feedback(). */
export function result(pts: number[], answers: string[]): Result {
  const total = pts.reduce((a, b) => a + b, 0);
  const noEx = pts.filter((p) => p < 2).length;
  const good = total >= 11 ? { te: "చాలా బాగుంది: స్పష్టమైన, ఉదాహరణలతో జవాబులు.", en: "Very good: clear answers with examples." }
    : total >= 7 ? { te: "బాగుంది: చాలా జవాబులు సరిగ్గా ఉన్నాయి.", en: "Good: most answers were solid." }
    : { te: "మంచి మొదలు: మీరు ప్రయత్నించారు.", en: "A good start: you tried." };
  const better = noEx > 0
    ? { te: `మెరుగుపరచండి: ${noEx} జవాబుల్లో చిన్న ఉదాహరణ లేదా సంఖ్య (ఉదా. “3 ఏళ్లు”, “రోజుకు 20 మంది”) చేర్చండి, 2 వాక్యాలు చెప్పండి.`, en: `Improve: add a small example or number (e.g. "3 years", "20 people a day") to ${noEx} answers, and use 2 sentences.` }
    : { te: "మెరుగుపరచండి: ప్రతి జవాబు చివర “నేను ఎప్పుడు చేరగలను” కూడా చెప్పండి.", en: "Improve: end each answer with when you can join." };
  return { total, good, better, speech: speechPoints(answers) };
}
