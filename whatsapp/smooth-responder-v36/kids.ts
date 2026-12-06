// v38 — Kids' Corner (owner, 30 Nov 2026: a free WhatsApp play corner for children; agreed safe version → "Yes, build it").
// The PARENT's number plays (WhatsApp is for 13+): consent first, an optional nickname, then fixed games written here —
// riddles, maths puzzles, drawing ideas — and a host's recorded show clip. No AI anywhere (the free Gemini tier may not be
// used for anything likely to be used by under-18s). A child's photo, clip or voice note gets a cheer and is never
// downloaded, kept or forwarded. No streaks or behaviour tracking: only today's game count, for a gentle daily limit.
// Parents pull everything with KIDS / PLAY (the bot never messages first), so every reply is free.
// Pure logic: every database call goes through KidsOps.
import type { Inbound, Lang, Out } from "./bot.ts";
import { field, rows, screenOut, type FlowIdFn } from "./screens.ts";

export type KidsState = { step?: "consent" | "name" | "menu" | "riddle" | "math" | "draw" | "host"; i?: number; tries?: number;
  until?: number; title?: string; rc?: number; mc?: number; dc?: number };
export type KidsRow = { consent_at: string | null; nickname: string | null; state: KidsState; day: string | null; plays: number };
export type Clip = { title: string; kind: "audio" | "video"; media_id: string };
export type KidsOps = {
  get(n: string): Promise<KidsRow | null>;
  save(n: string, row: Partial<KidsRow>): Promise<void>;
  remove(n: string): Promise<void>;
  clip(): Promise<Clip | null>;
  isHost(n: string): Promise<boolean>;
  /** Re-upload a HOST's clip to our number (children's media is never passed here). */
  keep(mediaId: string, phoneNumberId: string | null, kind: "audio" | "video"): Promise<string | null>;
  addClip(n: string, title: string, kind: "audio" | "video", mediaId: string): Promise<void>;
  /** v51: full-screen page switch (temple_flows); absent / null = the chat game only. */
  flowId?: FlowIdFn;
};

export const DAILY_LIMIT = 10;
const WINDOW = 15 * 60_000;
const T = (l: Lang, te: string, en: string) => (l === "te" ? te : en);
/** v76 (owner, 2 Dec 2026: "not reaching to apps for activities"): every game message is followed by one button that opens the same game on the Kids screen. */
export const kidsScreenBtn = (lang: Lang, screen: "riddle" | "maths" | "draw"): Out => ({
  text: T(lang, "🖥️ స్క్రీన్‌పై ఆడండి: పెద్ద బొమ్మలు, సంగీతం, ఇంకా ఎన్నో.", "🖥️ Play on the screen: big pictures, music and more."),
  cta: { button: T(lang, "స్క్రీన్‌పై ఆడండి", "Play on screen"), url: `https://rx-fingertip.lovable.app/kids?s=${screen}` },
});
const FOOT = (l: Lang) => T(l, "— భరోసే AI · పిల్లల ఆటలు", "— Bharose AI · Kids' Corner");
export const KB = { menu: "KIDS_MENU", riddle: "KIDS_RIDDLE", math: "KIDS_MATH", draw: "KIDS_DRAW", show: "KIDS_SHOW", stop: "KIDS_STOP" } as const;
export const VOICE = "KIDS_VOICE";

