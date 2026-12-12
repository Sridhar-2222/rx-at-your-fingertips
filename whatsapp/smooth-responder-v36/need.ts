// పనివారు కావాలి — someone who needs a worker (owner, 12 Dec 2026: "Plumber కావాలి ... all possible 30-50 skill based
// jobs", "keep it simple"). One sentence or two taps: skill (5 taps, or say any of ~40 skills) → village or location →
// nearby workers with that skill who used the bot in the last 24 hours get "✋ నేను చేస్తా" (WhatsApp's free window).
// A worker's tap tells the asker; numbers are sent only after the asker taps "📞 నంబర్ ఇవ్వండి". No number in any other text.
// Pure logic: every database call goes through NeedOps (pn_need, pn_offer, pn_share and pn_skill functions, migration 20261212170000).
import type { Inbound, Lang, Out } from "./bot.ts";
import { PAGES, WORKS } from "./pani.ts";
import { placeFrom } from "./details.ts";

export type Skill = { id: string; te: string; en: string; words: RegExp };
/** v122 (owner, 12 Dec 2026: "the same 25 … jobs, put them in the need column"): the SAME work types as pani.ts, so a
 * request matches workers by their work id. Extra words name the WORKER ("తోటమాలి", "క్లీనర్", "ప్లంబర్"…). */
const WHO: Record<string, string> = {
  build: "మేస్త్రీ|mason", paint: "పెయింటర్|painter", carpenter: "కార్పెంటర్|వడ్రంగి|carpenter", electric: "ఎలక్ట్రీషియన్|electrician",
  plumb: "ప్లంబర్|plumber", farm: "పొలం కూలీ|farm ?worker", loading: "హమాలీ|coolie", house: "పనిమనిషి|maid", cook: "వంట మనిషి|వంటవాడు|cook",
  shop: "షాప్ బాయ్|shop ?boy", driver: "డ్రైవర్|driver", welder: "వెల్డర్|welder", tiles: "టైల్స్ మేస్త్రీ|tile ?worker",
  tailor: "టైలర్|దర్జీ|tailor", watchman: "వాచ్‌?మెన్|watchman", garden: "తోటమాలి|తోట మాలి|gardener|mali", clean: "క్లీనర్|cleaner",
  delivery: "డెలివరీ బాయ్|delivery ?boy", mechanic: "మెకానిక్|mechanic", ac: "ఏసీ మెకానిక్|ac ?mechanic", catering: "వెయిటర్|waiter",
  cattle: "పశువుల కాపరి|cowherd", care: "ఆయా|nanny|caretaker", rodbend: "రాడ్ బెండర్|bar ?bender", barber: "మంగలి|barber",
  iron: "చాకలి|dhobi", beauty: "బ్యూటీషియన్|beautician", photo: "ఫోటోగ్రాఫర్|photographer", computer: "కంప్యూటర్ ఆపరేటర్|operator",
  sales: "సేల్స్ బాయ్|salesman", tractor: "ట్రాక్టర్ డ్రైవర్|tractor ?driver", any: "కూలీ|కూలి|కూలీలు|labour(er)?s?",
};
const NEED_TITLE: Record<string, [string, string]> = { any: ["👷 కూలీ (ఏ పని అయినా)", "👷 Labour (any work)"] };
export const SKILLS: Skill[] = WORKS.filter((w) => w.id !== "other").map((w) => ({
  id: w.id, te: NEED_TITLE[w.id]?.[0] ?? w.te, en: NEED_TITLE[w.id]?.[1] ?? w.en,
  words: WHO[w.id] ? new RegExp(`(${w.words.source.slice(1, -1)}|${WHO[w.id]})`, "iu") : w.words,
}));
export const NB = { start: "ND_START", loc: "ND_LOC" } as const;
const SKILL_TAP = /^ND_S:([a-z_]+)$/;
const MORE_TAP = /^ND_MORE(\d)$/;
/** Same six pages as the worker list ("other" left out: a request needs one clear kind of worker). */
const NEED_PAGES = PAGES.map((p) => p.filter((id) => id !== "other"));
const OFFER_TAP = /^ND_O:([0-9a-f-]{36})$/;
const SHARE_TAP = /^ND_G:([0-9a-f-]{36})$/;
const VIEW_TAP = /^ND_V:([0-9a-f-]{36})$/;
const URG_TAP = /^ND_U:(now|today|enquiry)$/;
/** v122 short loop (owner, 12 Dec 2026): "ఈ రోజే కావాలి, ఇప్పుడే కావాలి, ఎంక్వైరీ కోసం కావాలి". */
export const URG: Record<Urgency, [string, string, string]> = {
  now: ["⚡", "ఇప్పుడే", "Right now"], today: ["📅", "ఈ రోజే", "Today"], enquiry: ["🔎", "ఎంక్వైరీ", "Enquiry"] };
