// నాకు పని కావాలి — daily work for workers with no qualifications (owner, 12 Dec 2026). Everything inside WhatsApp:
// the worker only taps (or says it in a voice note; buttons come back when the voice is not understood). One screen,
// one question, at most 3 reply buttons, a list for work types (10 rows max, the rest under "ఇంకా పనులు").
//   1 work type → 2 village (location pin or say the village) → 3 when (today / tomorrow / every day) → 4 saved.
//   Later visits: "నేను ఈరోజు పనికి రెడీగా ఉన్నాను" · "ఈరోజు పనులు" · "పని రకం మార్చండి". Name/village/work asked once.
// Name = the WhatsApp profile name (never asked). No job is matched yet: "jobs" answers honestly that we will tell them.
// Pure logic: every database call goes through PnOps (pn_*_svc functions, migration 20261212120000_pani_workers).
import { personFrom } from "./details.ts";
import type { Inbound, Lang, Out } from "./bot.ts";

export type Work = "build" | "paint" | "carpenter" | "electric" | "plumb" | "farm" | "loading" | "house" | "cook" | "shop" | "any" | "other"
  | "driver" | "welder" | "tiles" | "tailor" | "watchman" | "garden" | "clean" | "delivery" | "mechanic" | "ac" | "catering" | "tent" | "cattle" | "care"
  | "rodbend" | "pop" | "glass" | "borewell" | "granite" | "brick" | "quarry" | "tractor" | "jcb" | "cotton" | "spray" | "poultry" | "fish" | "beedi" | "weaver" | "barber" | "iron" | "beauty" | "mobile" | "photo" | "computer" | "petrol" | "packing" | "sales" | "puncture";
export type Avail = "today" | "tomorrow" | "daily";
export type Step = "work" | "work2" | "village" | "village_say" | "avail" | "detail";
export type Category = "qualified" | "professional" | "business";
export type PnMe = { known: boolean; name?: string | null; work?: Work | null; village?: string | null; has_loc?: boolean;
  avail?: Avail | null; age?: number | null; area?: string | null; category?: Category | null; detail?: string | null; step?: Step | null; ready_today?: boolean; no_work_today?: boolean; registered?: boolean };
export type PnSave = Partial<{ name: string | null; age: number; area: string; work: Work; village: string | null; lat: number; lng: number; avail: Avail;
  step: Step | null; ready: true; no_work: true; category: Category; detail: string }>;
/** v122: board = the open "పనివారు కావాలి" alerts near this worker as one list (null = none, or not set up). */
export type PnOps = { me(n: string): Promise<PnMe>; save(n: string, p: PnSave): Promise<{ ok: boolean; reason?: string }>;
  board?(n: string, l: Lang, head?: string, work?: Work): Promise<Out | null> };

export const PB = { start: "PN_START", more: "PN_MORE", loc: "PN_LOC", say: "PN_SAY", ready: "PN_READY", jobs: "PN_JOBS",
  change: "PN_CHANGE", none: "PN_NONE", more3: "PN_MORE3" } as const;
const WORK_TAP = /^PN_W:([a-z]+)$/;
const AVAIL_TAP = /^PN_A:(today|tomorrow|daily)$/;

