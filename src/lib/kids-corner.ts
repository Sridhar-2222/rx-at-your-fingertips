// Kids' Corner on the screen (owner, 30 Nov 2026: "right from the screen you will have to develop everything … very child
// friendly and parent lovely"; "real people, real musical instruments, real friends … coming out of the screen").
// Same rules as the WhatsApp Kids' Corner (bot v38, whatsapp/smooth-responder-v36/kids.ts):
//   - the parent agrees first; nothing about the child is sent to us (no sign-in, no server calls);
//   - fixed games written here, no AI; riddles, drawing ideas and maths are COPIED from the bot (a test keeps them equal);
//   - photos and videos the family adds stay on this phone (lib/phone-papers.ts), never uploaded;
//   - 10 games a day, then "go and play outside"; no streaks, points or scores;
//   - every line is an invitation to do something real, never a lesson ("do, don't preach").
// Pure data and logic only; the screen is components/kids/*.

export type Two = { en: string; te: string };
const p = (en: string, te: string): Two => ({ en, te });

export const DAILY_LIMIT = 10;
/** The family's photos and videos for Kids' Corner live on this phone only, on this shelf (no account needed). */
export const KIDS_SHELF = "kids:this-phone";
export const OK_KEY = "rxf-kids-ok";
export const PLAYS_KEY = "rxf-kids-plays";
export const SHOW_KEY = "rxf-kids-show";

export type Riddle = { en: string; te: string; a: string[]; hint_en: string; hint_te: string; say_en: string; say_te: string };
// Copied from the bot (kids.ts); kids-corner.test.ts keeps them equal.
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

export const ITEMS: [string, string][] = [["మామిడిపండ్లు 🥭", "mangoes 🥭"], ["బంతులు ⚽", "balls ⚽"], ["పక్షులు 🐦", "birds 🐦"], ["పెన్సిళ్ళు ✏️", "pencils ✏️"], ["లడ్డూలు 🟡", "laddus 🟡"]];

/** A maths puzzle from a counter: the same puzzles as the bot (answers 0–18). */
export function mathOf(k: number): { te: string; en: string; ans: number; a: number; b: number; add: boolean; emoji: string } {
  const a = 2 + ((k * 7) % 8), b = 1 + ((k * 5) % (k % 2 ? a : 9)), [ite, ien] = ITEMS[k % ITEMS.length]!;
  const emoji = (ien.match(/\p{Extended_Pictographic}/u) ?? ["⭐"])[0]!;
  if (k % 2) return { te: `నీ దగ్గర ${a} ${ite} ఉన్నాయి. ${b} స్నేహితుడికి ఇచ్చావు. ఇంకా ఎన్ని ఉన్నాయి?`, en: `You have ${a} ${ien}. You give ${b} to a friend. How many are left?`, ans: a - b, a, b, add: false, emoji };
  return { te: `నీ దగ్గర ${a} ${ite} ఉన్నాయి. అమ్మ ఇంకా ${b} ఇచ్చింది. మొత్తం ఎన్ని?`, en: `You have ${a} ${ien}. Amma gives you ${b} more. How many now?`, ans: a + b, a, b, add: true, emoji };
}

/** Three answers to tap (children may not type): the right one + two near it, in a fixed shuffle. */
export function mathChoices(ans: number, k: number): number[] {
  const near = [ans + 1, ans - 1, ans + 2, ans - 2, ans + 3].filter((n) => n >= 0 && n <= 20);
  const others = [near[k % near.length]!, near[(k + 2) % near.length]!].filter((n, i, xs) => n !== ans && xs.indexOf(n) === i);
  while (others.length < 2) others.push(ans + 3 + others.length);
  return rotate([ans, ...others], k);
}

/** Three answers for a riddle: its own + two other riddles' answers, in a fixed shuffle. */
export function riddleChoices(i: number): { right: number; options: { en: string; te: string }[] } {
  const n = RIDDLES.length, r = RIDDLES[i % n]!;
  const a = RIDDLES[(i + 5) % n]!, b = RIDDLES[(i + 11) % n]!;
  const options = rotate([r, a, b], i).map((x) => ({ en: x.say_en, te: x.say_te }));
  return { right: options.findIndex((o) => o.en === r.say_en), options };
}

function rotate<T>(xs: T[], k: number): T[] {
  const s = ((k % xs.length) + xs.length) % xs.length;
  return [...xs.slice(s), ...xs.slice(0, s)];
}

