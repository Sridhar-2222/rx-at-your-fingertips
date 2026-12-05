// v89 (owner, 5 Dec 2026): Mock interview in chat. The sector's own questions come one at a time; each answer is checked by plain rules
// (length, an example or number, words of that sector); at the end: a score, what was good, what to improve, and a way to bring friends.
// No outside AI and no cost: answers are never sent anywhere. State lives in wa_pending (action "mock", 30 minutes), no new table.
import type { Inbound, Lang, Out } from "./bot.ts";
import { GROUPS } from "./jobcats.ts";

export type MockState = { step: "sector" } | { step: "ask"; g: number; i: number; pts: number[]; ans?: string[] };
export type MockOps = {
  state(n: string): Promise<{ mock: MockState | null; other: boolean }>;
  set(n: string, s: MockState): Promise<void>;
  clear(n: string): Promise<void>;
};
const T = (l: Lang, te: string, en: string) => (l === "te" ? te : en);
export const MOCK_WORD = /^(mock|mock interview|mockinterview|మాక్|మాక్ ఇంటర్వ్యూ|ఇంటర్వ్యూ ప్రాక్టీస్)$/iu;
const STOP = /^(0|stop|cancel|exit|ఆపు|వద్దు|మెనూ|menu|hi|hello|hai|హాయ్|నమస్తే)$/iu;
export const BOT_NUMBER = "917842449808";
export const friendLink = `https://wa.me/${BOT_NUMBER}?text=MOCK`;