const urgName = (l: Lang, u?: Urgency | null) => (u ? `${URG[u][0]} ${l === "te" ? URG[u][1] : URG[u][2]}` : "");
export function urgencyFrom(t: string): Urgency | null {
  if (/(ఇప్పుడే|వెంటనే|అర్జెంట్|right now|urgent|immediately|\bnow\b|abhi)/iu.test(t)) return "now";
  if (/(ఈ ?రోజే|ఈ ?రోజు|ఇవాళ|today|aaj)/iu.test(t)) return "today";
  if (/(ఎంక్వైరీ|ఎంక్వయిరీ|తెలుసుకోవ|enquiry|inquiry)/iu.test(t)) return "enquiry";
  return null;
}
/** "కరీంనగర్ లో" / "in Karimnagar" inside a sentence. */
function placeIn(t: string): string | null {
  const m = /(?:^|\s)([^\s0-9]{2,30})\s*లో(?:\s|$)/u.exec(t) ?? /\b(?:in|at)\s+([a-z][a-z ]{1,30}?)(?:\s+(?:today|now|for)|$)/iu.exec(t);
  return m ? m[1].trim() : null;
}

export type Urgency = "now" | "today" | "enquiry";
export type NeedDraft = { id: string | null; skill?: string | null; urgency?: Urgency | null; has_place?: boolean };
export type NeedSaved = { ok: boolean; reason?: string; opened?: boolean; id?: string; skill?: string; urgency?: Urgency | null; has_place?: boolean;
  place?: string; name?: string | null; workers?: string[]; nearby?: number };
export type BoardRow = { id: string; skill: string; urgency: Urgency; village?: string | null; area?: string | null; km?: number | null };
export type NeedView = { ok: boolean; id?: string; skill?: string; urgency?: Urgency; village?: string | null; area?: string | null; name?: string | null };
export type NeedOps = {
  draft(n: string): Promise<NeedDraft>;
  save(n: string, p: { skill?: string; urgency?: Urgency; name?: string; village?: string; area?: string; lat?: number; lng?: number }): Promise<NeedSaved>;
  offer(request: string, worker: string): Promise<{ ok: boolean; reason?: string; offer?: string; asker?: string; skill?: string; name?: string | null; village?: string | null; age?: number | null }>;
  board(n: string): Promise<BoardRow[]>;
  view(id: string): Promise<NeedView>;
  share(offer: string, asker: string): Promise<{ ok: boolean; reason?: string; worker?: string; asker?: string; skill?: string; name?: string | null }>;
  skills(n: string, s: string[]): Promise<{ ok: boolean }>;
};

