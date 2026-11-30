// v40 — Interest Circles (owner, 30 Nov 2026: "we are going to work only in bot. Let us attend jobs relevant to bot groups"
// → "and you start building it"). Stand Circle (circle.ts) for every youth interest, for ANYONE who messages the bot (no app
// account; a nickname, never a number):
//   CIRCLES / సర్కిల్స్ / గ్రూపులు → a WhatsApp list of circles (Nurses & Health jobs, Drivers & Delivery, Office & Computer
//     jobs, Shop & Sales jobs, Skilled trades, Spoken English, Karimnagar Youth, Fun & Talent) → first time a nickname.
//   In a circle, three buttons: 🧱 Wall (last 8 posts of 48 hours: words, voice notes as audio, video links) ·
//     ✍️ Post (the next message within 5 minutes goes on the wall: words, a voice note, or a YouTube/Instagram/Facebook/
//     ShareChat/Moj link) · 💼 Jobs (3 open jobs that fit the circle) — or 👀 Who's in for circles without jobs.
//   Words: POST <words>, WHO, REPORT <n> (your own n removes it; 3 reports hide anyone's), TALK <name> (only on their YES
//     do both get each other's chat link), LEAVE CIRCLE, MY CIRCLE.
// Safety (no 24-hour watching): phone numbers and "pay a fee" words are refused (gr_text_problem), only known video sites,
// 3 reports hide a post, 10 posts an hour, wall posts go after 48 hours. People pull (WALL); the bot never broadcasts.
// Nothing about health care or rides. Pure logic: every database call goes through IcOps (ic_* functions).
import type { Inbound, Lang, Out } from "./bot.ts";

export type IcCircle = { id: string; code: string; name_en: string; name_te: string; jobs: boolean };
export type IcMe = { known: boolean; nickname?: string | null; circle?: IcCircle | null; picking?: boolean; naming?: boolean; posting?: boolean };
export type IcRow = { n: number; code: string; name_en: string; name_te: string; members: number };
export type IcPost = { n: number; kind: "text" | "voice" | "link"; name: string; me: boolean; body: string | null; media_id: string | null; link: string | null; at: string };
export type IcRes = { ok: boolean; reason?: string; circle?: IcCircle | null; nickname?: string };
export type IcOps = {
  me(n: string): Promise<IcMe>;
  list(n: string): Promise<IcRow[]>;
  pick(n: string, k: number): Promise<IcRes>;
  name(n: string, name: string): Promise<IcRes>;
  postOpen(n: string): Promise<IcRes>;
  postCancel(n: string): Promise<void>;
  post(n: string, kind: "text" | "voice" | "link", body: string | null, mediaId: string | null, link: string | null): Promise<IcRes>;
  wall(n: string): Promise<IcRes & { posts?: IcPost[] }>;
  report(n: string, k: number): Promise<{ ok: boolean; reason?: string; reports?: number; hidden?: boolean; removed?: boolean }>;
  who(n: string): Promise<IcRes & { members?: number; active?: string[] }>;
  leave(n: string): Promise<IcRes>;
  jobs(n: string): Promise<IcRes & { jobs?: { code: string; title: string; place: string | null; pay: string | null }[] }>;
  talk(n: string, name: string): Promise<{ ok: boolean; reason?: string; id?: string; to_phone?: string; to_name?: string; from_name?: string; circle?: IcCircle }>;
  answer(n: string, id: string, yes: boolean): Promise<{ ok: boolean; reason?: string; yes?: boolean; from_name?: string; to_name?: string; from_phone?: string; to_phone?: string | null }>;
  /** v41: daily "3 jobs for you" on / off (STOP JOBS / START JOBS). */
  daily(n: string, on: boolean): Promise<{ ok: boolean; reason?: string }>;
};

/** v41: one row of the evening jobs message (ic_jobs_due_svc). */
export type IcDue = { phone: string; lang: string; circle_en: string; circle_te: string; jobs: { code: string; title: string; place: string | null; pay: string | null }[] };

