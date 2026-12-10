// Temple Circles groups inside the bot (owner, 9 Dec 2026: "Whether circles / groups can be made on BOT page?" → demo
// → "Yes, build it and open a PR"). The same four groups as the page (/temple/space; migration 20261208060648):
//   temple  : that temple's devotee circle + its Pujari side; a devotee's post waits for the Pujari's OK.
//   devotee : open groups anyone registered may join or start (3 a day).
//   yatra   : joined with the organiser's 8-letter code (YATRA 7F3A91C2); the organiser accepts; location only on trip days.
//   pujari  : Pujaris and temple adders only.
// Entry: సమూహాలు / సమూహం / గుడి సమూహం / TEMPLE GROUPS, YATRA <code>, or a tap whose id starts with "td:gr".
// Free replies only: the person writes first and the bot answers. Nothing is pushed to other members (that needs paid
// templates). Words only: a photo's caption is posted, the photo itself is not kept (photos go on the screen).
// Names only, never phone numbers. Every rule lives in the database (temple_group_wa → temple_group_core); this file talks.
import type { Inbound, Lang, Out } from "./bot.ts";
import type { TempleOps, TUser } from "./temple.ts";

export const GROUPS_WORD = /^(సమూహాలు|సమూహం|గుడి సమూహం|గుడి సమూహాలు|భక్తుల సమూహాలు|యాత్రా బృందం|యాత్రా బృందాలు|temple groups?|devotee groups?|yatra groups?)$/iu;
export const YATRA_CODE = /^(?:yatra|యాత్ర)\s*[:#-]?\s*([0-9a-f][0-9a-f -]{6,14})$/iu;

type Kind = "temple" | "devotee" | "yatra" | "pujari";
type Role = "admin" | "member" | "pending" | null;
export type Group = { id: string; kind: Kind; name: string; about: string | null; place: string | null; starts_on: string | null; ends_on: string | null;
  role: Role; code: string | null; members: number | null; last_at: string | null };
export type Post = { id: string; body: string; photo: string | null; status: "shown" | "pending" | "hidden"; at: string; mine: boolean; name: string; pujari: boolean };
type Member = { mid: string; name: string; role: "admin" | "member" | "pending"; me: boolean };
type Place = { name: string; lat: number; lng: number; at: string; me: boolean };
type Save = (p: Partial<TUser>) => Promise<void>;

const T = (l: Lang, te: string, en: string) => (l === "te" ? te : en);
const FOOT = (l: Lang) => T(l, "— భరోసే AI · Temple Circles 🛕", "— Bharose AI · Temple Circles 🛕");
const w = (t: string) => t.normalize("NFC").replace(/\s+/g, " ").trim();
const cut = (x: string, k: number) => (x.length > k ? x.slice(0, k - 1) + "…" : x);
const ICON: Record<Kind, string> = { temple: "🛕", devotee: "👪", yatra: "🚩", pujari: "🔱" };
export const PAGE = 5;

/** "7f3a 91c2" → "7F3A91C2"; null unless exactly 8 letters A–F / digits. */
export function codeOf(raw: string): string | null {
  const c = raw.toUpperCase().replace(/[^0-9A-F]/g, "");
  return c.length === 8 ? c : null;
}
/** India date YYYY-MM-DD. */
export const indiaDay = (now: number) => new Date(now).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const addDays = (day: string, n: number) => { const d = new Date(`${day}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
/** Same window as the database: the day before the trip to the day after it. */
export function tripOpen(g: Pick<Group, "kind" | "starts_on" | "ends_on">, now: number): boolean {
  if (g.kind !== "yatra" || !g.starts_on || !g.ends_on) return false;
  const d = indiaDay(now);
  return d >= addDays(g.starts_on, -1) && d <= addDays(g.ends_on, 1);
}
export function ago(iso: string, l: Lang, now: number): string {
  const min = Math.max(0, Math.round((now - Date.parse(iso)) / 60000));
  if (min < 1) return T(l, "ఇప్పుడే", "just now");
  if (min < 60) return T(l, `${min} ని. క్రితం`, `${min} min ago`);
  const h = Math.round(min / 60);
  if (h < 24) return T(l, `${h} గం. క్రితం`, `${h} h ago`);
  return T(l, `${Math.round(h / 24)} రోజుల క్రితం`, `${Math.round(h / 24)} days ago`);
}
const dateText = (d: string | null) => (d ? `${Number(d.slice(8, 10))}/${Number(d.slice(5, 7))}` : "");

const ERR: Record<string, [string, string]> = {
  not_signed_in: ["ముందు TEMPLE పంపి పేరు నమోదు చేసుకోండి.", "Please send TEMPLE and register first."],
  no_phone: ["ఫోన్ నంబర్లు వద్దు — పేర్లు మాత్రమే.", "No phone numbers, please — names only."],
  no_fee: ["డబ్బు / ఫీజు మాటలు వద్దు.", "No money or fee words, please."],
  bad_code: ["కోడ్ సరిగా లేదు — నిర్వాహకులను మళ్ళీ అడగండి.", "That code is not right — please ask the organiser again."],
  no_group: ["ఆ సమూహం దొరకలేదు.", "That group was not found."],
  not_pujari: ["ఇది పూజారులకు మాత్రమే.", "This is for Pujaris only."],
  not_member: ["ముందు సమూహంలో చేరండి.", "Please join the group first."],
  not_admin: ["ఇది నిర్వాహకులకు మాత్రమే.", "Only the organiser can do this."],
  closed: ["ఈ యాత్ర ముగిసింది.", "This trip is over."],
  full: ["సమూహం నిండిపోయింది.", "The group is full."],
  too_many: ["ఇప్పటికి చాలు — తర్వాత ప్రయత్నించండి.", "That is enough for now — please try later."],
  too_often: ["కొంచెం ఆగి మళ్ళీ పోస్ట్ చేయండి.", "Please wait a little before posting again."],
  not_trip_day: ["యాత్ర రోజుల్లో మాత్రమే స్థానం పంచుకోవచ్చు.", "Location can be shared only on trip days."],
  bad_text: ["1 నుండి 1000 అక్షరాలు రాయండి.", "Please write 1 to 1000 letters."],
  bad_place: ["ఆ స్థానం సరిగా లేదు.", "That location is not valid."],
};
const errText = (e: unknown, l: Lang): string => {
  const msg = String((e as Error)?.message ?? e);
  const k = Object.keys(ERR).find((x) => msg.includes(x));
  const [te, en] = k ? ERR[k]! : ["ఇప్పుడు కాలేదు. కొంచెం తర్వాత ప్రయత్నించండి.", "That did not work right now. Please try again a little later."];
  return T(l, te, en);
};

const homeBtn = (l: Lang) => ({ id: "td:gr", title: T(l, "💬 నా సమూహాలు", "💬 My groups") });
const openBtn = (l: Lang, id: string) => ({ id: `td:gr:o:${id}`, title: T(l, "↩️ సమూహం", "↩️ Group") });

function groupLine(g: Group, l: Lang): { title: string; description: string } {
  const who = g.role === "admin" ? T(l, "నిర్వాహకులు", "organiser") : g.role === "pending" ? T(l, "⏳ ఆమోదం కోసం", "⏳ waiting") : g.role ? T(l, "సభ్యులు", "member") : T(l, "చేరవచ్చు", "open to join");
  const when = g.kind === "yatra" && g.starts_on ? ` · ${dateText(g.starts_on)}–${dateText(g.ends_on)}` : "";
  const n = g.members != null ? ` · ${g.members}` : "";
  return { title: cut(`${ICON[g.kind]} ${g.name}`, 24), description: cut(`${who}${when}${n}`, 72) };
}

/** The list of the person's groups (and open devotee groups), with "start a group". */
export function listOut(l: Lang, groups: Group[]): Out {
  const mine = groups.filter((g) => g.role && g.role !== "pending");
  const rest = groups.filter((g) => !mine.includes(g));
  const rows = [...mine, ...rest].slice(0, 8).map((g) => ({ id: `td:gr:o:${g.id}`, ...groupLine(g, l) }));
  rows.push({ id: "td:gr:new", title: T(l, "➕ కొత్త భక్తుల సమూహం", "➕ Start a group"), description: T(l, "భజన, పారాయణం, సత్సంగం", "Bhajan, parayanam, satsang") });
  rows.push({ id: "td:menu", title: T(l, "🛕 గుడి మెనూ", "🛕 Temple menu"), description: "" });
  const head = T(l, `💬 Temple Circles — మీ సమూహాలు${mine.length ? "" : "\nఇంకా ఏ సమూహంలోనూ లేరు."}\nయాత్ర కోడ్ ఉంటే ఇలా పంపండి: YATRA 7F3A91C2`,
    `💬 Temple Circles — your groups${mine.length ? "" : "\nYou are not in a group yet."}\nHave a trip code? Send it like: YATRA 7F3A91C2`);
  return { text: `${head}\n${FOOT(l)}`, list: { button: T(l, "సమూహాలు", "Groups"), rows: rows.map((r) => (r.description ? r : { id: r.id, title: r.title })) } };
}

/** One group: who may take part, the latest posts, and the actions this person may take. */
export function groupOut(l: Lang, g: Group, posts: Post[], now: number, from = 0, extra: { pendingMembers?: number } = {}): Out[] {
  const shown = posts.filter((p) => p.status !== "hidden");
  const waiting = posts.filter((p) => p.status === "pending" && !p.mine).length;
  const page = shown.slice(from, from + PAGE);
  const lines = page.map((p) => {
    const tag = p.status === "pending" ? T(l, " · ⏳ పూజారి ఆమోదం కోసం", " · ⏳ waiting for the Pujari") : "";
    const who = p.pujari ? T(l, `🙏 ${p.name} (పూజారి)`, `🙏 ${p.name} (Pujari)`) : p.mine ? T(l, `${p.name} (మీరు)`, `${p.name} (you)`) : p.name;
    return `• ${who} · ${ago(p.at, l, now)}${tag}\n  ${cut(p.body, 300)}${p.photo ? T(l, " [ఫోటో — స్క్రీన్‌లో]", " [photo — on the screen]") : ""}`;
  });
  const when = g.kind === "yatra" && g.starts_on ? ` · ${dateText(g.starts_on)}–${dateText(g.ends_on)}${g.place ? ` · ${g.place}` : ""}` : "";
  const body = lines.length ? lines.join("\n") : T(l, "ఇంకా పోస్టులు లేవు. మొదటి పోస్ట్ మీదే కావచ్చు.", "No posts yet. Yours could be the first.");
  const code = g.kind === "yatra" && g.role === "admin" && g.code ? T(l, `\n🔑 చేరడానికి కోడ్: YATRA ${g.code}`, `\n🔑 Joining code: YATRA ${g.code}`) : "";
  const text = cut(`${ICON[g.kind]} ${g.name}${when}${code}\n\n${body}\n${FOOT(l)}`, 3800);
  if (g.role === null || g.role === "pending") {
    if (g.role === "pending") return [{ text: T(l, `⏳ ${g.name}: నిర్వాహకులు ఒప్పుకున్నాక లోపలికి వస్తారు.`, `⏳ ${g.name}: you get in once the organiser accepts.`), buttons: [homeBtn(l)] }];
    if (g.kind === "devotee") return [{ text: T(l, `👪 ${g.name}${g.about ? `\n${cut(g.about, 200)}` : ""}\nఎవరైనా చేరవచ్చు; అందరూ పోస్ట్ చేయవచ్చు.`, `👪 ${g.name}${g.about ? `\n${cut(g.about, 200)}` : ""}\nAnyone may join; everyone posts.`),
      buttons: [{ id: `td:gr:j:${g.id}`, title: T(l, "✅ చేరండి", "✅ Join") }, homeBtn(l)] }];
    if (g.kind === "temple") return [{ text: T(l, `🛕 ${g.name} గుడి సమూహంలో చేరితే ఈ గుడి వలయంలోనూ చేరతారు.`, `🛕 Joining the ${g.name} group also joins this temple's circle.`),
      buttons: [{ id: `td:gr:j:${g.id}`, title: T(l, "✅ చేరండి", "✅ Join") }, homeBtn(l)] }];
    return [{ text: errText("no_group", l), buttons: [homeBtn(l)] }];
  }
  const btns: { id: string; title: string }[] = [{ id: `td:gr:p:${g.id}`, title: T(l, "✍️ పోస్ట్ చేయండి", "✍️ Post") }];
  if (g.role === "admin" && waiting > 0) btns.push({ id: `td:gr:a:${g.id}`, title: T(l, `⏳ ఆమోదం (${waiting})`, `⏳ Approve (${waiting})`) });
  else if (g.role === "admin" && (extra.pendingMembers ?? 0) > 0) btns.push({ id: `td:gr:mb:${g.id}`, title: T(l, `👥 అడిగినవారు (${extra.pendingMembers})`, `👥 Requests (${extra.pendingMembers})`) });
  else if (g.kind === "yatra") btns.push({ id: `td:gr:wh:${g.id}`, title: T(l, "📍 బృందం ఎక్కడ", "📍 Where's everyone") });
  else if (shown.length > from + PAGE) btns.push({ id: `td:gr:m:${g.id}:${from + PAGE}`, title: T(l, "⬇️ ఇంకా", "⬇️ More") });
  btns.push(homeBtn(l));
  return [{ text, buttons: btns.slice(0, 3) }];
}

