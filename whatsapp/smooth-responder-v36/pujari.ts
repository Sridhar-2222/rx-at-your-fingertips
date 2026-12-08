// v54 — Temple Doorway Pujari (owner, 1 Dec 2026: "create a Pujari's admin page, Pujari page, where he'll keep editing
// things"; design approved as "Build the Pujari page"). A Pujari keeps one temple's details, daily seva times and
// festival announcements. The person who added the temple is its owner and approves Pujaris with one tap. Entry word:
// PUJARI / పూజారి. Every database rule (who may edit, link and phone refusal, three announcements a day) lives in
// temple_pj_do (migration 20261201121000_temple_pujari); this file only talks.
import type { Inbound, Lang, Out } from "./bot.ts";
import type { TempleOps, TUser } from "./temple.ts";

export const PUJARI = /^(pujari|poojari|pujari page|పూజారి|అర్చకుడు)$/iu;
const T = (l: Lang, te: string, en: string) => (l === "te" ? te : en);
const FOOT = (l: Lang) => T(l, "— భరోసే AI · గుడి వాకిలి 🛕", "— Bharose AI · Temple Doorway 🛕");
const w = (t: string) => t.normalize("NFC").replace(/\s+/g, " ").trim();
const LINKY = /(https?:\/\/|www\.|wa\.me|\.(com|in|net|org|xyz|me|ly)\b)|(\d[ -]?){8,}/i;

type Save = (p: Partial<TUser>) => Promise<void>;
type Seva = { id: string; at: string; name: string };
type Home = { temple: { id: string; name: string; town: string | null; deity: string | null; about: string | null; timings: string | null; festivals: string | null; owner: boolean };
  sevas: Seva[]; devotees: number; pujaris: number; announced: string | null; live: unknown[] };
type Mine = { id: string; name: string; town: string | null; owner: boolean }[];
type Pending = { temple: string; temple_name: string; pujari: string; name: string }[];

export const FIELDS = ["deity", "timings", "festivals", "about"] as const;
const FIELD_NAME: Record<string, [string, string]> = { deity: ["దేవుడు", "Deity"], timings: ["దర్శన సమయాలు", "Darshan timings"], festivals: ["ఉత్సవాలు", "Festivals"], about: ["గుడి గురించి", "About the temple"] };

/** "5:30 AM Suprabhatam" → { at: "05:30", name }. 12-hour times need AM/PM; 24-hour times (13:00, 05:30) do not. */
export function parseSeva(text: string): { at: string; name: string } | { problem: "form" | "ampm" | "time" | "name" } {
  const s = w(text);
  const m = /^(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|a\.m\.|p\.m\.|ఉదయం|సాయంత్రం|రాత్రి|మధ్యాహ్నం)?\s+(.+)$/iu.exec(s);
  if (!m) return { problem: "form" };
  let h = Number(m[1]); const min = m[2] ? Number(m[2]) : 0;
  const cue = m[3]?.toLowerCase().replace(/\./g, "");
  const pm = cue === "pm" || cue === "సాయంత్రం" || cue === "రాత్రి" || cue === "మధ్యాహ్నం";
  const am = cue === "am" || cue === "ఉదయం";
  if (h > 23 || min > 59) return { problem: "time" };
  if (am || pm) { if (h === 0 || h > 12) return { problem: "time" }; if (pm && h < 12) h += 12; if (am && h === 12) h = 0; }
  else if (h < 13 && !(m[1]!.length === 2 && m[1]![0] === "0")) return { problem: "ampm" };
  const name = m[4]!.trim();
  if (name.length < 2 || name.length > 40 || LINKY.test(name)) return { problem: "name" };
  return { at: `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`, name };
}
export function timeText(at: string): string {
  const h = Number(at.slice(0, 2)), m = at.slice(3);
  return `${h % 12 === 0 ? 12 : h % 12}:${m} ${h < 12 ? "AM" : "PM"}`;
}