export const WORKS: { id: Work; te: string; en: string; words: RegExp }[] = [
  { id: "build", te: "🧱 కట్టడం పని", en: "🧱 Building work", words: /(కట్టడ|మేస్త్రీ|తాపీ|సెంట్రింగ్|building|construction|mason)/iu },
  { id: "paint", te: "🎨 పెయింటింగ్", en: "🎨 Painting", words: /(పెయింట|రంగు|paint)/iu },
  { id: "carpenter", te: "🪚 వడ్రంగి పని", en: "🪚 Carpentry", words: /(వడ్రంగ|కార్పెంట|carpent)/iu },
  { id: "electric", te: "💡 ఎలక్ట్రికల్", en: "💡 Electrical", words: /(ఎలక్ట్రి|కరెంట్|electric)/iu },
  { id: "plumb", te: "🚰 ప్లంబింగ్", en: "🚰 Plumbing", words: /(ప్లంబ|నల్లా|పైపు|plumb)/iu },
  { id: "farm", te: "🌾 పొలం పని", en: "🌾 Farm work", words: /(పొలం|వ్యవసాయ|కూలీ పని|నాట్లు|కోత|farm|field)/iu },
  { id: "loading", te: "📦 లోడింగ్ / అన్‌లోడింగ్", en: "📦 Loading / unloading", words: /(లోడ|హమాలీ|బస్తా|loading|unloading|hamali)/iu },
  { id: "house", te: "🧹 ఇంటి పని", en: "🧹 House work", words: /(ఇంటి పని|పనిమనిషి|house ?work|maid)/iu },
  { id: "cook", te: "🍳 వంట / హోటల్", en: "🍳 Cooking / hotel", words: /(వంట|హోటల్|cook|hotel|kitchen)/iu },
  { id: "shop", te: "🏪 షాప్ పని", en: "🏪 Shop work", words: /(షాప్|దుకాణ|కొట్టు|shop)/iu },
  // v122 (owner, 12 Dec 2026: "20-25 list"): 14 more work types, on pages 2 and 3.
  { id: "driver", te: "🚙 డ్రైవర్", en: "🚙 Driver", words: /(డ్రైవర్|driver|driving)/iu },
  { id: "welder", te: "🔥 వెల్డింగ్", en: "🔥 Welding", words: /(వెల్డ|weld)/iu },
  { id: "tiles", te: "🟫 టైల్స్ / మార్బుల్", en: "🟫 Tiles / marble", words: /(టైల్|మార్బుల్|tile|marble)/iu },
  { id: "tailor", te: "🧵 టైలరింగ్", en: "🧵 Tailoring", words: /(టైలర|దర్జీ|కుట్టు|tailor|stitch)/iu },
  { id: "watchman", te: "🛡️ వాచ్‌మెన్", en: "🛡️ Watchman", words: /(వాచ్|కాపలా|watchman|security)/iu },
  { id: "garden", te: "🌳 తోట పని", en: "🌳 Gardening", words: /(తోట|గార్డెన|garden)/iu },
  { id: "clean", te: "🧽 క్లీనింగ్", en: "🧽 Cleaning", words: /(క్లీనింగ|శుభ్రం|ఇల్లు శుభ్ర|clean)/iu },
  { id: "delivery", te: "🛵 డెలివరీ", en: "🛵 Delivery", words: /(డెలివరీ|delivery)/iu },
  { id: "mechanic", te: "🔧 మెకానిక్", en: "🔧 Mechanic", words: /(మెకానిక్|బైక్ రిపేర్|mechanic)/iu },
  { id: "ac", te: "❄️ AC / ఫ్రిజ్ రిపేర్", en: "❄️ AC / fridge repair", words: /(\bac\b|ఏసీ|ఫ్రిజ్|fridge)/iu },
  { id: "catering", te: "🍲 క్యాటరింగ్ / వడ్డన", en: "🍲 Catering / serving", words: /(క్యాటరింగ|వడ్డన|catering|waiter|serving)/iu },
  { id: "tent", te: "⛺ టెంట్ / డెకరేషన్", en: "⛺ Tent / decoration", words: /(టెంట్|డెకరేష|tent|decorat)/iu },
  { id: "cattle", te: "🐄 పశువుల పని", en: "🐄 Cattle care", words: /(పశువ|ఆవుల|గేదె|cattle|dairy)/iu },
  { id: "care", te: "👶 పిల్లలు / పెద్దల సంరక్షణ", en: "👶 Child / elder care", words: /(పిల్లల|వృద్ధ|ఆయా|baby ?sit|nanny|elder ?care)/iu },
  // v122 (owner, 12 Dec 2026: "25 more jobs"): 25 more types on pages 4-6.
  { id: "rodbend", te: "🔩 రాడ్ బెండింగ్", en: "🔩 Rod bending", words: /(రాడ్ బెండ|బార్ బెండ|rod ?bend|bar ?bend)/iu },
  { id: "pop", te: "🏠 POP / సీలింగ్", en: "🏠 POP / false ceiling", words: /(పీఓపీ|సీలింగ్|\bpop\b|ceiling)/iu },
  { id: "glass", te: "🪟 గ్లాస్ / అల్యూమినియం", en: "🪟 Glass / aluminium", words: /(గ్లాస్|అద్దాల|అల్యూమిని|glass|alumin)/iu },
  { id: "borewell", te: "🕳️ బోర్‌వెల్ పని", en: "🕳️ Borewell work", words: /(బోర్|borewell|bore ?well)/iu },
  { id: "granite", te: "🪨 గ్రానైట్ పని", en: "🪨 Granite work", words: /(గ్రానైట్|granite)/iu },
  { id: "brick", te: "🧱 ఇటుక బట్టీ", en: "🧱 Brick kiln", words: /(ఇటుక|బట్టీ|brick)/iu },
  { id: "quarry", te: "⛏️ క్వారీ / రాళ్ల పని", en: "⛏️ Quarry / stone", words: /(క్వారీ|రాళ్ల|quarry|stone)/iu },
  { id: "tractor", te: "🚜 ట్రాక్టర్ పని", en: "🚜 Tractor work", words: /(ట్రాక్టర్|tractor)/iu },
  { id: "jcb", te: "🏗️ JCB ఆపరేటర్", en: "🏗️ JCB operator", words: /(జేసీబీ|\bjcb\b|excavator)/iu },
  { id: "cotton", te: "☁️ పత్తి ఏరడం", en: "☁️ Cotton picking", words: /(పత్తి|cotton)/iu },
  { id: "spray", te: "🌿 స్ప్రే పని", en: "🌿 Crop spraying", words: /(స్ప్రే|spray)/iu },
  { id: "poultry", te: "🐔 కోళ్ల ఫారం", en: "🐔 Poultry farm", words: /(కోళ్ల|కోడి|poultry|chicken)/iu },
  { id: "fish", te: "🐟 చేపల పని", en: "🐟 Fish work", words: /(చేపల|fish)/iu },
  { id: "beedi", te: "🚬 బీడీ పని", en: "🚬 Beedi rolling", words: /(బీడీ|beedi|bidi)/iu },
  { id: "weaver", te: "🧶 చేనేత / మగ్గం", en: "🧶 Handloom weaving", words: /(చేనేత|మగ్గం|weav|handloom)/iu },
  { id: "barber", te: "💈 బార్బర్ / సెలూన్", en: "💈 Barber / salon", words: /(క్షవర|బార్బర్|సెలూన్|barber|salon)/iu },
  { id: "iron", te: "👔 ఇస్త్రీ / లాండ్రీ", en: "👔 Ironing / laundry", words: /(ఇస్త్రీ|లాండ్రీ|ironing|laundry)/iu },
  { id: "beauty", te: "💄 బ్యూటీ పార్లర్", en: "💄 Beauty parlour", words: /(బ్యూటీ|పార్లర్|beauty|parlou?r)/iu },
  { id: "mobile", te: "📱 మొబైల్ రిపేర్", en: "📱 Mobile repair", words: /(మొబైల్|ఫోన్ రిపేర్|mobile|phone repair)/iu },
  { id: "photo", te: "📷 ఫోటో / వీడియో", en: "📷 Photo / video", words: /(ఫోటో|వీడియో|photo|video)/iu },
  { id: "computer", te: "💻 కంప్యూటర్ / DTP", en: "💻 Computer / DTP", words: /(కంప్యూటర్|డీటీపీ|computer|\bdtp\b|data entry)/iu },
  { id: "petrol", te: "⛽ పెట్రోల్ బంక్", en: "⛽ Petrol bunk", words: /(పెట్రోల్|బంక్|petrol|fuel)/iu },
  { id: "packing", te: "📦 ప్యాకింగ్ పని", en: "📦 Packing work", words: /(ప్యాకింగ్|packing)/iu },
  { id: "sales", te: "🗣️ సేల్స్ / మార్కెటింగ్", en: "🗣️ Sales / marketing", words: /(సేల్స్|మార్కెటింగ్|sales|marketing)/iu },
  { id: "puncture", te: "🛞 టైర్ / పంక్చర్", en: "🛞 Tyre / puncture", words: /(పంక్చర్|టైర్|puncture|tyre|tire)/iu },
  { id: "any", te: "👍 ఏ పని అయినా", en: "👍 Any work", words: /(ఏ పని అయినా|ఏదైనా|any ?work|anything)/iu },
  { id: "other", te: "➕ వేరే పని", en: "➕ Other work", words: /(వేరే పని|other ?work)/iu },
];
// v119 (owner, 12 Dec 2026: "one screen, few options"): five taps only; every other work type still works by voice or typing.
// v122: three pages of 9 (WhatsApp lists show at most 10 rows); "➕ ఇంకా పనులు" opens the next page.
const FIRST: Work[] = ["build", "farm", "loading", "house", "paint", "carpenter", "electric", "plumb", "cook"];
const SECOND: Work[] = ["shop", "driver", "welder", "tiles", "tailor", "watchman", "garden", "clean", "delivery"];
const THIRD: Work[] = ["mechanic", "ac", "catering", "tent", "cattle", "care", "rodbend", "pop", "glass"];
// Pages of 9 + "➕ ఇంకా పనులు" (WhatsApp lists hold at most 10 rows); "any" and "other" close the last page.
export const PAGES: Work[][] = [FIRST, SECOND, THIRD,
  ["borewell", "granite", "brick", "quarry", "tractor", "jcb", "cotton", "spray", "poultry"],
  ["fish", "beedi", "weaver", "barber", "iron", "beauty", "mobile", "photo", "computer"],
  ["petrol", "packing", "sales", "puncture", "any", "other"]];
