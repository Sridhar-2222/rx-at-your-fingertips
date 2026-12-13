// పనివారు కావాలి — someone who needs a worker (owner, 12 Dec 2026: "Plumber కావాలి ... all possible 30-50 skill based
// jobs", "keep it simple"). One sentence or two taps: skill (5 taps, or say any of ~40 skills) → village or location →
// nearby workers with that skill who used the bot in the last 24 hours get "✋ నేను చేస్తా" (WhatsApp's free window).
// A worker's tap tells the asker; numbers are sent only after the asker taps "📞 నంబర్ ఇవ్వండి". No number in any other text.
// Pure logic: every database call goes through NeedOps (pn_need, pn_offer, pn_share and pn_skill functions, migration 20261212170000).
import type { Inbound, Lang, Out } from "./bot.ts";

export type Skill = { id: string; te: string; en: string; words: RegExp };
/** ~40 skills; ids of the first ten are the worker's work types (pani.ts WORKS), so both sides match. */
export const SKILLS: Skill[] = [
  { id: "plumb", te: "🚰 ప్లంబర్", en: "🚰 Plumber", words: /(ప్లంబ|నల్లా|పైపు|plumb|प्लंबर)/iu },
  { id: "electric", te: "💡 ఎలక్ట్రీషియన్", en: "💡 Electrician", words: /(ఎలక్ట్రి|కరెంట్|electric|बिजली|इलेक्ट्रीशियन)/iu },
  { id: "build", te: "🧱 మేస్త్రీ / కట్టడం", en: "🧱 Mason / building", words: /(కట్టడ|మేస్త్రీ|తాపీ|సెంట్రింగ్|mason|construction|मिस्त्री)/iu },
  { id: "paint", te: "🎨 పెయింటర్", en: "🎨 Painter", words: /(పెయింట|రంగుల|paint|पेंटर)/iu },
  { id: "carpenter", te: "🪚 వడ్రంగి", en: "🪚 Carpenter", words: /(వడ్రంగ|కార్పెంట|carpent|बढ़ई)/iu },
  { id: "farm", te: "🌾 పొలం కూలీ", en: "🌾 Farm worker", words: /(పొలం|వ్యవసాయ|నాట్లు|కోత|farm|खेत)/iu },
  { id: "loading", te: "📦 హమాలీ / లోడింగ్", en: "📦 Loading", words: /(లోడ|హమాలీ|బస్తా|loading|hamali|हमाल)/iu },
  { id: "house", te: "🧹 ఇంటి పని", en: "🧹 House help", words: /(ఇంటి పని|పనిమనిషి|maid|house ?help|house ?work|बाई)/iu },
  { id: "cook", te: "🍳 వంట మనిషి", en: "🍳 Cook", words: /(వంట|cook|रसोइया|खाना बनाने)/iu },
  { id: "shop", te: "🏪 షాప్ పని", en: "🏪 Shop helper", words: /(షాప్ పని|దుకాణ|shop ?(helper|boy|work))/iu },
  { id: "welder", te: "🔥 వెల్డర్", en: "🔥 Welder", words: /(వెల్డ|welder|welding|वेल्डर)/iu },
  { id: "tiles", te: "🟫 టైల్స్ పని", en: "🟫 Tiles worker", words: /(టైల్స|టైల్|tile|marble|మార్బుల్)/iu },
  { id: "centring", te: "🏗️ సెంట్రింగ్", en: "🏗️ Centring", words: /(సెంట్రింగ్ పని|centring|centering|shuttering)/iu },
  { id: "pop", te: "🏛️ POP / ఫాల్స్ సీలింగ్", en: "🏛️ POP / false ceiling", words: /(\bpop\b|false ?ceiling|ఫాల్స్ సీలింగ్)/iu },
  { id: "ac", te: "❄️ AC మెకానిక్", en: "❄️ AC mechanic", words: /(\bac\b|ఏసీ|a\.c|air ?condition)/iu },
  { id: "fridge", te: "🧊 ఫ్రిజ్ / వాషింగ్ మెషిన్", en: "🧊 Fridge / washer repair", words: /(ఫ్రిజ్|fridge|washing ?machine|వాషింగ్ మెషిన్)/iu },
  { id: "tv", te: "📺 TV / మొబైల్ రిపేర్", en: "📺 TV / mobile repair", words: /(\btv\b|టీవీ|మొబైల్ రిపేర్|mobile ?repair)/iu },
  { id: "bike", te: "🏍️ బైక్ మెకానిక్", en: "🏍️ Bike mechanic", words: /(బైక్|bike|బండి రిపేర్|two ?wheeler)/iu },
  { id: "car", te: "🚗 కార్ మెకానిక్", en: "🚗 Car mechanic", words: /(కార్ మెకానిక్|car ?mechanic|car ?repair)/iu },
  { id: "motor", te: "⚙️ మోటార్ / బోరు రిపేర్", en: "⚙️ Motor / borewell repair", words: /(మోటార్|బోరు|motor|borewell|bore ?well)/iu },
  { id: "driver", te: "🚙 డ్రైవర్", en: "🚙 Driver", words: /(డ్రైవర్|driver|ड्राइवर)/iu },
  { id: "tractor", te: "🚜 ట్రాక్టర్ డ్రైవర్", en: "🚜 Tractor driver", words: /(ట్రాక్టర్|tractor)/iu },
  { id: "jcb", te: "🚧 JCB ఆపరేటర్", en: "🚧 JCB operator", words: /(జేసీబీ|\bjcb\b|excavator)/iu },
  { id: "tailor", te: "🧵 టైలర్", en: "🧵 Tailor", words: /(టైలర్|దర్జీ|tailor|दर्जी)/iu },
  { id: "barber", te: "💈 బార్బర్", en: "💈 Barber", words: /(బార్బర్|మంగలి|barber|నాయీ|नाई)/iu },
  { id: "beauty", te: "💄 బ్యూటీషియన్ / మెహందీ", en: "💄 Beautician / mehndi", words: /(బ్యూటీ|మెహందీ|beaut|mehndi|mehendi)/iu },
  { id: "laundry", te: "👕 బట్టలు ఉతకడం / ఇస్త్రీ", en: "👕 Laundry / ironing", words: /(ఇస్త్రీ|చాకలి|laundry|ironing|dhobi)/iu },
  { id: "clean", te: "🧽 శుభ్రం చేయడం", en: "🧽 Cleaning", words: /(శుభ్రం|క్లీనింగ్|clean|सफाई)/iu },
  { id: "garden", te: "🌳 తోట పని", en: "🌳 Gardener", words: /(తోట|గార్డెన|garden|माली)/iu },
  { id: "watchman", te: "🛡️ వాచ్‌మెన్", en: "🛡️ Watchman", words: /(వాచ్‌?మెన్|కాపలా|watchman|security ?guard|चौकीदार)/iu },
  { id: "babysit", te: "👶 పిల్లల సంరక్షణ", en: "👶 Babysitter", words: /(పిల్లల|ఆయా|baby ?sit|nanny|aaya)/iu },
  { id: "eldercare", te: "🧓 వృద్ధుల సంరక్షణ", en: "🧓 Elder care", words: /(వృద్ధ|పెద్దవారి|\belder|old ?age ?care)/iu },
  { id: "catering", te: "🍲 క్యాటరింగ్ / వడ్డన", en: "🍲 Catering / serving", words: /(క్యాటరింగ|వడ్డన|catering|serving|waiter)/iu },
  { id: "tent", te: "⛺ టెంట్ / డెకరేషన్", en: "⛺ Tent / decoration", words: /(టెంట్|డెకరేష|tent|decorat|shamiana)/iu },
  { id: "delivery", te: "🛵 డెలివరీ", en: "🛵 Delivery", words: /(డెలివరీ|delivery)/iu },
  { id: "movers", te: "🚚 సామాన్లు షిఫ్టింగ్", en: "🚚 House shifting", words: /(షిఫ్టింగ|shifting|packers|movers)/iu },
  { id: "pest", te: "🐜 పురుగుల మందు చల్లడం", en: "🐜 Pest control", words: /(పెస్ట్|pest|termite|చెదలు)/iu },
  { id: "tutor", te: "📚 ట్యూషన్", en: "📚 Tutor", words: /(ట్యూషన|tuition|tutor|ट्यूशन)/iu },
  { id: "computer", te: "💻 కంప్యూటర్ / DTP", en: "💻 Computer / DTP", words: /(కంప్యూటర్|computer|\bdtp\b|typing)/iu },
  { id: "photo", te: "📷 ఫోటో / వీడియో", en: "📷 Photo / video", words: /(ఫోటోగ్రాఫ|photograph|videograph|వీడియోగ్రాఫ)/iu },
  { id: "cattle", te: "🐄 పశువుల పని", en: "🐄 Cattle care", words: /(పశువ|ఆవుల|గేదె|cattle|dairy)/iu },
];
const FIRST = ["plumb", "electric", "build", "house", "farm"];
export const NB = { start: "ND_START", loc: "ND_LOC" } as const;
const SKILL_TAP = /^ND_S:([a-z_]+)$/;
const OFFER_TAP = /^ND_O:([0-9a-f-]{36})$/;
const SHARE_TAP = /^ND_G:([0-9a-f-]{36})$/;