const ERR: Record<string, [string, string]> = {
  not_pujari: ["మీరు ఈ గుడి పూజారి కాదు.", "You are not a Pujari of this temple."],
  not_owner: ["ఇది గుడిని చేర్చినవారు మాత్రమే చేయగలరు.", "Only the person who added the temple can do this."],
  too_often: ["ఒక రోజులో 3 ప్రకటనలు మాత్రమే. రేపు మళ్ళీ పంపండి.", "Three announcements a day at most. Please send again tomorrow."],
  too_many: ["ఇంతకంటే ఎక్కువ చేర్చలేరు.", "That is the most allowed."],
  bad_seva: ["సేవ సమయం లేదా పేరు సరిగా లేదు.", "That seva's time or name is not valid."],
  bad_text: ["సందేశం 5–300 అక్షరాలు ఉండాలి (లింక్‌లు, ఫోన్ నంబర్లు వద్దు).", "The message should be 5–300 letters (no links or phone numbers)."],
  no_links_or_phones: ["లింక్‌లు, ఫోన్ నంబర్లు వద్దు.", "No links or phone numbers, please."],
  not_allowed: ["ఈ గుడికి మీరు అభ్యర్థించలేరు.", "You cannot ask for this temple."],
  no_request: ["ఆ అభ్యర్థన ఇప్పుడు లేదు.", "That request is no longer there."],
  no_temple: ["ఆ గుడి కనిపించలేదు.", "That temple was not found."],
};
const errOut = (e: unknown, l: Lang, back: string): Out[] => {
  const msg = String((e as Error)?.message ?? e);
  const k = Object.keys(ERR).find((x) => msg.includes(x));
  const [te, en] = k ? ERR[k]! : ["ఇప్పుడు కాలేదు. కొంచెం తర్వాత ప్రయత్నించండి.", "That did not work right now. Please try again a little later."];
  return [{ text: T(l, te, en), buttons: [{ id: back, title: T(l, "🙏 పూజారి మెనూ", "🙏 Pujari menu") }] }];
};

const run = (ops: TempleOps, n: string, op: string, temple?: string | null, args?: Record<string, unknown>) => ops.pujari!(n, op, temple ?? null, args ?? {});

function chooseTemple(l: Lang, mine: Mine): Out {
  return { text: T(l, "🙏 పూజారి — ఏ గుడి?\n" + FOOT(l), "🙏 Pujari — which temple?\n" + FOOT(l)), list: { button: T(l, "గుడి", "Temple"),
    rows: [...mine.slice(0, 8).map((t) => ({ id: `td:pj:m:${t.id}`, title: t.name.slice(0, 24), description: (t.town ?? "").slice(0, 72) })), { id: "td:pj:more", title: T(l, "➕ మరో గుడి కోరండి", "➕ Ask for another temple") }] } };
}
async function requestList(l: Lang, ops: TempleOps): Promise<Out> {
  const ts = await ops.temples();
  return { text: T(l, "🙏 మీరు ఏ గుడి పూజారి? జాబితా నుండి ఎంచుకోండి. గుడిని చేర్చినవారికి ఆమోదం కోసం సందేశం వెళ్తుంది.\n" + FOOT(l), "🙏 Which temple are you the Pujari of? Pick it from the list. The person who added the temple gets a message to approve you.\n" + FOOT(l)),
    list: { button: T(l, "గుడి", "Temple"), rows: [...ts.slice(0, 8).map((t) => ({ id: `td:pj:req:${t.id}`, title: t.name.slice(0, 24), description: (t.town ?? "").slice(0, 72) })), { id: "td:pj:add", title: T(l, "➕ నా గుడి చేర్చండి", "➕ Add my temple") }, { id: "td:menu", title: T(l, "🛕 మెనూ", "🛕 Menu") }] } };
}

function scheduleText(l: Lang, h: Home): string {
  const rows = h.sevas.length ? h.sevas.map((s) => `🕰️ ${timeText(s.at)} — ${s.name}`).join("\n") : T(l, "ఇంకా సేవలు చేర్చలేదు.", "No sevas added yet.");
  return T(l, `🪔 ${h.temple.name} — రోజువారీ సేవలు\n${rows}`, `🪔 ${h.temple.name} — daily sevas\n${rows}`);
}