const w = (t: string) => t.normalize("NFC").replace(/[.!?।,]+$/u, "").replace(/\s+/g, " ").trim();
const isEntry = (t: string) => /^(kids?|play|kids corner|kids' corner|ఆట|ఆటలు|పిల్లలు|పిల్లల ఆటలు|ఆడుకుందాం)$/i.test(t);
const isDelete = (t: string) => /^(delete kids|kids delete|పిల్లల ఆటలు తీసేయి)$/i.test(t);
const isExit = (t: string) => /^(0|stop|bye|exit|menu|kids stop|ఆపు|బై)$/i.test(t);
// v49: one step back, like the Back button on the /kids page: a game → the games menu, the games menu → leave.
const isBack = (t: string) => /^(back|go back|⬅️?|వెనక్కి|వెనుకకు|వెనక్కు)$/iu.test(t);
const GREET = /^(hi+|hello|hey|hai|namaste|namaskaram|start|నమస్తే|నమస్కారం|హాయ్|హలో)$/i;
const HOST_CMD = /^kids show\s+(.{1,60})$/i;

export type Riddle = { en: string; te: string; a: string[]; hint_en: string; hint_te: string; say_en: string; say_te: string };
// Folk-style riddles that work in both languages (answers in either language are accepted).
export const RIDDLES: Riddle[] = [
  { en: "I have hands but I cannot clap. What am I?", te: "నాకు చేతులు ఉన్నాయి కానీ చప్పట్లు కొట్టలేను. నేనెవరు?", a: ["clock", "watch", "గడియారం", "వాచ్"], hint_en: "I tell you the time ⏰", hint_te: "నేను సమయం చెబుతాను ⏰", say_en: "a clock", say_te: "గడియారం" },
  { en: "What must be broken before you can use it?", te: "వాడే ముందు పగలగొట్టాల్సిందేమిటి?", a: ["egg", "గుడ్డు", "కోడిగుడ్డు"], hint_en: "A hen gives it 🐔", hint_te: "కోడి ఇస్తుంది 🐔", say_en: "an egg", say_te: "గుడ్డు" },
  { en: "What gets wetter the more it dries?", te: "ఆరబెట్టే కొద్దీ తడిసేదేమిటి?", a: ["towel", "తువ్వాలు", "టవల్", "తుండు"], hint_en: "You use it after a bath 🛁", hint_te: "స్నానం తర్వాత వాడతాం 🛁", say_en: "a towel", say_te: "తువ్వాలు" },
  { en: "I follow you in the sun but hide at night. What am I?", te: "ఎండలో నీ వెంటే వస్తాను, రాత్రి దాక్కుంటాను. నేనెవరు?", a: ["shadow", "నీడ"], hint_en: "I am dark and look just like you", hint_te: "నీలాగే ఉంటాను, నల్లగా", say_en: "your shadow", say_te: "నీడ" },
  { en: "I get shorter as I grow older. What am I?", te: "వయసు పెరిగే కొద్దీ పొట్టిగా అవుతాను. నేనెవరు?", a: ["candle", "కొవ్వొత్తి", "క్యాండిల్"], hint_en: "I give light when the power goes 🕯️", hint_te: "కరెంటు పోతే వెలుగు ఇస్తాను 🕯️", say_en: "a candle", say_te: "కొవ్వొత్తి" },
  { en: "Water inside, hard shell outside, I live high on a tree. What am I?", te: "లోపల నీళ్ళు, బయట గట్టి పెంకు, చెట్టు పైన ఉంటాను. నేనెవరు?", a: ["coconut", "కొబ్బరి", "కొబ్బరికాయ"], hint_en: "We break me at temples 🥥", hint_te: "గుడిలో కొడతారు 🥥", say_en: "a coconut", say_te: "కొబ్బరికాయ" },
  { en: "Yellow outside, sweet inside, monkeys love me. What am I?", te: "బయట పసుపు, లోపల తియ్యన, కోతులకు ఇష్టం. నేనెవరు?", a: ["banana", "అరటి", "అరటిపండు", "అరటి పండు"], hint_en: "You peel me first 🍌", hint_te: "తొక్క తీసి తింటారు 🍌", say_en: "a banana", say_te: "అరటిపండు" },
  { en: "I live in a house with 32 white guards. What am I?", te: "ముప్పై రెండు తెల్ల కాపలాదారుల మధ్య ఉంటాను. నేనెవరు?", a: ["tongue", "నాలుక"], hint_en: "The guards are your teeth 😁", hint_te: "కాపలాదారులు పళ్ళు 😁", say_en: "your tongue", say_te: "నాలుక" },
  { en: "I make you cry but I never hurt you. What am I?", te: "నిన్ను ఏడిపిస్తాను కానీ బాధ పెట్టను. నేనెవరు?", a: ["onion", "ఉల్లి", "ఉల్లిపాయ", "ఉల్లిగడ్డ"], hint_en: "Amma cuts me for curry 🧅", hint_te: "కూరకు అమ్మ కోస్తుంది 🧅", say_en: "an onion", say_te: "ఉల్లిపాయ" },
  { en: "I have one eye but I cannot see. What am I?", te: "నాకు ఒక కన్ను ఉంది కానీ చూడలేను. నేనెవరు?", a: ["needle", "సూది"], hint_en: "Thread goes through my eye 🧵", hint_te: "నా కంటిలో దారం పోతుంది 🧵", say_en: "a needle", say_te: "సూది" },
  { en: "I run but never walk, I have a bed but never sleep. What am I?", te: "పరుగెడతాను కానీ నడవను, మంచం ఉంది కానీ నిద్రపోను. నేనెవరు?", a: ["river", "నది", "వాగు"], hint_en: "Fish live in me 🐟", hint_te: "నాలో చేపలు ఉంటాయి 🐟", say_en: "a river", say_te: "నది" },
  { en: "I have teeth but I cannot bite. What am I?", te: "నాకు పళ్ళు ఉన్నాయి కానీ కొరకలేను. నేనెవరు?", a: ["comb", "దువ్వెన"], hint_en: "I make your hair neat", hint_te: "జుట్టు చక్కగా చేస్తాను", say_en: "a comb", say_te: "దువ్వెన" },
  { en: "I open when it rains and close when it stops. What am I?", te: "వాన పడితే తెరుస్తారు, ఆగితే మూస్తారు. నేనెవరు?", a: ["umbrella", "గొడుగు"], hint_en: "I keep you dry ☔", hint_te: "తడవకుండా కాపాడతాను ☔", say_en: "an umbrella", say_te: "గొడుగు" },
  { en: "I come out at night without being called. What am I?", te: "పిలవకుండానే రాత్రి వస్తాను. నేనెవరు?", a: ["moon", "stars", "star", "చంద్రుడు", "చందమామ", "నక్షత్రాలు", "చుక్కలు"], hint_en: "Look up in the night sky 🌙", hint_te: "రాత్రి ఆకాశంలో చూడు 🌙", say_en: "the moon (or the stars)", say_te: "చందమామ (లేదా చుక్కలు)" },
  { en: "I have leaves but I am not a tree. What am I?", te: "నాకు ఆకులు (పేజీలు) ఉన్నాయి కానీ చెట్టును కాను. నేనెవరు?", a: ["book", "పుస్తకం", "నోట్ బుక్", "notebook"], hint_en: "You read me at school 📖", hint_te: "బడిలో చదువుతావు 📖", say_en: "a book", say_te: "పుస్తకం" },
  { en: "I show your face but I have no eyes. What am I?", te: "నీ ముఖం చూపిస్తాను కానీ నాకు కళ్ళు లేవు. నేనెవరు?", a: ["mirror", "అద్దం"], hint_en: "You look at me while combing", hint_te: "జుట్టు దువ్వేటప్పుడు చూస్తావు", say_en: "a mirror", say_te: "అద్దం" },
  { en: "Seven colours in the sky after the rain. What am I?", te: "వాన తర్వాత ఆకాశంలో ఏడు రంగులు. నేనెవరు?", a: ["rainbow", "ఇంద్రధనుస్సు", "ఇంద్రధనస్సు", "హరివిల్లు"], hint_en: "I look like a coloured bow 🌈", hint_te: "రంగుల విల్లులా ఉంటాను 🌈", say_en: "a rainbow", say_te: "హరివిల్లు" },
  { en: "I have a trunk but I am not a tree, and big ears. What am I?", te: "నాకు తొండం ఉంది కానీ చెట్టును కాను, పెద్ద చెవులు. నేనెవరు?", a: ["elephant", "ఏనుగు"], hint_en: "I am very big and grey 🐘", hint_te: "చాలా పెద్దగా, బూడిద రంగులో ఉంటాను 🐘", say_en: "an elephant", say_te: "ఏనుగు" },
  { en: "The more you take, the more you leave behind. What are they?", te: "ఎన్ని వేస్తే అన్ని వెనక వదిలేస్తావు. అవేంటి?", a: ["footsteps", "steps", "foot steps", "అడుగులు", "అడుగు"], hint_en: "You make them when you walk 👣", hint_te: "నడిచేటప్పుడు వేస్తావు 👣", say_en: "footsteps", say_te: "అడుగులు" },
];

export const DRAW: [string, string][] = [
  ["ఒక నవ్వుతున్న సూర్యుడు ☀️", "a smiling sun ☀️"], ["నీ కుటుంబం 👨‍👩‍👧", "your family 👨‍👩‍👧"], ["ఒక ఆటో 🛺", "an auto rickshaw 🛺"],
  ["ఒక నెమలి 🦚", "a peacock 🦚"], ["నీ బడి 🏫", "your school 🏫"], ["ఎగురుతున్న గాలిపటం 🪁", "a flying kite 🪁"],
  ["ఒక మామిడి చెట్టు 🥭", "a mango tree 🥭"], ["నీళ్ళలో చేప 🐟", "a fish in water 🐟"], ["వాన, గొడుగు ☔", "rain and an umbrella ☔"],
  ["పెద్ద ఏనుగు 🐘", "a big elephant 🐘"], ["నీకు ఇష్టమైన తిండి 🍛", "your favourite food 🍛"], ["తోట ఉన్న ఇల్లు 🏡", "a house with a garden 🏡"],
  ["స్నేహితులైన పిల్లి, కుక్క 🐱🐶", "a cat and a dog who are friends 🐱🐶"], ["బతుకమ్మ పూలు 🌸", "Bathukamma flowers 🌸"], ["చందమామకు రాకెట్ 🚀", "a rocket to the moon 🚀"],
];
const PRAISE: [string, string][] = [
  ["అద్భుతం! ⭐⭐⭐", "Wonderful! ⭐⭐⭐"], ["సూపర్! 🎉", "Super! 🎉"], ["భలే! 👏", "Great job! 👏"], ["చాలా తెలివైనవాడివి/దానివి! 🌟", "So clever! 🌟"],
];
const ITEMS: [string, string][] = [["మామిడిపండ్లు 🥭", "mangoes 🥭"], ["బంతులు ⚽", "balls ⚽"], ["పక్షులు 🐦", "birds 🐦"], ["పెన్సిళ్ళు ✏️", "pencils ✏️"], ["లడ్డూలు 🟡", "laddus 🟡"]];
const TE_NUM = ["సున్నా", "ఒకటి", "రెండు", "మూడు", "నాలుగు", "ఐదు", "ఆరు", "ఏడు", "ఎనిమిది", "తొమ్మిది", "పది", "పదకొండు", "పన్నెండు", "పదమూడు", "పద్నాలుగు", "పదిహేను", "పదహారు", "పదిహేడు", "పద్దెనిమిది", "పందొమ్మిది", "ఇరవై"];
const EN_NUM = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];