const T = (l: Lang, te: string, en: string) => (l === "te" ? te : en);
export const skillName = (l: Lang, id?: string | null) => { const s = SKILLS.find((k) => k.id === id); return s ? T(l, s.te, s.en) : "—"; };
/** One clear skill in the words, else null (two different matches = ask with taps). */
export function skillFrom(t: string): string | null {
  const hits = SKILLS.filter((s) => s.words.test(t)).map((s) => s.id);
  if (hits.length === 2 && hits.includes("tractor") && hits.includes("driver")) return "tractor";
  if (hits.length === 2 && hits.includes("any")) return hits.find((h) => h !== "any")!; // "ప్లంబర్ కూలీ" → plumber
  return hits.length === 1 ? hits[0] : null;
}
/** "పనివారు కావాలి", "పని అవసరం", "need a worker", "<skill> కావాలి", "need a plumber". */
export const NEED_WORDS = /^(నాకు )?(పనివారు|పనివాళ్ళు|పని చేసేవారు|పని చేసేవాళ్ళు) (కావాలి|అవసరం)$|^పని అవసరం$|^(i )?need (a )?(worker|workers|labour|labourer)s?$|^(मुझे )?(मजदूर|कारीगर) चाहिए$/iu;
const SKILL_NEED = /^(నాకు |మాకు )?(.{2,60}?)\s*(కావాలి|అవసరం|चाहिए)$|^(i )?need (a |an )?(.{2,60})$/iu;
/** "నాకు plumber పని తెలుసు" / "I am a plumber" → a worker naming their skill. */
const KNOW = /^(నాకు )?(.{2,30}?)\s*(పని )?(తెలుసు|వచ్చు)$|^i (am|know) (a |an )?(.{2,30}?)( work)?$|^मुझे (.{2,30}) (आता है)$/iu;

function needSkillOf(t0: string): string | null {
  // a place may come after "కావాలి": "ప్లంబర్ కావాలి కరీంనగర్ లో" / "need a plumber in Karimnagar"
  const t = t0.replace(/\s+[^\s0-9]{2,30}\s*లో$/u, "").replace(/\s+(in|at)\s+[a-z ]{2,30}$/iu, "").trim();
  const m = SKILL_NEED.exec(t);
  if (!m) return null;
  const w = (m[2] ?? m[6] ?? "").trim();
  return /^(పని|work|job|కామ్|काम)$/iu.test(w) ? null : skillFrom(w.replace(/(ఇప్పుడే|వెంటనే|ఈ ?రోజే|ఈ ?రోజు|ఇవాళ|ఎంక్వైరీ కోసం|ఎంక్వైరీ)/gu, " "));
}
export function knowSkill(t: string): string | null {
  const m = KNOW.exec(t);
  return m ? skillFrom((m[2] ?? m[7] ?? m[9] ?? "").trim()) : null;
}

const skillList = (l: Lang, k = 0): Out => ({
  text: T(l, "🙋 ఏ పనివారు కావాలి?\n\nనొక్కండి, లేదా voice లో చెప్పండి (ఉదా: \"వెల్డర్ కావాలి\").",
    "🙋 What worker do you need?\n\nTap, or say it in a voice note (e.g. \"need a welder\")."),
  list: { button: T(l, "పని ఎంచుకోండి", "Choose work"), rows: [
    ...NEED_PAGES[k].map((id) => ({ id: `ND_S:${id}`, title: skillName(l, id).slice(0, 24) })),
    ...(k < NEED_PAGES.length - 1 ? [{ id: `ND_MORE${k + 2}`, title: T(l, "➕ ఇంకా పనులు", "➕ More work types") }] : []),
  ] },
});
const placeAsk = (l: Lang, skill: string): Out => ({
  text: T(l, `${skillName(l, skill)} — ఏ ఊరిలో? ఏ ఏరియా?\n(ఉదా: కరీంనగర్, మంకమ్మతోట)\n\n🎤 Voice లో / ✍️ రాసి పంపండి, లేదా 📍 లొకేషన్.`,
    `${skillName(l, skill)} — which village and area?\n(e.g. Karimnagar, Mankammathota)\n\n🎤 Voice / ✍️ typed, or 📍 location.`),
  buttons: [{ id: NB.loc, title: T(l, "📍 నా లొకేషన్", "📍 My location") }],
});
const urgAsk = (l: Lang, skill: string): Out => ({
  text: T(l, `${skillName(l, skill)} — ఎప్పుడు కావాలి?`, `${skillName("en", skill)} — when do you need them?`),
  buttons: (["now", "today", "enquiry"] as Urgency[]).map((u) => ({ id: `ND_U:${u}`, title: urgName(l, u) })),
});
/** The next missing answer of a draft: when → place (asked once in a lifetime). */
const nextAsk = (l: Lang, r: NeedSaved): Out => (!r.urgency ? urgAsk(l, r.skill ?? "any") : placeAsk(l, r.skill ?? "any"));
const notHeard = (l: Lang) => T(l, "🙏 సరిగ్గా అర్థం కాలేదు. కింద నొక్కండి.", "🙏 Sorry, I didn't get that. Please tap below.");
const villageOf = (t: string): string | null => {
  const v = t.trim().replace(/^(మా ఊరు|ఊరు|village)\s*[:\-]?\s*/iu, "").replace(/[.!।]+$/u, "").trim();
  return v.length < 2 || v.length > 40 || /[0-9@/]|https?:/i.test(v) ? null : v;
};

