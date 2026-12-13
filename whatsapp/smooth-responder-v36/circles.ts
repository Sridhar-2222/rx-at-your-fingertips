// v40 — Interest Circles (owner, 30 Nov 2026: "we are going to work only in bot. Let us attend jobs relevant to bot groups"
// → "and you start building it"). Stand Circle (circle.ts) for every youth interest, for ANYONE who messages the bot (no app
// account; a nickname, never a number):
//   CIRCLES / సర్కిల్స్ / గ్రూపులు → a WhatsApp list of circles (Nurses & Health jobs, Drivers & Delivery, Office & Computer
//     jobs, Shop & Sales jobs, Skilled trades, Spoken English, Karimnagar Youth, Fun & Talent) → first time a nickname.
//   In a circle, three buttons: 🧱 Wall · ✍️ Post · 💼 Jobs (or 👀 Who's in for circles without jobs).
//   Words: POST <words>, WHO, REPORT <n> (your own n removes it; 3 reports hide anyone's), TALK <name> (only on their YES
//     do both get each other's chat link), LEAVE CIRCLE, MY CIRCLE.
// v42 — "make it youth attractive … the whole app playful" (owner, 30 Nov 2026):
//   📸 photos and 🎬 own video clips on the wall (while ✍️ Post is open), 🎯 a daily challenge per circle, ❤️ 🔥 😂 👏
//   reactions (❤️ 3 / LIKE 3, or tap ❤️ under the wall), ✨ sparks (2 a post + 1 a reaction you get), 🔥 streak (days in a
//   row), 🌟 star of yesterday, 🏆 TOP 5 of the week, 🔔 a short "new on your wall" ping to members who wrote to the bot in
//   the last 23 hours (free WhatsApp window; once an hour at most; MUTE / UNMUTE).
// v44 — Circles live INSIDE the Bharose AI Store (owner, 30 Nov 2026: "jobs is a page, circles is a vault"): MY STORE / VAULT
//   opens the Store home (📄 My papers · 🎉 Circles), every message is signed "File Bank · Circles", and Circles have
//   no jobs (no 💼 button, no evening jobs message). Jobs stay on main menu 9.
// Safety (no 24-hour watching): phone numbers and "pay a fee" words are refused (gr_text_problem), only known video sites,
// 3 reports hide a post, 10 posts an hour, wall posts go after 48 hours.
// Nothing about health care or rides. Pure logic: every database call goes through IcOps (ic_* functions).
import type { Inbound, Lang, Out } from "./bot.ts";
import { field, orType, screenOut, type FlowIdFn } from "./screens.ts";

export type IcCircle = { id: string; code: string; name_en: string; name_te: string; jobs: boolean };
export type IcMe = { known: boolean; nickname?: string | null; circle?: IcCircle | null; picking?: boolean; naming?: boolean; posting?: boolean };
export type IcRow = { n: number; code: string; name_en: string; name_te: string; members: number };
export type IcKind = "text" | "voice" | "link" | "photo" | "video";
export type Emoji = "heart" | "fire" | "lol" | "clap";
export type IcPost = { n: number; kind: IcKind; name: string; me: boolean; body: string | null; media_id: string | null; link: string | null; at: string;
  reacts?: Partial<Record<Emoji, number>>; mine?: Emoji | null };
export type IcStar = { name: string; kind: IcKind; reacts: number } | null;
export type IcPing = { phone: string; lang: string };
export type IcRes = { ok: boolean; reason?: string; circle?: IcCircle | null; nickname?: string;
  /** v42: after a post. */ name?: string; sparks?: number; streak?: number; first_today?: boolean; notify?: IcPing[] };
export type IcHome = { ok: boolean; sparks?: number; streak?: number; star?: IcStar; fresh?: number };
export type IcOps = {
  me(n: string): Promise<IcMe>;
  list(n: string): Promise<IcRow[]>;
  pick(n: string, k: number): Promise<IcRes>;
  name(n: string, name: string): Promise<IcRes>;
  postOpen(n: string): Promise<IcRes>;
  postCancel(n: string): Promise<void>;
  post(n: string, kind: IcKind, body: string | null, mediaId: string | null, link: string | null): Promise<IcRes>;
  wall(n: string): Promise<IcRes & { posts?: IcPost[]; star?: IcStar }>;
  report(n: string, k: number): Promise<{ ok: boolean; reason?: string; reports?: number; hidden?: boolean; removed?: boolean }>;
  who(n: string): Promise<IcRes & { members?: number; active?: string[] }>;
  leave(n: string): Promise<IcRes>;
  talk(n: string, name: string): Promise<{ ok: boolean; reason?: string; id?: string; to_phone?: string; to_name?: string; from_name?: string; circle?: IcCircle }>;
  answer(n: string, id: string, yes: boolean): Promise<{ ok: boolean; reason?: string; yes?: boolean; from_name?: string; to_name?: string; from_phone?: string; to_phone?: string | null }>;
  /** v42 */
  home(n: string): Promise<IcHome>;
  /** v120: the Feed across all fun circles (ic_feed_svc): newest first, or today's best 3. Read only. */
  feed?(n: string, best: boolean): Promise<{ ok: boolean; reason?: string; best?: boolean; posts?: { kind: string; name: string; circle_te: string; circle: string; me: boolean; body: string | null; link: string | null; likes: number }[] }>;
  top(n: string): Promise<{ ok: boolean; reason?: string; sparks?: number; top?: { name: string; sparks: number; me: boolean }[] }>;
  react(n: string, k: number, e: Emoji): Promise<{ ok: boolean; reason?: string; total?: number; from_name?: string; ping?: { phone: string; lang: string; sparks: number } | null }>;
  mute(n: string, on: boolean): Promise<{ ok: boolean; reason?: string }>;
  /** Copy a photo / clip from Meta to our number (null = too big or wrong type). */
  keepMedia(n: string, mediaId: string, kind: "photo" | "video", phoneNumberId: string | null): Promise<string | null>;
  /** The voice note the voice hook just kept for this person (taken once). */
  takeKept(n: string): Promise<string | null>;
  /** v51: full-screen page switch (temple_flows); absent / null = the chat post only. */
  flowId?: FlowIdFn;
  /** v56: one-time /circle page link (ic_web_link_svc); absent / null = not available. */
  screenLink?(n: string): Promise<string | null>;
  /** v114: JOIN <code>, INVITE <number>, the "Hi" offer, its Join button, NO INVITES. Absent = those words are not taken. */
  joinCode?(n: string, code: string): Promise<IcRes>;
  invite?(n: string, to: string): Promise<{ ok: boolean; reason?: string; code?: string | null }>;
  hello?(n: string): Promise<{ ok: boolean; circle?: IcCircle | null; from_name?: string | null }>;
  joinInvite?(n: string): Promise<IcRes>;
  optOut?(n: string): Promise<{ ok: boolean }>;
};