/** A maths puzzle from a counter: additions and take-aways with small numbers (answers 0–18). */
export function mathOf(k: number): { te: string; en: string; ans: number } {
  const a = 2 + ((k * 7) % 8), b = 1 + ((k * 5) % (k % 2 ? a : 9)), [ite, ien] = ITEMS[k % ITEMS.length]!;
  if (k % 2) return { te: `నీ దగ్గర ${a} ${ite} ఉన్నాయి. ${b} స్నేహితుడికి ఇచ్చావు. ఇంకా ఎన్ని ఉన్నాయి?`, en: `You have ${a} ${ien}. You give ${b} to a friend. How many are left?`, ans: a - b };
  return { te: `నీ దగ్గర ${a} ${ite} ఉన్నాయి. అమ్మ ఇంకా ${b} ఇచ్చింది. మొత్తం ఎన్ని?`, en: `You have ${a} ${ien}. Amma gives you ${b} more. How many now?`, ans: a + b };
}
/** A number in the answer: digits, or a number word in English or Telugu (0–20). */
export function numberIn(t: string): number | null {
  const d = t.match(/\d{1,3}/);
  if (d) return Number(d[0]);
  const s = t.toLowerCase().normalize("NFC");
  for (let i = 20; i >= 0; i--) if (s.includes(EN_NUM[i]!) || s.includes(TE_NUM[i]!)) return i;
  return null;
}
const clean = (s: string) => s.toLowerCase().normalize("NFC").replace(/[^\p{L}\p{M}\p{N} ]/gu, " ").replace(/\b(a|an|the|it is|its|is)\b/g, " ").replace(/\s+/g, " ").trim();
export function riddleRight(r: Riddle, t: string): boolean {
  const s = clean(t);
  return r.a.some((x) => { const c = clean(x); return s === c || s.split(" ").includes(c) || (c.includes(" ") && s.includes(c)) || s.replace(/ /g, "").includes(c.replace(/ /g, "")); });
}