export type NeedDraft = { id: string | null; skill?: string | null; has_place?: boolean };
export type NeedSaved = { ok: boolean; reason?: string; opened?: boolean; id?: string; skill?: string; place?: string; workers?: string[] };
export type NeedOps = {
  draft(n: string): Promise<NeedDraft>;
  save(n: string, p: { skill?: string; village?: string; lat?: number; lng?: number }): Promise<NeedSaved>;
  offer(request: string, worker: string): Promise<{ ok: boolean; reason?: string; offer?: string; asker?: string; skill?: string; name?: string | null }>;
  share(offer: string, asker: string): Promise<{ ok: boolean; reason?: string; worker?: string; asker?: string; skill?: string; name?: string | null }>;
  skills(n: string, s: string[]): Promise<{ ok: boolean }>;
};

const T = (l: Lang, te: string, en: string) => (l === "te" ? te : en);
export const skillName = (l: Lang, id?: string | null) => { const s = SKILLS.find((k) => k.id === id); return s ? T(l, s.te, s.en) : "—"; };
/** One clear skill in the words, else null (two different matches = ask with taps). */
export function skillFrom(t: string): string | null {
  const hits = SKILLS.filter((s) => s.words.test(t));
  return hits.length === 1 ? hits[0].id : null;
}
/** "పనివారు కావాలి", "పని అవసరం", "need a worker", "<skill> కావాలి", "need a plumber". */
export const NEED_WORDS = /^(నాకు )?(పనివారు|పనివాళ్ళు|పని ?మనిషి|కూలీలు|కూలీ) (కావాలి|అవసరం)$|^పని అవసరం$|^(i )?need (a )?(worker|workers|labour|labourer)s?$|^(मुझे )?(मजदूर|कारीगर) चाहिए$/iu;
const SKILL_NEED = /^(నాకు |మాకు )?(.{2,30}?)\s*(కావాలి|అవసరం|चाहिए)$|^(i )?need (a |an )?(.{2,30})$/iu;
/** "నాకు plumber పని తెలుసు" / "I am a plumber" → a worker naming their skill. */
const KNOW = /^(నాకు )?(.{2,30}?)\s*(పని )?(తెలుసు|వచ్చు)$|^i (am|know) (a |an )?(.{2,30}?)( work)?$|^मुझे (.{2,30}) (आता है)$/iu;