/** v41: the evening "3 jobs for you" message (sent only inside WhatsApp's free 24-hour window). */
export function dailyJobsText(row: IcDue): string {
  const l: Lang = row.lang === "en" ? "en" : "te";
  const lines = row.jobs.slice(0, 3).map((j, i) => `${i + 1}. ${j.title}${j.place ? ` · ${j.place}` : ""}${j.pay ? ` · ₹${j.pay}` : ""} (${j.code})`);
  return T(l,
    `💼 ఈ రోజు మీ కోసం ఉద్యోగాలు – ${row.circle_te}:\n${lines.join("\n")}\nదరఖాస్తు: APPLY <కోడ్>. ఉద్యోగానికి ఎప్పుడూ డబ్బు కట్టకండి.\nరోజూ వద్దంటే: STOP JOBS\n${FOOT(l)}`,
    `💼 Today's jobs for you – ${row.circle_en}:\n${lines.join("\n")}\nTo apply: APPLY <code>. Never pay money for a job.\nDon't want these daily? STOP JOBS\n${FOOT(l)}`);
}

const T = (l: Lang, te: string, en: string) => (l === "te" ? te : en);
export const IB = { menu: "IC_MENU", wall: "IC_WALL", post: "IC_POST", jobs: "IC_JOBS", who: "IC_WHO", list: "IC_LIST" } as const;
export const PICK = /^IC_PICK:(\d{1,2})$/;
export const POSTED = "IC_POSTED";
export const FAILED = "IC_FAILED";
const ANSWER = /^IC_(YES|NO):([0-9a-f-]{36})$/;
const FOOT = (l: Lang) => T(l, "— భరోసే AI · సర్కిల్స్", "— Bharose AI · Circles");
const cname = (l: Lang, c?: IcCircle | null) => (c ? T(l, c.name_te, c.name_en) : "");