const todayIST = (now: number) => new Date(now + 5.5 * 3_600_000).toISOString().slice(0, 10);

export function consentOut(lang: Lang): Out[] {
  return [{ text: T(lang,
    `🧒 పిల్లల ఆటలు — పిల్లలు తల్లిదండ్రులతో కలిసి ఆడే సరదా ఆటలు.\nఈ నంబర్ తల్లి/తండ్రి లేదా సంరక్షకుడిది అయి ఉండాలి.\nమేము పిల్లల ముద్దు పేరు, ఈ రోజు ఎన్ని ఆటలు ఆడారో మాత్రమే ఉంచుతాం. ఫోటోలు, వాయిస్ నోట్లకు మెచ్చుకోలు వస్తుంది — అవి ఉంచం, ఎవరికీ పంపం. ఎప్పుడైనా తీసేయడానికి: DELETE KIDS\nమీరు తల్లి/తండ్రి/సంరక్షకులా, ఒప్పుకుంటారా?\n1 – అవును, ఒప్పుకుంటాను\n2 – వద్దు\n${FOOT(lang)}`,
    `🧒 Kids' Corner — fun games for children, played WITH a parent.\nThis number should be the parent's or guardian's.\nWe keep only a nickname and today's game count. Photos and voice notes get a cheer and are never kept or shared. To delete anytime: DELETE KIDS\nAre you the parent or guardian, and do you agree?\n1 – Yes, I agree\n2 – No\n${FOOT(lang)}`) }];
}

export function menuOut(lang: Lang, nick: string | null, left: number, hasShow: boolean): Out {
  const hi = nick ? T(lang, `హాయ్ ${nick}! 👋`, `Hi ${nick}! 👋`) : T(lang, "హాయ్! 👋", "Hi! 👋");
  const rows = [
    { id: KB.riddle, title: T(lang, "🧩 పొడుపు కథ", "🧩 Riddle") },
    { id: KB.math, title: T(lang, "🔢 లెక్కల ఆట", "🔢 Maths puzzle") },
    { id: KB.draw, title: T(lang, "🎨 బొమ్మ గీద్దాం", "🎨 Drawing idea") },
    ...(hasShow ? [{ id: KB.show, title: T(lang, "🎬 ఈ రోజు షో", "🎬 Today's show") }] : []),
    { id: "MY_STORE", title: T(lang, "📁 భరోసే స్టోర్", "📁 Bharose Store") },
    { id: KB.stop, title: T(lang, "👋 బై", "👋 Bye") },
  ];
  return { text: T(lang, `${hi} ఏ ఆట ఆడదాం? (ఈ రోజు ఇంకా ${left} ఆటలు)\n1 పొడుపు కథ · 2 లెక్కలు · 3 బొమ్మ${hasShow ? " · 4 షో" : ""} · 0 బై\n(ఆటలో ఎప్పుడైనా ⬅️ వెనక్కి: BACK)\n${FOOT(lang)}`,
    `${hi} Which game shall we play? (${left} games left today)\n1 Riddle · 2 Maths · 3 Drawing${hasShow ? " · 4 Show" : ""} · 0 Bye\n(In any game, ⬅️ go back: BACK)\n${FOOT(lang)}`),
    list: { button: T(lang, "ఆట ఎంచుకో", "Choose a game"), rows } };
}