/** The "more" row on page k opens page k+1: PN_MORE (page 2), PN_MORE3, PN_MORE4 … */
const moreId = (k: number) => (k === 0 ? PB.more : `PN_MORE${k + 2}`);
const pageList = (l: Lang, k: number): Out => workList(l, PAGES[k], k < PAGES.length - 1 ? moreId(k) : false);
const AVAILS: { id: Avail; te: string; en: string; words: RegExp }[] = [
  { id: "today", te: "ఈరోజు", en: "Today", words: /(ఈ ?రోజు|ఇవాళ|ఇప్పుడే|today|now)/iu },
  { id: "tomorrow", te: "రేపు", en: "Tomorrow", words: /(రేపు|tomorrow)/iu },
  { id: "daily", te: "ప్రతి రోజు", en: "Every day", words: /(ప్రతి ?రోజు|రోజూ|daily|every ?day)/iu },
];

const T = (l: Lang, te: string, en: string) => (l === "te" ? te : en);
const workName = (l: Lang, w?: Work | null) => { const x = WORKS.find((k) => k.id === w); return x ? T(l, x.te, x.en) : "—"; };
const availName = (l: Lang, a?: Avail | null) => { const x = AVAILS.find((k) => k.id === a); return x ? T(l, x.te, x.en) : "—"; };