const T = (l: Lang, te: string, en: string) => (l === "te" ? te : en);
export const IB = { menu: "IC_MENU", wall: "IC_WALL", post: "IC_POST", jobs: "IC_JOBS", who: "IC_WHO", list: "IC_LIST", top: "IC_TOP", joinInv: "IC_JOININV", feed: "IC_FEED", best: "IC_BEST" } as const;
export const PICK = /^IC_PICK:(\d{1,2})$/;
/** v56: "SCREEN CIRCLE" / "CIRCLE SCREEN" / "సర్కిల్ స్క్రీన్" sends the one-time link to the Circles page (kept apart from the driver's plain SCREEN word). */
export const isCircleScreen = (t: string) => /^(screen circles?|circles? screen|సర్కిల్(?:స్)? స్క్రీన్|స్క్రీన్ సర్కిల్(?:స్)?)$/iu.test(t.trim());
export const POSTED = "IC_POSTED";
export const FAILED = "IC_FAILED";
const ANSWER = /^IC_(YES|NO):([0-9a-f-]{36})$/;
const FOOT = (l: Lang) => T(l, "— భరోసే స్టోర్ · సర్కిల్స్ 🎉", "— Bharose Store · Circles 🎉");
const cname = (l: Lang, c?: IcCircle | null) => (c ? T(l, c.name_te, c.name_en) : "");

// ---------- v42: the fun bits ----------
export const EMOJI: Record<Emoji, string> = { heart: "❤️", fire: "🔥", lol: "😂", clap: "👏" };
const REACT = /^(❤️|❤|♥️|♥|💖|😍|🔥|😂|🤣|👏|👍|💯|like|లైక్)\s*#?\s*(\d{1,2})$/iu;
const REACT_ID = /^IC_R:(heart|fire|lol|clap):(\d{1,2})$/;
function emojiOf(s: string): Emoji {
  if (/🔥|💯/u.test(s)) return "fire";
  if (/😂|🤣/u.test(s)) return "lol";
  if (/👏/u.test(s)) return "clap";
  return "heart";
}
const reactLine = (r?: Partial<Record<Emoji, number>>) =>
  (Object.keys(EMOJI) as Emoji[]).filter((e) => (r?.[e] ?? 0) > 0).map((e) => `${EMOJI[e]}${r![e]}`).join(" ");

const KIND_ICON: Record<IcKind, string> = { text: "💬", voice: "🎙️", link: "🎬", photo: "📸", video: "🎥" };
const kindWord = (l: Lang, k: IcKind) => ({
  text: T(l, "ఒక పోస్ట్", "a post"), voice: T(l, "🎙️ వాయిస్ నోట్", "a 🎙️ voice note"), link: T(l, "🎬 వీడియో లింక్", "a 🎬 video link"),
  photo: T(l, "📸 ఫోటో", "a 📸 photo"), video: T(l, "🎥 వీడియో", "a 🎥 video clip"),
})[k];

/** A rotating daily challenge per circle (India date). [Telugu, English]. */
const CHALLENGES: Record<string, [string, string][]> = {
  nurses: [["🩺 వార్డ్ లో మొదటి రోజు కోసం ఒక టిప్ చెప్పండి", "🩺 One tip for someone's first day on a ward"],
    ["🎤 30 సెకన్ల వాయిస్ నోట్: ఈ పని ఎందుకు ఎంచుకున్నారు?", "🎤 30-second voice note: why did you choose this work?"],
    ["📸 మీ స్టడీ నోట్స్ / ట్రైనింగ్ సర్టిఫికెట్ ఫోటో (పేరు దాచి)", "📸 Photo of your study notes or training badge (hide your name)"]],
  drivers: [["🛵 కరీంనగర్ లో బెస్ట్ షార్ట్‌కట్ ఏది?", "🛵 Best shortcut in Karimnagar? Tell us!"],
    ["📸 మీ బండి – మెరిసేలా కడిగిన ఫోటో!", "📸 Your ride, washed and shining!"],
    ["🎤 వాయిస్ నోట్: మీ సరదా కస్టమర్ కథ (పేర్లు వద్దు)", "🎤 Voice note: your funniest customer story (no names)"]],
  office: [["⌨️ మీకు నచ్చిన కంప్యూటర్ / Excel ట్రిక్ ఒక లైన్ లో", "⌨️ Your favourite computer / Excel trick in one line"],
    ["🎤 ఇంటర్వ్యూ లో లాగా 30 సెకన్ల పరిచయం", "🎤 A 30-second intro, like in an interview"],
    ["📸 మీ స్టడీ డెస్క్ ఫోటో", "📸 Photo of your study desk"]],
  shop: [["🛍️ కస్టమర్ ని నవ్వించే మీ బెస్ట్ మాట?", "🛍️ Your best line to make a customer smile?"],
    ["📸 మీరు సర్దిన షెల్ఫ్ ఫోటో", "📸 Photo of a shelf you arranged"],
    ["🎤 30 సెకన్లలో ఒక పెన్ అమ్మండి!", "🎤 Sell a pen in 30 seconds!"]],
  trades: [["📸 ఈ వారం మీ బెస్ట్ పని ఫోటో", "📸 Photo of your best work this week"],
    ["🔧 కొత్తవారికి ఒక సేఫ్టీ టిప్", "🔧 One safety tip every beginner must know"],
    ["🎥 మీ టూల్ స్కిల్ చిన్న వీడియో", "🎥 A short clip of your tool skills"]],
  english: [["🎤 30 సెకన్ల ఇంగ్లీష్ పరిచయం వాయిస్ నోట్", "🎤 30-second English intro voice note"],
    ["✍️ మీ ఊరి గురించి ఇంగ్లీష్ లో 3 లైన్లు", "✍️ 3 lines about your town in English"],
    ["🎤 టంగ్ ట్విస్టర్: 'She sells sea shells…' చెప్పండి", "🎤 Tongue-twister time: 'She sells sea shells…'"]],
  town: [["📸 ఈ రోజు మీ ఏరియా బెస్ట్ ఫోటో", "📸 Best photo of your area today"],
    ["🍲 కరీంనగర్ లో బెస్ట్ స్ట్రీట్ ఫుడ్ ఎక్కడ?", "🍲 Best street food in Karimnagar – where?"],
    ["🎤 మీ వీధి నుండి ఒక మంచి వార్త", "🎤 One good news from your street"]],
  fun: [["🎥 టాలెంట్ క్లిప్: డ్యాన్స్, పాట, మిమిక్రీ – చూపించండి!", "🎥 Talent clip: dance, song, mimicry – show us!"],
    ["😂 మీ బెస్ట్ (క్లీన్) జోక్", "😂 Your best (clean) joke"],
    ["🎨 మీరు గీసిన / చేసిన దాని ఫోటో", "🎨 Photo of something you drew or made"]],
};
const ANY: [string, string][] = [["👋 హాయ్ చెప్పి, మీకు నచ్చిన ఒక విషయం చెప్పండి", "👋 Say hi and share one thing you love"]];
/** Today's challenge for a circle (changes at midnight India time). */
export function challengeOf(l: Lang, code: string, now = Date.now()): string {
  const day = Math.floor((now + 5.5 * 3_600_000) / 86_400_000);
  const set = CHALLENGES[code] ?? ANY;
  const c = set[day % set.length]!;
  return T(l, c[0], c[1]);
}

