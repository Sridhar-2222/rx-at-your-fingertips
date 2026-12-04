// v43 — Learn & Teach inside WhatsApp (owner, 30 Nov 2026: "None of the app's bot is doing anything. You are only
// expecting bot to be a screen for everyone, a platform to log in and to platform to see through." → the work happens
// in the chat). The same classes as the page (/learn-teach and Kids' Corner), through the lt_wa_* functions:
//   CLASSES / తరగతులు → the newest classes (a WhatsApp list) → a class → "Ask to join" → name → share my number? →
//     the teacher is told in WhatsApp. KIDS CLASSES / పిల్లల తరగతులు → only children's classes (teachers with the promise).
//   TEACH / నేర్పిస్తాను → first time a short card (name, kind, what I teach, town, "I teach children" + the promise,
//     share my number?) → menu: 📣 Announce (kind, title, when, age group for children) · 🙋 Requests (accept / not now;
//     on YES each side gets the number the other chose to share) · 🗂 My classes (REMOVE CLASS n).
// Numbers are never shown before YES; text with phone numbers or fee words is refused by the database (one rule for
// page and chat). People pull (the bot only tells the other side of a request they started). No medicine words, no AI.
import type { Inbound, Lang, Out } from "./bot.ts";
import { field, orType, rows, screenOut, type FlowIdFn } from "./screens.ts";

export const KINDS = ["music", "dance", "school", "video", "craft", "sports", "elders", "other"] as const;
export type Kind = (typeof KINDS)[number];
export const POST_KINDS = ["class", "batch", "free", "event", "video"] as const;
export const AGE_BANDS: Record<string, [number, number]> = { "3-5": [3, 5], "6-9": [6, 9], "10-13": [10, 13], "14-17": [14, 17] };

export type LtPost = { id: string; kind: string; title: string; when_text: string | null; town: string | null; body: string | null;
  is_free: boolean; seats: number | null; for_kids?: boolean; age_from?: number | null; age_to?: number | null;
  teacher: { name: string; kind: string; town: string | null; subjects: string[] } };
export type LtMy = {
  teacher: { display_name: string; kind: string; subjects: string[]; town: string | null; kids_ok?: boolean; phone?: string | null } | null;
  posts: { id: string; title: string; when_text: string | null; hidden: boolean }[];
  to_me: { id: string; direction: "ask" | "offer"; status: string; learner_name: string; for_child: boolean; about: string | null; phone: string | null }[];
  mine: { id: string; status: string; teacher_name: string; about: string | null; phone: string | null }[];
};
export type Card = { name?: string; kind?: Kind; subjects?: string[]; town?: string | null; kids?: boolean };
export type Ann = { kind?: string; title?: string; when?: string | null; band?: string | null };
export type LtState = { step?: string; kids?: boolean; ids?: string[]; post?: string; name?: string; card?: Card; ann?: Ann; req?: string };
export type AskRes = { title: string; for_kids: boolean; teacher_wa: string | null };
export type AnswerRes = { status: string; about: string | null; learner_name: string; learner_wa: string | null;
  learner_phone: string | null; teacher_name: string; teacher_phone: string | null };
export type LtOps = {
  state(n: string): Promise<LtState | null>;
  setState(n: string, s: LtState | null): Promise<void>;
  browse(kids: boolean): Promise<LtPost[]>;
  my(n: string): Promise<LtMy | null>;
  /** Makes (or finds) the number's own account — the same WhatsApp account as the Store. */
  account(n: string, name: string | null): Promise<void>;
  saveTeacher(n: string, c: Required<Pick<Card, "name" | "kind">> & Card, share: boolean): Promise<void>;
  announce(n: string, a: Ann & { kind: string; title: string }, kids: boolean, ages: [number, number] | null): Promise<void>;
  remove(n: string, id: string): Promise<void>;
  ask(n: string, post: string, name: string, share: boolean): Promise<AskRes>;
  answer(n: string, req: string, accept: boolean): Promise<AnswerRes>;
  /** v51: full-screen page switch (temple_flows); absent / null = the chat steps only. */
  flowId?: FlowIdFn;
};

const T = (l: Lang, te: string, en: string) => (l === "te" ? te : en);
const FOOT = (l: Lang) => T(l, "— భరోసే AI · నేర్చుకో & నేర్పించు", "— Bharose AI · Learn & Teach");
export const LB = {
  ask: "LT_ASK", list: "LT_LIST", shareY: "LT_SHARE_Y", shareN: "LT_SHARE_N", kidsY: "LT_KIDS_Y", kidsN: "LT_KIDS_N",
  phY: "LT_PH_Y", phN: "LT_PH_N", ann: "LT_ANN", req: "LT_REQ", mine: "LT_MINE", postY: "LT_POST_Y", cancel: "LT_CANCEL",
  acc: "LT_ACC", dec: "LT_DEC",
} as const;
const ROW = /^LT_(P|K|AK|AGE|R):([\w-]{1,20})$/;