async function menu(l: Lang, ops: TempleOps, n: string, tid: string, intro?: string): Promise<Out[]> {
  const h = (await run(ops, n, "home", tid)) as Home;
  const live = h.live.length > 0;
  const mine = (await run(ops, n, "mine")) as Mine;
  const t = h.temple;
  // v58: the first page IS the About page: temple details, today's sevas and the counts, with every action under it.
  const cut = (x: string, k: number) => (x.length > k ? x.slice(0, k - 1) + "…" : x);
  const lines = (te: boolean): string[] => {
    const L = (a: string, b: string, v: string | null) => (v ? [`${te ? a : b}: ${cut(v, 160)}`] : []);
    const sev = h.sevas.slice(0, 4).map((s) => `🕰️ ${timeText(s.at)} ${cut(s.name, 40)}`);
    return [`🛕 ${t.name}${t.town ? `, ${t.town}` : ""}`, `🙏 ${te ? "పూజారి పేజీ" : "Pujari page"} · 👥 ${te ? "భక్తులు" : "devotees"} ${h.devotees} · 🧑‍🦳 ${te ? "పూజారులు" : "pujaris"} ${h.pujaris}${live ? ` · 🔴 ${te ? "ప్రత్యక్షం" : "live"}` : ""}`,
      ...L("🪔 దేవుడు", "🪔 Deity", t.deity), ...L("🕘 దర్శన సమయాలు", "🕘 Darshan timings", t.timings), ...L("🎉 పండుగలు", "🎉 Festivals", t.festivals), ...L("ℹ️ గుడి గురించి", "ℹ️ About", t.about),
      ...(sev.length ? [te ? "🪔 ఈరోజు సేవలు:" : "🪔 Today's sevas:", ...sev] : [te ? "🪔 ఈరోజు సేవలు: ఇంకా లేవు" : "🪔 Today's sevas: none yet"]),
      ...(h.announced ? [`📢 ${te ? "చివరి ప్రకటన" : "Last announcement"}: ${cut(h.announced, 80)}`] : [])];
  };
  const head = cut(lines(l === "te").join("\n"), 900);
  const rows: [string, string, string][] = [
    [`td:pj:live:${tid}`, "🔴 ప్రత్యక్ష దర్శనం", "🔴 Go live"], [`td:pj:sch:${tid}`, "🪔 ఈరోజు సేవలు", "🪔 Today's sevas"],
    [`td:pj:an:${tid}`, "📢 భక్తులకు ప్రకటన", "📢 Announce"], [`td:pj:in:${tid}`, "📍 గుడి వివరాలు మార్చు", "📍 Edit temple details"],
    ["td:pj:web", "🖥️ స్క్రీన్‌లో తెరవండి", "🖥️ Open on the screen"],
    ...(mine.length > 1 ? [["td:pj:menu", "🔁 మరో గుడి ఎంచుకో", "🔁 Switch temple"] as [string, string, string]] : []),
    ["td:pj:add", "➕ నా గుడి చేర్చండి", "➕ Add my temple"], ["MY_STORE", "📁 భరోసే స్టోర్", "📁 Bharose Store"], ["td:menu", "🛕 భక్తుల మెనూ", "🛕 Devotee menu"],
  ];
  return [...(intro ? [{ text: intro }] : []), { text: `${head}\n${FOOT(l)}`, list: { button: T(l, "ఆప్షన్లు", "Options"), rows: rows.map(([id, te, en]) => ({ id, title: T(l, te, en).slice(0, 24) })) } }];
}

async function scheduleOut(l: Lang, ops: TempleOps, n: string, tid: string): Promise<Out[]> {
  const h = (await run(ops, n, "home", tid)) as Home;
  return [{ text: `${scheduleText(l, h)}\n${T(l, "ఒక సేవను తీసేయడానికి దాన్ని ఎంచుకోండి.", "Pick a seva to remove it.")}`, list: { button: T(l, "ఎంచుకోండి", "Choose"),
    rows: [...h.sevas.slice(0, 7).map((s) => ({ id: `td:pj:sd:${tid}:${s.id}`, title: `🗑️ ${timeText(s.at)}`.slice(0, 24), description: s.name.slice(0, 72) })),
      { id: `td:pj:sa:${tid}`, title: T(l, "➕ సేవ చేర్చండి", "➕ Add a seva") }, { id: `td:pj:m:${tid}`, title: T(l, "🙏 పూజారి మెనూ", "🙏 Pujari menu") }] } }];
}