const w = (t: string) => t.normalize("NFC").replace(/[.!?।]+$/u, "").replace(/\s+/g, " ").trim();
const isList = (t: string) => /^(circles|my circles|join circle|youth circles|youth|groups|సర్కిల్స్|సర్కిల్|గ్రూపులు|గ్రూప్స్|యువత)$/i.test(t);
const isHome = (t: string) => /^(my circle|నా సర్కిల్)$/i.test(t);
const isWall = (t: string) => /^(wall|circle wall|గోడ|వాల్)$/i.test(t);
const isWho = (t: string) => /^(who|who'?s in|ఎవరున్నారు|ఎవరు)$/i.test(t);
const DAILY = /^(stop|start) jobs$|^(జాబ్స్ ఆపు|జాబ్స్ కావాలి)$/iu;
const isLeave = (t: string) => /^(leave circle|సర్కిల్ వదిలేయి|సర్కిల్ వదిలేస్తా)$/i.test(t);
/** Words that always leave a waiting step and go back to the rest of the bot. */
const isEscape = (t: string) => /^(hi|hello|hey|menu|start|0|cancel|stop|namaste|నమస్తే|హాయ్|హలో|మెనూ|ఆపు)$/i.test(t);
const POST = /^(?:post|పోస్ట్)\s+(.+)$/isu;
const REPORT = /^(?:report|రిపోర్ట్)\s+(\d{1,2})$/iu;
const TALK = /^(?:talk|chat|మాట్లాడు)\s+(\S{2,20})$/iu;
const LINK = /https:\/\/\S+/i;
const VIDEO_SITE = /^https:\/\/((www|m)\.)?(youtube\.com|youtu\.be|instagram\.com|facebook\.com|fb\.watch|sharechat\.com|mojapp\.in)\/\S*$/i;
const wa = (phone: string) => `https://wa.me/${phone.replace(/\D/g, "")}`;

export function reasonText(l: Lang, r?: string): string {
  switch (r) {
    case "no_phone": return T(l, "📵 ఫోన్ నంబర్లు పెట్టకూడదు. మాట్లాడాలంటే: మాట్లాడు <పేరు>", "📵 Phone numbers are not allowed. To talk to someone: TALK <name>");
    case "no_fee": return T(l, "⚠️ ఉద్యోగానికి ఎప్పుడూ డబ్బు కట్టకండి. ఫీజు అడిగే మాటలు పెట్టలేము.", "⚠️ Never pay money for a job. Messages asking for fees can't be posted.");
    case "link_not_allowed": return T(l, "🔗 YouTube, Instagram, Facebook, ShareChat, Moj వీడియో లింకులు మాత్రమే.", "🔗 Only YouTube, Instagram, Facebook, ShareChat or Moj video links.");
    case "too_fast": return T(l, "⏳ కొంచెం ఆగండి – గంటకు 10 పోస్టులు మాత్రమే.", "⏳ Slow down a little – 10 posts an hour.");
    case "bad_name": return T(l, "పేరు 2–20 అక్షరాలు, ఫోన్ నంబర్ కాదు. ఉదా: రవి", "A name of 2–20 letters, not a phone number. e.g. Ravi");
    case "no_member": return T(l, "ఆ పేరుతో మీ సర్కిల్ లో ఎవరూ లేరు. \"ఎవరున్నారు\" పంపి పేర్లు చూడండి.", "Nobody with that name in your circle. Send WHO to see names.");
    case "too_many": return T(l, "ఈ రోజుకు 5 మాట్లాడే అభ్యర్థనలు అయిపోయాయి.", "You've sent 5 talk requests today.");
    case "no_post": return T(l, "ఆ నంబర్ గోడపై లేదు. \"గోడ\" పంపి నంబర్లు చూడండి.", "That number isn't on the wall. Send WALL to see the numbers.");
    default: return T(l, "ఇప్పుడు కుదరలేదు. మళ్ళీ ప్రయత్నించండి.", "That didn't work. Please try again.");
  }
}

export function listOut(l: Lang, rows: IcRow[]): Out {
  return {
    text: T(l,
      `👥 సర్కిల్స్ – మీలాంటి యువతతో మాట్లాడండి, ఉద్యోగాలు, వీడియోలు, వాయిస్ నోట్లు పంచుకోండి. నంబర్లు ఎవరికీ కనిపించవు.\nఒక సర్కిల్ ఎంచుకోండి:\n${FOOT(l)}`,
      `👥 Circles – talk with young people like you; share jobs, videos and voice notes. Numbers are never shown.\nPick a circle:\n${FOOT(l)}`),
    list: { button: T(l, "సర్కిల్స్", "Circles"), rows: rows.slice(0, 10).map((r) => ({ id: `IC_PICK:${r.n}`, title: T(l, r.name_te, r.name_en).slice(0, 24),
      description: T(l, `${r.members} మంది`, `${r.members} members`) })) },
  };
}

export function homeOut(l: Lang, c: IcCircle): Out {
  return {
    text: T(l,
      `👥 ${c.name_te}\n🧱 గోడ – 2 రోజుల పోస్టులు, వాయిస్ నోట్లు, వీడియోలు\n✍️ పోస్ట్ – మాటలు, 🎤 వాయిస్ నోట్ లేదా వీడియో లింక్ పంపండి${c.jobs ? "\n💼 ఉద్యోగాలు – ఈ సర్కిల్ కి సరిపోయే 3 ఉద్యోగాలు" : ""}\n👀 ఎవరున్నారు · 💬 మాట్లాడు <పేరు> · 🚩 రిపోర్ట్ <నంబర్> · సర్కిల్స్ (మార్చండి)\nఉద్యోగానికి ఎప్పుడూ డబ్బు కట్టకండి.\n${FOOT(l)}`,
      `👥 ${c.name_en}\n🧱 Wall – 2 days of posts, voice notes and videos\n✍️ Post – send words, a 🎤 voice note or a video link${c.jobs ? "\n💼 Jobs – 3 jobs that fit this circle" : ""}\n👀 WHO · 💬 TALK <name> · 🚩 REPORT <number> · CIRCLES (switch)\nNever pay money for a job.\n${FOOT(l)}`),
    buttons: [
      { id: IB.wall, title: T(l, "🧱 గోడ", "🧱 Wall") },
      { id: IB.post, title: T(l, "✍️ పోస్ట్", "✍️ Post") },
      c.jobs ? { id: IB.jobs, title: T(l, "💼 ఉద్యోగాలు", "💼 Jobs") } : { id: IB.who, title: T(l, "👀 ఎవరున్నారు", "👀 Who's in") },
    ],
  };
}

/** The wall: one line per post; a voice note follows its line as audio; then how to add yours or report. */
export function wallOuts(l: Lang, c: IcCircle, posts: IcPost[]): Out[] {
  const out: Out[] = [];
  if (!posts.length) {
    out.push({ text: T(l, `🧱 ${c.name_te} గోడ ఖాళీగా ఉంది. మొదటి పోస్ట్ మీదే అవ్వండి!`, `🧱 The ${c.name_en} wall is empty. Be the first to post!`),
      buttons: [{ id: IB.post, title: T(l, "✍️ పోస్ట్", "✍️ Post") }] });
    return out;
  }
  let lines: string[] = [];
  const flush = () => { if (lines.length) { out.push({ text: lines.join("\n\n") }); lines = []; } };
  lines.push(T(l, `🧱 ${c.name_te} గోడ (చివరి ${posts.length}):`, `🧱 ${c.name_en} wall (last ${posts.length}):`));
  for (const p of posts) {
    const who = p.me ? T(l, "మీరు", "You") : p.name;
    if (p.kind === "voice" && p.media_id) {
      lines.push(`${p.n}. 🎙️ ${who}`);
      flush();
      out.push({ audio: { id: p.media_id } });
    } else if (p.kind === "link" && p.link) {
      lines.push(`${p.n}. 🎬 ${who}${p.body ? `: ${p.body}` : ""}\n${p.link}`);
    } else {
      lines.push(`${p.n}. 💬 ${who}: ${p.body ?? ""}`);
    }
  }
  flush();
  out.push({ text: T(l, "తప్పుగా ఉంటే: రిపోర్ట్ <నంబర్> (మీదైతే తీసేస్తుంది).", "Something wrong? REPORT <number> (your own is removed)."),
    buttons: [{ id: IB.post, title: T(l, "✍️ పోస్ట్", "✍️ Post") }, { id: IB.menu, title: T(l, "👥 నా సర్కిల్", "👥 My circle") }] });
  return out;
}

export function askOut(l: Lang, id: string, fromName: string, c: IcCircle | undefined, to: string): Out {
  return { to, text: T(l,
    `💬 ${cname(l, c)} సర్కిల్ లో ${fromName} మీతో WhatsApp లో మాట్లాడాలనుకుంటున్నారు. "అవును" అంటేనే మీ ఇద్దరికీ ఒకరి లింక్ ఒకరికి వస్తుంది.\n${FOOT(l)}`,
    `💬 ${fromName} from the ${cname(l, c)} circle wants to chat with you on WhatsApp. Only if you say Yes do you both get each other's chat link.\n${FOOT(l)}`),
    buttons: [{ id: `IC_YES:${id}`, title: T(l, "✅ అవును", "✅ Yes") }, { id: `IC_NO:${id}`, title: T(l, "❌ ఇప్పుడు కాదు", "❌ Not now") }] };
}

/** A message for the circles, or undefined when it is not one (the rest of the bot handles it). */
export async function handleCircles(m: Inbound, lang: Lang, ops: IcOps): Promise<Out[] | undefined> {
  if (m.kind !== "text" && m.kind !== "interactive" && m.kind !== "button") return undefined;
  const raw = (m.text || "").trim();
  const t = w(raw);
  if (!t || raw.length > 600) return undefined;
  const n = m.from;

  if (t === POSTED) return [{ text: T(lang, "✅ మీ వాయిస్ నోట్ గోడపై ఉంది – 2 రోజులు.", "✅ Your voice note is on the wall for 2 days."),
    buttons: [{ id: IB.wall, title: T(lang, "🧱 గోడ", "🧱 Wall") }] }];
  if (t === FAILED) return [{ text: T(lang, "🎙️ వాయిస్ నోట్ ఉంచలేకపోయాం (1 నిమిషం లోపు ఉండాలి). మళ్ళీ ✍️ పోస్ట్ నొక్కి పంపండి.", "🎙️ We couldn't keep that voice note (keep it under 1 minute). Tap ✍️ Post and send it again.") }];

  const pick = PICK.exec(t);
  const ans = ANSWER.exec(t);
  const btn = (Object.values(IB) as string[]).includes(t);
  const post = POST.exec(raw);
  const report = REPORT.exec(t);
  const talk = TALK.exec(t);
  const daily = DAILY.exec(t);
  const word = isList(t) || isHome(t) || isWall(t) || isWho(t) || isLeave(t) || !!daily;
  const digit = /^[1-9]$/.test(t);
  const plain = !pick && !ans && !btn && !post && !report && !talk && !word;
  // Cheap exit for ordinary messages: only people with a waiting circle step are looked up.
  const me = await ops.me(n);
  if (plain && !(me.picking && digit) && !me.naming && !me.posting) return undefined;
  if (!me.known && plain) return undefined;

  // A waiting step never traps anyone: Hi / menu / 0 / stop leave it and go to the rest of the bot.
  if (plain && isEscape(t)) {
    if (me.posting) await ops.postCancel(n);
    return undefined;
  }

  if (ans) {
    const r = await ops.answer(n, ans[2]!, ans[1] === "YES");
    if (!r.ok) return [{ text: T(lang, "ఆ అభ్యర్థన గడువు ముగిసింది.", "That request has expired.") }];
    if (!r.yes) return [{ text: T(lang, "సరే, చెప్పలేదు. ఎవరికీ మీ నంబర్ వెళ్ళలేదు.", "OK, declined. Your number was not shared.") }];
    const out: Out[] = [{ text: T(lang, `✅ ${r.from_name ?? ""} తో మాట్లాడండి: ${wa(r.from_phone ?? "")}`, `✅ Chat with ${r.from_name ?? ""}: ${wa(r.from_phone ?? "")}`) }];
    if (r.from_phone && r.to_phone) out.push({ to: r.from_phone, text: T(lang, `✅ ${r.to_name ?? ""} అవును అన్నారు. మాట్లాడండి: ${wa(r.to_phone)}`, `✅ ${r.to_name ?? ""} said yes. Chat: ${wa(r.to_phone)}`) });
    return out;
  }

  if (daily) {
    if (!me.known) return undefined;
    const on = /^start/i.test(t) || t === "జాబ్స్ కావాలి";
    const r = await ops.daily(n, on);
    if (!r.ok) return undefined;
    return [{ text: on ? T(lang, "✅ సరే, సాయంత్రం మీ సర్కిల్ కి సరిపోయే ఉద్యోగాలు పంపుతాం.", "✅ OK, we'll send jobs for your circle in the evening.")
      : T(lang, "✅ సరే, రోజువారీ ఉద్యోగాలు ఆపాం. మళ్ళీ కావాలంటే: START JOBS", "✅ OK, daily jobs stopped. To get them again: START JOBS") }];
  }

  if (isList(t) || t === IB.list) {
    const rows = await ops.list(n);
    return rows.length ? [listOut(lang, rows)] : [{ text: reasonText(lang) }];
  }

  if (pick || (digit && me.picking && plain)) {
    const k = Number(pick ? pick[1] : t);
    const r = await ops.pick(n, k);
    if (r.reason === "no_name") return [{ text: T(lang,
      `👥 ${cname(lang, r.circle)} – సర్కిల్ లో మీ పేరు ఏమిటి? (మొదటి పేరు మాత్రమే, ఫోన్ నంబర్ కాదు)`,
      `👥 ${cname(lang, r.circle)} – what name should the circle see? (first name only, not your phone number)`) }];
    if (!r.ok || !r.circle) return [{ text: reasonText(lang, r.reason) }];
    return [{ text: T(lang, `✅ మీరు ${r.circle.name_te} సర్కిల్ లో చేరారు.`, `✅ You've joined ${r.circle.name_en}.`) }, homeOut(lang, r.circle)];
  }

  if (me.naming && plain) {
    const r = await ops.name(n, raw);
    if (!r.ok) return [{ text: reasonText(lang, r.reason) }];
    if (!r.circle) return [{ text: T(lang, `✅ సరే, ${r.nickname}! "సర్కిల్స్" పంపి ఒకటి ఎంచుకోండి.`, `✅ OK, ${r.nickname}! Send CIRCLES to pick one.`) }];
    return [{ text: T(lang, `✅ ${r.nickname}, మీరు ${r.circle.name_te} సర్కిల్ లో చేరారు.`, `✅ ${r.nickname}, you've joined ${r.circle.name_en}.`) }, homeOut(lang, r.circle)];
  }

  // Everything below needs a circle.
  if (!me.circle) {
    // WHO / WALL / TALK / REPORT / LEAVE mean other things to people outside the circles: let the rest of the bot have them.
    if (plain || isWho(t) || isWall(t) || isLeave(t) || talk || report) return undefined;
    const rows = await ops.list(n);
    return [{ text: T(lang, "ముందు ఒక సర్కిల్ లో చేరండి.", "Join a circle first.") }, listOut(lang, rows)];
  }
  const c = me.circle;

  if (t === IB.menu || isHome(t)) return [homeOut(lang, c)];

  if (t === IB.post) {
    const r = await ops.postOpen(n);
    if (!r.ok) return [{ text: reasonText(lang, r.reason) }];
    return [{ text: T(lang,
      "✍️ ఇప్పుడు పంపండి (5 నిమిషాల్లో): మాటలు, 🎤 మైక్ నొక్కి పట్టి వాయిస్ నోట్, లేదా YouTube / Instagram వీడియో లింక్. ఫోన్ నంబర్లు వద్దు.",
      "✍️ Send it now (within 5 minutes): words, a 🎤 voice note (hold the mic), or a YouTube / Instagram video link. No phone numbers.") }];
  }

  if (post || (me.posting && plain)) {
    const body = (post ? post[1]! : raw).trim();
    const link = LINK.exec(body)?.[0] ?? null;
    let r: IcRes;
    if (link) {
      if (!VIDEO_SITE.test(link)) return [{ text: reasonText(lang, "link_not_allowed") }];
      const words = body.replace(link, "").trim();
      r = await ops.post(n, "link", words || null, null, link);
    } else {
      r = await ops.post(n, "text", body, null, null);
    }
    if (!r.ok) return [{ text: reasonText(lang, r.reason) }];
    return [{ text: T(lang, "✅ గోడపై పెట్టాం – 2 రోజులు ఉంటుంది.", "✅ Posted on the wall for 2 days."),
      buttons: [{ id: IB.wall, title: T(lang, "🧱 గోడ", "🧱 Wall") }, { id: IB.menu, title: T(lang, "👥 నా సర్కిల్", "👥 My circle") }] }];
  }

  if (t === IB.wall || isWall(t)) {
    const r = await ops.wall(n);
    if (!r.ok) return [{ text: reasonText(lang, r.reason) }];
    return wallOuts(lang, c, r.posts ?? []);
  }

  if (t === IB.who || isWho(t)) {
    const r = await ops.who(n);
    if (!r.ok) return [{ text: reasonText(lang, r.reason) }];
    const names = (r.active ?? []).join(", ");
    return [{ text: T(lang,
      `👀 ${c.name_te}: ${r.members ?? 0} మంది సభ్యులు.${names ? `\nఈ రోజు వచ్చినవారు: ${names}` : ""}\n💬 ఒకరితో మాట్లాడాలంటే: మాట్లాడు <పేరు>`,
      `👀 ${c.name_en}: ${r.members ?? 0} members.${names ? `\nHere today: ${names}` : ""}\n💬 To talk to one: TALK <name>`) }];
  }

  if (t === IB.jobs) {
    const r = await ops.jobs(n);
    if (r.reason === "no_jobs_here") return [{ text: T(lang, "ఈ సర్కిల్ కి ఉద్యోగాల జాబితా లేదు. ఉద్యోగాలకు: JOBS", "This circle has no job list. For jobs: JOBS") }];
    if (!r.ok) return [{ text: reasonText(lang, r.reason) }];
    const jobs = r.jobs ?? [];
    if (!jobs.length) return [{ text: T(lang, `💼 ${c.name_te} కి ఇప్పుడు కొత్త ఉద్యోగాలు లేవు. రేపు మళ్ళీ చూడండి. అన్ని ఉద్యోగాలు: JOBS`, `💼 No new jobs for ${c.name_en} right now. Check again tomorrow. All jobs: JOBS`) }];
    const lines = jobs.map((j, i) => `${i + 1}. ${j.title}${j.place ? ` · ${j.place}` : ""}${j.pay ? ` · ₹${j.pay}` : ""} (${j.code})`);
    return [{ text: T(lang,
      `💼 ${c.name_te} – ఉద్యోగాలు:\n${lines.join("\n")}\nదరఖాస్తు: APPLY <కోడ్>. ఉద్యోగానికి ఎప్పుడూ డబ్బు కట్టకండి.`,
      `💼 ${c.name_en} – jobs:\n${lines.join("\n")}\nTo apply: APPLY <code>. Never pay money for a job.`) }];
  }

  if (report) {
    const r = await ops.report(n, Number(report[1]));
    if (!r.ok) return [{ text: reasonText(lang, r.reason) }];
    if (r.removed) return [{ text: T(lang, "🗑️ మీ పోస్ట్ తీసేశాం.", "🗑️ Your post was removed.") }];
    return [{ text: r.hidden ? T(lang, "🚩 ధన్యవాదాలు. ఈ పోస్ట్ దాచబడింది.", "🚩 Thank you. This post is now hidden.")
      : T(lang, "🚩 ధన్యవాదాలు, రిపోర్ట్ అందింది. 3 రిపోర్టులు వస్తే పోస్ట్ దాచబడుతుంది.", "🚩 Thank you, report received. 3 reports hide a post.") }];
  }

  if (talk) {
    const r = await ops.talk(n, talk[1]!);
    if (!r.ok || !r.id || !r.to_phone) return [{ text: reasonText(lang, r.reason) }];
    return [
      { text: T(lang, `💬 ${r.to_name} గారిని అడిగాం. వారు "అవును" అంటేనే మీ ఇద్దరికీ లింక్ వస్తుంది.`, `💬 We asked ${r.to_name}. Only if they say yes do you both get each other's chat link.`) },
      askOut(lang, r.id, r.from_name ?? "", r.circle ?? c, r.to_phone),
    ];
  }

  if (isLeave(t)) {
    const r = await ops.leave(n);
    if (!r.ok) return [{ text: reasonText(lang, r.reason) }];
    return [{ text: T(lang, `✅ ${c.name_te} నుండి బయటకు వచ్చారు. మళ్ళీ చేరాలంటే: సర్కిల్స్`, `✅ You left ${c.name_en}. To join again: CIRCLES`) }];
  }

  return undefined;
}