const w = (t: string) => t.normalize("NFC").replace(/[.!?।]+$/u, "").replace(/\s+/g, " ").trim();
export const isList = (t: string) => /^(classes|class|learn|tuition|tuitions|lessons|తరగతులు|క్లాసులు|నేర్చుకోవాలి|ట్యూషన్)$/i.test(t);
export const isKidsList = (t: string) => /^(kids classes|kids class|children classes|classes for kids|పిల్లల తరగతులు|పిల్లల క్లాసులు)$/i.test(t);
export const isTeach = (t: string) => /^(teach|teacher|i teach|teach card|నేర్పిస్తాను|టీచర్|నేను నేర్పిస్తాను)$/i.test(t);
const isCard = (t: string) => /^(teach card|teacher card|నా కార్డ్)$/i.test(t);
const REMOVE = /^(?:remove class|తరగతి తీసేయి)\s+(\d{1,2})$/iu;
const isEscape = (t: string) => /^(hi+|hello|hey|hai|menu|start|namaste|నమస్తే|నమస్కారం|హాయ్|హలో|మెనూ)$/i.test(t);
/** Another part of the bot's start words: leave our waiting step and let it answer. */
const isOther = (t: string) => /^(kids?|play|circles|auto|jobs|later|stand|my papers|store|telugu|english|stop|సర్కిల్స్|ఆటలు)$/i.test(t);
const isStop = (t: string) => /^(0|cancel|ఆపు|రద్దు)$/i.test(t);
const isSkip = (t: string) => /^(skip|no|-|వద్దు|లేదు)$/i.test(t);

export const kindName = (l: Lang, k: string): string => ({
  music: T(l, "🎵 సంగీతం", "🎵 Music"), dance: T(l, "💃 నృత్యం", "💃 Dance"), school: T(l, "📚 బడి & ట్యూషన్", "📚 School & tuition"),
  video: T(l, "🎬 నేర్పే వీడియోలు", "🎬 How-to videos"), craft: T(l, "🧵 చేతి పనులు", "🧵 Crafts & art"),
  sports: T(l, "🏏 ఆటలు & యోగా", "🏏 Sports & yoga"), elders: T(l, "👵 పెద్దల జ్ఞానం", "👵 Elders' wisdom"), other: T(l, "✨ ఇంకేదైనా", "✨ Anything else"),
} as Record<string, string>)[k] ?? k;
const postKindName = (l: Lang, k: string): string => ({
  class: T(l, "🧑‍🏫 తరగతి", "🧑‍🏫 Class"), batch: T(l, "🆕 కొత్త బ్యాచ్", "🆕 New batch"), free: T(l, "🎁 ఉచిత తరగతి", "🎁 Free class"),
  event: T(l, "🎉 కార్యక్రమం", "🎉 Event / show"), video: T(l, "▶️ వీడియో", "▶️ Video"),
} as Record<string, string>)[k] ?? k;
export const agesText = (l: Lang, p: Pick<LtPost, "age_from" | "age_to">): string => {
  const f = p.age_from ?? null, t = p.age_to ?? null;
  if (f == null && t == null) return "";
  const span = f != null && t != null ? `${f}–${t}` : f != null ? `${f}+` : `≤${t}`;
  return T(l, `వయసు ${span}`, `Ages ${span}`);
};
export const PROMISE = (l: Lang) => T(l,
  "తల్లిదండ్రుల అనుమతితోనే పిల్లలకు నేర్పిస్తాను. మొదటి తరగతి తల్లిదండ్రుల సమక్షంలోనే. పిల్లలను ఫోటోలు, ఫోన్ నంబర్లు, డబ్బు ఎప్పుడూ అడగను; ఫీజు, సమయాలు తల్లిదండ్రులతోనే.",
  "I will teach children only with a parent's OK. The first class will be with a parent present. I will never ask a child for photos, phone numbers or money; fees and times only with the parent.");
const wa = (phone: string) => `https://wa.me/${phone.replace(/\D/g, "")}`;
const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** Database refusal → a short reply (the same rules as the page). */
export function reasonText(l: Lang, e: unknown): string {
  const m = String((e as Error)?.message ?? e);
  const has = (c: string) => m.includes(c);
  if (has("no_phone")) return T(l, "📵 ఇక్కడ ఫోన్ నంబర్లు రాయకండి. ఒప్పుకున్నాకే నంబర్ పంచుకుంటాం.", "📵 Please don't write phone numbers here. Numbers are shared only after a YES.");
  if (has("no_fee")) return T(l, "⚠️ ఫీజు అడిగే మాటలు పెట్టలేము.", "⚠️ Words asking for a fee can't be posted.");
  if (has("already")) return T(l, "✅ ఇప్పటికే అడిగారు — జవాబు కోసం ఆగండి.", "✅ Already asked — please wait for the answer.");
  if (has("own")) return T(l, "అది మీ సొంత తరగతి.", "That's your own class.");
  if (has("kids_pledge_needed")) return T(l, "ముందు TEACH CARD లో \"పిల్లలకు నేర్పిస్తాను\" ఎంచుకోండి.", "First choose \"I teach children\" in TEACH CARD.");
  if (has("too_many_today")) return T(l, "ఈరోజుకు చాలు — రేపు మళ్లీ.", "That's enough for today — try again tomorrow.");
  if (has("too_many_open")) return T(l, "చాలా ఉన్నాయి. పాతది తీసేయండి: REMOVE CLASS <నంబర్>", "You have many showing. Remove one: REMOVE CLASS <number>");
  if (has("bad_title")) return T(l, "శీర్షిక 3 నుండి 80 అక్షరాలు ఉండాలి.", "The title should be 3 to 80 letters.");
  if (has("bad_name")) return T(l, "పేరు 2 నుండి 40 అక్షరాలు ఉండాలి.", "The name should be 2 to 40 letters.");
  if (has("not_found")) return T(l, "ఇది ఇప్పుడు లేదు. CLASSES పంపండి.", "That's no longer there. Send CLASSES.");
  return T(l, "క్షమించండి, ఇప్పుడు కుదరలేదు. కొద్దిసేపటి తర్వాత మళ్ళీ ప్రయత్నించండి.", "Sorry, that didn't work right now. Please try again in a little while.");
}