/** India date (YYYY-MM-DD) for "today", so the day changes at midnight in India. */
export const todayIST = (now = Date.now()) => new Date(now + 5.5 * 3_600_000).toISOString().slice(0, 10);
/** Day number since 1 Jan 2026 (India), to pick "today's" item from a list. */
export const dayNo = (now = Date.now()) => Math.floor((Date.parse(todayIST(now)) - Date.parse("2026-01-01")) / 864e5);

/** Games left today from the stored count ("YYYY-MM-DD:n"); a new day starts again at 10. */
export function playsLeft(stored: string | null, today: string): number {
  const m = /^(\d{4}-\d{2}-\d{2}):(\d{1,3})$/.exec(stored ?? "");
  if (!m || m[1] !== today) return DAILY_LIMIT;
  return Math.max(0, DAILY_LIMIT - Number(m[2]));
}
export function playedOne(stored: string | null, today: string): string {
  return `${today}:${DAILY_LIMIT - playsLeft(stored, today) + 1}`;
}

/** Today's thing to do in the real world: invitations, one action each, safe with a parent nearby. */
export const THINGS: Two[] = [
  p("Plant one seed in a cup. Look at it every morning.", "ఒక కప్పులో ఒక విత్తనం నాటు. రోజూ పొద్దున చూడు."),
  p("Find 3 leaves of different shapes.", "మూడు వేర్వేరు ఆకారాల ఆకులు వెతుకు."),
  p("Go with Amma or Nanna to buy one vegetable. Count the change together.", "అమ్మ లేదా నాన్నతో వెళ్లి ఒక కూరగాయ కొను. చిల్లర కలిసి లెక్కపెట్టండి."),
  p("Fold your own clothes after the wash.", "ఉతికిన నీ బట్టలు నువ్వే మడతపెట్టు."),
  p("Make a paper boat and float it in a bucket of water.", "కాగితం పడవ చేసి బకెట్ నీళ్ళలో వదులు."),
  p("Ask Ammamma or Thatha which games they played as children. Play one.", "అమ్మమ్మ లేదా తాతయ్యను చిన్నప్పుడు ఏ ఆటలు ఆడారో అడుగు. ఒకటి ఆడు."),
  p("Find 3 birds you can see. Learn their names in Telugu and English.", "నీకు కనిపించే మూడు పక్షులను చూడు. వాటి పేర్లు తెలుగులో, ఇంగ్లీషులో తెలుసుకో."),
  p("Mark your height on the wall. Check again next month.", "గోడ మీద నీ ఎత్తు గుర్తు పెట్టు. వచ్చే నెల మళ్ళీ చూడు."),
  p("Water the plants. Count how many have flowers.", "మొక్కలకు నీళ్ళు పొయ్యి. ఎన్నింటికి పూలు ఉన్నాయో లెక్కపెట్టు."),
  p("Tie your shoelaces by yourself.", "నీ షూ లేసులు నువ్వే కట్టుకో."),
  p("Help set the plates for dinner. Count how many people will eat.", "రాత్రి భోజనానికి ప్లేట్లు పెట్టడంలో సాయం చెయ్యి. ఎంత మంది తింటారో లెక్కపెట్టు."),
  p("Sit outside for one quiet minute. How many different sounds can you hear?", "బయట ఒక్క నిమిషం నిశ్శబ్దంగా కూర్చో. ఎన్ని రకాల శబ్దాలు వినిపిస్తున్నాయి?"),
  p("Sort the vegetables in the kitchen by colour.", "వంటింట్లో కూరగాయలను రంగుల వారీగా వేరు చెయ్యి."),
  p("Find something round, something square and something soft at home.", "ఇంట్లో గుండ్రంగా ఉండేది, చతురస్రంగా ఉండేది, మెత్తగా ఉండేది వెతుకు."),
  p("Learn one song from Ammamma and sing it to someone.", "అమ్మమ్మ దగ్గర ఒక పాట నేర్చుకుని ఎవరికైనా పాడి వినిపించు."),
  p("Look at the moon tonight. Draw its shape tomorrow morning.", "ఈ రాత్రి చందమామను చూడు. రేపు పొద్దున దాని ఆకారం గీయి."),
];
export const thingOf = (day: number) => THINGS[((day % THINGS.length) + THINGS.length) % THINGS.length]!;