type Q = { te: string; en: string };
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
  [{ te: "రోగికి తీవ్రమైన వ్యాధి గురించి ఎలా చెప్తారు? రోగి బంధువులతో ఎలా మాట్లాడతారు?", en: "How do you break serious news to a patient and talk to the family?" },
   { te: "అత్యవసర కేసు వచ్చినప్పుడు మీరు వేసే మొదటి అడుగులు ఏమిటి?", en: "What are your first steps when an emergency case arrives?" }],
  [{ te: "ప్రభుత్వ ఉద్యోగంలో ప్రజల సేవ అంటే ఏమిటి? ఒక ఉదాహరణ చెప్పండి.", en: "What does public service mean in a government job? Give an example." },
   { te: "నియమాలు, పై అధికారి ఆదేశం మధ్య తేడా వస్తే ఏం చేస్తారు?", en: "What do you do if a rule and a superior's order differ?" }],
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
const EXTRA = [["🩺 డాక్టర్లు", "🩺 Doctors"], ["🏛️ ప్రభుత్వ ఉద్యోగం", "🏛️ Government job"], ["✨ ఇతర / సాధారణం", "✨ Other / general"]] as const;
/** Professional speech, 0–5 over all answers: respectful words, whole sentences, clear structure (no slang or one-word replies). */
export function speechPoints(answers: string[]): { pts: number; polite: boolean; sentences: boolean; slang: boolean } {
  const all = answers.join(" ");
  const polite = /(sir|madam|ma'am|thank|please|respect|అండి|గారు|ధన్యవాదాలు|దయచేసి|నమస్కారం)/iu.test(all);
  const sentences = answers.filter((a) => (a.match(/[.!?।]|\n/g)?.length ?? 0) >= 1 || a.trim().split(/\s+/).length >= 8).length >= Math.ceil(answers.length * 0.6);
  const slang = /(\bbro\b|\bmacha\b|\bra\b|\bduh\b|\blol\b|ఒరేయ్|మామ)/iu.test(all);
  return { pts: (polite ? 2 : 0) + (sentences ? 2 : 0) + (slang ? 0 : 1), polite, sentences, slang };
}
const sectorText = (l: Lang) => T(l, "🎤 మాక్ ఇంటర్వ్యూ\nమీ రంగం ఏది? నంబర్ పంపండి:\n", "🎤 Mock interview\nWhich sector? Send the number:\n")
  + GROUPS.map((g, i) => `${i + 1}. ${g.emoji} ${l === "te" ? g.te : g.en}`).join("\n") + "\n" + EXTRA.map((e, i) => `${GROUPS.length + 1 + i}. ${l === "te" ? e[0] : e[1]}`).join("\n");
const pickSector = (text: string): number | null => {
  const n = Number(text.trim()); if (!/^\d{1,2}$/.test(text.trim())) return null;
  if (n >= 1 && n <= GROUPS.length + 2) return n - 1;
  return n === GROUPS.length + 3 ? -1 : null;
};
const ask = (l: Lang, g: number, i: number): string => {
  const q = questions(g)[i]!;
  return T(l, `ప్రశ్న ${i + 1}/5\n${q.te}\n(జవాబు టైప్ చేయండి · ఆపడానికి 0)`, `Question ${i + 1}/5\n${q.en}\n(Type your answer · 0 to stop)`);
};
export function feedback(l: Lang, pts: number[], answers: string[] = []): Out[] {
  const sp = speechPoints(answers);
  const total = pts.reduce((a, b) => a + b, 0);
  const noEx = pts.filter((p) => p < 2).length;
  const good = total >= 11 ? T(l, "చాలా బాగుంది: స్పష్టమైన, ఉదాహరణలతో జవాబులు.", "Very good: clear answers with examples.")
    : total >= 7 ? T(l, "బాగుంది: చాలా జవాబులు సరిగ్గా ఉన్నాయి.", "Good: most answers were solid.")
    : T(l, "మంచి మొదలు: మీరు ప్రయత్నించారు.", "A good start: you tried.");
  const better = noEx > 0
    ? T(l, `మెరుగుపరచండి: ${noEx} జవాబుల్లో చిన్న ఉదాహరణ లేదా సంఖ్య (ఉదా. “3 ఏళ్లు”, “రోజుకు 20 మంది”) చేర్చండి, 2 వాక్యాలు చెప్పండి.`, `Improve: add a small example or number (e.g. "3 years", "20 people a day") to ${noEx} answers, and use 2 sentences.`)
    : T(l, "మెరుగుపరచండి: ప్రతి జవాబు చివర “నేను ఎప్పుడు చేరగలను” కూడా చెప్పండి.", "Improve: end each answer with when you can join.");
  const speech = answers.length === 0 ? "" : T(l,
    `\n🗣️ వృత్తిపరమైన మాట: ${sp.pts}/5 — ${sp.polite ? "గౌరవ పదాలు ఉన్నాయి" : "“అండి/గారు/ధన్యవాదాలు” వాడండి"}${sp.sentences ? "" : "; పూర్తి వాక్యాలలో చెప్పండి"}${sp.slang ? "; యాస పదాలు వద్దు" : ""}`,
    `\n🗣️ Professional speech: ${sp.pts}/5 — ${sp.polite ? "respectful words used" : "use “sir/madam/thank you”"}${sp.sentences ? "" : "; answer in full sentences"}${sp.slang ? "; avoid slang" : ""}`);
  return [
    { text: T(l, `🎤 మాక్ ఇంటర్వ్యూ ఫలితం: ${total}/15\n✅ ${good}\n🔧 ${better}${speech}`, `🎤 Mock interview result: ${total}/15\n✅ ${good}\n🔧 ${better}${speech}`) },
    { text: T(l, `👥 స్నేహితులతో కలిసి ప్రాక్టీస్ చేయండి: ఈ లింక్ పంపండి, వారు నొక్కితే వారి మాక్ ఇంటర్వ్యూ మొదలవుతుంది:\n${friendLink}\nమళ్లీ చేయడానికి MOCK · సర్కిల్స్ కోసం Hi Youth`, `👥 Practise with friends: send this link, one tap starts their mock interview:\n${friendLink}\nAgain: MOCK · Circles: Hi Youth`) },
  ];
}
export async function handleMock(m: Inbound, lang: Lang, ops: MockOps): Promise<string | Out[] | undefined> {
  if (m.flow || m.media) { const s = await ops.state(m.from); return s.mock ? T(lang, "ఇక్కడ జవాబు టైప్ చేయండి (ఆపడానికి 0).", "Type your answer here (0 to stop).") : undefined; }
  const text = (m.kind === "text" ? m.text || "" : "").trim();
  if (m.kind === "text" && MOCK_WORD.test(text)) {
    const st = await ops.state(m.from);
    if (st.other) await ops.clear(m.from).catch(() => undefined);
    await ops.set(m.from, { step: "sector" });
    return sectorText(lang);
  }
  const { mock } = await ops.state(m.from);
  if (!mock) return undefined;
  if (m.kind !== "text") return undefined;
  if (STOP.test(text)) {
    await ops.clear(m.from);
    return /^(hi|hello|hai|హాయ్|నమస్తే|menu|మెనూ)$/iu.test(text) ? undefined : T(lang, "సరే, ఆపాం. మళ్లీ చేయడానికి MOCK పంపండి.", "OK, stopped. Send MOCK to try again.");
  }
  if (mock.step === "sector") {
    const g = pickSector(text);
    if (g === null) return sectorText(lang);
    await ops.set(m.from, { step: "ask", g, i: 0, pts: [], ans: [] });
    return ask(lang, g, 0);
  }
  const pts = [...mock.pts, scoreAnswer(text).pts];
  const ans = [...(mock.ans ?? []), text.slice(0, 600)];
  if (mock.i + 1 >= 5) { await ops.clear(m.from); return feedback(lang, pts, ans); }
  await ops.set(m.from, { step: "ask", g: mock.g, i: mock.i + 1, pts, ans });
  return ask(lang, mock.g, mock.i + 1);
}