function needSkillOf(t: string): string | null {
  const m = SKILL_NEED.exec(t);
  if (!m) return null;
  const w = (m[2] ?? m[6] ?? "").trim();
  return /^(పని|work|job|కామ్|काम)$/iu.test(w) ? null : skillFrom(w);
}
export function knowSkill(t: string): string | null {
  const m = KNOW.exec(t);
  return m ? skillFrom((m[2] ?? m[7] ?? m[9] ?? "").trim()) : null;
}

const skillList = (l: Lang): Out => ({
  text: T(l, "🙋 ఏ పనివారు కావాలి?\n\nనొక్కండి, లేదా voice లో చెప్పండి (ఉదా: \"వెల్డర్ కావాలి\").",
    "🙋 What worker do you need?\n\nTap, or say it in a voice note (e.g. \"need a welder\")."),
  list: { button: T(l, "పని ఎంచుకోండి", "Choose work"), rows: FIRST.map((id) => ({ id: `ND_S:${id}`, title: skillName(l, id).slice(0, 24) })) },
});
const placeAsk = (l: Lang, skill: string): Out => ({
  text: T(l, `${skillName(l, skill)} — ఏ ఊరిలో?\n\nఊరి పేరు చెప్పండి / రాయండి, లేదా లొకేషన్ పంపండి.`,
    `${skillName(l, skill)} — in which village?\n\nSay or type the village, or send your location.`),
  buttons: [{ id: NB.loc, title: T(l, "📍 నా లొకేషన్", "📍 My location") }],
});
const notHeard = (l: Lang) => T(l, "🙏 సరిగ్గా అర్థం కాలేదు. కింద నొక్కండి.", "🙏 Sorry, I didn't get that. Please tap below.");
const villageOf = (t: string): string | null => {
  const v = t.trim().replace(/^(మా ఊరు|ఊరు|village)\s*[:\-]?\s*/iu, "").replace(/[.!।]+$/u, "").trim();
  return v.length < 2 || v.length > 40 || /[0-9@/]|https?:/i.test(v) ? null : v;
};