/** The Pujari entry word, a td:pj:* tap, or a typed answer while a pj_* step waits. */
export async function handlePujari(m: Inbound, u: TUser, text: string, tap: string | null, save: Save, ops: TempleOps): Promise<Out[] | undefined> {
  const l = u.language, n = m.from;
  if (!ops.pujari) return [{ text: T(l, "పూజారి పేజీ ఇంకా అందుబాటులో లేదు.", "The Pujari page is not available yet.") }];
  const back = (tid: string) => `td:pj:m:${tid}`;
  const tid0 = String(u.state_data.pj ?? "");
  try {
    if (!tap && u.state?.startsWith("pj_")) {
      const tid = tid0;
      if (u.state === "pj_sev") {
        const p = parseSeva(text);
        if ("problem" in p) return [{ text: p.problem === "ampm" ? T(l, "AM లేదా PM కూడా రాయండి. ఉదా: 5:30 AM సుప్రభాతం", "Please add AM or PM. Example: 5:30 AM Suprabhatam")
          : T(l, "ఇలా పంపండి: 5:30 AM సుప్రభాతం (సమయం, తర్వాత సేవ పేరు).", "Send it like: 5:30 AM Suprabhatam (time, then the seva's name).") }];
        await run(ops, n, "seva_add", tid, p);
        await save({ state: "menu", state_data: {} });
        return await scheduleOut(l, ops, n, tid);
      }
      if (u.state === "pj_ann") {
        const body = w(text);
        if (body.length < 5 || body.length > 300 || LINKY.test(body)) return [{ text: T(l, "సందేశం 5–300 అక్షరాలు ఉండాలి (లింక్‌లు, ఫోన్ నంబర్లు వద్దు).", "The message should be 5–300 letters (no links or phone numbers).") }];
        await save({ state: "pj_ann_ok", state_data: { pj: tid, body } });
        return [{ text: T(l, `📢 ఈ సందేశం మీ గుడి భక్తులకు వెళ్తుంది:\n\n${body}`, `📢 This goes to your temple's devotees:\n\n${body}`),
          buttons: [{ id: `td:pj:as:${tid}`, title: T(l, "✅ పంపండి", "✅ Send") }, { id: back(tid), title: T(l, "❌ వద్దు", "❌ Cancel") }] }];
      }
      if (u.state === "pj_info") {
        const field = String(u.state_data.field ?? "");
        if (!(FIELDS as readonly string[]).includes(field)) { await save({ state: "menu", state_data: {} }); return await menu(l, ops, n, tid); }
        const v = w(text);
        if (v.length < 2 || v.length > (field === "about" ? 300 : 200) || LINKY.test(v)) return [{ text: T(l, "2–200 అక్షరాలు (లింక్‌లు, ఫోన్ నంబర్లు వద్దు).", "2–200 letters (no links or phone numbers).") }];
        const h = (await run(ops, n, "home", tid)) as Home;
        await run(ops, n, "info", tid, { deity: h.temple.deity, about: h.temple.about, timings: h.temple.timings, festivals: h.temple.festivals, [field]: v });
        await save({ state: "menu", state_data: {} });
        return await menu(l, ops, n, tid, T(l, "✅ గుడి వివరాలు మార్చాం.", "✅ Temple details updated."));
      }
      // pj_ann_ok: a typed word while the preview waits → show it again
      await save({ state: "menu", state_data: {} });
      return await menu(l, ops, n, tid);
    }

    // entry
    if (!tap || tap === "td:pj:menu") {
      const pending = (await run(ops, n, "pending")) as Pending;
      const mine = (await run(ops, n, "mine")) as Mine;
      await save({ state: "menu", state_data: {} });
      const asks: Out[] = pending.slice(0, 2).map((p) => ({ text: T(l, `🛕 ${p.temple_name}: ${p.name} పూజారిగా ఉండాలని కోరుతున్నారు.`, `🛕 ${p.temple_name}: ${p.name} asks to be a Pujari.`),
        buttons: [{ id: `td:pj:yes:${p.temple}:${p.pujari}`, title: T(l, "✅ ఆమోదం", "✅ Approve") }, { id: `td:pj:no:${p.temple}:${p.pujari}`, title: T(l, "❌ వద్దు", "❌ No") }] }));
      if (!mine.length) return [...asks, await requestList(l, ops)];
      if (mine.length === 1) return [...asks, ...await menu(l, ops, n, mine[0]!.id)];
      return [...asks, chooseTemple(l, mine)];
    }
    // v56: no temple in the list yet → the person adds their own (they become its Pujari as the person who added it).
    if (tap === "td:pj:add") {
      await save({ state: "temple_name", state_data: {} });
      return [{ text: T(l, "📍 మీ గుడి పేరు పంపండి.", "📍 Send your temple's name.") }];
    }
    if (tap === "td:pj:more") { await save({ state: "menu", state_data: {} }); return [await requestList(l, ops)]; }
    let g: RegExpExecArray | null;
    if ((g = /^td:pj:req:([0-9a-f-]{36})$/.exec(tap))) {
      const r = (await run(ops, n, "request", g[1]!)) as { result: string };
      await save({ state: "menu", state_data: {} });
      if (r.result === "pending") return [{ text: T(l, "🙏 అభ్యర్థన పంపాం. గుడిని చేర్చినవారు ఆమోదించగానే మీకు సందేశం వస్తుంది.", "🙏 Request sent. You will get a message as soon as the person who added the temple approves.") }];
      return await menu(l, ops, n, g[1]!);
    }
    if ((g = /^td:pj:(yes|no):([0-9a-f-]{36}):(\d{6,15})$/.exec(tap))) {
      await run(ops, n, "decide", g[2]!, { pujari: g[3], ok: g[1] === "yes" });
      return [{ text: g[1] === "yes" ? T(l, "✅ పూజారిగా ఆమోదించాం.", "✅ Approved as Pujari.") : T(l, "సరే, ఆమోదించలేదు.", "Okay, not approved."), buttons: [{ id: "td:pj:menu", title: T(l, "🙏 పూజారి మెనూ", "🙏 Pujari menu") }] }];
    }
    if (tap === "td:pj:web") {
      const raw = ops.webLink ? await ops.webLink(n) : null;
      const link = raw ? `${raw}&p=1` : null; // opens straight on the Pujari page
      return [{ text: link ? T(l, `🖥️ పూజారి పేజీ స్క్రీన్‌లో:\n${link}\nఈ లింక్ ఒక్కసారే, 15 నిమిషాలు పనిచేస్తుంది. ఎవరికీ ఫార్వర్డ్ చేయకండి.`, `🖥️ Pujari page on the screen:\n${link}\nThis link works once, for 15 minutes. Please don't forward it.`)
        : T(l, "స్క్రీన్ ఇప్పుడు అందుబాటులో లేదు.", "The screen is not available right now."), buttons: [{ id: "td:pj:menu", title: T(l, "🙏 పూజారి మెనూ", "🙏 Pujari menu") }] }];
    }
    g = /^td:pj:(m|live|sch|sa|an|as|in):([0-9a-f-]{36})$/.exec(tap);
    if (g) {
      const k = g[1]!, tid = g[2]!;
      await run(ops, n, "home", tid); // refuses anyone who is not this temple's Pujari
      if (k === "m") { await save({ state: "menu", state_data: {} }); return await menu(l, ops, n, tid); }
      if (k === "live") {
        await save({ state: "live_title", state_data: { type: "darshan", temple_id: tid } });
        return [{ text: T(l, "🔴 ప్రత్యక్ష దర్శనం. ముందుగా పేరు పంపండి.\nఉదా: ఉదయం హారతి", "🔴 Live darshan. First send a title.\nExample: Morning aarti") }];
      }
      if (k === "sch") { await save({ state: "menu", state_data: {} }); return await scheduleOut(l, ops, n, tid); }
      if (k === "sa") {
        await save({ state: "pj_sev", state_data: { pj: tid } });
        return [{ text: T(l, "🪔 సేవ సమయం, తర్వాత పేరు పంపండి.\nఉదా: 5:30 AM సుప్రభాతం\nఉదా: 6:30 PM సాయంత్ర హారతి", "🪔 Send the seva's time, then its name.\nExample: 5:30 AM Suprabhatam\nExample: 6:30 PM Evening aarti") }];
      }
      if (k === "an") {
        await save({ state: "pj_ann", state_data: { pj: tid } });
        return [{ text: T(l, "📢 భక్తులకు ప్రకటన రాయండి (300 అక్షరాల లోపు).\nఉదా: శివరాత్రి రోజు రాత్రి 8 గంటలకు ప్రత్యేక పూజ.\nఇది ఈ గుడి భక్తులకు వెళ్తుంది; 24 గంటల్లో మాకు సందేశం పంపినవారికే చేరుతుంది.",
          "📢 Write the announcement for devotees (up to 300 letters).\nExample: Special pooja at 8 PM on Shivaratri.\nIt goes to this temple's devotees; WhatsApp delivers it only to people who messaged us in the last 24 hours.") }];
      }
      if (k === "as") {
        if (u.state !== "pj_ann_ok" || tid0 !== tid || typeof u.state_data.body !== "string") return await menu(l, ops, n, tid);
        const r = (await run(ops, n, "announce", tid, { body: u.state_data.body })) as { sent: number };
        await save({ state: "menu", state_data: {} });
        return await menu(l, ops, n, tid, T(l, `✅ ప్రకటన ${r.sent} మంది భక్తులకు పంపాం.`, `✅ Announcement queued for ${r.sent} devotee${r.sent === 1 ? "" : "s"}.`));
      }
      if (k === "in") {
        const h = (await run(ops, n, "home", tid)) as Home;
        const val = (f: string) => (h.temple[f as "deity"] ?? "—");
        return [{ text: T(l, `📍 ${h.temple.name}\n${FIELDS.map((f) => `${FIELD_NAME[f]![0]}: ${val(f)}`).join("\n")}\nఏది మార్చాలి?`, `📍 ${h.temple.name}\n${FIELDS.map((f) => `${FIELD_NAME[f]![1]}: ${val(f)}`).join("\n")}\nWhat should change?`),
          list: { button: T(l, "ఎంచుకోండి", "Choose"), rows: [...FIELDS.map((f) => ({ id: `td:pj:if:${tid}:${f}`, title: T(l, FIELD_NAME[f]![0], FIELD_NAME[f]![1]).slice(0, 24) })), { id: `td:pj:m:${tid}`, title: T(l, "🙏 పూజారి మెనూ", "🙏 Pujari menu") }] } }];
      }
    }
    if ((g = /^td:pj:if:([0-9a-f-]{36}):(deity|timings|festivals|about)$/.exec(tap))) {
      await run(ops, n, "home", g[1]!);
      await save({ state: "pj_info", state_data: { pj: g[1], field: g[2] } });
      return [{ text: T(l, `${FIELD_NAME[g[2]!]![0]} కొత్తది పంపండి (లింక్‌లు, ఫోన్ నంబర్లు వద్దు).`, `Send the new ${FIELD_NAME[g[2]!]![1].toLowerCase()} (no links or phone numbers).`) }];
    }
    if ((g = /^td:pj:sd:([0-9a-f-]{36}):([0-9a-f-]{36})$/.exec(tap))) {
      await run(ops, n, "seva_del", g[1]!, { id: g[2] });
      return await scheduleOut(l, ops, n, g[1]!);
    }
    await save({ state: "menu", state_data: {} });
    return await handlePujari(m, { ...u, state: "menu" }, "", null, save, ops);
  } catch (e) {
    await save({ state: "menu", state_data: {} }).catch(() => {});
    return errOut(e, l, tid0 ? back(tid0) : "td:pj:menu");
  }
}