/** What the WhatsApp Channel shows each day of the week (0 = Sunday), and the child's part. */
export const WEEK: { theme: Two; part: Two; icon: string }[] = [
  { icon: "🗳️", theme: p("Choose next week's places", "వచ్చే వారం ఏం చూడాలో ఎంచుకోండి"), part: p("Vote with your family", "కుటుంబంతో కలిసి ఎంచుకో") },
  { icon: "🐘", theme: p("Animals, just to watch", "జంతువులు — చూస్తూ ఉండు"), part: p("Spot and count", "చూసి లెక్కపెట్టు") },
  { icon: "🧵", theme: p("People at work", "పని చేసే మనుషులు"), part: p("Copy one movement", "ఒక కదలికను అనుకరించు") },
  { icon: "🧪", theme: p("Teacher's minute", "టీచర్ నిమిషం"), part: p("Try it at home", "ఇంట్లో ప్రయత్నించు") },
  { icon: "🌊", theme: p("Nature: waterfall, forest, rain", "ప్రకృతి: జలపాతం, అడవి, వాన"), part: p("One quiet minute, then tell your family", "ఒక నిమిషం నిశ్శబ్దంగా చూసి, ఇంట్లో చెప్పు") },
  { icon: "👵", theme: p("Grandparents' story", "అమ్మమ్మ–తాతయ్య కథ"), part: p("Tell the story to someone at home", "ఆ కథను ఇంట్లో ఎవరికైనా చెప్పు") },
  { icon: "🥁", theme: p("Music and freeze dance", "సంగీతం, ఫ్రీజ్ డాన్స్"), part: p("Dance, and freeze when the music stops!", "డాన్స్ చెయ్యి, సంగీతం ఆగితే ఆగిపో!") },
];
export const weekdayIST = (now = Date.now()) => new Date(now + 5.5 * 3_600_000).getUTCDay();

/** Friends who pop out of the screen when the family has not added its own photos yet. */
export const FRIENDS: { icon: string; name: Two }[] = [
  { icon: "👵", name: p("Ammamma", "అమ్మమ్మ") },
  { icon: "🥁", name: p("Drummer", "డోలు అన్న") },
  { icon: "👧", name: p("Friend", "స్నేహితురాలు") },
  { icon: "🎻", name: p("Violin", "వయొలిన్") },
  { icon: "👦", name: p("Friend", "స్నేహితుడు") },
  { icon: "🐶", name: p("Puppy", "కుక్కపిల్ల") },
  { icon: "👴", name: p("Thatha", "తాతయ్య") },
  { icon: "🪈", name: p("Flute", "పిల్లనగ్రోవి") },
];

/** Playful dares the friends call out (friendly teasing, never hurtful); each opens a game. */
export type Game = "riddle" | "maths" | "draw" | "thing" | "watch";
export const DARES: { text: Two; game: Game }[] = [
  { game: "riddle", text: p("Bet you can't solve my riddle!", "నా పొడుపు కథ విప్పగలవా? చూద్దాం!") },
  { game: "maths", text: p("Count faster than me!", "నాకంటే వేగంగా లెక్కపెట్టు!") },
  { game: "draw", text: p("Draw something with me!", "నాతో కలిసి బొమ్మ గీయి!") },
  { game: "watch", text: p("Come, watch with me!", "రా, నాతో కలిసి చూడు!") },
  { game: "thing", text: p("I did today's thing. Did you?", "నేను ఈ రోజు పని చేశా. నువ్వు?") },
  { game: "riddle", text: p("Ha! This one is too hard for you!", "హహ! ఇది నీకు కష్టం!") },
  { game: "maths", text: p("I have more mangoes than you!", "నా దగ్గర నీకంటే ఎక్కువ మామిడిపండ్లు!") },
  { game: "draw", text: p("My drawing is better! Show me yours!", "నా బొమ్మే బాగుంది! నీది చూపించు!") },
];
export const dareOf = (k: number) => DARES[((k % DARES.length) + DARES.length) % DARES.length]!;

export const CHEERS: Two[] = [p("Wonderful!", "అద్భుతం!"), p("Super!", "సూపర్!"), p("Great job!", "భలే!"), p("So clever!", "చాలా తెలివి!")];
export const cheerOf = (k: number) => CHEERS[((k % CHEERS.length) + CHEERS.length) % CHEERS.length]!;