/** Words that open the flow (typed or heard). */
export const isStart = (t: string) =>
  /^(నాకు )?పని కావాలి$|^పని$|^కూలీ ?పని$|^రోజు ?కూలీ$|^(i )?(want|need) (a )?work$|^daily work$|^pani$|^kooli$|^(मुझे )?काम चाहिए$|^मुझे काम$|^काम$/iu.test(t.trim());
const isGreeting = (t: string) => /^(hi+|hello|hey|namaste|start|menu|0|నమస్తే|హాయ్|హలో)$/iu.test(t.trim());

/** A spoken/typed answer → one work type, only when exactly one matches. */
export function workFrom(t: string): Work | null {
  const hits = WORKS.filter((w) => w.words.test(t));
  return hits.length === 1 ? hits[0].id : null;
}
export function availFrom(t: string): Avail | null {
  const hits = AVAILS.filter((a) => a.words.test(t));
  return hits.length === 1 ? hits[0].id : null;
}
/** A village name said or typed: 2-40 letters, no digits or links. */
export function villageFrom(t: string): string | null {
  const v = t.trim().replace(/^(మా ఊరు|ఊరు|నా ఊరు|village|my village)\s*[:\-]?\s*/iu, "").replace(/[.!।]+$/u, "").trim();
  if (v.length < 2 || v.length > 40 || /[0-9@/]|https?:/i.test(v)) return null;
  return v;
}

/** v121 (owner, 12 Dec 2026: "split by the words people use"): నాకు పని కావాలి = the simple worker list at once;
 *  ఉద్యోగం కావాలి / job కావాలి = Jobs (Qualified, Professional, Business). Fixed replies, no AI. */