const run = (ops: TempleOps, n: string, op: string, group: string | null = null, args: Record<string, unknown> = {}) => ops.groups!(n, op, group, args);

async function load(ops: TempleOps, n: string, id: string): Promise<Group | null> {
  const all = (await run(ops, n, "list")) as Group[];
  return all.find((g) => g.id === id) ?? null;
}
async function show(l: Lang, ops: TempleOps, n: string, id: string, now: number, from = 0, intro?: string): Promise<Out[]> {
  const g = await load(ops, n, id);
  if (!g) return [{ text: errText("no_group", l), buttons: [homeBtn(l)] }];
  const posts = g.role && g.role !== "pending" ? ((await run(ops, n, "posts", id)) as Post[]) : [];
  let pendingMembers = 0;
  if (g.role === "admin" && (g.kind === "yatra" || g.kind === "devotee")) {
    const m = (await run(ops, n, "members", id)) as { list: Member[] };
    pendingMembers = m.list.filter((x) => x.role === "pending").length;
  }
  return [...(intro ? [{ text: intro }] : []), ...groupOut(l, g, posts, now, from, { pendingMembers })];
}
async function nextPending(l: Lang, ops: TempleOps, n: string, id: string, now: number, intro?: string): Promise<Out[]> {
  const posts = (await run(ops, n, "posts", id)) as Post[];
  const wait = posts.filter((p) => p.status === "pending" && !p.mine);
  if (!wait.length) return await show(l, ops, n, id, now, 0, intro ?? T(l, "✅ ఆమోదం కోసం ఏమీ లేదు.", "✅ Nothing waiting."));
  const p = wait[0]!;
  return [...(intro ? [{ text: intro }] : []), { text: T(l, `⏳ 1 / ${wait.length} · ${p.name} · ${ago(p.at, l, now)}\n"${cut(p.body, 600)}"`, `⏳ 1 / ${wait.length} · ${p.name} · ${ago(p.at, l, now)}\n"${cut(p.body, 600)}"`),
    buttons: [{ id: `td:gr:ok:${id}:${p.id}`, title: T(l, "✅ ఆమోదించు", "✅ Approve") }, { id: `td:gr:hd:${id}:${p.id}`, title: T(l, "🙈 దాచు", "🙈 Hide") }, openBtn(l, id)] }];
}
async function nextMember(l: Lang, ops: TempleOps, n: string, id: string, now: number, intro?: string): Promise<Out[]> {
  const m = (await run(ops, n, "members", id)) as { list: Member[] };
  const wait = m.list.filter((x) => x.role === "pending");
  if (!wait.length) return await show(l, ops, n, id, now, 0, intro ?? T(l, "✅ ఎవరూ వేచి లేరు.", "✅ Nobody is waiting."));
  const x = wait[0]!;
  return [...(intro ? [{ text: intro }] : []), { text: T(l, `👥 1 / ${wait.length} · ${x.name} చేరమని అడుగుతున్నారు.`, `👥 1 / ${wait.length} · ${x.name} asks to join.`),
    buttons: [{ id: `td:gr:ac:${id}:${x.mid}`, title: T(l, "✅ ఒప్పుకోండి", "✅ Accept") }, { id: `td:gr:rm:${id}:${x.mid}`, title: T(l, "❌ వద్దు", "❌ No") }, openBtn(l, id)] }];
}
async function placesOut(l: Lang, ops: TempleOps, n: string, id: string, now: number): Promise<Out[]> {
  const ps = (await run(ops, n, "locations", id)) as Place[];
  const rows = ps.slice(0, 15).map((p) => `• ${p.me ? T(l, "మీరు", "You") : p.name} · ${ago(p.at, l, now)}\n  https://www.google.com/maps?q=${p.lat},${p.lng}`);
  return [{ text: T(l, `📍 బృందం ఎక్కడుంది\n${rows.length ? rows.join("\n") : "ఇంకా ఎవరూ పంచుకోలేదు."}\n3 గంటల్లో స్థానం తనంతట పోతుంది.\n${FOOT(l)}`,
    `📍 Where the group is\n${rows.length ? rows.join("\n") : "Nobody has shared yet."}\nA location goes away by itself after 3 hours.\n${FOOT(l)}`),
    buttons: [{ id: `td:gr:loc:${id}`, title: T(l, "📍 నా స్థానం", "📍 Share mine") }, { id: `td:gr:st:${id}`, title: T(l, "⏹️ ఆపండి", "⏹️ Stop sharing") }, openBtn(l, id)] }];
}