function opened(l: Lang, r: NeedSaved): Out[] {
  const skill = r.skill ?? "";
  const ws = r.workers ?? [];
  const place = r.place || T(l, "మీ దగ్గర", "near you");
  const u = r.urgency ?? "today";
  const mine: Out = u === "enquiry"
    ? { text: T(l, `✅ ${skillName(l, skill)} ఎంక్వైరీ · ${place}\n7 రోజులు పనివారికి కనిపిస్తుంది. ఎవరైనా ✋ అంటే ఇక్కడే చెప్తాము.`,
        `✅ ${skillName("en", skill)} enquiry · ${place}\nWorkers see it for 7 days. We'll tell you here when someone says ✋.`) }
    : { text: ws.length
        ? T(l, `✅ ${urgName(l, u)} · ${skillName(l, skill)} · ${place}\n${ws.length} మందికి చెప్పాము. ఎవరైనా ✋ అంటే ఇక్కడే చెప్తాము.`,
          `✅ ${urgName(l, u)} · ${skillName("en", skill)} · ${place}\nWe told ${ws.length} workers. We'll tell you here when someone says ✋.`)
        : T(l, `✅ ${urgName(l, u)} · ${skillName(l, skill)} · ${place}\nపనివారు "నాకు పని కావాలి" పంపినప్పుడు చూస్తారు. ఎవరైనా ✋ అంటే ఇక్కడే చెప్తాము.`,
          `✅ ${urgName(l, u)} · ${skillName("en", skill)} · ${place}\nWorkers see it when they ask for work. We'll tell you here when someone says ✋.`) };
  const who = r.name ? `${r.name} · ` : "";
  const asks: Out[] = ws.map((to) => ({ to,
    text: T(l, `🔔 ${urgName(l, u)} · ${skillName(l, skill)}\n👤 ${who}📍 ${place}`, `🔔 ${urgName("en", u)} · ${skillName("en", skill)}\n👤 ${who}📍 ${place}`),
    buttons: [{ id: `ND_O:${r.id}`, title: T(l, "✋ నేను చేస్తా", "✋ I'll do it") }] }));
  return [mine, ...asks];
}
/** v122: the worker's board — open alerts nearby, own work first; null when there are none. */
export function boardOut(l: Lang, rows: BoardRow[], head = ""): Out | null {
  if (!rows.length) return null;
  return {
    text: `${head}${T(l, `💼 దగ్గర్లో పని (${rows.length})`, `💼 Work nearby (${rows.length})`)}`,
    list: { button: T(l, "పని చూడండి", "See work"), rows: [
      ...rows.slice(0, 9).map((r) => ({ id: `ND_V:${r.id}`, title: `${URG[r.urgency][0]} ${skillName(l, r.skill)}`.slice(0, 24),
        description: [[r.area, r.village].filter(Boolean).join(", "), r.km ? `${r.km} km` : null].filter(Boolean).join(" · ").slice(0, 72) })),
      { id: "PN_CHANGE", title: T(l, "🔁 నా పని మార్చు", "🔁 Change my work") }] },
  };
}
const tooMany = (l: Lang): Out => ({ text: T(l, "🙏 మీవి ఇప్పటికే 3 అడుగుతున్నాయి. రేపు మళ్లీ అడగండి.", "🙏 You already have 3 open requests. Please ask again tomorrow.") });