export const JOB_WORDS = /^(నాకు )?పని కావాలి$|^(naaku |naku |nanaku )?pani (kavali|kaavali|kavaali)$/iu;
export const NAUKRI_WORDS = /^(నాకు )?(ఉద్యోగం|జాబ్|job) కావాలి$|^(naaku |naku )?(udyogam|udyogamu|job) (kavali|kaavali|kavaali)$|^(i )?(want|need) (a )?job$|^(मुझे )?नौकरी चाहिए$/iu;
export const instantWorkList = (l: Lang): Out => workList(l, FIRST, true);
const CATS: { id: Category; te: string; en: string; ask: [string, string] }[] = [
  { id: "qualified", te: "🎓 చదువుతో ఉద్యోగం", en: "🎓 Qualified job", ask: [
    "🎓 మీ చదువు, మీకు కావాల్సిన ఉద్యోగం చెప్పండి.\n(ఉదా: \"Degree, accounts ఉద్యోగం\" / \"ITI, electrician\" / \"Nursing\")\n\nVoice లో లేదా రాసి పంపండి.",
    "🎓 Tell us your education and the job you want.\n(e.g. \"Degree, accounts job\" / \"ITI, electrician\" / \"Nursing\")\n\nSend by voice or text."] },
  { id: "professional", te: "💼 ప్రొఫెషనల్", en: "💼 Professional", ask: [
    "💼 మీ వృత్తి ఏమిటి?\n(ఉదా: డాక్టర్, లాయర్, CA, ఇంజనీర్, టీచర్)\n\nVoice లో లేదా రాసి పంపండి.",
    "💼 What is your profession?\n(e.g. doctor, lawyer, CA, engineer, teacher)\n\nSend by voice or text."] },
  { id: "business", te: "🤝 వ్యాపార అవకాశాలు", en: "🤝 Business opportunities", ask: [
    "🤝 ఏ వ్యాపార అవకాశం కావాలి?\n(ఉదా: షాప్, సప్లై, పార్ట్‌నర్, ఫ్రాంచైజ్)\n\nVoice లో లేదా రాసి పంపండి.",
    "🤝 What business opportunity do you want?\n(e.g. shop, supply, partner, franchise)\n\nSend by voice or text."] },
];
const CAT_TAP = /^NK_C:(qualified|professional|business)$/;
export const jobsMenu = (l: Lang): Out => ({
  text: T(l, "💼 ఉద్యోగాలు\n\nఏ రకం ఉద్యోగం? నొక్కండి.", "💼 Jobs\n\nWhat kind of job? Tap one."),
  list: { button: T(l, "ఎంచుకోండి", "Choose"), rows: CATS.map((c) => ({ id: `NK_C:${c.id}`, title: T(l, c.te, c.en).slice(0, 24) })) },
});
const catName = (l: Lang, c?: Category | null) => { const x = CATS.find((k) => k.id === c); return x ? T(l, x.te, x.en) : ""; };
const workList = (l: Lang, ids: Work[], more: boolean | string): Out => ({
  text: T(l, "👷 ఏం పని చేస్తారు?\n\nనొక్కండి, లేదా voice లో చెప్పండి.",
    "👷 I want work\n\nWhat work do you do?\n\nTap below to choose, or say it in a voice note."),
  list: { button: T(l, "పని ఎంచుకోండి", "Choose work"), rows: [
    ...ids.map((id) => ({ id: `PN_W:${id}`, title: workName(l, id).slice(0, 24) })),
    ...(more ? [{ id: typeof more === "string" ? more : PB.more, title: T(l, "➕ ఇంకా పనులు", "➕ More work types") }] : []),
  ] },
});
/** v123 (owner, 12 Dec 2026): name, age, village/area in ONE voice or typed message; the name defaults to WhatsApp's. */
const villageAsk = (l: Lang): Out => ({
  text: T(l, "👤 మీ పేరు, వయసు, ఊరు / ఏరియా ఒకే message లో చెప్పండి.\n(ఉదా: రమేష్, 32, కరీంనగర్ మంకమ్మతోట)\n\n🎤 Voice లో లేదా ✍️ రాసి పంపండి.",
    "👤 Send your name, age, village / area in ONE message.\n(e.g. Ramesh, 32, Karimnagar Mankammathota)\n\n🎤 Voice note or ✍️ typed."),
  buttons: [{ id: PB.loc, title: T(l, "📍 నా లొకేషన్", "📍 My location") }, { id: PB.say, title: T(l, "🎤 ఊరి పేరు చెప్తా", "🎤 Say village") }],
});
const availAsk = (l: Lang): Out => ({
  text: T(l, "🗓️ మీరు ఎప్పుడు పనికి వస్తారు?", "🗓️ When can you come to work?"),
  buttons: AVAILS.map((a) => ({ id: `PN_A:${a.id}`, title: T(l, a.te, a.en) })),
});
const place = (l: Lang, me: PnMe) => (me.village ? [me.village, me.area].filter(Boolean).join(", ") : null) ?? (me.has_loc ? T(l, "📍 మీ లొకేషన్", "📍 Your location") : "—");
const savedOut = (l: Lang, me: PnMe): Out => ({
  text: T(l,
    `✅ మీ వివరాలు నమోదయ్యాయి\n\n${me.name ? `👤 ${me.name}${me.age ? ` · ${me.age} ఏళ్ళు` : ""}\n` : ""}🛠️ పని: ${me.category ? `${catName(l, me.category)} · ${me.detail ?? ""}` : workName(l, me.work)}\n📍 ఊరు: ${place(l, me)}\n🗓️ ఎప్పుడు: ${availName(l, me.avail)}\n\nకొత్త పని అవకాశాలు చూడటానికి తర్వాత మళ్లీ "పని" అని పంపండి.`,
    `✅ Your details are saved\n\n🛠️ Work: ${me.category ? `${catName(l, me.category)} · ${me.detail ?? ""}` : workName(l, me.work)}\n📍 Village: ${place(l, me)}\n🗓️ When: ${availName(l, me.avail)}\n\nTo see new work later, send "work" again.`),
  buttons: [{ id: PB.jobs, title: T(l, "💼 పని అవకాశాలు", "💼 Jobs") }, { id: PB.none, title: T(l, "🙅 ఈరోజు పని వద్దు", "🙅 No work today") }],
});
export const homeOut = (l: Lang, me: PnMe): Out => ({
  text: T(l, `👷 ${me.name ? me.name + " గారు, " : ""}మీ పని: ${workName(l, me.work)} · ${place(l, me)}`,
    `👷 ${me.name ? me.name + ", " : ""}your work: ${workName(l, me.work)} · ${place(l, me)}`),
  buttons: [{ id: PB.ready, title: T(l, "✅ ఈరోజు రెడీ", "✅ Ready today") }, { id: PB.jobs, title: T(l, "💼 ఈరోజు పనులు", "💼 Today's jobs") },
    { id: PB.change, title: T(l, "🔁 పని రకం మార్చు", "🔁 Change work") }],
});
const readyOut = (l: Lang): Out => ({
  text: T(l, "✅ సరే. మీరు ఈరోజు పనికి అందుబాటులో ఉన్నట్లు నమోదు చేశాము.\n\n🔁 దగ్గర్లో పని చూడటానికి “పని” అని పంపండి.",
    "✅ OK. We noted that you are available for work today.\n\n🔁 To see work nearby, send “work”."),
  buttons: [{ id: PB.change, title: T(l, "🔁 పని రకం మార్చు", "🔁 Change work") }],
});
const jobsOut = (l: Lang): Out => ({
  text: T(l, "💼 ఇప్పుడు మీ దగ్గర్లో పని ఇంకా లేదు. తర్వాత మళ్లీ “పని” అని పంపి చూడండి.",
    "💼 No work in your area yet. Please check again later: send “work”."),
  buttons: [{ id: PB.ready, title: T(l, "✅ ఈరోజు రెడీ", "✅ Ready today") }, { id: PB.change, title: T(l, "🔁 పని రకం మార్చు", "🔁 Change work") }],
});
/** v131: no open request of this work type near the worker. One honest line, then "all work nearby" or another type. */
const noJobsOut = (l: Lang, w: Work): Out => ({
  // v131-r2 (supervisor #7673948713): no alert promise — alerts reach only workers active in the last 24 h and are not yet
  // verified live, so the worker is told to check again.
  text: T(l, `💼 ${workName(l, w)}: ఇప్పుడు మీ దగ్గర్లో ఈ పని కోసం ఎవరూ అడగలేదు.\n\n🔁 తర్వాత మళ్లీ "పని" అని పంపి చూడండి.`,
    `💼 ${workName(l, w)}: nobody near you has asked for this work yet.\n\n🔁 Please check again later: send "work".`),
  buttons: [{ id: PB.jobs, title: T(l, "👀 దగ్గర్లో అన్ని పనులు", "👀 All work nearby") }, { id: PB.change, title: T(l, "🔁 వేరే పని", "🔁 Other work") }],
});
/** v131 (owner, 13 Dec 2026): after the work type, a registered worker sees the open jobs of that type near them. */
async function jobsFor(n: string, l: Lang, ops: PnOps, w: Work): Promise<Out[]> {
  await ops.save(n, { step: null });
  const b = ops.board ? await ops.board(n, l, "", w).catch(() => null) : null;
  return [b ?? noJobsOut(l, w)];
}
const noneOut = (l: Lang): Out => ({
  text: T(l, "సరే 🙏 ఈరోజు మీకు పని పంపము. రేపు మళ్లీ 'పని' అని పంపండి.", "OK 🙏 No work for you today. Send 'work' again tomorrow."),
  buttons: [{ id: PB.ready, title: T(l, "✅ ఈరోజు రెడీ", "✅ Ready today") }],
});
const notHeard = (l: Lang) => T(l, "🙏 సరిగ్గా అర్థం కాలేదు. కింద నొక్కండి.", "🙏 Sorry, I didn't get that. Please tap below.");