/** "Keyboard, tabla and singing" → up to 8 subjects. */
export function splitSubjects(text: string): string[] {
  const out: string[] = [];
  for (const raw of text.split(/,|;|\n|\band\b|(?:^|\s)మరియు(?:\s|$)|\//i)) {
    const s = raw.replace(/\s+/g, " ").trim();
    if (s.length < 2 || s.length > 30 || out.some((x) => x.toLowerCase() === s.toLowerCase())) continue;
    out.push(s);
  }
  return out.slice(0, 8);
}

function postLine(l: Lang, p: LtPost): string {
  const bits = [p.when_text, p.for_kids ? agesText(l, p) : "", p.town ?? p.teacher.town, p.is_free ? T(l, "ఉచితం", "Free") : ""].filter(Boolean);
  return cut(`${p.teacher.name}${bits.length ? ` · ${bits.join(" · ")}` : ""}`, 72);
}
export function postDetail(l: Lang, p: LtPost): string {
  const lines = [
    `${postKindName(l, p.kind)}${p.for_kids ? ` · 🎈 ${agesText(l, p) || T(l, "పిల్లలకు", "For kids")}` : ""}`,
    `*${p.title}*`,
    p.when_text ? `🗓 ${p.when_text}` : "",
    `👤 ${p.teacher.name} · ${kindName(l, p.teacher.kind)}`,
    p.teacher.subjects.length ? `📌 ${p.teacher.subjects.join(", ")}` : "",
    (p.town ?? p.teacher.town) ? `📍 ${p.town ?? p.teacher.town}` : "",
    p.seats ? T(l, `👥 ${p.seats} సీట్లు`, `👥 ${p.seats} seats`) : "",
    p.is_free ? T(l, "🎁 ఉచితం", "🎁 Free") : "",
    p.body ? `\n${cut(p.body, 300)}` : "",
  ].filter(Boolean);
  return lines.join("\n");
}

async function showList(m: Inbound, l: Lang, ops: LtOps, kids: boolean): Promise<Out[]> {
  const posts = (await ops.browse(kids)).slice(0, 9);
  if (!posts.length) {
    await ops.setState(m.from, null);
    return [{ text: T(l,
      `🌱 ${kids ? "ఇంకా పిల్లల తరగతులు లేవు." : "ఇంకా తరగతులు లేవు."} మీకు తెలిసిన మంచి టీచర్‌కి TEACH అని పంపమని చెప్పండి.\n${FOOT(l)}`,
      `🌱 ${kids ? "No classes for kids yet." : "No classes yet."} Know a good teacher? Ask them to send TEACH here.\n${FOOT(l)}`) }];
  }
  await ops.setState(m.from, { step: "pick", kids, ids: posts.map((p) => p.id) });
  return [{
    text: T(l, `${kids ? "🎈 పిల్లల తరగతులు" : "🧑‍🏫 తరగతులు"} — ఒకటి ఎంచుకోండి (లేదా నంబర్ పంపండి).\n${FOOT(l)}`,
      `${kids ? "🎈 Classes for kids" : "🧑‍🏫 Classes"} — pick one (or send its number).\n${FOOT(l)}`),
    list: { button: T(l, "తరగతులు చూడండి", "See classes"), rows: posts.map((p, i) => ({ id: `LT_P:${i + 1}`, title: cut(`${i + 1}. ${p.title}`, 24), description: postLine(l, p) })) },
  }];
}

async function showPost(m: Inbound, l: Lang, ops: LtOps, st: LtState, i: number): Promise<Out[] | string> {
  const id = st.ids?.[i - 1];
  if (!id) return T(l, "ఆ నంబర్ లేదు. జాబితాలోని నంబర్ పంపండి.", "No class with that number. Send a number from the list.");
  const p = (await ops.browse(!!st.kids)).find((x) => x.id === id) ?? (await ops.browse(false)).find((x) => x.id === id);
  if (!p) return reasonText(l, "not_found");
  await ops.setState(m.from, { ...st, step: "detail", post: id });
  return [{ text: `${postDetail(l, p)}\n\n${p.for_kids ? T(l, "👨‍👩‍👧 తల్లిదండ్రులే అడగాలి; మొదటి తరగతికి కలిసి వెళ్ళండి.", "👨‍👩‍👧 A parent should ask; go to the first class together.") : ""}`.trim(),
    buttons: [{ id: LB.ask, title: T(l, "🙋 చేరాలని అడగండి", "🙋 Ask to join") }, { id: LB.list, title: T(l, "⬅️ జాబితా", "⬅️ Back to list") }] }];
}

function teachMenu(l: Lang, my: LtMy): Out[] {
  const waiting = my.to_me.filter((r) => r.status === "waiting" && r.direction === "ask").length;
  const t = my.teacher!;
  return [{
    text: T(l,
      `👤 ${t.display_name} · ${kindName(l, t.kind)}${t.kids_ok ? " · 🎈 పిల్లలకు" : ""}\nఏం చేద్దాం? (కార్డ్ మార్చాలంటే: TEACH CARD)\n${FOOT(l)}`,
      `👤 ${t.display_name} · ${kindName(l, t.kind)}${t.kids_ok ? " · 🎈 Teaches children" : ""}\nWhat next? (To change your card: TEACH CARD)\n${FOOT(l)}`),
    buttons: [
      { id: LB.ann, title: T(l, "📣 ప్రకటించండి", "📣 Announce") },
      { id: LB.req, title: waiting ? T(l, `🙋 అభ్యర్థనలు (${waiting})`, `🙋 Requests (${waiting})`) : T(l, "🙋 అభ్యర్థనలు", "🙋 Requests") },
      { id: LB.mine, title: T(l, "🗂 నా తరగతులు", "🗂 My classes") },
    ],
  }];
}

const yesNo = (l: Lang, y: string, n: string, yt: [string, string], nt: [string, string]) =>
  [{ id: y, title: T(l, yt[0], yt[1]) }, { id: n, title: T(l, nt[0], nt[1]) }];

/** v42: Learn & Teach in chat. undefined = not ours (the rest of the bot goes on). */
/** v51: "Ask to join" as one full-screen page (name + share my number?). */
async function askScreen(l: Lang, ops: LtOps, post: string, name: string | null | undefined): Promise<Out | null> {
  return await screenOut(ops.flowId, "bharose_class_ask", `lt:ask:${post}`, "CLASS_ASK",
    T(l, `🙋 ఒకే స్క్రీన్‌లో అడగండి 👇 ${orType(l)}`, `🙋 Ask on ONE screen 👇 ${orType(l)}`), l, {
      title: T(l, "🙋 తరగతిలో చేరాలి", "🙋 Ask to join"), klass: T(l, "టీచర్ ఒప్పుకుంటే ఇక్కడే చెబుతాం.", "We'll tell you here when the teacher says yes."),
      intro: T(l, "పిల్లల కోసం అయితే: మీ పేరు + పిల్లల మొదటి పేరు. కలవకముందు డబ్బు కట్టకండి.", "For a child: your name + the child's first name. Never pay before meeting."),
      l_name: T(l, "మీ పేరు", "Your name"), name: (name ?? "").slice(0, 40),
      l_share: T(l, "టీచర్ ఒప్పుకుంటే మీ WhatsApp నంబర్ ఇవ్వాలా?", "If the teacher says yes, share your WhatsApp number?"),
      shares: rows([{ id: "yes", title: T(l, "✅ ఇవ్వండి", "✅ Yes, share") }, { id: "no", title: T(l, "🙅 వద్దు", "🙅 No") }]),
    });
}
/** v51: the teacher card as one full-screen page (name, kind, subjects, town, children's promise, share my number?). */
async function cardScreen(l: Lang, ops: LtOps, name: string | null | undefined): Promise<Out | null> {
  return await screenOut(ops.flowId, "bharose_teach_card", "lt:card", "TEACH_CARD",
    T(l, `🧑‍🏫 మీ టీచర్ కార్డ్ ఒకే స్క్రీన్‌లో 👇 ${orType(l)}`, `🧑‍🏫 Your teacher card on ONE screen 👇 ${orType(l)}`), l, {
      title: T(l, "🧑‍🏫 టీచర్ కార్డ్", "🧑‍🏫 Teacher card"), intro: T(l, "లెర్నర్లకు ఇది కనిపిస్తుంది — మీ నంబర్ కాదు.", "Learners see this card — never your number."),
      l_name: T(l, "లెర్నర్లకు కనిపించే మీ పేరు", "Your name as learners see it"), name: (name ?? "").slice(0, 40),
      l_kind: T(l, "మీరు ఏ రకం నేర్పిస్తారు?", "What kind of teaching?"), kinds: rows(KINDS.map((k) => ({ id: k, title: kindName(l, k) }))),
      l_subj: T(l, "ఏం నేర్పిస్తారు? (కామాలతో చాలా రాయవచ్చు)", "What do you teach? (several, with commas)"),
      l_town: T(l, "ఊరు / ప్రాంతం (ఐచ్ఛికం)", "Town / area (optional)"), promise: `🤝 ${PROMISE(l)}`,
      l_kids: T(l, "పిల్లలకు కూడా నేర్పిస్తారా? (అవును = పై మాట ఇస్తున్నారు)", "Do you teach children too? (Yes = you make the promise above)"),
      kidss: rows([{ id: "yes", title: T(l, "🎈 అవును, మాట ఇస్తాను", "🎈 Yes, I promise") }, { id: "no", title: T(l, "👤 పెద్దలకే", "👤 Adults only") }]),
      l_share: T(l, "మీరు ఒప్పుకున్న లెర్నర్లకు మీ WhatsApp నంబర్ ఇవ్వాలా?", "Share your WhatsApp number with learners you say yes to?"),
      shares: rows([{ id: "yes", title: T(l, "✅ ఇవ్వండి", "✅ Yes, share") }, { id: "no", title: T(l, "🙅 వద్దు", "🙅 No") }]),
    });
}
/** The request is sent and the teacher told (typed and page answers end here). */
async function askDone(m: Inbound, l: Lang, ops: LtOps, post: string, name: string, share: boolean): Promise<string | Out[]> {
  try {
    await ops.account(m.from, m.name ?? name ?? null);
    const r = await ops.ask(m.from, post, name, share);
    await ops.setState(m.from, null);
    const out: Out[] = [{ text: T(l,
      `✅ "${r.title}" కోసం అడిగాం. టీచర్ ఒప్పుకోగానే ఇక్కడే చెబుతాం.\nకలవకముందు డబ్బు కట్టకండి.\n${FOOT(l)}`,
      `✅ Asked to join "${r.title}". We'll tell you here as soon as the teacher says yes.\nNever pay before meeting.\n${FOOT(l)}`) }];
    if (r.teacher_wa && r.teacher_wa !== m.from) out.push({ to: r.teacher_wa, text:
      `🙋 "${r.title}" కి కొత్త అభ్యర్థన / New request: ${name}${r.for_kids ? " (పిల్లల కోసం / for a child)" : ""}.\nజవాబు / To answer: TEACH → 🙋 Requests\n— Bharose AI · Learn & Teach` });
    return out;
  } catch (e) { await ops.setState(m.from, null); return reasonText(l, e); }
}
/** The card is saved (typed and page answers end here). */
async function cardDone(m: Inbound, l: Lang, ops: LtOps, c: Card, share: boolean): Promise<string | Out[]> {
  try {
    await ops.account(m.from, m.name ?? c.name ?? null);
    await ops.saveTeacher(m.from, { ...c, name: c.name!, kind: c.kind ?? "other" }, share);
  } catch (e) { await ops.setState(m.from, { step: "t_name", card: {} }); return `${reasonText(l, e)}\n${T(l, "మళ్ళీ మొదలు: మీ పేరు?", "Let's start again: your name?")}`; }
  await ops.setState(m.from, null);
  const my = await ops.my(m.from);
  const done: Out = { text: T(l, "✅ మీ కార్డ్ సిద్ధం!", "✅ Your card is ready!") };
  return my?.teacher ? [done, ...teachMenu(l, my)] : [done];
}
/** v51: answers from the two full-screen pages, checked like the typed steps. */
async function onPage(m: Inbound, l: Lang, ops: LtOps, flow: NonNullable<Inbound["flow"]>): Promise<string | Out[]> {
  const d = flow.data, share = field(d, "share") === "yes";
  const ask = /^lt:ask:([0-9a-f-]{36})$/.exec(flow.token);
  if (ask) {
    const name = field(d, "name");
    if (name.length < 2 || name.length > 40) return T(l, "పేరు 2 నుండి 40 అక్షరాలు. మళ్ళీ CLASSES పంపండి.", "A name of 2 to 40 letters, please. Send CLASSES again.");
    return await askDone(m, l, ops, ask[1]!, name, share);
  }
  if (flow.token === "lt:card") {
    const name = field(d, "name"), kind = field(d, "kind"), subjects = splitSubjects(field(d, "subjects")), town = field(d, "town");
    if (name.length < 2 || name.length > 40 || !(KINDS as readonly string[]).includes(kind) || !subjects.length || town.length > 40) {
      return T(l, "కార్డ్‌లో కొన్ని వివరాలు సరిగా లేవు. TEACH CARD పంపి మళ్ళీ నింపండి.", "Some details on the card were not right. Send TEACH CARD and fill it again.");
    }
    return await cardDone(m, l, ops, { name, kind: kind as Kind, subjects, town: town || null, kids: field(d, "kids") === "yes" }, share);
  }
  return T(l, "ఇది పాతది. CLASSES లేదా TEACH పంపండి.", "That has expired. Send CLASSES or TEACH.");
}

export async function handleClasses(m: Inbound, lang: Lang, ops: LtOps): Promise<string | Out[] | undefined> {
  if (m.flow?.token.startsWith("lt:")) return await onPage(m, lang, ops, m.flow);
  const t = w(m.text ?? "");
  const l = lang;
  const st = (await ops.state(m.from)) ?? {};
  const row = t.match(ROW);
  const mine = t.startsWith("LT_");

  // Entry words always start fresh.
  if (isKidsList(t)) return showList(m, l, ops, true);
  if (isList(t)) return showList(m, l, ops, false);
  if (isTeach(t) || t === LB.ann || t === LB.req || t === LB.mine || REMOVE.test(t)) {
    const my = await ops.my(m.from);
    if (!my?.teacher || isCard(t)) {
      await ops.setState(m.from, { step: "t_name", card: {} });
      const typed = T(l,
        `🧑‍🏫 నేర్పించే వారికి స్వాగతం! 1 నిమిషంలో మీ కార్డ్.\nలెర్నర్లకు కనిపించే మీ పేరు ఏమిటి? (ఉదా: లలిత మేడమ్)\n${FOOT(l)}`,
        `🧑‍🏫 Welcome, teacher! Your card in 1 minute.\nYour name as learners will see it? (e.g. Lalitha Madam)\n${FOOT(l)}`);
      const page = await cardScreen(l, ops, m.name);
      return page ? [page, { text: typed }] : typed;
    }
    if (t === LB.ann) {
      await ops.setState(m.from, { step: "a_kind", ann: {} });
      return [{ text: T(l, "📣 ఏం ప్రకటిస్తారు?", "📣 What are you announcing?"),
        list: { button: T(l, "ఎంచుకోండి", "Choose"), rows: POST_KINDS.filter((k) => k !== "video").map((k) => ({ id: `LT_AK:${k}`, title: cut(postKindName(l, k), 24) })) } }];
    }
    if (t === LB.req) {
      const open = my.to_me.filter((r) => r.status === "waiting" && r.direction === "ask").slice(0, 9);
      if (!open.length) { await ops.setState(m.from, null); return T(l, "🙋 ఇప్పుడు కొత్త అభ్యర్థనలు లేవు.", "🙋 No new requests right now."); }
      await ops.setState(m.from, { step: "r_pick", ids: open.map((r) => r.id) });
      return [{ text: T(l, "🙋 మీ తరగతులకు అభ్యర్థనలు — ఒకటి ఎంచుకోండి.", "🙋 Requests for your classes — pick one."),
        list: { button: T(l, "చూడండి", "See requests"), rows: open.map((r, i) => ({ id: `LT_R:${i + 1}`, title: cut(`${i + 1}. ${r.learner_name}`, 24),
          description: cut(`${r.about ?? ""}${r.for_child ? T(l, " · పిల్లల కోసం", " · for a child") : ""}`, 72) })) } }];
    }
    if (t === LB.mine || REMOVE.test(t)) {
      const live = my.posts.filter((p) => !p.hidden);
      const rm = t.match(REMOVE);
      if (rm) {
        const p = live[Number(rm[1]) - 1];
        if (!p) return T(l, "ఆ నంబర్ లేదు.", "No class with that number.");
        try { await ops.remove(m.from, p.id); } catch (e) { return reasonText(l, e); }
        return T(l, `🗑 తీసేశాం: ${p.title}`, `🗑 Removed: ${p.title}`);
      }
      if (!live.length) return T(l, "🗂 ఇంకా తరగతులు లేవు. 📣 ప్రకటించండి — TEACH పంపండి.", "🗂 No classes yet. Send TEACH → 📣 Announce.");
      return T(l,
        `🗂 మీ తరగతులు:\n${live.slice(0, 9).map((p, i) => `${i + 1}. ${p.title}${p.when_text ? ` · ${p.when_text}` : ""}`).join("\n")}\nతీసేయాలంటే: REMOVE CLASS <నంబర్>\n${FOOT(l)}`,
        `🗂 Your classes:\n${live.slice(0, 9).map((p, i) => `${i + 1}. ${p.title}${p.when_text ? ` · ${p.when_text}` : ""}`).join("\n")}\nTo remove one: REMOVE CLASS <number>\n${FOOT(l)}`);
    }
    await ops.setState(m.from, null);
    return teachMenu(l, my);
  }

  if (!st.step) return mine ? T(l, "ఇది పాతది. CLASSES లేదా TEACH పంపండి.", "That has expired. Send CLASSES or TEACH.") : undefined;
  if (isEscape(t) || isOther(t)) { await ops.setState(m.from, null); return undefined; }
  if (isStop(t) || t === LB.cancel) { await ops.setState(m.from, null); return T(l, "సరే, ఆపేశాం. మళ్ళీ: CLASSES లేదా TEACH", "OK, stopped. Again: CLASSES or TEACH"); }

  switch (st.step) {
    // ---- learners ----
    case "pick":
    case "detail": {
      if (t === LB.list) return showList(m, l, ops, !!st.kids);
      const k = row?.[1] === "P" ? Number(row[2]) : /^\d{1,2}$/.test(t) ? Number(t) : NaN;
      if (Number.isFinite(k)) return showPost(m, l, ops, st, k);
      if (t === LB.ask && st.post) {
        await ops.setState(m.from, { ...st, step: "ask_name" });
        const typed = T(l, "మీ పేరు? (పిల్లల కోసం అయితే మీ పేరు + పిల్లల మొదటి పేరు)", "Your name? (If it's for a child: your name + the child's first name)");
        const page = /^[0-9a-f-]{36}$/.test(st.post) ? await askScreen(l, ops, st.post, m.name) : null;
        return page ? [page, { text: typed }] : typed;
      }
      return undefined;
    }
    case "ask_name": {
      if (t.length < 2 || t.length > 40 || mine) return T(l, "పేరు 2 నుండి 40 అక్షరాలు. మళ్ళీ పంపండి.", "A name of 2 to 40 letters, please.");
      await ops.setState(m.from, { ...st, step: "ask_share", name: t });
      return [{ text: T(l, "టీచర్ ఒప్పుకుంటే మీ WhatsApp నంబర్ వారికి ఇవ్వాలా?", "If the teacher says yes, may we give them your WhatsApp number?"),
        buttons: yesNo(l, LB.shareY, LB.shareN, ["✅ ఇవ్వండి", "✅ Yes, share"], ["🙅 వద్దు", "🙅 No"]) }];
    }
    case "ask_share": {
      if (t !== LB.shareY && t !== LB.shareN) return [{ text: T(l, "క్రింది బటన్ నొక్కండి.", "Please tap a button below."),
        buttons: yesNo(l, LB.shareY, LB.shareN, ["✅ ఇవ్వండి", "✅ Yes, share"], ["🙅 వద్దు", "🙅 No"]) }];
      return await askDone(m, l, ops, st.post!, st.name!, t === LB.shareY);
    }

    // ---- teacher card ----
    case "t_name": {
      if (t.length < 2 || t.length > 40 || mine) return T(l, "పేరు 2 నుండి 40 అక్షరాలు.", "A name of 2 to 40 letters, please.");
      await ops.setState(m.from, { step: "t_kind", card: { ...st.card, name: t } });
      return [{ text: T(l, "మీరు ఏ రకం నేర్పిస్తారు?", "What kind of teaching?"),
        list: { button: T(l, "ఎంచుకోండి", "Choose"), rows: KINDS.map((k) => ({ id: `LT_K:${k}`, title: cut(kindName(l, k), 24) })) } }];
    }
    case "t_kind": {
      const k = row?.[1] === "K" ? row[2] : /^[1-8]$/.test(t) ? KINDS[Number(t) - 1] : null;
      if (!k || !(KINDS as readonly string[]).includes(k)) return T(l, "జాబితాలో ఒకటి ఎంచుకోండి.", "Please pick one from the list.");
      await ops.setState(m.from, { step: "t_subj", card: { ...st.card, kind: k as Kind } });
      return T(l, "ఏం నేర్పిస్తారు? ఒకేసారి చాలా రాయవచ్చు (ఉదా: కీబోర్డ్, తబలా, పాటలు) — లేదా 🎤 చెప్పండి.", "What do you teach? Write several at once (e.g. keyboard, tabla, singing) — or 🎤 say it.");
    }
    case "t_subj": {
      const subj = splitSubjects(t);
      if (!subj.length || mine) return T(l, "కనీసం ఒకటి రాయండి (ఉదా: కీబోర్డ్).", "Write at least one (e.g. keyboard).");
      await ops.setState(m.from, { step: "t_town", card: { ...st.card, subjects: subj } });
      return T(l, "మీ ఊరు / ప్రాంతం? (లేదా SKIP)", "Your town / area? (or SKIP)");
    }
    case "t_town": {
      if (mine) return T(l, "ఊరు పేరు రాయండి, లేదా SKIP.", "Write your town, or SKIP.");
      await ops.setState(m.from, { step: "t_kids", card: { ...st.card, town: isSkip(t) ? null : t.slice(0, 40) } });
      return [{ text: T(l, `పిల్లలకు కూడా నేర్పిస్తారా?\nఅవును అంటే ఈ మాట ఇస్తున్నారు:\n🤝 ${PROMISE(l)}`, `Do you teach children too?\nYes means you make this promise:\n🤝 ${PROMISE(l)}`),
        buttons: yesNo(l, LB.kidsY, LB.kidsN, ["🎈 అవును, మాట ఇస్తాను", "🎈 Yes, I promise"], ["👤 పెద్దలకే", "👤 Adults only"]) }];
    }
    case "t_kids": {
      if (t !== LB.kidsY && t !== LB.kidsN) return T(l, "క్రింది బటన్ నొక్కండి.", "Please tap a button below.");
      await ops.setState(m.from, { step: "t_phone", card: { ...st.card, kids: t === LB.kidsY } });
      return [{ text: T(l, "మీరు ఒప్పుకున్న లెర్నర్లకు మీ WhatsApp నంబర్ ఇవ్వాలా?", "Share your WhatsApp number with learners you say yes to?"),
        buttons: yesNo(l, LB.phY, LB.phN, ["✅ ఇవ్వండి", "✅ Yes, share"], ["🙅 వద్దు", "🙅 No"]) }];
    }
    case "t_phone": {
      if (t !== LB.phY && t !== LB.phN) return T(l, "క్రింది బటన్ నొక్కండి.", "Please tap a button below.");
      return await cardDone(m, l, ops, st.card ?? {}, t === LB.phY);
    }

    // ---- announce ----
    case "a_kind": {
      const k = row?.[1] === "AK" ? row[2] : null;
      if (!k || !(POST_KINDS as readonly string[]).includes(k)) return T(l, "జాబితాలో ఒకటి ఎంచుకోండి.", "Please pick one from the list.");
      await ops.setState(m.from, { step: "a_title", ann: { kind: k } });
      return T(l, "శీర్షిక? (ఉదా: మొదలుపెట్టేవాళ్లకు కీబోర్డ్)", "Title? (e.g. Keyboard for beginners)");
    }
    case "a_title": {
      if (t.length < 3 || t.length > 80 || mine) return T(l, "శీర్షిక 3 నుండి 80 అక్షరాలు.", "A title of 3 to 80 letters, please.");
      await ops.setState(m.from, { step: "a_when", ann: { ...st.ann, title: t } });
      return T(l, "ఎప్పుడు? (ఉదా: శని, ఆది సాయంత్రం 5) — లేదా SKIP", "When? (e.g. Sat & Sun 5 pm) — or SKIP");
    }
    case "a_when": {
      if (mine) return T(l, "సమయం రాయండి, లేదా SKIP.", "Write the time, or SKIP.");
      const ann = { ...st.ann, when: isSkip(t) ? null : t.slice(0, 60) };
      const my = await ops.my(m.from);
      if (my?.teacher?.kids_ok) {
        await ops.setState(m.from, { step: "a_age", ann });
        return [{ text: T(l, "ఇది పిల్లల కోసమా? వయసు గుంపు ఎంచుకోండి.", "Is this for children? Pick an age group."),
          list: { button: T(l, "ఎంచుకోండి", "Choose"), rows: [
            ...Object.keys(AGE_BANDS).map((b) => ({ id: `LT_AGE:${b}`, title: T(l, `🎈 వయసు ${b}`, `🎈 Ages ${b}`) })),
            { id: "LT_AGE:none", title: T(l, "👥 అందరికీ", "👥 Everyone") }] } }];
      }
      return confirmAnn(m, l, ops, { ...ann, band: null });
    }
    case "a_age": {
      const b = row?.[1] === "AGE" ? row[2] : null;
      if (!b || (b !== "none" && !AGE_BANDS[b])) return T(l, "జాబితాలో ఒకటి ఎంచుకోండి.", "Please pick one from the list.");
      return confirmAnn(m, l, ops, { ...st.ann, band: b === "none" ? null : b });
    }
    case "a_confirm": {
      if (t !== LB.postY) return T(l, "✅ పెట్టండి నొక్కండి, లేదా రద్దు.", "Tap ✅ Post, or Cancel.");
      const a = st.ann ?? {};
      try {
        await ops.announce(m.from, { ...a, kind: a.kind ?? "class", title: a.title ?? "" }, !!a.band, a.band ? AGE_BANDS[a.band] : null);
      } catch (e) { await ops.setState(m.from, null); return reasonText(l, e); }
      await ops.setState(m.from, null);
      return T(l,
        `✅ ప్రకటించాం! ఇప్పుడు అందరికీ CLASSES లో${a.band ? " (మరియు KIDS CLASSES లో)" : ""} కనిపిస్తుంది. 30 రోజులు ఉంటుంది.\nఅభ్యర్థన రాగానే ఇక్కడే చెబుతాం.\n${FOOT(l)}`,
        `✅ Announced! Everyone sees it now in CLASSES${a.band ? " (and KIDS CLASSES)" : ""}, for 30 days.\nWe'll tell you here when someone asks.\n${FOOT(l)}`);
    }

    // ---- requests ----
    case "r_pick": {
      const k = row?.[1] === "R" ? Number(row[2]) : /^\d{1,2}$/.test(t) ? Number(t) : NaN;
      const id = Number.isFinite(k) ? st.ids?.[k - 1] : undefined;
      if (!id) return T(l, "జాబితాలోని ఒకటి ఎంచుకోండి.", "Please pick one from the list.");
      const r = (await ops.my(m.from))?.to_me.find((x) => x.id === id);
      if (!r || r.status !== "waiting") { await ops.setState(m.from, null); return reasonText(l, "not_found"); }
      await ops.setState(m.from, { step: "r_detail", req: id });
      return [{ text: T(l, `🙋 ${r.learner_name}${r.for_child ? " (పిల్లల కోసం)" : ""}\n📌 ${r.about ?? ""}`, `🙋 ${r.learner_name}${r.for_child ? " (for a child)" : ""}\n📌 ${r.about ?? ""}`),
        buttons: yesNo(l, LB.acc, LB.dec, ["✅ ఒప్పుకోండి", "✅ Accept"], ["🙅 ఇప్పుడు కాదు", "🙅 Not now"]) }];
    }
    case "r_detail": {
      if (t !== LB.acc && t !== LB.dec) return T(l, "క్రింది బటన్ నొక్కండి.", "Please tap a button below.");
      let r: AnswerRes;
      try { r = await ops.answer(m.from, st.req!, t === LB.acc); } catch (e) { await ops.setState(m.from, null); return reasonText(l, e); }
      await ops.setState(m.from, null);
      if (r.status !== "accepted") {
        const out: Out[] = [{ text: T(l, "సరే, ఇప్పుడు కాదు అని చెప్పాం.", "OK — marked as not now.") }];
        if (r.learner_wa) out.push({ to: r.learner_wa, text: `🙏 ${r.teacher_name}: "${r.about ?? ""}" — ఇప్పుడు ఖాళీ లేదు / no place right now. CLASSES పంపి ఇంకోటి చూడండి. Send CLASSES to see others.` });
        return out;
      }
      const out: Out[] = [{ text: r.learner_phone
        ? T(l, `✅ ఒప్పుకున్నారు! ${r.learner_name} తో మాట్లాడండి: ${wa(r.learner_phone)}`, `✅ Accepted! Talk to ${r.learner_name}: ${wa(r.learner_phone)}`)
        : r.teacher_phone
          ? T(l, `✅ ఒప్పుకున్నారు! ${r.learner_name} నంబర్ ఇవ్వలేదు; మీ నంబర్ వారికి పంపాం, వారే సంప్రదిస్తారు.`, `✅ Accepted! ${r.learner_name} did not share a number; we sent them yours so they can contact you.`)
          : T(l, `✅ ఒప్పుకున్నారు. ఇద్దరూ నంబర్ ఇవ్వలేదు — TEACH CARD లో మీ నంబర్ పంచుకుంటే వారు సంప్రదించగలరు.`, `✅ Accepted. Neither of you shared a number — share yours in TEACH CARD so they can contact you.`) }];
      if (r.learner_wa) out.push({ to: r.learner_wa, text:
        `🎉 ${r.teacher_name} ఒప్పుకున్నారు: "${r.about ?? ""}"${r.teacher_phone ? `\nమాట్లాడండి / Talk: ${wa(r.teacher_phone)}` : r.learner_phone ? "\nవారే మీకు ఫోన్ చేస్తారు / They will contact you." : ""}\nకలవకముందు డబ్బు కట్టకండి. Never pay before meeting.\n— Bharose AI · Learn & Teach` });
      return out;
    }
  }
  return undefined;
}

async function confirmAnn(m: Inbound, l: Lang, ops: LtOps, ann: Ann): Promise<Out[]> {
  await ops.setState(m.from, { step: "a_confirm", ann });
  const ages = ann.band ? T(l, `🎈 వయసు ${ann.band}`, `🎈 Ages ${ann.band}`) : "";
  return [{ text: [T(l, "ఇలా పెడదామా?", "Post this?"), postKindName(l, ann.kind ?? "class"), `*${ann.title}*`, ann.when ? `🗓 ${ann.when}` : "", ages].filter(Boolean).join("\n"),
    buttons: [{ id: LB.postY, title: T(l, "✅ పెట్టండి", "✅ Post") }, { id: LB.cancel, title: T(l, "❌ రద్దు", "❌ Cancel") }] }];
}