function opened(l: Lang, r: NeedSaved): Out[] {
  const skill = r.skill ?? "";
  const ws = r.workers ?? [];
  const place = r.place ? T(l, ` · ${r.place} దగ్గర`, ` · near ${r.place}`) : "";
  const mine: Out = ws.length
    ? { text: T(l, `✅ ${skillName(l, skill)} కోసం దగ్గర్లో ${ws.length} మందికి చెప్పాము.\nఎవరైనా ఒప్పుకుంటే ఇక్కడే చెప్తాము.`,
        `✅ We told ${ws.length} nearby ${skillName("en", skill)} workers.\nWe'll tell you here when someone says yes.`) }
    : { text: T(l, `🙏 ఇప్పుడు దగ్గర్లో ${skillName(l, skill)} ఎవరూ అందుబాటులో లేరు. కొంత సేపటి తర్వాత మళ్లీ ప్రయత్నించండి.`,
        `🙏 No ${skillName("en", skill)} is available nearby right now. Please try again later.`) };
  const asks: Out[] = ws.map((to) => ({ to,
    text: T(l, `🔔 ${skillName(l, skill)} కావాలి${place}.\n\nమీరు చేయగలిగితే నొక్కండి.`, `🔔 ${skillName("en", skill)} needed${place}.\n\nTap if you can do it.`),
    buttons: [{ id: `ND_O:${r.id}`, title: T(l, "✋ నేను చేస్తా", "✋ I'll do it") }] }));
  return [mine, ...asks];
}
const tooMany = (l: Lang): Out => ({ text: T(l, "🙏 మీవి ఇప్పటికే 3 అడుగుతున్నాయి. రేపు మళ్లీ అడగండి.", "🙏 You already have 3 open requests. Please ask again tomorrow.") });