/** After a value is saved: the next question that is still missing, else screen 4. */
async function next(n: string, l: Lang, ops: PnOps, pre: Out[] = [], askDetails = false): Promise<Out[]> {
  const me = await ops.me(n);
  if (!me.work) { await ops.save(n, { step: "work" }); return [...pre, workList(l, FIRST, true)]; }
  // v124 (owner phone test, 12 Dec 2026): earlier workers have a village but no age — ask the one-line details once.
  // v129 (owner phone test, 12 Dec 2026): a worker who already gave a place is never asked name/age/place again.
  void askDetails;
  if (!me.village && !me.has_loc) { await ops.save(n, { step: "village" }); return [...pre, villageAsk(l)]; }
  if (!me.avail) { await ops.save(n, { step: "avail" }); return [...pre, availAsk(l)]; }
  await ops.save(n, { step: null });
  // v131: the saved details first, then the open jobs of the chosen work (or "no jobs yet" with its two buttons).
  // Qualified / professional seekers keep the old ending: these requests are daily-labour needs, not their jobs.
  if (me.category) return [...pre, savedOut(l, me)];
  const b = ops.board ? await ops.board(n, l, "", me.work).catch(() => null) : null;
  const summary = savedOut(l, me);
  return b ? [...pre, { text: summary.text }, b] : [...pre, { text: summary.text, buttons: noJobsOut(l, me.work).buttons }];
}