/** A YouTube video id from a link the parent pastes (watch, youtu.be, live, shorts, embed), or null. */
export function youtubeId(link: string): string | null {
  const s = link.trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  let u: URL;
  try { u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`); } catch { return null; }
  const host = u.hostname.replace(/^(www|m)\./, "");
  let id: string | null = null;
  if (host === "youtu.be") id = u.pathname.split("/")[1] ?? null;
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const m = /^\/(?:live|shorts|embed)\/([\w-]{11})/.exec(u.pathname);
    id = m ? m[1]! : u.pathname === "/watch" ? u.searchParams.get("v") : null;
  }
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}
/** The player address: YouTube's no-cookie player, no related videos from other channels at the end. */
export const youtubeEmbed = (id: string) => `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&playsinline=1`;

/** Every word on the screen, English + Telugu. */
export const kidsUi = {
  title: p("Kids' Corner", "పిల్లల ఆటలు"),
  metaDesc: p("Riddles, counting, drawing, music and real things to do. Played with a parent. Nothing leaves this phone.", "పొడుపు కథలు, లెక్కలు, బొమ్మలు, సంగీతం, నిజమైన పనులు. తల్లిదండ్రులతో కలిసి. ఏదీ ఈ ఫోన్ దాటి పోదు."),
  // Parent gate
  gateTitle: p("For Amma and Nanna first", "ముందు అమ్మ, నాన్నకు"),
  gate1: p("Fun things for children to do WITH you: riddles, counting, drawing, music, and one real thing to do each day.", "పిల్లలు మీతో కలిసి చేసే సరదా పనులు: పొడుపు కథలు, లెక్కలు, బొమ్మలు, సంగీతం, రోజుకో నిజమైన పని."),
  gate2: p("Nothing about your child is sent to us. No name, no sign-in. Photos and videos you add stay on this phone only.", "మీ పిల్లల గురించి ఏదీ మాకు రాదు. పేరు అక్కరలేదు, సైన్-ఇన్ లేదు. మీరు పెట్టే ఫోటోలు, వీడియోలు ఈ ఫోన్‌లోనే ఉంటాయి."),
  gate3: p("10 games a day, then we say: go and play outside.", "రోజుకు 10 ఆటలు. తర్వాత: బయటకు వెళ్లి ఆడుకో అంటాం."),
  gateYes: p("I am the parent. Let's play!", "నేను తల్లి/తండ్రిని. ఆడదాం!"),
  // Home
  left: p("games left today", "ఆటలు మిగిలాయి ఈ రోజు"),
  tapFriend: p("Tap a friend!", "స్నేహితుడిని నొక్కు!"),
  riddle: p("Riddle", "పొడుపు కథ"),
  maths: p("Counting", "లెక్కలు"),
  draw: p("Draw", "బొమ్మ"),
  music: p("Music", "సంగీతం"),
  thing: p("Today's thing", "ఈ రోజు పని"),
  watch: p("Watch", "చూద్దాం"),
  friends: p("My people", "నా వాళ్ళు"),
  home: p("Home", "హోమ్"),
  back: p("Back", "వెనక్కి"),
  listen: p("Listen", "విను"),
  // Games
  hint: p("Hint", "క్లూ"),
  next: p("One more", "ఇంకొకటి"),
  tryAgain: p("Not that one. Try again!", "అది కాదు. మళ్ళీ ప్రయత్నించు!"),
  answerIs: p("It is", "జవాబు"),
  drawThis: p("Take paper and colours. Draw:", "కాగితం, రంగులు తీసుకో. గీయి:"),
  drawShow: p("Show it to someone at home!", "ఇంట్లో ఎవరికైనా చూపించు!"),
  drawAnother: p("Another idea", "ఇంకో ఆలోచన"),
  thingDone: p("I did it!", "చేశాను!"),
  thingTomorrow: p("A new one comes tomorrow.", "రేపు కొత్తది వస్తుంది."),
  musicTap: p("Tap to play. Make your own tune!", "నొక్కి వాయించు. నీ సొంత రాగం చెయ్యి!"),
  freeze: p("Freeze dance", "ఫ్రీజ్ డాన్స్"),
  freezeHow: p("Dance when the drum plays. Freeze when it stops!", "డోలు మోగితే డాన్స్. ఆగితే కదలకు!"),
  freezeGo: p("Dance!", "డాన్స్!"),
  freezeStop: p("FREEZE!", "ఆగు!"),
  stop: p("Stop", "ఆపు"),
  outside: p("That's 10 games today. Now go and play outside!", "ఈ రోజు 10 ఆటలు అయ్యాయి. ఇప్పుడు బయటకు వెళ్లి ఆడుకో!"),
  outside2: p("Come back tomorrow.", "రేపు మళ్ళీ రా."),
  // Watch
  todayTheme: p("Today in our Channel", "ఈ రోజు మన ఛానెల్‌లో"),
  yourPart: p("Your part", "నీ వంతు"),
  myVideos: p("Our videos (on this phone)", "మన వీడియోలు (ఈ ఫోన్‌లో)"),
  noVideos: p("No videos yet. Amma or Nanna can add some below.", "ఇంకా వీడియోలు లేవు. అమ్మ లేదా నాన్న కింద పెట్టవచ్చు."),
  show: p("Show", "షో"),
  // Friends
  noPeople: p("Add photos of Ammamma, Thatha, friends, a pet or an instrument. They will pop out and play!", "అమ్మమ్మ, తాతయ్య, స్నేహితులు, పెంపుడు జంతువు లేదా వాయిద్యం ఫోటోలు పెట్టండి. వాళ్ళే బయటకు వచ్చి ఆడతారు!"),
  // Parent corner
  parent: p("For parents", "తల్లిదండ్రుల కోసం"),
  addPhoto: p("Add photos (people, pets, instruments)", "ఫోటోలు పెట్టండి (మనుషులు, పెంపుడు జంతువులు, వాయిద్యాలు)"),
  whose: p("Whose photo? (optional, e.g. Ammamma)", "ఎవరి ఫోటో? (ఐచ్ఛికం, ఉదా. అమ్మమ్మ)"),
  addVideo: p("Add videos (your own or from WhatsApp)", "వీడియోలు పెట్టండి (మీవి లేదా WhatsApp నుండి)"),
  camera: p("Camera", "కెమెరా"),
  gallery: p("Gallery", "గ్యాలరీ"),
  record: p("Record", "రికార్డ్"),
  onPhone: p("Kept on this phone only. Never uploaded. Uses this phone's space:", "ఈ ఫోన్‌లోనే ఉంటాయి. ఎక్కడికీ అప్‌లోడ్ కావు. ఈ ఫోన్‌లో వాడిన స్థలం:"),
  remove: p("Remove", "తీసేయి"),
  refused: p("Only photos and videos can be added here.", "ఇక్కడ ఫోటోలు, వీడియోలు మాత్రమే పెట్టవచ్చు."),
  full: p("This phone has no space left for more. Remove some first.", "ఈ ఫోన్‌లో ఇంక స్థలం లేదు. ముందు కొన్ని తీసేయండి."),
  showLink: p("Today's show: paste the YouTube link from the Channel", "ఈ రోజు షో: ఛానెల్‌లోని YouTube లింక్ ఇక్కడ పేస్ట్ చేయండి"),
  showSave: p("Save", "సేవ్"),
  showBad: p("That is not a YouTube link.", "ఇది YouTube లింక్ కాదు."),
  showClear: p("Remove the show", "షో తీసేయి"),
  showData: p("The show plays from YouTube and uses your mobile data (about 300 MB an hour on Data saver).", "షో YouTube నుండి వస్తుంది, మీ మొబైల్ డేటా వాడుతుంది (Data saver లో గంటకు సుమారు 300 MB)."),
  share: p("Share", "షేర్"),
  wipe: p("Delete everything Kids' Corner keeps on this phone", "పిల్లల ఆటలు ఈ ఫోన్‌లో ఉంచినవన్నీ తీసేయి"),
  wipeAsk: p("Delete all photos, videos and settings of Kids' Corner from this phone?", "పిల్లల ఆటల ఫోటోలు, వీడియోలు, సెట్టింగులు అన్నీ ఈ ఫోన్ నుండి తీసేయాలా?"),
  wiped: p("Deleted.", "తీసేశాం."),
  onWhatsApp: p("Also on WhatsApp: send KIDS to Bharose AI", "WhatsAppలో కూడా: Bharose AI కు KIDS అని పంపండి"),
  lang: p("తెలుగు", "English"),
};