/** undefined = not ours. */
export async function handleNeed(m: Inbound, l: Lang, ops: NeedOps): Promise<Out[] | undefined> {
  const t = (m.text ?? "").trim().replace(/[.!।]+$/u, "");
  const n = m.from;
  let o: RegExpExecArray | null;
  if ((o = OFFER_TAP.exec(t))) {
    const r = await ops.offer(o[1], n);
    if (!r.ok) return [{ text: T(l, r.reason === "own" ? "ఇది మీ అభ్యర్థనే 🙂" : "🙏 ఈ పని ఇప్పుడు లేదు.", r.reason === "own" ? "This is your own request 🙂" : "🙏 This job is no longer open.") }];
    const who = r.name ? r.name : T(l, "ఒకరు", "Someone");
    return [{ text: T(l, "✅ అడిగినవారికి చెప్పాము. వారు ఒప్పుకుంటే నంబర్ పంపుతాము.", "✅ We told them. If they agree, we'll send the number.") },
      { to: r.asker!, text: T(l, `✋ ${who} ${skillName(l, r.skill)} పని చేయడానికి రెడీ.`, `✋ ${who} is ready to do the ${skillName("en", r.skill)} work.`),
        buttons: [{ id: `ND_G:${r.offer}`, title: T(l, "📞 నంబర్ ఇవ్వండి", "📞 Share numbers") }] }];
  }
  if ((o = SHARE_TAP.exec(t))) {
    const r = await ops.share(o[1], n);
    if (!r.ok) return [{ text: T(l, "🙏 ఇది ఇప్పుడు కుదరదు.", "🙏 This can't be done now.") }];
    return [{ text: T(l, `📞 ${r.name ?? skillName(l, r.skill)}: +${r.worker}\nనేరుగా మాట్లాడండి.`, `📞 ${r.name ?? skillName("en", r.skill)}: +${r.worker}\nTalk directly.`) },
      { to: r.worker!, text: T(l, `📞 ${skillName(l, r.skill)} పని అడిగినవారి నంబర్: +${r.asker}\nనేరుగా మాట్లాడండి.`, `📞 Number of the person who needs ${skillName("en", r.skill)}: +${r.asker}\nTalk directly.`) }];
  }
  const known = knowSkill(t);
  if (known) {
    await ops.skills(n, [known]);
    return [{ text: T(l, `✅ ${skillName(l, known)} — మీ పనిగా నమోదు చేశాము. దగ్గర్లో ఎవరికైనా కావాలంటే మీకు చెప్తాము.\n\nఊరు ఇవ్వడానికి "పని కావాలి" అని పంపండి.`,
      `✅ Saved ${skillName("en", known)} as your work. We'll tell you when someone nearby needs it.\n\nSend "I want work" to give your village.`) }];
  }
  const sk = SKILL_TAP.exec(t);
  const direct = sk && SKILLS.some((s) => s.id === sk[1]) ? sk[1] : needSkillOf(t);
  if (t === NB.start || NEED_WORDS.test(t)) {
    await ops.save(n, {});
    return [skillList(l)];
  }
  if (direct) {
    const r = await ops.save(n, { skill: direct });
    if (!r.ok) return [r.reason === "too_many" ? tooMany(l) : { text: notHeard(l) }];
    return r.opened ? opened(l, r) : [placeAsk(l, direct)];
  }
  // a waiting draft: its one missing answer
  const d = await ops.draft(n);
  if (!d.id) return undefined;
  if (/^(hi+|hello|menu|0|నమస్తే|హాయ్|హలో)$/iu.test(t)) return undefined;
  if (!d.skill) {
    const s = skillFrom(t);
    if (!s) return [{ text: notHeard(l) }, skillList(l)];
    const r = await ops.save(n, { skill: s });
    if (!r.ok) return [r.reason === "too_many" ? tooMany(l) : { text: notHeard(l) }];
    return r.opened ? opened(l, r) : [placeAsk(l, s)];
  }
  if (t === NB.loc) return [{ text: T(l, "📍 కింద 'Send location' నొక్కండి.", "📍 Tap 'Send location' below."), askLocation: true }];
  const p = m.loc ? { lat: m.loc.lat, lng: m.loc.lng } : villageOf(t) ? { village: villageOf(t)! } : null;
  if (!p) return [{ text: notHeard(l) }, placeAsk(l, d.skill)];
  const r = await ops.save(n, p);
  if (!r.ok) return [r.reason === "too_many" ? tooMany(l) : { text: notHeard(l) }];
  return r.opened ? opened(l, r) : [placeAsk(l, d.skill)];
}