/** v119: after the work type, the details page (contact, name, area, live location); no link = the old chat questions. */
async function afterWork(n: string, l: Lang, ops: PnOps, link?: PnLink): Promise<Out[]> {
  const url = link ? await link(n).catch(() => null) : null;
  if (url) { await ops.save(n, { step: null }); return [pageOut(l, url)]; }
  return next(n, l, ops, [], true); // v124: just picked the work — ask name/age/place once if age is missing
}

/** undefined = not ours (the rest of the bot answers). */
/** v117 (supervisor 7646852131): typed/spoken "ready today" and "no work today" act like their buttons. */
export const READY_WORDS = /^(నేను )?(ఈ ?రోజు|ఈరోజే) (పనికి )?(రెడీ|రెడీగా|సిద్ధం|సిద్ధంగా)( ఉన్నాను| ఉన్నా)?$|^(i am |i'm )?ready (for work )?today$|^ready today$|^(मैं )?आज (काम के लिए )?तैयार (हूँ|हूं)$/iu;
export const NONE_WORDS = /^(ఈ ?రోజు|ఈరోజు) పని (వద్దు|లేదు)$|^no work today$|^आज काम नहीं$/iu;
/** v119: the one details page (/work/me) after the work type; null = no link, the chat questions go on as before. */
export type PnLink = (n: string) => Promise<string | null>;
export function pageOut(l: Lang, url: string): Out {
  return { text: T(l, "👍 సరే. ఇప్పుడు మీ ఫోన్ నంబర్, పేరు, ఊరు, లొకేషన్ ఇవ్వండి.\n(లింక్ 10 నిమిషాలు పనిచేస్తుంది)",
    "👍 Done. Now give your phone number, name, area and location.\n(The link works for 10 minutes)"),
    cta: { button: T(l, "📝 వివరాలు ఇవ్వండి", "📝 Give details"), url } };
}
export async function handlePani(m: Inbound, l: Lang, ops: PnOps, link?: PnLink): Promise<Out[] | undefined> {
  const raw = (m.text ?? "").trim().replace(/[.!।]+$/u, "");
  const t = READY_WORDS.test(raw) ? PB.ready : NONE_WORDS.test(raw) ? PB.none : raw;
  const n = m.from;
  const tap = Object.values(PB).includes(t as never) || WORK_TAP.test(t) || AVAIL_TAP.test(t) || CAT_TAP.test(t);
  if (NAUKRI_WORDS.test(t)) return [jobsMenu(l)];
  if (!tap && !isStart(t) && !m.loc) {
    // only its own waiting question; a greeting always lets go
    if (!t || isGreeting(t)) { if (t) { const me = await ops.me(n); if (me.step) await ops.save(n, { step: null }); } return undefined; }
  }
  const me = await ops.me(n);
  if (!tap && !isStart(t) && !me.step) return undefined;
  if (m.loc && !tap && me.step !== "village" && me.step !== "village_say") return undefined;

  if (t === PB.start || isStart(t)) {
    // v131 (owner, 13 Dec 2026): "I want work" → the work types every time (no ready/today/change buttons); the chosen
    // type → the open jobs of that type near them. The v122 short loop (homeOut) is no longer used here.
    if (!me.name && m.name) await ops.save(n, { name: m.name });
    // v119 (owner phone test, 12 Dec 2026): always ask "ఏం పని?" first, even when a work type was saved earlier.
    await ops.save(n, { step: "work" });
    return [workList(l, FIRST, true)];
  }
  const ct = CAT_TAP.exec(t);
  if (ct) {
    const c = CATS.find((k) => k.id === ct[1])!;
    await ops.save(n, { work: "other", category: c.id, step: "detail" });
    if (!me.name && m.name) await ops.save(n, { name: m.name });
    return [{ text: T(l, c.ask[0], c.ask[1]) }];
  }
  const wt = WORK_TAP.exec(t);
  if (wt && WORKS.some((w) => w.id === wt[1])) {
    await ops.save(n, { work: wt[1] as Work });
    return me.registered ? jobsFor(n, l, ops, wt[1] as Work) : afterWork(n, l, ops, link);
  }
  const mp = /^PN_MORE(\d*)$/.exec(t);
  if (mp) {
    const k = mp[1] ? Number(mp[1]) - 1 : 1;
    if (k >= 1 && k < PAGES.length) { await ops.save(n, { step: "work2" }); return [pageList(l, k)]; }
  }
  if (t === PB.loc) { await ops.save(n, { step: "village" }); return [{ text: T(l, "📍 కింద 'Send location' నొక్కండి.", "📍 Tap 'Send location' below."), askLocation: true }]; }
  if (t === PB.say) { await ops.save(n, { step: "village_say" }); return [{ text: T(l, "🎤 మీ ఊరి పేరు voice లో చెప్పండి.", "🎤 Say your village name in a voice note.") }]; }
  const at = AVAIL_TAP.exec(t);
  if (at) { await ops.save(n, { avail: at[1] as Avail }); return next(n, l, ops); }
  if (t === PB.ready) { if (!me.registered) return next(n, l, ops); await ops.save(n, { ready: true }); return [readyOut(l)]; }
  if (t === PB.jobs) { const b = ops.board ? await ops.board(n, l).catch(() => null) : null; return [b ?? jobsOut(l)]; }
  if (t === PB.none) { await ops.save(n, { no_work: true }); return [noneOut(l)]; }
  if (t === PB.change) { await ops.save(n, { step: "work" }); return [workList(l, FIRST, true)]; }

  // a waiting question answered by voice (or typed): one clear match only, else the same buttons again
  if (me.step === "work" || me.step === "work2") {
    const w = workFrom(t);
    if (w) { await ops.save(n, { work: w }); return me.registered ? jobsFor(n, l, ops, w) : afterWork(n, l, ops, link); }
    return [{ text: notHeard(l) }, (me.step === "work2" ? pageList(l, 1) : workList(l, FIRST, true))];
  }
  if (me.step === "detail") {
    const d = t.trim();
    if (d.length < 2 || d.length > 200 || /https?:/i.test(d)) return [{ text: T(l, "🙏 ఒక చిన్న వాక్యంలో చెప్పండి.", "🙏 Please say it in one short line.") }];
    await ops.save(n, { detail: d });
    return next(n, l, ops, [], true);
  }
  if (me.step === "village" || me.step === "village_say") {
    if (m.loc) { await ops.save(n, { lat: m.loc.lat, lng: m.loc.lng }); return next(n, l, ops); }
    const d = personFrom(t);
    if (d.village) {
      const name = d.name ?? (!me.name && m.name ? m.name : undefined);
      await ops.save(n, { village: d.village, ...(d.area ? { area: d.area } : {}), ...(d.age ? { age: d.age } : {}), ...(name ? { name } : {}) });
      return next(n, l, ops);
    }
    return [{ text: notHeard(l) }, villageAsk(l)];
  }
  if (me.step === "avail") {
    const a = availFrom(t);
    if (a) { await ops.save(n, { avail: a }); return next(n, l, ops); }
    return [{ text: notHeard(l) }, availAsk(l)];
  }
  return undefined;
}