/** undefined = not ours. */
export async function handleNeed(m: Inbound, l: Lang, ops: NeedOps): Promise<Out[] | undefined> {
  const t = (m.text ?? "").trim().replace(/[.!।]+$/u, "");
  const n = m.from;
  let o: RegExpExecArray | null;
  if ((o = VIEW_TAP.exec(t))) {
    const v = await ops.view(o[1]);
    if (!v.ok) return [{ text: T(l, "🙏 ఈ పని ఇప్పుడు లేదు.", "🙏 This job is no longer open.") }];
    const at = [v.village, v.area].filter(Boolean).join(", ") || "—";
    return [{ text: T(l, `${urgName(l, v.urgency)} · ${skillName(l, v.skill)}\n👤 ${v.name ?? "—"}\n📍 ${at}`,
      `${urgName("en", v.urgency)} · ${skillName("en", v.skill)}\n👤 ${v.name ?? "—"}\n📍 ${at}`),
      buttons: [{ id: `ND_O:${v.id}`, title: T(l, "✋ నేను చేస్తా", "✋ I'll do it") }] }];
  }
  if ((o = OFFER_TAP.exec(t))) {
    const r = await ops.offer(o[1], n);
    if (!r.ok) return [{ text: T(l, r.reason === "own" ? "ఇది మీ అభ్యర్థనే 🙂" : "🙏 ఈ పని ఇప్పుడు లేదు.", r.reason === "own" ? "This is your own request 🙂" : "🙏 This job is no longer open.") }];
    const about = [r.age ? T(l, `${r.age} ఏళ్ళు`, `${r.age} yrs`) : null, r.village].filter(Boolean).join(" · ");
    const who = (r.name ? r.name : T(l, "ఒకరు", "Someone")) + (about ? ` (${about})` : "");
    return [{ text: T(l, "✅ అడిగినవారికి చెప్పాము. వారు ఒప్పుకుంటే నంబర్ పంపుతాము.", "✅ We told them. If they agree, we'll send the number.") },
      { to: r.asker!, text: T(l, `✋ ${who} — ${skillName(l, r.skill)} పనికి రెడీ.`, `✋ ${who} is ready for the ${skillName("en", r.skill)} work.`),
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
  const mp = MORE_TAP.exec(t);
  if (mp && Number(mp[1]) >= 2 && Number(mp[1]) <= NEED_PAGES.length) return [skillList(l, Number(mp[1]) - 1)];
  if (t === NB.start || NEED_WORDS.test(t)) {
    await ops.save(n, m.name ? { name: m.name } : {});
    return [skillList(l)];
  }
  const done = (r: NeedSaved): Out[] => (!r.ok ? [r.reason === "too_many" ? tooMany(l) : { text: notHeard(l) }] : r.opened ? opened(l, r) : [nextAsk(l, r)]);
  if (direct) {
    // one sentence may carry all three: "ఇప్పుడే ప్లంబర్ కావాలి కరీంనగర్ లో"
    const u = sk ? null : urgencyFrom(t);
    const v = sk ? null : placeIn(t);
    return done(await ops.save(n, { skill: direct, ...(u ? { urgency: u } : {}), ...(v ? { village: v } : {}), ...(m.name ? { name: m.name } : {}) }));
  }
  const ut = URG_TAP.exec(t);
  if (ut) return done(await ops.save(n, { urgency: ut[1] as Urgency }));
  // a waiting draft: its one missing answer
  const d = await ops.draft(n);
  if (!d.id) return undefined;
  if (/^(hi+|hello|menu|0|నమస్తే|హాయ్|హలో)$/iu.test(t)) return undefined;
  if (!d.skill) {
    const s = skillFrom(t);
    if (!s) return [{ text: notHeard(l) }, skillList(l)];
    return done(await ops.save(n, { skill: s }));
  }
  if (!d.urgency) {
    const u = urgencyFrom(t);
    return u ? done(await ops.save(n, { urgency: u })) : [{ text: notHeard(l) }, urgAsk(l, d.skill)];
  }
  if (t === NB.loc) return [{ text: T(l, "📍 కింద 'Send location' నొక్కండి.", "📍 Tap 'Send location' below."), askLocation: true }];
  const pl = m.loc ? null : placeFrom(t);
  const p = m.loc ? { lat: m.loc.lat, lng: m.loc.lng } : pl?.village ? { village: pl.village, ...(pl.area ? { area: pl.area } : {}) } : null;
  if (!p) return [{ text: notHeard(l) }, placeAsk(l, d.skill)];
  return done(await ops.save(n, p));
}