const nextBtns = (lang: Lang, again: string, againTitle: [string, string]): Out["buttons"] =>
  [{ id: again, title: T(lang, againTitle[0], againTitle[1]) }, { id: KB.menu, title: T(lang, "🏠 ఆటల మెనూ", "🏠 Games menu") }];
/** v49: on every question screen, a way forward (another one) and a way back (the games menu). */
const backBtn = (lang: Lang): NonNullable<Out["buttons"]>[number] => ({ id: KB.menu, title: T(lang, "⬅️ వెనక్కి", "⬅️ Back") });
const playBtns = (lang: Lang, again: string, againTitle: [string, string]): Out["buttons"] =>
  [{ id: again, title: T(lang, againTitle[0], againTitle[1]) }, backBtn(lang)];

/** v51: three big answers for a riddle (the right one + two other riddles' answers) or a counting puzzle. */
export function choicesFor(game: "riddle" | "math", i: number, lang: Lang): { id: string; title: string }[] {
  let out: { id: string; title: string }[];
  if (game === "riddle") {
    const L = RIDDLES.length, idx = [i % L, (i + 7) % L, (i + 13) % L];
    out = idx.map((k) => ({ id: `r${k}`, title: T(lang, RIDDLES[k]!.say_te, RIDDLES[k]!.say_en) }));
  } else {
    const ans = mathOf(i).ans;
    const near = [ans, ans + 1 <= 20 ? ans + 1 : ans - 2, ans - 1 >= 0 ? ans - 1 : ans + 2];
    out = near.map((v) => ({ id: `n${v}`, title: `${v}` }));
  }
  const r = i % 3; // the right answer is not always first
  return [...out.slice(r), ...out.slice(0, r)];
}
/** The full-screen page for a waiting riddle / puzzle, or null when the kids page is switched off. */
async function playScreen(game: "riddle" | "math", i: number, lang: Lang, ops: KidsOps, left: number): Promise<Out | null> {
  const r = RIDDLES[i % RIDDLES.length]!, q = mathOf(i);
  const question = game === "riddle" ? T(lang, r.te, r.en) : T(lang, q.te, q.en);
  return await screenOut(ops.flowId, "bharose_kids_play", `kids:${game === "riddle" ? "r" : "m"}:${i}`, "PLAY",
    T(lang, `${game === "riddle" ? "🧩" : "🔢"} ${question}\n👇 పెద్ద స్క్రీన్‌లో జవాబు నొక్కు — లేదా టైప్ చేయి. ⬅️ వెనక్కి: BACK`,
      `${game === "riddle" ? "🧩" : "🔢"} ${question}\n👇 Tap your answer on the big screen — or type it. ⬅️ Back: BACK`), lang, {
      title: T(lang, "🎈 పిల్లల ఆటలు", "🎈 Kids' Corner"), cta: T(lang, "✅ చూడు", "✅ Check"),
      head: game === "riddle" ? T(lang, "🧩 పొడుపు కథ", "🧩 Riddle") : T(lang, `🔢 లెక్కల ఆట · ఇంకా ${left} ఆటలు`, `🔢 Maths puzzle · ${left} games left`),
      question, l_pick: T(lang, "నీ జవాబు", "Your answer"), options: rows(choicesFor(game, i, lang)),
    });
}