const w = (t: string) => t.normalize("NFC").replace(/[.!?।]+$/u, "").replace(/\s+/g, " ").trim();
const isList = (t: string) => /^(circles|my circles|join circle|youth circles|youth|groups|సర్కిల్స్|సర్కిల్|గ్రూపులు|గ్రూప్స్|యువత)$/i.test(t);
const isHome = (t: string) => /^(my circle|నా సర్కిల్)$/i.test(t);
// v49: BACK while ✍️ Post is open cancels the post and goes back to the circle home (never posted as words).
const isBack = (t: string) => /^(back|go back|⬅️?|వెనక్కి|వెనుకకు|వెనక్కు)$/iu.test(t);
const backTitle = (l: Lang) => T(l, "⬅️ నా సర్కిల్", "⬅️ My circle");
const isWall = (t: string) => /^(wall|circle wall|గోడ|వాల్)$/i.test(t);
const isWho = (t: string) => /^(who|who'?s in|ఎవరున్నారు|ఎవరు)$/i.test(t);
const isTop = (t: string) => /^(top|top 5|leaderboard|sparks|టాప్|స్పార్క్స్)$/i.test(t);
const MUTE = /^(mute|unmute|మ్యూట్|అన్‌?మ్యూట్)$/iu;
/** v44: the Store home words (same as jobs.ts VAULT; bare "store" stays the business role). */
const STORE = /^(vault|వాల్ట్|ఫైల్ బ్యాంక్|ఫైల్ బ్యాంకు|నా ఫైల్ బ్యాంక్|file bank|filebank|my file bank|my vault|my[ _]store|bharose store|bharose ai store|నా స్టోర్|నా భరోసే స్టోర్|భరోసే స్టోర్|భరోసే AI స్టోర్)$/i;
const isLeave = (t: string) => /^(leave circle|సర్కిల్ వదిలేయి|సర్కిల్ వదిలేస్తా)$/i.test(t);
/** Words that always leave a waiting step and go back to the rest of the bot. */
const isEscape = (t: string) => /^(hi|hello|hey|menu|start|0|cancel|stop|namaste|నమస్తే|హాయ్|హలో|మెనూ|ఆపు)$/i.test(t);
const POST = /^(?:post|పోస్ట్)\s+(.+)$/isu;
const REPORT = /^(?:report|రిపోర్ట్)\s+(\d{1,2})$/iu;
const TALK = /^(?:talk|chat|మాట్లాడు)\s+(\S{2,20})$/iu;
const JOIN_CODE = /^join\s+([A-HJ-NP-Z2-9]{8})$/i;
const INVITE = /^(?:invite|ఆహ్వానించు)\s+(\+?[\d\s-]{10,16})$/iu;
const FEED_WORD = /^(feed|ఫీడ్)$/iu;
const BEST_WORD = /^(best|బెస్ట్|today'?s best|ఈ రోజు బెస్ట్)$/iu;
const NO_INVITES = /^(no invites?|ఆహ్వానాలు వద్దు)$/iu;
const HELLO = /^(hi|hello|hey|హాయ్|హలో)$/iu;
const CIRCLE_WORD = /^(?:circle|సర్కిల్)\s+(reels|comedy|bhakti|dance|photos|food|travel)$/iu;
export const isHello = (text: string) => HELLO.test(text.trim());
const LINK = /https:\/\/\S+/i;
const VIDEO_SITE = /^https:\/\/((www|m)\.)?(youtube\.com|youtu\.be|instagram\.com|facebook\.com|fb\.watch|sharechat\.com|mojapp\.in)\/\S*$/i;
const wa = (phone: string) => `https://wa.me/${phone.replace(/\D/g, "")}`;

export function reasonText(l: Lang, r?: string): string {
  switch (r) {
    case "no_phone": return T(l, "📵 ఫోన్ నంబర్లు పెట్టకూడదు. మాట్లాడాలంటే: మాట్లాడు <పేరు>", "📵 Phone numbers are not allowed. To talk to someone: TALK <name>");
    case "no_fee": return T(l, "⚠️ ఉద్యోగానికి ఎప్పుడూ డబ్బు కట్టకండి. ఫీజు అడిగే మాటలు పెట్టలేము.", "⚠️ Never pay money for a job. Messages asking for fees can't be posted.");
    case "link_not_allowed": return T(l, "🔗 YouTube, Instagram, Facebook, ShareChat, Moj వీడియో లింకులు మాత్రమే.", "🔗 Only YouTube, Instagram, Facebook, ShareChat or Moj video links.");
    case "too_fast": return T(l, "⏳ హోల్డ్ ఆన్! గంటకు 10 పోస్టులు మాత్రమే. కొంచెం బ్రేక్ తీసుకోండి 😄", "⏳ Whoa, slow down! 10 posts an hour. Take a little break 😄");
    case "bad_name": return T(l, "పేరు 2–20 అక్షరాలు, ఫోన్ నంబర్ కాదు. ఉదా: రవి", "A name of 2–20 letters, not a phone number. e.g. Ravi");
    case "no_member": return T(l, "ఆ పేరుతో మీ సర్కిల్ లో ఎవరూ లేరు. \"ఎవరున్నారు\" పంపి పేర్లు చూడండి.", "Nobody with that name in your circle. Send WHO to see names.");
    case "too_many": return T(l, "ఈ రోజుకు 5 మాట్లాడే అభ్యర్థనలు అయిపోయాయి.", "You've sent 5 talk requests today.");
    case "no_post": return T(l, "ఆ నంబర్ గోడపై లేదు. \"గోడ\" పంపి నంబర్లు చూడండి.", "That number isn't on the wall. Send WALL to see the numbers.");
    case "own_post": return T(l, "😄 మీ పోస్ట్ కి మీరే లైక్ కొట్టలేరు! వేరేవాళ్ళ పోస్ట్ కి ❤️ ఇవ్వండి.", "😄 Nice try – you can't like your own post! Give a ❤️ to someone else's.");
    case "bad_code": return T(l, "ఆ కోడ్ సరైనది కాదు. మీ ఫ్రెండ్ ని సరైన కోడ్ అడగండి.", "That code isn't valid. Ask your friend for the right one.");
    case "bad_number": return T(l, "10 అంకెల మొబైల్ నంబర్ ఇవ్వండి. ఉదా: INVITE 9000000003", "Send a 10-digit mobile number. e.g. INVITE 9000000003");
    case "own_number": return T(l, "అది మీ సొంత నంబర్.", "That is your own number.");
    case "limit": return T(l, "ఈ రోజుకు 5 మంది ఫ్రెండ్స్ వరకే. రేపు ప్రయత్నించండి.", "5 friends a day is the limit. Try tomorrow.");
    case "no_circle": return T(l, "ముందు ఒక సర్కిల్ లో చేరండి: CIRCLES", "Join a circle first: CIRCLES");
    case "expired": return T(l, "ఆ ఆహ్వానం గడువు ముగిసింది. CIRCLES పంపి చేరండి.", "That invite has expired. Send CIRCLES to join.");
    default: return T(l, "ఇప్పుడు కుదరలేదు. మళ్ళీ ప్రయత్నించండి.", "That didn't work. Please try again.");
  }
}

export function listOut(l: Lang, rows: IcRow[]): Out {
  return {
    text: T(l,
      `🎉 సర్కిల్స్ – మీ గ్యాంగ్ ని కలవండి!\n📸 ఫోటోలు · 🎥 వీడియోలు · 🎤 వాయిస్ నోట్లు · 🎯 రోజూ ఛాలెంజ్ · ✨ స్పార్క్స్ · 🏆 టాప్ 5\nనంబర్లు ఎవరికీ కనిపించవు 🔒\nమీ సర్కిల్ ఎంచుకోండి 👇\n${FOOT(l)}`,
      `🎉 Circles – find your gang!\n📸 photos · 🎥 clips · 🎤 voice notes · 🎯 daily challenge · ✨ sparks · 🏆 top 5\nNumbers are never shown 🔒\nPick your circle 👇\n${FOOT(l)}`),
    list: { button: T(l, "🎉 సర్కిల్స్", "🎉 Circles"), rows: rows.slice(0, 10).map((r) => ({ id: `IC_PICK:${r.n}`, title: T(l, r.name_te, r.name_en).slice(0, 24),
      description: T(l, `${r.members} మంది`, `${r.members} members`) })) },
  };
}

function starLine(l: Lang, s?: IcStar): string {
  return s ? T(l, `🌟 నిన్నటి స్టార్: ${s.name} (${s.reacts} రియాక్షన్స్)`, `🌟 Star of yesterday: ${s.name} (${s.reacts} reactions)`) : "";
}

export function homeOut(l: Lang, c: IcCircle, h?: IcHome | null, now = Date.now()): Out {
  const stats = h?.ok ? [
    T(l, `✨ మీ స్పార్క్స్: ${h.sparks ?? 0}${(h.streak ?? 0) >= 1 ? ` · 🔥 ${h.streak} రోజుల స్ట్రీక్` : ""}`,
      `✨ Your sparks: ${h.sparks ?? 0}${(h.streak ?? 0) >= 1 ? ` · 🔥 ${h.streak}-day streak` : ""}`),
    starLine(l, h.star),
    (h.fresh ?? 0) > 0 ? T(l, `🆕 గోడపై ${h.fresh} కొత్తవి – చూడండి!`, `🆕 ${h.fresh} new on the wall – go see!`) : "",
  ].filter(Boolean).join("\n") : "";
  const ch = challengeOf(l, c.code, now);
  return {
    text: T(l,
      `🎉 ${c.name_te}\n${stats ? `${stats}\n` : ""}🎯 ఈ రోజు ఛాలెంజ్: ${ch}\n\n✍️ పోస్ట్: మాటలు, 🎤 వాయిస్, 📸 ఫోటో లేదా 🎥 వీడియో (+2 ✨)\n❤️ నచ్చితే: ❤️ 3 / 🔥 3 (+1 ✨ వారికి)\n🏆 TOP · 👀 WHO · 💬 TALK <పేరు> · 🔕 MUTE · 🚩 REPORT <n>\n📁 FILE BANK – మీ భరోసే స్టోర్ · 🖥️ SCREEN CIRCLE – పెద్ద స్క్రీన్\n${FOOT(l)}`,
      `🎉 ${c.name_en}\n${stats ? `${stats}\n` : ""}🎯 Today's challenge: ${ch}\n\n✍️ Post words, a 🎤 voice note, 📸 photo or 🎥 clip (+2 ✨)\n❤️ Love one? ❤️ 3 / 🔥 3 (+1 ✨ for them)\n🏆 TOP · 👀 WHO · 💬 TALK <name> · 🔕 MUTE · 🚩 REPORT <n>\n📁 FILE BANK – back to your Bharose Store · 🖥️ SCREEN CIRCLE – full screen\n${FOOT(l)}`),
    buttons: [
      { id: IB.wall, title: T(l, "🧱 గోడ", "🧱 Wall") },
      { id: IB.post, title: T(l, "✍️ పోస్ట్", "✍️ Post") },
      { id: IB.top, title: T(l, "🏆 టాప్ 5", "🏆 Top 5") },
    ],
  };
}

/** The wall: today's challenge and star on top; one line per post (photos / clips / voice notes follow as media with
 *  their reactions); then a ❤️ list to react with one tap. */
export function wallOuts(l: Lang, c: IcCircle, posts: IcPost[], star?: IcStar, now = Date.now()): Out[] {
  const out: Out[] = [];
  const top = `🎯 ${T(l, "ఈ రోజు ఛాలెంజ్", "Today's challenge")}: ${challengeOf(l, c.code, now)}${star ? `\n${starLine(l, star)}` : ""}`;
  if (!posts.length) {
    out.push({ text: T(l, `🧱 ${c.name_te} గోడ ఖాళీ! 👀\n${top}\nమొదటి పోస్ట్ మీదే అవ్వండి – +2 ✨`, `🧱 The ${c.name_en} wall is empty! 👀\n${top}\nBe the first to post – +2 ✨`),
      buttons: [{ id: IB.post, title: T(l, "✍️ పోస్ట్", "✍️ Post") }, { id: IB.menu, title: backTitle(l) }] });
    return out;
  }
  let lines: string[] = [];
  const flush = () => { if (lines.length) { out.push({ text: lines.join("\n\n") }); lines = []; } };
  lines.push(T(l, `🧱 ${c.name_te} గోడ (చివరి ${posts.length}) 🔥\n${top}`, `🧱 ${c.name_en} wall (last ${posts.length}) 🔥\n${top}`));
  for (const p of posts) {
    const who = p.me ? T(l, "మీరు", "You") : p.name;
    const rx = reactLine(p.reacts);
    const tail = rx ? `  ${rx}` : "";
    const head = `${p.n}. ${KIND_ICON[p.kind] ?? "💬"} ${who}`;
    if ((p.kind === "voice" || p.kind === "video") && p.media_id) {
      lines.push(`${head}${p.body ? `: ${p.body}` : ""}${tail}`);
      flush();
      out.push(p.kind === "voice" ? { audio: { id: p.media_id } } : { video: { id: p.media_id } });
    } else if (p.kind === "photo" && p.media_id) {
      flush();
      out.push({ image: { id: p.media_id, caption: `${head}${p.body ? `: ${p.body}` : ""}${tail}` } });
    } else if (p.kind === "link" && p.link) {
      lines.push(`${head}${p.body ? `: ${p.body}` : ""}${tail}\n${p.link}`);
    } else {
      lines.push(`${head}: ${p.body ?? ""}${tail}`);
    }
  }
  flush();
  const others = posts.filter((p) => !p.me).slice(-7);
  const rows = others.map((p) => ({ id: `IC_R:heart:${p.n}`, title: `❤️ ${p.n}. ${p.name}`.slice(0, 24),
    description: T(l, "నొక్కితే ❤️ వెళ్తుంది", "Tap to send a ❤️") }));
  rows.push({ id: IB.post, title: T(l, "✍️ నా పోస్ట్", "✍️ Post mine"), description: T(l, "+2 ✨ స్పార్క్స్", "+2 ✨ sparks") });
  rows.push({ id: IB.top, title: T(l, "🏆 టాప్ 5", "🏆 Top 5"), description: T(l, "ఈ వారం స్టార్స్", "This week's stars") });
  rows.push({ id: IB.menu, title: backTitle(l), description: T(l, "సర్కిల్ హోమ్ కి వెనక్కి", "Back to your circle home") });
  out.push({ text: T(l,
    "నచ్చిందా? ❤️ 2 · 🔥 2 · 😂 2 · 👏 2 అని పంపండి, లేదా కింద నొక్కండి 👇\nతప్పుగా ఉంటే: రిపోర్ట్ <నంబర్> (మీదైతే తీసేస్తుంది).",
    "Love it? Send ❤️ 2 · 🔥 2 · 😂 2 · 👏 2, or tap below 👇\nSomething wrong? REPORT <number> (your own is removed)."),
    list: { button: T(l, "❤️ రియాక్ట్", "❤️ React"), rows: rows.slice(0, 10) } });
  return out;
}

export function askOut(l: Lang, id: string, fromName: string, c: IcCircle | undefined, to: string): Out {
  return { to, text: T(l,
    `💬 ${cname(l, c)} సర్కిల్ లో ${fromName} మీతో WhatsApp లో మాట్లాడాలనుకుంటున్నారు. "అవును" అంటేనే మీ ఇద్దరికీ ఒకరి లింక్ ఒకరికి వస్తుంది.\n${FOOT(l)}`,
    `💬 ${fromName} from the ${cname(l, c)} circle wants to chat with you on WhatsApp. Only if you say Yes do you both get each other's chat link.\n${FOOT(l)}`),
    buttons: [{ id: `IC_YES:${id}`, title: T(l, "✅ అవును", "✅ Yes") }, { id: `IC_NO:${id}`, title: T(l, "❌ ఇప్పుడు కాదు", "❌ Not now") }] };
}

/** v44: the Store home — the person's private papers and their Circles, in one place. */
export function storeOut(l: Lang, me: IcMe, h?: IcHome | null, now = Date.now()): Out {
  const c = me.circle;
  const circ = c
    ? T(l, `🎉 సర్కిల్స్: ${c.name_te}${h?.ok ? ` · ✨ ${h.sparks ?? 0} స్పార్క్స్` : ""}${(h?.fresh ?? 0) > 0 ? ` · 🆕 ${h!.fresh} కొత్తవి` : ""}\n🎯 ఈ రోజు: ${challengeOf(l, c.code, now)}`,
        `🎉 Circles: ${c.name_en}${h?.ok ? ` · ✨ ${h.sparks ?? 0} sparks` : ""}${(h?.fresh ?? 0) > 0 ? ` · 🆕 ${h!.fresh} new` : ""}\n🎯 Today: ${challengeOf(l, c.code, now)}`)
    : T(l, "🎉 సర్కిల్స్: యువతతో ఫోటోలు, వీడియోలు, ఛాలెంజ్ – ఇంకా చేరలేదు", "🎉 Circles: photos, clips and challenges with young people – not joined yet");
  return {
    text: T(l,
      `📁 *మీ భరోసే స్టోర్* – ఉచితం, మీకు మాత్రమే 🔒\nమీ పత్రాలు భద్రపరచుకోండి. అవసరమైనప్పుడు పొందండి.\n\n📄 నా పత్రాలు: ఫోటో లేదా PDF ఇక్కడే పంపండి, లింక్ ఫార్వర్డ్ చేయండి\n${circ}\n\nక్రింద ఎంచుకోండి 👇`,
      `📁 *Your Bharose Store* – free, only yours 🔒\nKeep your papers safe. Get them when you need them.\n\n📄 My papers: send a photo or PDF right here, or forward a link\n${circ}\n\nPick one 👇`),
    buttons: [
      { id: "MY_PAPERS", title: T(l, "📄 నా పత్రాలు", "📄 My papers") },
      { id: c ? IB.menu : IB.list, title: T(l, "🎉 సర్కిల్స్", "🎉 Circles") },
    ],
  };
}

const CHEER_TE = ["🚀 బూమ్!", "🎉 సూపర్!", "🔥 కేక!", "🤩 వావ్!"];
const CHEER_EN = ["🚀 Boom!", "🎉 Superb!", "🔥 Fire!", "🤩 Wow!"];
/** After a post: a cheer, sparks / streak, and a short ping to circle members inside the free window. */
export function postedOuts(l: Lang, kind: IcKind, r: IcRes, now = Date.now()): Out[] {
  const i = Math.floor(now / 1000) % CHEER_EN.length;
  const st = r.streak ?? 0;
  const extra = [
    st >= 2 ? T(l, `🔥 ${st} రోజుల స్ట్రీక్! రేపు కూడా పోస్ట్ చేసి కొనసాగించండి.`, `🔥 ${st}-day streak! Post again tomorrow to keep it.`) : "",
    r.first_today && st < 2 ? T(l, "📅 ఈ రోజు మొదటి పోస్ట్ – స్ట్రీక్ మొదలైంది!", "📅 First post today – your streak has started!") : "",
  ].filter(Boolean).join("\n");
  const out: Out[] = [{ text: T(l,
    `${CHEER_TE[i]} మీ ${kindWord(l, kind)} గోడపై లైవ్ – 2 రోజులు! +2 ✨ (మొత్తం ${r.sparks ?? 2})${extra ? `\n${extra}` : ""}`,
    `${CHEER_EN[i]} Your ${kindWord(l, kind).replace(/^a /, "")} is live on the wall for 2 days! +2 ✨ (total ${r.sparks ?? 2})${extra ? `\n${extra}` : ""}`),
    buttons: [{ id: IB.wall, title: T(l, "🧱 గోడ", "🧱 Wall") }, { id: IB.menu, title: T(l, "👥 నా సర్కిల్", "👥 My circle") }] }];
  const c = r.circle;
  for (const p of (r.notify ?? []).slice(0, 20)) {
    if (!/^\d{6,15}$/.test(p.phone)) continue;
    const pl: Lang = p.lang === "en" ? "en" : "te";
    out.push({ to: p.phone, text: T(pl,
      `🔔 ${r.name ?? ""} ఇప్పుడే ${c ? c.name_te : ""} గోడపై ${kindWord(pl, kind)} పెట్టారు! 👀\n(ఈ పింగ్స్ వద్దంటే: MUTE)`,
      `🔔 ${r.name ?? ""} just dropped ${kindWord(pl, kind)} on the ${c ? c.name_en : ""} wall! 👀\n(Don't want these pings? MUTE)`),
      buttons: [{ id: IB.wall, title: T(pl, "🧱 చూడండి", "🧱 See it") }] });
  }
  return out;
}

/** A message for the circles, or undefined when it is not one (the rest of the bot handles it). */
export async function handleCircles(m: Inbound, lang: Lang, ops: IcOps, now = Date.now()): Promise<Out[] | undefined> {
  const n = m.from;
  // v51: a post written on the full-screen page — same checks as a typed post (video sites only, database rules).
  if (m.flow?.token === "ic:post") {
    const me = await ops.me(n);
    if (!me.circle) return [{ text: T(lang, "ముందు ఒక సర్కిల్ లో చేరండి: CIRCLES", "Join a circle first: CIRCLES") }];
    const words = field(m.flow.data, "words").slice(0, 500), link = field(m.flow.data, "link");
    if (link && (!LINK.test(link) || !VIDEO_SITE.test(link))) return [{ text: reasonText(lang, "link_not_allowed") }];
    if (!words && !link) return [{ text: reasonText(lang) }];
    const r = link ? await ops.post(n, "link", words || null, null, link) : await ops.post(n, "text", words, null, null);
    if (me.posting) await ops.postCancel(n).catch(() => {});
    if (!r.ok) return [{ text: reasonText(lang, r.reason) }];
    return postedOuts(lang, link ? "link" : "text", r, now);
  }
  // v42: a photo or video clip while ✍️ Post is open goes on the wall (otherwise the rest of the bot has it).
  if ((m.kind === "image" || m.kind === "video") && m.media) {
    const me = await ops.me(n);
    if (!me.posting || !me.circle) return undefined;
    const kind = m.kind === "image" ? "photo" : "video";
    const id = await ops.keepMedia(n, m.media.id, kind, m.phoneNumberId).catch(() => null);
    if (!id) return [{ text: kind === "photo"
      ? T(lang, "📸 ఆ ఫోటో ఉంచలేకపోయాం (5 MB లోపు JPG/PNG). మళ్ళీ ✍️ పోస్ట్ నొక్కి పంపండి.", "📸 Couldn't keep that photo (JPG/PNG under 5 MB). Tap ✍️ Post and send it again.")
      : T(lang, "🎥 ఆ వీడియో ఉంచలేకపోయాం (16 MB లోపు MP4 – 1 నిమిషం లోపు బాగుంటుంది). మళ్ళీ ✍️ పోస్ట్ నొక్కి పంపండి.", "🎥 Couldn't keep that clip (MP4 under 16 MB – under a minute works best). Tap ✍️ Post and send it again."),
      buttons: [{ id: IB.post, title: T(lang, "✍️ పోస్ట్", "✍️ Post") }] }];
    const r = await ops.post(n, kind, m.media.caption ?? null, id, null);
    if (!r.ok) return [{ text: reasonText(lang, r.reason) }];
    return postedOuts(lang, kind, r, now);
  }
  if (m.kind !== "text" && m.kind !== "interactive" && m.kind !== "button") return undefined;
  const raw = (m.text || "").trim();
  const t = w(raw);
  if (!t || raw.length > 600) return undefined;

  if (t === POSTED) {
    const id = await ops.takeKept(n);
    if (!id) return [{ text: reasonText(lang) }];
    const r = await ops.post(n, "voice", null, id, null);
    if (!r.ok) return [{ text: reasonText(lang, r.reason) }];
    return postedOuts(lang, "voice", r, now);
  }
  if (t === FAILED) return [{ text: T(lang, "🎙️ వాయిస్ నోట్ ఉంచలేకపోయాం (1 నిమిషం లోపు ఉండాలి). మళ్ళీ ✍️ పోస్ట్ నొక్కి పంపండి.", "🎙️ We couldn't keep that voice note (keep it under 1 minute). Tap ✍️ Post and send it again.") }];

  // v114: join by code, save a friend's number, "Hi" offer, no invites. Each only when the deployment provides it.
  const joined = async (r: IcRes): Promise<Out[]> => {
    if (r.reason === "no_name") return [{ text: T(lang,
      `👋 ${cname(lang, r.circle)} కి స్వాగతం! గ్యాంగ్ మిమ్మల్ని ఏ పేరుతో పిలవాలి? (మొదటి పేరు / నిక్‌నేమ్, ఫోన్ నంబర్ కాదు)`,
      `👋 Welcome to ${cname(lang, r.circle)}! What should the gang call you? (first name or nickname, not your phone number)`) }];
    if (!r.ok || !r.circle) return [{ text: reasonText(lang, r.reason) }];
    return [{ text: T(lang, `🥳 మీరు ${r.circle.name_te} సర్కిల్ లో చేరారు!`, `🥳 You're in ${r.circle.name_en}!`) },
      homeOut(lang, r.circle, await ops.home(n).catch(() => null), now)];
  };
  const jc = JOIN_CODE.exec(raw);
  if (jc && ops.joinCode) {
    const r = await ops.joinCode(n, jc[1]!.toUpperCase());
    // Not one of our circle codes: a shop's 8-character join code looks the same, so let the rest of the bot try it.
    if (r.reason === "bad_code") return undefined;
    return joined(r);
  }
  // A circle's own word: "circle reels", "circle comedy"… opens that circle (join if new).
  const cw = CIRCLE_WORD.exec(raw);
  if (cw) {
    const row = (await ops.list(n)).find((x) => x.code === cw[1]!.toLowerCase());
    if (row) return joined(await ops.pick(n, row.n));
  }
  const inv = INVITE.exec(raw);
  if (inv && ops.invite) {
    const r = await ops.invite(n, inv[1]!);
    if (!r.ok) return [{ text: reasonText(lang, r.reason) }];
    return [{ text: T(lang,
      `✅ సేవ్ చేశాం. వారు చేరేవరకు ఆ నంబర్ కి ఏమీ పంపం.\nవారికి మీరే చెప్పండి: ఈ నంబర్ కి JOIN ${r.code ?? ""} అని పంపమని.`,
      `✅ Saved. Nothing is sent to that number until they join.\nTell them yourself: send JOIN ${r.code ?? ""} to this number.`) }];
  }
  if ((FEED_WORD.test(t) || BEST_WORD.test(t) || t === IB.feed || t === IB.best) && ops.feed) {
    const best = BEST_WORD.test(t) || t === IB.best;
    const r = await ops.feed(n, best);
    if (!r.ok) return [{ text: reasonText(lang, r.reason) }];
    const rows = (r.posts ?? []).map((x, i) => {
      const what = x.link ? x.link : x.kind === "photo" ? T(lang, "📸 ఫోటో", "📸 photo") : x.kind === "voice" ? T(lang, "🎤 వాయిస్", "🎤 voice") : x.kind === "video" ? T(lang, "🎥 వీడియో", "🎥 video") : (x.body ?? "");
      return `${best ? ["🥇", "🥈", "🥉"][i] ?? "•" : "•"} ${x.me ? T(lang, "మీరు", "You") : x.name} · ${T(lang, x.circle_te, x.circle)} · ❤️ ${x.likes}\n${what}`;
    });
    const head = best ? T(lang, "🏆 ఈ రోజు బెస్ట్", "🏆 Today's best") : T(lang, "📰 ఫీడ్ · కొత్తవి ముందు", "📰 Feed · newest first");
    return [{ text: `${head}\n\n${rows.length ? rows.join("\n\n") : T(lang, "ఇంకా ఏమీ లేదు.", "Nothing yet.")}`,
      buttons: [{ id: best ? IB.feed : IB.best, title: best ? T(lang, "📰 కొత్తవి", "📰 New") : T(lang, "🏆 బెస్ట్", "🏆 Best") }, { id: IB.menu, title: backTitle(lang) }] }];
  }
  if (NO_INVITES.test(t) && ops.optOut) {
    await ops.optOut(n);
    return [{ text: T(lang, "✅ సరే. మీ నంబర్ ని ఎవరూ ఇక ఆహ్వానించలేరు.", "✅ Done. Nobody can invite your number any more.") }];
  }
  if (t === IB.joinInv && ops.joinInvite) return joined(await ops.joinInvite(n));
  const pick = PICK.exec(t);
  const ans = ANSWER.exec(t);
  const btn = (Object.values(IB) as string[]).includes(t);
  const post = POST.exec(raw);
  const report = REPORT.exec(t);
  const talk = TALK.exec(t);
  const store = STORE.test(t);
  const screen = isCircleScreen(t);
  const react = REACT_ID.exec(t) ?? REACT.exec(t);
  const mute = MUTE.exec(t);
  const word = isList(t) || isHome(t) || isWall(t) || isWho(t) || isLeave(t) || isTop(t) || store || !!mute || screen;
  const digit = /^[1-9]$/.test(t);
  const plain = !pick && !ans && !btn && !post && !report && !talk && !react && !word;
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

  if (screen) {
    const link = ops.screenLink ? await ops.screenLink(n).catch(() => null) : null;
    if (!link) return [{ text: T(lang, "స్క్రీన్ ఇప్పుడు అందుబాటులో లేదు. కొంచెం తర్వాత ప్రయత్నించండి.", "The screen is not available right now. Try a little later.") }];
    return [{ text: T(lang, "🎉 సర్కిల్స్ స్క్రీన్ తెరవడానికి కింద నొక్కండి. ఈ బటన్ 10 నిమిషాలు, ఒక్కసారే పనిచేస్తుంది.", "🎉 Tap below to open your Circles screen. This button works once, for 10 minutes."), cta: { button: T(lang, "సర్కిల్స్ తెరవండి", "Open Circles"), url: link } }];
  }

  if (store) {
    const h = me.circle ? await ops.home(n).catch(() => null) : null;
    return [storeOut(lang, me, h, now)];
  }

  if (mute) {
    if (!me.known) return undefined;
    const on = !/^(unmute|అన్)/iu.test(t);
    const r = await ops.mute(n, on);
    if (!r.ok) return undefined;
    return [{ text: on ? T(lang, "🔕 సరే, సర్కిల్ పింగ్స్ ఆపాం. మళ్ళీ కావాలంటే: UNMUTE", "🔕 OK, circle pings are off. To turn them on: UNMUTE")
      : T(lang, "🔔 పింగ్స్ ఆన్! కొత్త పోస్టులు, ❤️ వచ్చినప్పుడు చెప్తాం.", "🔔 Pings on! We'll tell you about new posts and ❤️s.") }];
  }

  if (isList(t) || t === IB.list) {
    const rows = await ops.list(n);
    return rows.length ? [listOut(lang, rows)] : [{ text: reasonText(lang) }];
  }

  const home = async (c: IcCircle) => homeOut(lang, c, await ops.home(n).catch(() => null), now);

  if (pick || (digit && me.picking && plain)) {
    const k = Number(pick ? pick[1] : t);
    const r = await ops.pick(n, k);
    if (r.reason === "no_name") return [{ text: T(lang,
      `👋 ${cname(lang, r.circle)} కి స్వాగతం! గ్యాంగ్ మిమ్మల్ని ఏ పేరుతో పిలవాలి? (మొదటి పేరు / నిక్‌నేమ్, ఫోన్ నంబర్ కాదు)`,
      `👋 Welcome to ${cname(lang, r.circle)}! What should the gang call you? (first name or nickname, not your phone number)`) }];
    if (!r.ok || !r.circle) return [{ text: reasonText(lang, r.reason) }];
    return [{ text: T(lang, `🥳 మీరు ${r.circle.name_te} సర్కిల్ లో చేరారు!`, `🥳 You're in ${r.circle.name_en}!`) }, await home(r.circle)];
  }

  if (me.naming && plain) {
    const r = await ops.name(n, raw);
    if (!r.ok) return [{ text: reasonText(lang, r.reason) }];
    if (!r.circle) return [{ text: T(lang, `✅ సరే, ${r.nickname}! "సర్కిల్స్" పంపి ఒకటి ఎంచుకోండి.`, `✅ OK, ${r.nickname}! Send CIRCLES to pick one.`) }];
    return [{ text: T(lang, `🥳 హాయ్ ${r.nickname}! మీరు ${r.circle.name_te} సర్కిల్ లో చేరారు. మొదటి పోస్ట్ కి +2 ✨`, `🥳 Hey ${r.nickname}, you've joined ${r.circle.name_en}! Your first post earns +2 ✨`) }, await home(r.circle)];
  }

  // Everything below needs a circle.
  if (!me.circle) {
    // WHO / WALL / TALK / REPORT / LEAVE / TOP / ❤️ 2 mean other things to people outside the circles: the rest of the bot has them.
    if (plain || isWho(t) || isWall(t) || isLeave(t) || isTop(t) || talk || report || react) return undefined;
    const rows = await ops.list(n);
    return [{ text: T(lang, "ముందు ఒక సర్కిల్ లో చేరండి 👇", "Join a circle first 👇") }, listOut(lang, rows)];
  }
  const c = me.circle;

  // v49: ⬅️ back while a post is open: cancel it first, so the next message is not posted by mistake.
  if (me.posting && (isBack(t) || t === IB.menu || isHome(t))) {
    await ops.postCancel(n);
    return [await home(c)];
  }
  if (t === IB.menu || isHome(t)) return [await home(c)];

  if (t === IB.post) {
    const r = await ops.postOpen(n);
    if (!r.ok) return [{ text: reasonText(lang, r.reason) }];
    return [{ text: T(lang,
      `✍️ ఇప్పుడు పంపండి (5 నిమిషాల్లో):\n💬 మాటలు · 🎤 వాయిస్ నోట్ (మైక్ నొక్కి పట్టండి) · 📸 ఫోటో · 🎥 వీడియో క్లిప్ · 🔗 YouTube / Instagram లింక్\n🎯 ఐడియా కావాలా? ${challengeOf(lang, c.code, now)}\nఫోన్ నంబర్లు వద్దు 📵`,
      `✍️ Send it now (within 5 minutes):\n💬 words · 🎤 voice note (hold the mic) · 📸 photo · 🎥 video clip · 🔗 YouTube / Instagram link\n🎯 Need an idea? ${challengeOf(lang, c.code, now)}\nNo phone numbers 📵`),
      buttons: [{ id: IB.menu, title: T(lang, "⬅️ వెనక్కి", "⬅️ Back") }] },
      // v51: words + a video link on one full-screen page (photos, clips and voice notes still come straight here).
      ...await screenOut(ops.flowId, "bharose_circle_post", "ic:post", "CIRCLE_POST",
        T(lang, `📝 పెద్ద స్క్రీన్‌లో రాయండి 👇 ${orType(lang)}`, `📝 Write it on the big screen 👇 ${orType(lang)}`), lang, {
          title: T(lang, `✍️ ${c.name_te}`, `✍️ ${c.name_en}`),
          intro: T(lang, "మీ సర్కిల్ కి పోస్ట్ (+2 ✨). ఫోన్ నంబర్లు వద్దు 📵", "Post to your circle (+2 ✨). No phone numbers 📵"),
          challenge: `🎯 ${challengeOf(lang, c.code, now)}`, l_words: T(lang, "మీ పోస్ట్", "Your post"),
          l_link: T(lang, "YouTube / Instagram లింక్ (ఐచ్ఛికం)", "YouTube / Instagram link (optional)"),
        }).then((o) => (o ? [o] : []))];
  }

  if (post || (me.posting && plain)) {
    const body = (post ? post[1]! : raw).trim();
    const link = LINK.exec(body)?.[0] ?? null;
    let r: IcRes;
    let kind: IcKind = "text";
    if (link) {
      if (!VIDEO_SITE.test(link)) return [{ text: reasonText(lang, "link_not_allowed") }];
      const words = body.replace(link, "").trim();
      kind = "link";
      r = await ops.post(n, "link", words || null, null, link);
    } else {
      r = await ops.post(n, "text", body, null, null);
    }
    if (!r.ok) return [{ text: reasonText(lang, r.reason) }];
    return postedOuts(lang, kind, r, now);
  }

  if (t === IB.wall || isWall(t)) {
    const r = await ops.wall(n);
    if (!r.ok) return [{ text: reasonText(lang, r.reason) }];
    return wallOuts(lang, c, r.posts ?? [], r.star ?? null, now);
  }

  if (react) {
    const e: Emoji = REACT_ID.test(t) ? (react[1] as Emoji) : emojiOf(react[1]!);
    const k = Number(react[2]);
    const r = await ops.react(n, k, e);
    if (!r.ok) return [{ text: reasonText(lang, r.reason) }];
    const out: Out[] = [{ text: T(lang, `${EMOJI[e]} పంపాం! పోస్ట్ ${k} కి ఇప్పుడు ${r.total ?? 1} రియాక్షన్స్. వారికి +1 ✨`, `${EMOJI[e]} Sent! Post ${k} now has ${r.total ?? 1} reactions. +1 ✨ for them`) }];
    const p = r.ping;
    if (p && /^\d{6,15}$/.test(p.phone)) {
      const pl: Lang = p.lang === "en" ? "en" : "te";
      out.push({ to: p.phone, text: T(pl,
        `${EMOJI[e]} ${r.from_name ?? ""} మీ పోస్ట్ కి ${EMOJI[e]} ఇచ్చారు! ✨ మీ స్పార్క్స్: ${p.sparks}\n(పింగ్స్ వద్దంటే: MUTE)`,
        `${EMOJI[e]} ${r.from_name ?? ""} gave your post a ${EMOJI[e]}! ✨ Your sparks: ${p.sparks}\n(Don't want pings? MUTE)`),
        buttons: [{ id: IB.wall, title: T(pl, "🧱 గోడ", "🧱 Wall") }] });
    }
    return out;
  }

  if (t === IB.top || isTop(t)) {
    const r = await ops.top(n);
    if (!r.ok) return [{ text: reasonText(lang, r.reason) }];
    const medals = ["🥇", "🥈", "🥉", "4️⃣", "5️⃣"];
    const rows = (r.top ?? []).map((x, i) => `${medals[i] ?? "•"} ${x.me ? T(lang, "మీరు", "You") : x.name} – ${x.sparks} ✨`);
    return [{ text: T(lang,
      `🏆 ${c.name_te} – ఈ వారం టాప్ 5\n${rows.length ? rows.join("\n") : "ఇంకా ఎవరూ లేరు – మొదటి స్థానం మీదే కావచ్చు!"}\n\n✨ మీ మొత్తం స్పార్క్స్: ${r.sparks ?? 0}\nపోస్ట్ = +2 ✨ · మీకు వచ్చిన ప్రతి ❤️ = +1 ✨`,
      `🏆 ${c.name_en} – top 5 this week\n${rows.length ? rows.join("\n") : "Nobody yet – first place could be yours!"}\n\n✨ Your total sparks: ${r.sparks ?? 0}\nPost = +2 ✨ · every ❤️ you get = +1 ✨`),
      buttons: [{ id: IB.post, title: T(lang, "✍️ పోస్ట్", "✍️ Post") }, { id: IB.wall, title: T(lang, "🧱 గోడ", "🧱 Wall") }, { id: IB.menu, title: backTitle(lang) }] }];
  }

  if (t === IB.who || isWho(t)) {
    const r = await ops.who(n);
    if (!r.ok) return [{ text: reasonText(lang, r.reason) }];
    const names = (r.active ?? []).join(", ");
    return [{ text: T(lang,
      `👀 ${c.name_te}: ${r.members ?? 0} మంది సభ్యులు.${names ? `\n🟢 ఈ రోజు వచ్చినవారు: ${names}` : ""}\n💬 ఒకరితో మాట్లాడాలంటే: మాట్లాడు <పేరు>`,
      `👀 ${c.name_en}: ${r.members ?? 0} members.${names ? `\n🟢 Here today: ${names}` : ""}\n💬 To talk to one: TALK <name>`) }];
  }

  // v44: Circles have no jobs; an old 💼 button points to the jobs on the main menu.
  if (t === IB.jobs) return [{ text: T(lang, "💼 ఉద్యోగాలు ప్రధాన మెనూలో ఉన్నాయి: JOBS అని పంపండి (లేదా మెనూలో 9).", "💼 Jobs are on the main menu: send JOBS (or 9 on the menu).") }];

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
    return [{ text: T(lang, `👋 ${c.name_te} నుండి బయటకు వచ్చారు. మిస్ అవుతాం! మళ్ళీ చేరాలంటే: సర్కిల్స్`, `👋 You left ${c.name_en}. We'll miss you! To join again: CIRCLES`) }];
  }

  return undefined;
}

/** v115: "Hi" from a number a friend saved: offer the circle once. Called by the handler before the role list answers Hi,
 *  bounded to 1.2 s so a slow database never delays Hi. Any problem = no offer (undefined). */
export async function helloOffer(lang: Lang, ops: IcOps, n: string): Promise<Out[] | undefined> {
  if (!ops.hello) return undefined;
  const h = await Promise.race([
    ops.hello(n).catch(() => null),
    new Promise<null>((r) => setTimeout(() => r(null), 1200)),
  ]);
  if (!h?.ok || !h.circle) return undefined;
  return [{
    text: T(lang, `👋 ${h.from_name ?? "మీ ఫ్రెండ్"} మిమ్మల్ని ${h.circle.name_te} సర్కిల్ కి ఆహ్వానించారు. చేరతారా?\n(మెనూ కోసం MENU పంపండి)`,
      `👋 ${h.from_name ?? "A friend"} invited you to ${h.circle.name_en}. Join?\n(Send MENU for the menu)`),
    buttons: [{ id: IB.joinInv, title: T(lang, "✅ చేరతాను", "✅ Join") }] }];
}