/** The groups word, a YATRA code, a td:gr tap, or the answer of a waiting gr_* step. */
export async function handleGroups(m: Inbound, u: TUser, text: string, tap: string | null, save: Save, ops: TempleOps, now = Date.now()): Promise<Out[]> {
  const l = u.language, n = m.from;
  if (!ops.groups) return [{ text: T(l, "సమూహాలు ఇంకా అందుబాటులో లేవు.", "Groups are not available yet.") }];
  const gid0 = String(u.state_data.gr ?? "");
  try {
    // A waiting step: the words of a post, a new group's name, or a location pin.
    if (!tap && u.state?.startsWith("gr_") && !GROUPS_WORD.test(text) && !YATRA_CODE.test(text)) {
      if (u.state === "gr_post") {
        const body = w(text);
        if (!body) return [{ text: m.media ? T(l, "ఫోటోతో పాటు ఒక మాట రాయండి — మాటలు మాత్రమే పోస్ట్ అవుతాయి (ఫోటోలు స్క్రీన్‌లో).", "Please add a few words with the photo — only words are posted here (photos go on the screen).")
          : T(l, "పోస్ట్‌లో ఏమి చెప్పాలో రాయండి.", "Please write what to post."), buttons: [openBtn(l, gid0)] }];
        const r = (await run(ops, n, "post", gid0, { body })) as { status: string };
        await save({ state: "menu", state_data: {} });
        const note = r.status === "pending" ? T(l, "✅ అందింది. ఈ గుడి సమూహంలో పూజారి గారు ఒప్పుకున్నాకే అందరికీ కనిపిస్తుంది; ఇప్పటికి మీకు, పూజారి గారికి మాత్రమే.", "✅ Received. In this temple group the Pujari approves posts before everyone sees them; for now only you and the Pujari see it.")
          : T(l, "✅ పోస్ట్ అయింది.", "✅ Posted.");
        return await show(l, ops, n, gid0, now, 0, note + (m.media ? T(l, "\n(ఫోటో ఇక్కడ దాచము — ఫోటోలు స్క్రీన్‌లో పెట్టండి.)", "\n(The photo is not kept here — please put photos on the screen.)") : ""));
      }
      if (u.state === "gr_new") {
        const name = w(text);
        if (name.length < 2 || name.length > 80) return [{ text: T(l, "పేరు 2 నుండి 80 అక్షరాలు. ఉదా: హనుమాన్ చాలీసా బృందం", "The name should be 2 to 80 letters. Example: Hanuman Chalisa group") }];
        const r = (await run(ops, n, "create", null, { kind: "devotee", name })) as { id: string };
        await save({ state: "menu", state_data: {} });
        return await show(l, ops, n, r.id, now, 0, T(l, "✅ సమూహం మొదలైంది. ఎవరైనా సమూహాలు జాబితాలో చూసి చేరవచ్చు.", "✅ Group started. Anyone can find it in the groups list and join."));
      }
      if (u.state === "gr_loc") {
        if (!m.loc) return [{ text: T(l, "📎 నొక్కి 'Location' ఎంచుకుని మీ స్థానం పంపండి.", "Tap 📎 and choose 'Location' to send where you are."), buttons: [openBtn(l, gid0)] }];
        await run(ops, n, "locate", gid0, { lat: m.loc.lat, lng: m.loc.lng });
        await save({ state: "menu", state_data: {} });
        return await placesOut(l, ops, n, gid0, now);
      }
      await save({ state: "menu", state_data: {} });
    }

    const yc = !tap ? YATRA_CODE.exec(text) : null;
    if (yc) {
      const code = codeOf(yc[1]!);
      if (!code) return [{ text: errText("bad_code", l), buttons: [homeBtn(l)] }];
      const g = (await run(ops, n, "find_code", null, { code })) as { id: string; name: string; place: string | null; starts_on: string; ends_on: string; role: Role };
      if (g.role) return await show(l, ops, n, g.id, now);
      await save({ state: "menu", state_data: { gr: g.id, code } });
      return [{ text: T(l, `🚩 ${g.name}${g.place ? ` · ${g.place}` : ""} · ${dateText(g.starts_on)}–${dateText(g.ends_on)}\nచేరమని అడగాలా? మీ పేరు మాత్రమే వెళ్తుంది, నంబర్ కాదు.`,
        `🚩 ${g.name}${g.place ? ` · ${g.place}` : ""} · ${dateText(g.starts_on)}–${dateText(g.ends_on)}\nAsk to join? Only your name goes, never your number.`),
        buttons: [{ id: `td:gr:yj:${g.id}`, title: T(l, "✅ అడగండి", "✅ Ask to join") }, homeBtn(l)] }];
    }
    if (!tap || tap === "td:gr") {
      await save({ state: "menu", state_data: {} });
      return [listOut(l, (await run(ops, n, "list")) as Group[])];
    }
    if (tap === "td:gr:new") {
      await save({ state: "gr_new", state_data: {} });
      return [{ text: T(l, "👪 కొత్త భక్తుల సమూహం పేరు పంపండి.\nఉదా: హనుమాన్ చాలీసా బృందం", "👪 Send the new devotee group's name.\nExample: Hanuman Chalisa group") }];
    }
    let g: RegExpExecArray | null;
    if ((g = /^td:gr:(o|j|p|a|mb|wh|loc|st|yj):([0-9a-f-]{36})$/.exec(tap))) {
      const k = g[1]!, id = g[2]!;
      if (k === "o") { await save({ state: "menu", state_data: {} }); return await show(l, ops, n, id, now); }
      if (k === "j") { await run(ops, n, "join", id); return await show(l, ops, n, id, now, 0, T(l, "✅ చేరారు.", "✅ Joined.")); }
      if (k === "yj") {
        if (gid0 !== id || typeof u.state_data.code !== "string") return [{ text: T(l, "కోడ్‌ను మళ్ళీ పంపండి: YATRA 7F3A91C2", "Please send the code again: YATRA 7F3A91C2"), buttons: [homeBtn(l)] }];
        const r = (await run(ops, n, "join", id, { code: u.state_data.code })) as { role: Role };
        await save({ state: "menu", state_data: {} });
        if (r.role === "pending") return [{ text: T(l, "⏳ అడిగాం. నిర్వాహకులు ఒప్పుకున్నాక 'సమూహాలు' పంపి చూడండి.", "⏳ Asked. Once the organiser accepts, send 'TEMPLE GROUPS' to see it."), buttons: [homeBtn(l)] }];
        return await show(l, ops, n, id, now);
      }
      if (k === "p") {
        await save({ state: "gr_post", state_data: { gr: id } });
        return [{ text: T(l, "✍️ సమూహంలో ఏమి పెట్టాలో రాయండి (1000 అక్షరాల లోపు). ఫోన్ నంబర్లు, డబ్బు మాటలు వద్దు.", "✍️ Write what to post in the group (up to 1000 letters). No phone numbers or money words.") }];
      }
      if (k === "a") return await nextPending(l, ops, n, id, now);
      if (k === "mb") return await nextMember(l, ops, n, id, now);
      if (k === "wh") {
        const grp = await load(ops, n, id);
        if (!grp || !tripOpen(grp, now)) return [{ text: errText("not_trip_day", l), buttons: [openBtn(l, id)] }];
        return await placesOut(l, ops, n, id, now);
      }
      if (k === "loc") {
        const grp = await load(ops, n, id);
        if (!grp || !tripOpen(grp, now)) return [{ text: errText("not_trip_day", l), buttons: [openBtn(l, id)] }];
        await save({ state: "gr_loc", state_data: { gr: id } });
        return [{ text: T(l, "📍 మీ స్థానం పంపండి. బృందానికి మీ పేరు, దాదాపు స్థానం మాత్రమే కనిపిస్తాయి; 3 గంటల్లో తనంతట పోతుంది.", "📍 Send your location. The group sees only your name and a rounded place; it goes away by itself after 3 hours."), askLocation: true }];
      }
      if (k === "st") { await run(ops, n, "stop_locate", id); return await placesOut(l, ops, n, id, now); }
    }
    if ((g = /^td:gr:m:([0-9a-f-]{36}):(\d{1,3})$/.exec(tap))) return await show(l, ops, n, g[1]!, now, Number(g[2]));
    if ((g = /^td:gr:(ok|hd):([0-9a-f-]{36}):([0-9a-f-]{36})$/.exec(tap))) {
      await run(ops, n, g[1] === "ok" ? "approve" : "hide", g[2]!, { post: g[3] });
      return await nextPending(l, ops, n, g[2]!, now, g[1] === "ok" ? T(l, "✅ అందరికీ కనిపిస్తోంది.", "✅ Everyone can see it now.") : T(l, "🙈 దాచాం.", "🙈 Hidden."));
    }
    if ((g = /^td:gr:(ac|rm):([0-9a-f-]{36}):([0-9a-f]{16})$/.exec(tap))) {
      await run(ops, n, g[1] === "ac" ? "accept" : "remove", g[2]!, { mid: g[3] });
      return await nextMember(l, ops, n, g[2]!, now, g[1] === "ac" ? T(l, "✅ ఒప్పుకున్నాం.", "✅ Accepted.") : T(l, "సరే, చేర్చలేదు.", "Okay, not added."));
    }
    await save({ state: "menu", state_data: {} });
    return [listOut(l, (await run(ops, n, "list")) as Group[])];
  } catch (e) {
    await save({ state: "menu", state_data: {} }).catch(() => {});
    return [{ text: errText(e, l), buttons: [gid0 ? openBtn(l, gid0) : homeBtn(l)] }];
  }
}