/** Kids' Corner for one message, or undefined when it is not ours. now = Date.now(). */
export async function handleKids(m: Inbound, lang: Lang, ops: KidsOps, now = Date.now()): Promise<Out[] | undefined> {
  // v51: an answer tapped on the full-screen page becomes the same answer as if it was typed.
  let fromPage: { step: "riddle" | "math"; i: number } | null = null;
  if (m.flow?.token.startsWith("kids:")) {
    const k = /^kids:([rm]):(\d{1,4})$/.exec(m.flow.token), pick = field(m.flow.data, "pick");
    if (!k) return undefined;
    const i = Number(k[2]);
    fromPage = { step: k[1] === "r" ? "riddle" : "math", i };
    const rk = /^r(\d{1,3})$/.exec(pick), nv = /^n(\d{1,2})$/.exec(pick);
    const said = fromPage.step === "riddle" ? (rk ? RIDDLES[Number(rk[1])]?.a[0] : undefined) : (nv ? nv[1] : undefined);
    m = { ...m, kind: "text", text: said ?? "?", flow: undefined };
  }
  const n = m.from;
  const t = w(m.text || "");
  const media = m.kind === "image" || m.kind === "video" || m.kind === "audio" || m.kind === "sticker";
  const host = HOST_CMD.exec(t);
  // Cheap exit: long texts and other kinds never ask the database.
  if (!media && (!t || t.length > 80)) return undefined;
  if (t === VOICE) return [{ text: T(lang, "🎤 భలే గొంతు! 👏 (వాయిస్ నోట్ ఉంచం.)", "🎤 What a lovely voice! 👏 (We don't keep voice notes.)") }];

  if (host && await ops.isHost(n)) {
    const row = await ops.get(n);
    await ops.save(n, { state: { ...(row?.state ?? {}), step: "host", title: host[1]!.trim(), until: now + WINDOW } });
    return [{ text: T(lang, `🎬 "${host[1]!.trim()}" — ఇప్పుడు ఆడియో లేదా వీడియో పంపండి (15 నిమిషాల్లో, 16 MB లోపు). 3 రోజులు పిల్లలకు కనిపిస్తుంది.`,
      `🎬 "${host[1]!.trim()}" — now send the audio or video (within 15 minutes, under 16 MB). Children see it for 3 days.`) }];
  }

  // A database problem never blocks the rest of the bot: Kids' Corner just steps aside.
  const got = await ops.get(n).then((r) => ({ r }), () => null);
  if (!got) return undefined;
  const row = got.r;
  const st: KidsState = row?.state ?? {};
  const active = !!st.step && (st.until ?? 0) > now;
  if (isDelete(t)) {
    if (!row) return [{ text: T(lang, "పిల్లల ఆటల వివరాలు ఏమీ లేవు.", "There's nothing saved for Kids' Corner.") }];
    await ops.remove(n);
    return [{ text: T(lang, "🗑️ పిల్లల ఆటల వివరాలన్నీ తీసేశాం. మళ్ళీ ఆడాలంటే: KIDS", "🗑️ Everything for Kids' Corner is deleted. To play again: KIDS") }];
  }
  // Our own list/button ids (KIDS_RIDDLE …) still work after the 15-minute window, e.g. from yesterday's menu.
  if (!fromPage && !isEntry(t) && !active && !/^KIDS_[A-Z]+$/.test(t)) return undefined;

  // Host clip: the host's own recorded show (re-uploaded so children can play it for 3 days).
  if (active && st.step === "host") {
    if ((m.kind === "audio" || m.kind === "video") && m.media) {
      const kind = m.kind;
      const id = await ops.keep(m.media.id, m.phoneNumberId, kind);
      await ops.save(n, { state: { ...st, step: undefined, title: undefined, until: undefined } });
      if (!id) return [{ text: T(lang, "క్లిప్ ఉంచలేకపోయాం (16 MB లోపు ఉండాలి). మళ్ళీ: KIDS SHOW <పేరు>", "We couldn't keep that clip (keep it under 16 MB). Again: KIDS SHOW <title>") }];
      await ops.addClip(n, st.title ?? "Show", kind, id);
      return [{ text: T(lang, `✅ "${st.title}" షో 3 రోజులు పిల్లల ఆటల మెనూలో ఉంటుంది.`, `✅ "${st.title}" is in the Kids' Corner menu for 3 days.`) }];
    }
    if (!isEntry(t)) return undefined;
  }

  // A child's photo / clip / voice during a game: a cheer, nothing downloaded or kept.
  if (media && active) {
    const [pte, pen] = PRAISE[(st.dc ?? 0) % PRAISE.length]!;
    const name = row?.nickname ? `, ${row.nickname}` : "";
    return [{ text: T(lang, `${pte}${name}! 🖍️ (ఫోటోలు, క్లిప్‌లు మేము ఉంచం, ఎవరికీ పంపం.)`, `${pen}${name}! 🖍️ (We never keep or share photos or clips.)`),
      buttons: nextBtns(lang, KB.draw, ["🎨 ఇంకో బొమ్మ", "🎨 Another drawing"]) }, kidsScreenBtn(lang, "draw")];
  }
  if (media) return undefined;

  const save = (patch: Partial<KidsRow>) => ops.save(n, patch);
  const day = todayIST(now);
  const plays = row?.day === day ? row.plays : 0;
  const left = Math.max(0, DAILY_LIMIT - plays);
  const keep = { rc: st.rc, mc: st.mc, dc: st.dc };

  // Consent first.
  if (!row?.consent_at) {
    if (active && st.step === "consent") {
      if (/^(1|yes|అవును|ఒప్పుకుంటాను|agree)$/i.test(t)) {
        await save({ consent_at: new Date(now).toISOString(), state: { step: "name", until: now + WINDOW } });
        return [{ text: T(lang, "🙏 ధన్యవాదాలు! పిల్లల ముద్దు పేరు పంపండి (ఉదా: చింటు). వద్దనుకుంటే: SKIP", "🙏 Thank you! Send your child's nickname (e.g. Chintu). Or send SKIP.") }];
      }
      if (/^(2|no|వద్దు)$/i.test(t)) { await ops.remove(n); return [{ text: T(lang, "సరే. ఏమీ ఉంచలేదు. 🙂", "OK. Nothing was kept. 🙂") }]; }
      if (GREET.test(t)) { await save({ state: {} }); return undefined; }
      return consentOut(lang);
    }
    await save({ state: { step: "consent", until: now + WINDOW } });
    return consentOut(lang);
  }

  const hasShow = !!(await ops.clip());
  const menu = async (pre?: Out[]) => {
    await save({ state: { ...keep, step: "menu", until: now + WINDOW }, day, plays });
    return [...(pre ?? []), menuOut(lang, row.nickname, left, hasShow)];
  };

  if (fromPage && !(st.step === fromPage.step && st.i === fromPage.i)) {
    return menu([{ text: T(lang, "🙂 ఆ ఆట అయిపోయింది. కొత్తది ఎంచుకో!", "🙂 That game is already over. Pick a new one!") }]);
  }
  if (active && st.step === "name" && !isEntry(t)) {
    const nick = /^(skip|వద్దు|0)$/i.test(t) ? null : t.replace(/[^\p{L}\p{M} ]/gu, "").trim().slice(0, 20) || null;
    await save({ nickname: nick });
    row.nickname = nick;
    return menu();
  }
  if (isEntry(t) || t === KB.menu) return menu();
  // v49: BACK goes one step back. In a game, 0 also goes back to the games menu (not Bye) — except in maths,
  // where 0 can be the answer.
  const inGame = active && (st.step === "riddle" || st.step === "math" || st.step === "draw");
  if (inGame && (isBack(t) || (t === "0" && st.step !== "math"))) return menu();
  if (isBack(t) && active && st.step === "menu") {
    await save({ state: keep, day, plays });
    return [{ text: T(lang, "👋 బై! మళ్ళీ ఆడాలంటే KIDS అని పంపండి. అన్ని సేవలకు: Hi", "👋 Bye! Send KIDS to play again. All services: Hi") }];
  }
  if ((isExit(t) && !(t === "0" && st.step === "math" && st.i !== undefined)) || t === KB.stop) {
    await save({ state: keep, day, plays });
    return [{ text: T(lang, "👋 బై! మళ్ళీ ఆడాలంటే KIDS అని పంపండి.", "👋 Bye! Send KIDS to play again.") }];
  }
  if (GREET.test(t) || t === "MY_STORE") { await save({ state: keep }); return undefined; }

  // Answers to a waiting riddle / maths puzzle.
  if (st.step === "riddle" && st.i !== undefined && !/^KIDS_/.test(t)) {
    const r = RIDDLES[st.i % RIDDLES.length]!;
    if (riddleRight(r, t)) {
      await save({ state: { ...keep, step: "menu", until: now + WINDOW } });
      const [pte, pen] = PRAISE[(st.rc ?? 0) % PRAISE.length]!;
      return [{ text: T(lang, `${pte} సరైన జవాబు: ${r.say_te}!`, `${pen} Right answer: ${r.say_en}!`), buttons: nextBtns(lang, KB.riddle, ["🧩 ఇంకో కథ", "🧩 Next riddle"]) }];
    }
    if ((st.tries ?? 0) < 1) {
      await save({ state: { ...st, tries: 1, until: now + WINDOW } });
      const again = await playScreen("riddle", st.i, lang, ops, left);
      return [{ text: T(lang, `🤔 దగ్గరకు వచ్చావు! సూచన: ${r.hint_te}\nమళ్ళీ ప్రయత్నించు.`, `🤔 Nice try! Hint: ${r.hint_en}\nTry again.`), buttons: [backBtn(lang)] }, ...(again ? [again] : [])];
    }
    await save({ state: { ...keep, step: "menu", until: now + WINDOW } });
    return [{ text: T(lang, `జవాబు: ${r.say_te}! 😄 తర్వాతది తప్పకుండా చెప్తావు.`, `It's ${r.say_en}! 😄 You'll get the next one.`), buttons: nextBtns(lang, KB.riddle, ["🧩 ఇంకో కథ", "🧩 Next riddle"]) }];
  }
  if (st.step === "math" && st.i !== undefined && !/^KIDS_/.test(t)) {
    const q = mathOf(st.i), got = numberIn(t);
    if (got === q.ans) {
      await save({ state: { ...keep, step: "menu", until: now + WINDOW } });
      const [pte, pen] = PRAISE[(st.mc ?? 0) % PRAISE.length]!;
      return [{ text: T(lang, `${pte} ${q.ans} సరైనది!`, `${pen} ${q.ans} is right!`), buttons: nextBtns(lang, KB.math, ["🔢 ఇంకో లెక్క", "🔢 Next puzzle"]) }];
    }
    if (got === null) return [{ text: T(lang, "అంకె పంపు (ఉదా: 7).", "Send a number (e.g. 7)."), buttons: [backBtn(lang)] }];
    if ((st.tries ?? 0) < 1) {
      await save({ state: { ...st, tries: 1, until: now + WINDOW } });
      const again = await playScreen("math", st.i, lang, ops, left);
      return [{ text: T(lang, "🤔 దాదాపు! వేళ్ళతో లెక్కపెట్టి మళ్ళీ చెప్పు ✋", "🤔 Almost! Count on your fingers and try again ✋"), buttons: [backBtn(lang)] }, ...(again ? [again] : [])];
    }
    await save({ state: { ...keep, step: "menu", until: now + WINDOW } });
    return [{ text: T(lang, `జవాబు ${q.ans}. 😄 తర్వాతది నీదే!`, `The answer is ${q.ans}. 😄 The next one is yours!`), buttons: nextBtns(lang, KB.math, ["🔢 ఇంకో లెక్క", "🔢 Next puzzle"]) }];
  }

  // Start a game (from the menu list, buttons or 1–4 while the menu is open).
  const pick = t === KB.riddle || (st.step === "menu" && t === "1") ? "riddle" : t === KB.math || (st.step === "menu" && t === "2") ? "math"
    : t === KB.draw || (st.step === "menu" && t === "3") ? "draw" : t === KB.show || (st.step === "menu" && t === "4") ? "show" : null;
  if (!pick) {
    if (st.step === "draw" && /^(done|finished|అయిపోయింది|గీశాను|గీసాను)$/i.test(t)) {
      const [pte, pen] = PRAISE[(st.dc ?? 0) % PRAISE.length]!;
      return [{ text: T(lang, `${pte} అమ్మా/నాన్నకు చూపించావా? 🖍️`, `${pen} Did you show it to your parent? 🖍️`), buttons: nextBtns(lang, KB.draw, ["🎨 ఇంకో బొమ్మ", "🎨 Another drawing"]) }];
    }
    return undefined;
  }
  if (left <= 0) {
    await save({ state: keep, day, plays });
    return [{ text: T(lang, `🌙 ఈ రోజుకి ${DAILY_LIMIT} ఆటలు అయిపోయాయి! ఇప్పుడు బయట ఆడుకో, పుస్తకం చదువు. రేపు మళ్ళీ కలుద్దాం! 👋`,
      `🌙 That's ${DAILY_LIMIT} games for today! Time to play outside or read a book. See you tomorrow! 👋`) }];
  }
  if (pick === "riddle") {
    const i = (st.rc ?? Math.floor(now / 86_400_000)) % RIDDLES.length, r = RIDDLES[i]!;
    await save({ state: { ...keep, rc: i + 1, step: "riddle", i, tries: 0, until: now + WINDOW }, day, plays: plays + 1 });
    const page = await playScreen("riddle", i, lang, ops, left - 1);
    if (page) return [page];
    return [{ text: T(lang, `🧩 ${r.te}\n(జవాబు టైప్ చేయి)`, `🧩 ${r.en}\n(Type your answer)`), buttons: playBtns(lang, KB.riddle, ["⏭️ వేరే కథ", "⏭️ Another riddle"]) }, kidsScreenBtn(lang, "riddle")];
  }
  if (pick === "math") {
    const i = st.mc ?? Math.floor(now / 86_400_000) % 50;
    const q = mathOf(i);
    await save({ state: { ...keep, mc: i + 1, step: "math", i, tries: 0, until: now + WINDOW }, day, plays: plays + 1 });
    const page = await playScreen("math", i, lang, ops, left - 1);
    if (page) return [page];
    return [{ text: `🔢 ${T(lang, q.te, q.en)}`, buttons: playBtns(lang, KB.math, ["⏭️ వేరే లెక్క", "⏭️ Another puzzle"]) }, kidsScreenBtn(lang, "maths")];
  }
  if (pick === "draw") {
    const i = (st.dc ?? Math.floor(now / 86_400_000)) % DRAW.length, [dte, den] = DRAW[i]!;
    await save({ state: { ...keep, dc: i + 1, step: "draw", until: now + WINDOW }, day, plays: plays + 1 });
    return [{ text: T(lang, `🎨 ఈ రోజు గీయి: ${dte}\nగీసాక అమ్మా/నాన్నకు చూపించు. కావాలంటే ఫోటో పంపు — మెచ్చుకుంటాం, ఫోటో ఉంచం.`,
      `🎨 Today, draw: ${den}\nWhen you finish, show your parent. You can send a photo — we'll cheer, and we don't keep it.`),
      buttons: playBtns(lang, KB.draw, ["⏭️ వేరే బొమ్మ", "⏭️ Another idea"]) }, kidsScreenBtn(lang, "draw")];
  }
  const clip = await ops.clip();
  if (!clip) return menu([{ text: T(lang, "🎬 ఈ రోజు షో ఇంకా లేదు. తర్వాత చూడు!", "🎬 No show today yet. Check again later!") }]);
  await save({ state: { ...keep, step: "menu", until: now + WINDOW }, day, plays: plays + 1 });
  return [{ text: `🎬 ${clip.title}` }, clip.kind === "video" ? { video: { id: clip.media_id } } : { audio: { id: clip.media_id } },
    { text: T(lang, "నచ్చిందా? 👏", "Did you like it? 👏"), buttons: [{ id: KB.menu, title: T(lang, "🏠 ఆటల మెనూ", "🏠 Games menu") }, { id: KB.show, title: T(lang, "⏭️ మళ్ళీ చూడు", "⏭️ Watch again") }] }];
}

/** Is a Kids' Corner game open for this number (its voice notes are then cheered, never sent to the voice service)? */
export async function kidsActive(n: string, ops: Pick<KidsOps, "get">, now = Date.now()): Promise<"kid" | "host" | null> {
  const r = await ops.get(n).catch(() => null);
  if (!r?.state?.step || (r.state.until ?? 0) <= now) return null;
  return r.state.step === "host" ? "host" : r.consent_at ? "kid" : null;
}
