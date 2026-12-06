// v46 — 🚀 Job Zone for job seekers (owner, 30 Nov 2026: "for job seekers, there is no page with all the stuff they would
// appreciate. Video plays, stickers to choose from, and other punchy things to post" → approved the Job Zone screens →
// "Yes build it"). Everything inside WhatsApp, free (replies only):
//   JOBS / ఉద్యోగాలు / JOB ZONE / menu 9 → Job Zone home: new jobs today, how ready "my job card" is, a daily tip, and an
//     employer's pending "wants to talk" request; buttons 🔍 Find jobs ("JOB_LIST" → wajobs.ts list; button ids may not hold spaces) · 🪪 My job card ·
//     🎁 Fun zone. Employers: POST JOB / MY JOBS (wajobs.ts) unchanged.
//   🪪 My job card: a picture (their own photo, else our bright background) with an OPEN TO WORK caption built from the
//     HEALTH JOBS / RESUME profile (hjres.ts) and a "Hiring? chat" link (wa.me … HIRE HJ-n). No phone number on it, ever.
//     📸 / 🎥: the next photo or video (5 minutes) becomes the card photo / 30-second video intro.
//   🎁 Fun zone: 6 real WhatsApp stickers (⭐ to keep), status lines to forward, interview-tip cards.
//   HIRE HJ-n (an employer scanning a card): the card + intro video, and 🤝 Ask to talk → the seeker sees it (now if they
//     wrote to the bot in the last 23 hours, else on their next Job Zone visit) and only on their YES do both get each
//     other's chat link.
// Jobs only (rule 00 kept: nothing about pharmacy work here). Pure logic: every database / Meta call goes through JzOps.
import type { Inbound, Lang, Out } from "./bot.ts";
import type { Seeker } from "./wajobs.ts";

export type JzMe = { seeker: Seeker | null; photo: string | null; video: string | null; waiting: "photo" | "video" | null };
export type JzCard = { phone: string; seeker: Seeker; photo: string | null; video: string | null };
export type JzOps = {
  /** no jobs / resume step is waiting for this number (so "9" is the Jobs menu). */
  idle(n: string): Promise<boolean>;
  me(n: string): Promise<JzMe>;
  newJobs(): Promise<number>;
  wait(n: string, kind: "photo" | "video"): Promise<void>;
  /** copy the photo / clip from Meta to our number and keep it on the card; false = too big or wrong type. */
  keep(n: string, kind: "photo" | "video", mediaId: string, phoneNumberId: string | null): Promise<boolean>;
  /** our own picture (sticker, tip card, card background) as a Meta media id for this number, or null. */
  asset(name: string, phoneNumberId: string | null): Promise<string | null>;
  byCode(code: string): Promise<JzCard | null>;
  ask(employer: string, seekerPhone: string): Promise<{ ok: boolean; reason?: string; id?: string; active?: boolean }>;
  pending(seekerPhone: string): Promise<{ id: string } | null>;
  answer(seekerPhone: string, id: string, yes: boolean): Promise<{ ok: boolean; yes?: boolean; employer?: string }>;
};

const T = (l: Lang, te: string, en: string) => (l === "te" ? te : en);
const BOT = "917842449808";
export const JB = { card: "JZ_CARD", fun: "JZ_FUN", stickers: "JZ_STK", lines: "JZ_LINES", tips: "JZ_TIPS", photo: "JZ_PHOTO", video: "JZ_VIDEO", home: "JZ_HOME" } as const;
export const STICKERS = ["open", "interview", "hired", "ping", "grind", "thanks"] as const;
export const TIPS = 5;
/** Status lines to forward (owner-approved words, Telugu and English). */
export const LINES: string[] = [
  "Hard work loading… new job soon 💪🔥",
  "Ready to work, ready to learn. Hiring? Ping me 👋",
  "కష్టపడతా, నేర్చుకుంటా – అవకాశం ఇవ్వండి 🙏",
  "కొత్త ఉద్యోగానికి సిద్ధం! 🚀 మీకు తెలిస్తే చెప్పండి",
  "Interview today 🤞 wish me luck!",
  "Got the job! 🎉 Thank you all 🙏",
  "నా జాబ్ కార్డ్ కోసం Bharose AI లో JOBS పంపండి 👉 78424 49808",
  "Skills + attitude = success 💯 #KarimnagarJobs",
];
const DAILY: [string, string][] = [
  ["👔 ఇంటర్వ్యూకి 15 నిమిషాలు ముందే వెళ్ళండి", "👔 Reach your interview 15 minutes early"],
  ["🗣️ మీ 30 సెకన్ల పరిచయం ప్రాక్టీస్ చేయండి", "🗣️ Practise your 30-second intro today"],
  ["🎥 వీడియో పరిచయం ఉన్నవారిని యజమానులు ముందు చూస్తారు", "🎥 Employers notice cards with a video intro first"],
  ["📲 మీ జాబ్ కార్డ్ ని స్టేటస్ లో పెట్టండి", "📲 Put your job card on your WhatsApp Status"],
  ["⚠️ ఉద్యోగానికి ఎప్పుడూ డబ్బు కట్టకండి", "⚠️ Never pay money for a job"],
];
const day = (now: number) => Math.floor((now + 5.5 * 3_600_000) / 86_400_000);

const w = (t: string) => t.normalize("NFC").replace(/[.!?।]+$/u, "").replace(/\s+/g, " ").trim();
const HOME = /^(jobs?|job zone|jobzone|ఉద్యోగాలు|ఉద్యోగం|ఉద్యోగాలు కావాలి|జాబ్స్|జాబ్ జోన్|naukri|नौकरी)$/iu;
const CARD = /^(my (job )?card|job card|నా (జాబ్ )?కార్డ్|జాబ్ కార్డ్)$/iu;
const FUN = /^(fun zone|ఫన్ జోన్)$/iu;
const STK = /^(stickers?|స్టిక్కర్లు|స్టిక్కర్స్)$/iu;
const LNS = /^(status lines?|స్టేటస్ లైన్లు)$/iu;
const TPS = /^(tips?|interview tips?|టిప్స్|ఇంటర్వ్యూ టిప్స్)$/iu;
const VID = /^(video intro|వీడియో పరిచయం)$/iu;
const HIRE = /^(?:hire|హైర్)\s*(hj-?\d{1,7})$/iu;
const ASK = /^JZ_ASK:(HJ-\d{1,7})$/;
const LINE = /^JZ_L:(\d{1,2})$/;
const TIP = /^JZ_TIP:(\d{1,2})$/;
const ANSWER = /^JZ_(YES|NO):([0-9a-f-]{36})$/;
const wa = (phone: string) => `https://wa.me/${phone.replace(/\D/g, "")}`;
const codeOf = (s: string) => s.toUpperCase().replace(/^HJ-?/, "HJ-");

/** How ready the card is: name, role, skills, town, experience, languages, photo, video. */
export function readiness(s: Seeker | null, photo: string | null, video: string | null): number {
  if (!s) return 0;
  const p = s.p;
  const have = [p.name, p.title, p.skills, p.town, p.experience_years != null ? "x" : "", p.languages, photo ?? "", video ?? ""]
    .filter((x) => String(x ?? "").trim()).length;
  return Math.round((have / 8) * 100);
}

/** The words on the job card (also the caption an employer sees). Never a phone number. */
export function cardCaption(l: Lang, s: Seeker, withLink: boolean): string {
  const p = s.p;
  const yrs = p.experience_years != null ? T(l, ` · ${p.experience_years} ఏళ్ళ అనుభవం`, ` · ${p.experience_years} yrs experience`) : "";
  const lines = [
    "💪 *OPEN TO WORK*",
    `*${p.name || "—"}*${p.title ? ` — ${p.title}` : ""}`,
    p.skills ? `🛠 ${p.skills}` : "",
    p.town || yrs ? `📍 ${p.town || ""}${yrs}` : "",
    p.languages ? `🗣 ${p.languages}` : "",
    p.qualification ? `🎓 ${p.qualification}` : "",
  ].filter(Boolean);
  if (withLink) lines.push("", T(l, `🏢 ఉద్యోగం ఇవ్వాలా? ఇక్కడ చాట్ చేయండి: ${wa(BOT)}?text=HIRE%20${s.code}`, `🏢 Hiring? Chat here: ${wa(BOT)}?text=HIRE%20${s.code}`));
  lines.push("— Bharose AI · Job Zone 🚀");
  return lines.join("\n");
}

async function homeOut(n: string, l: Lang, ops: JzOps, now: number, pnid: string | null): Promise<Out[]> {
  const [me, fresh, pend] = await Promise.all([ops.me(n), ops.newJobs().catch(() => 0), ops.pending(n).catch(() => null)]);
  const name = me.seeker?.p.name?.split(/\s+/)[0];
  const pct = readiness(me.seeker, me.photo, me.video);
  const tip = DAILY[day(now) % DAILY.length]!;
  // v48: the Job Zone poster is the screen itself – the picture on top of the home message and its buttons.
  const poster = await ops.asset("jz_poster", pnid).catch(() => null);
  const out: Out[] = [{
    ...(poster ? { header: { image: poster } } : {}),
    text: T(l,
      `🚀 ${name ? `హాయ్ ${name}! ` : ""}*జాబ్ జోన్*\n💼 ఈ రోజు ${fresh} కొత్త ఉద్యోగాలు\n🪪 మీ జాబ్ కార్డ్: ${me.seeker ? `${pct}% సిద్ధం${pct < 100 ? " – ఇంకా నింపండి!" : " ✅"}` : "ఇంకా లేదు – ఇప్పుడే తయారు చేయండి!"}\n🎯 ఈ రోజు: ${tip[0]}\n📲 ఈ పోస్టర్ ని స్నేహితులకు ఫార్వర్డ్ చేయండి!\n🎤 ప్రాక్టీస్: MOCK పంపండి\n\n🏢 ఉద్యోగం ఇవ్వాలా? POST JOB · మీ ప్రకటనలు: MY JOBS\n⚠️ ఉద్యోగానికి ఎప్పుడూ డబ్బు కట్టకండి`,
      `🚀 ${name ? `Hey ${name}! ` : ""}*Job Zone*\n💼 ${fresh} new jobs today\n🪪 Your job card: ${me.seeker ? `${pct}% ready${pct < 100 ? " – finish it!" : " ✅"}` : "not made yet – make it now!"}\n🎯 Today: ${tip[1]}\n📲 Forward this poster to friends!\n🎤 Practise: send MOCK\n\n🏢 Hiring? POST JOB · your posts: MY JOBS\n⚠️ Never pay money for a job`),
    buttons: [
      { id: "JOB_LIST", title: T(l, "🔍 ఉద్యోగాలు చూడండి", "🔍 Find jobs") },
      { id: JB.card, title: T(l, "🪪 నా జాబ్ కార్డ్", "🪪 My job card") },
      { id: JB.fun, title: T(l, "🎁 ఫన్ జోన్", "🎁 Fun zone") },
    ],
  }];
  if (pend) out.push(askSeekerOut(l, pend.id));
  return out;
}

function askSeekerOut(l: Lang, id: string, to?: string): Out {
  return { ...(to ? { to } : {}), text: T(l,
    "🤝 ఒక యజమాని మీ జాబ్ కార్డ్ చూసి మీతో మాట్లాడాలనుకుంటున్నారు! \"అవును\" అంటేనే మీ ఇద్దరికీ ఒకరి WhatsApp లింక్ ఒకరికి వస్తుంది. ఉద్యోగానికి ఎప్పుడూ డబ్బు కట్టకండి.",
    "🤝 An employer saw your job card and wants to talk! Only if you say Yes do you both get each other's WhatsApp link. Never pay money for a job."),
    buttons: [{ id: `JZ_YES:${id}`, title: T(l, "✅ అవును", "✅ Yes") }, { id: `JZ_NO:${id}`, title: T(l, "❌ ఇప్పుడు కాదు", "❌ Not now") }] };
}

async function cardOut(n: string, l: Lang, ops: JzOps, pnid: string | null): Promise<Out[]> {
  const me = await ops.me(n);
  if (!me.seeker) return [{
    text: T(l,
      "🪪 జాబ్ కార్డ్ కోసం ముందు మీ వివరాలు కావాలి: పేరు, పని, నైపుణ్యాలు, ఊరు. 1 నిమిషం పడుతుంది – రెజ్యూమ్ PDF / ఫోటో పంపినా సరే.",
      "🪪 Your job card needs your details first: name, work, skills, town. Takes 1 minute – a resume PDF or photo also works."),
    buttons: [{ id: "RESUME", title: T(l, "🙋 కార్డ్ తయారు చేయి", "🙋 Make my card") }],
  }];
  const bg = me.photo ?? await ops.asset("jz_card", pnid).catch(() => null);
  const out: Out[] = [];
  const caption = cardCaption(l, me.seeker, true);
  out.push(bg ? { image: { id: bg, caption } } : { text: caption });
  if (me.video) { out.push({ text: T(l, "🎥 మీ వీడియో పరిచయం:", "🎥 Your video intro:") }); out.push({ video: { id: me.video } }); }
  const pct = readiness(me.seeker, me.photo, me.video);
  out.push({
    text: T(l,
      `📲 పై కార్డ్ ని మీ స్టేటస్ లో పెట్టండి: కార్డ్ పై నొక్కి పట్టండి → ఫార్వర్డ్ → నా స్టేటస్. మీ నంబర్ దానిపై ఉండదు 🔒\nకార్డ్ ${pct}% సిద్ధం.${me.photo ? "" : " 📸 మీ ఫోటో పెడితే ఇంకా బాగుంటుంది!"}${me.video ? "" : " 🎥 30 సెకన్ల వీడియో పరిచయం యజమానులకు బాగా నచ్చుతుంది!"}\nవివరాలు మార్చాలంటే: RESUME`,
      `📲 Put the card above on your Status: press and hold it → Forward → My status. Your number is not on it 🔒\nCard ${pct}% ready.${me.photo ? "" : " 📸 Add your photo to make it shine!"}${me.video ? "" : " 🎥 Employers love a 30-second video intro!"}\nTo change details: RESUME`),
    buttons: [
      { id: JB.photo, title: me.photo ? T(l, "📸 ఫోటో మార్చు", "📸 Change photo") : T(l, "📸 నా ఫోటో", "📸 Add my photo") },
      { id: JB.video, title: me.video ? T(l, "🎥 కొత్త వీడియో", "🎥 New video") : T(l, "🎥 వీడియో పరిచయం", "🎥 Video intro") },
      { id: JB.fun, title: T(l, "🎁 ఫన్ జోన్", "🎁 Fun zone") },
    ],
  });
  return out;
}

function funOut(l: Lang): Out {
  return {
    text: T(l, "🎁 *ఫన్ జోన్* – ఏది కావాలి? 👇", "🎁 *Fun zone* – pick one 👇"),
    list: { button: T(l, "🎁 ఎంచుకోండి", "🎁 Pick"), rows: [
      { id: JB.stickers, title: T(l, "🎟️ స్టిక్కర్లు", "🎟️ Stickers"), description: T(l, "6 WhatsApp స్టిక్కర్లు – ⭐ నొక్కి దాచుకోండి", "6 WhatsApp stickers – tap ⭐ to keep") },
      { id: JB.lines, title: T(l, "✍️ స్టేటస్ లైన్లు", "✍️ Status lines"), description: T(l, "స్టేటస్ కి పంచ్ లైన్లు", "Punchy lines for your Status") },
      { id: JB.tips, title: T(l, "💡 ఇంటర్వ్యూ టిప్స్", "💡 Interview tips"), description: T(l, "రంగుల టిప్ కార్డులు", "Colourful tip cards") },
      { id: JB.card, title: T(l, "🪪 నా జాబ్ కార్డ్", "🪪 My job card"), description: T(l, "స్టేటస్ కి మీ కార్డ్", "Your card for Status") },
      { id: JB.video, title: T(l, "🎥 వీడియో పరిచయం", "🎥 Video intro"), description: T(l, "30 సెకన్లు – యజమానులకు నచ్చుతుంది", "30 seconds – employers love it") },
    ] },
  };
}

async function stickersOut(l: Lang, ops: JzOps, pnid: string | null): Promise<Out[]> {
  const ids = await Promise.all(STICKERS.map((s) => ops.asset(`jz_${s}`, pnid).catch(() => null)));
  const out: Out[] = ids.filter((x): x is string => !!x).map((id) => ({ sticker: { id } }));
  if (!out.length) return [{ text: T(l, "స్టిక్కర్లు ఇప్పుడు రాలేదు. కాసేపాగి మళ్ళీ: STICKERS", "Stickers didn't load just now. Try again soon: STICKERS") }];
  out.push({ text: T(l, "⭐ స్టిక్కర్ పై నొక్కి \"Add to favourites\" – ఏ చాట్ లో అయినా వాడుకోండి! 🎉", "⭐ Tap a sticker → \"Add to favourites\" – use them in any chat! 🎉"),
    buttons: [{ id: JB.lines, title: T(l, "✍️ స్టేటస్ లైన్లు", "✍️ Status lines") }, { id: JB.home, title: T(l, "🚀 జాబ్ జోన్", "🚀 Job Zone") }] });
  return out;
}

function linesOut(l: Lang): Out {
  return {
    text: T(l, `✍️ *స్టేటస్ లైన్లు* – ఒకటి నొక్కండి, మీకు విడిగా పంపుతాం, ఫార్వర్డ్ చేయండి 👇\n\n${LINES.map((x, i) => `${i + 1}. ${x}`).join("\n")}`,
      `✍️ *Status lines* – tap one, we send it on its own, then forward it 👇\n\n${LINES.map((x, i) => `${i + 1}. ${x}`).join("\n")}`),
    list: { button: T(l, "✍️ ఎంచుకోండి", "✍️ Pick a line"), rows: LINES.map((x, i) => ({ id: `JZ_L:${i + 1}`, title: `${i + 1}. ${x}`.slice(0, 24), description: x.slice(0, 72) })) },
  };
}

async function tipOut(l: Lang, k: number, ops: JzOps, pnid: string | null): Promise<Out[]> {
  const i = ((k - 1) % TIPS + TIPS) % TIPS + 1;
  const id = await ops.asset(`jz_tip${i}`, pnid).catch(() => null);
  const next = { id: `JZ_TIP:${(i % TIPS) + 1}`, title: T(l, "➡️ తర్వాతి టిప్", "➡️ Next tip") };
  const home = { id: JB.home, title: T(l, "🚀 జాబ్ జోన్", "🚀 Job Zone") };
  if (!id) return [{ text: T(l, "టిప్ కార్డ్ ఇప్పుడు రాలేదు. మళ్ళీ: TIPS", "The tip card didn't load. Again: TIPS"), buttons: [next, home] }];
  return [{ image: { id, caption: T(l, `💡 ఇంటర్వ్యూ టిప్ ${i}/${TIPS}`, `💡 Interview tip ${i}/${TIPS}`) } }, { text: T(l, "ఫార్వర్డ్ చేసి స్నేహితులకు సహాయం చేయండి 🙌", "Forward it to help a friend 🙌"), buttons: [next, home] }];
}

/** A Job Zone message, or undefined when it is not one (wajobs.ts, hjres.ts and the rest of the bot handle it). */
export async function handleJobZone(m: Inbound, lang: Lang, ops: JzOps, now = Date.now()): Promise<Out[] | undefined> {
  const n = m.from;
  const pnid = m.phoneNumberId;
  // A photo or clip while 📸 / 🎥 is waiting (5 minutes) goes on the card; otherwise the rest of the bot has it.
  if ((m.kind === "image" || m.kind === "video") && m.media) {
    const me = await ops.me(n);
    const kind = m.kind === "image" ? "photo" : "video";
    if (me.waiting !== kind) return undefined;
    const ok = await ops.keep(n, kind, m.media.id, pnid).catch(() => false);
    if (!ok) return [{ text: kind === "photo"
      ? T(lang, "📸 ఆ ఫోటో ఉంచలేకపోయాం (5 MB లోపు JPG/PNG). మళ్ళీ 📸 నొక్కి పంపండి.", "📸 Couldn't keep that photo (JPG/PNG under 5 MB). Tap 📸 and send it again.")
      : T(lang, "🎥 ఆ వీడియో ఉంచలేకపోయాం (16 MB లోపు MP4 – 30 సెకన్లు చాలు). మళ్ళీ 🎥 నొక్కి పంపండి.", "🎥 Couldn't keep that clip (MP4 under 16 MB – 30 seconds is plenty). Tap 🎥 and send it again.") }];
    return [{ text: kind === "photo" ? T(lang, "🤩 సూపర్ ఫోటో! మీ కార్డ్ పై పెట్టాం.", "🤩 Great photo! It's on your card now.")
      : T(lang, "🎬 బూమ్! మీ వీడియో పరిచయం కార్డ్ తో పాటు యజమానులకు కనిపిస్తుంది.", "🎬 Boom! Employers now see your video intro with your card.") }, ...await cardOut(n, lang, ops, pnid)];
  }
  if (m.kind !== "text" && m.kind !== "interactive" && m.kind !== "button") return undefined;
  const raw = (m.text || "").trim();
  const t = w(raw);
  if (!t || raw.length > 80) return undefined;
  let x: RegExpExecArray | null;

  if (HOME.test(t) || t === JB.home) return homeOut(n, lang, ops, now, pnid);
  if (t === "9" && await ops.idle(n)) return homeOut(n, lang, ops, now, pnid);
  if (t === JB.card || CARD.test(t)) return cardOut(n, lang, ops, pnid);
  if (t === JB.fun || FUN.test(t)) return [funOut(lang)];
  if (t === JB.stickers || STK.test(t)) return stickersOut(lang, ops, pnid);
  if (t === JB.lines || LNS.test(t)) return [linesOut(lang)];
  if ((x = LINE.exec(t))) {
    const line = LINES[Number(x[1]) - 1];
    if (!line) return [linesOut(lang)];
    return [{ text: line }, { text: T(lang, "👆 ఈ లైన్ పై నొక్కి పట్టండి → ఫార్వర్డ్ → నా స్టేటస్ 📲", "👆 Press and hold that line → Forward → My status 📲"),
      buttons: [{ id: JB.stickers, title: T(lang, "🎟️ స్టిక్కర్లు", "🎟️ Stickers") }, { id: JB.card, title: T(lang, "🪪 నా జాబ్ కార్డ్", "🪪 My job card") }] }];
  }
  if (t === JB.tips || TPS.test(t)) return tipOut(lang, day(now) % TIPS + 1, ops, pnid);
  if ((x = TIP.exec(t))) return tipOut(lang, Number(x[1]), ops, pnid);
  if (t === JB.photo || t === JB.video || VID.test(t)) {
    const kind = t === JB.photo ? "photo" : "video";
    const me = await ops.me(n);
    if (!me.seeker) return cardOut(n, lang, ops, pnid);
    await ops.wait(n, kind);
    return [{ text: kind === "photo"
      ? T(lang, "📸 ఇప్పుడు మీ ఫోటో పంపండి (5 నిమిషాల్లో) – నవ్వుతూ, మంచి వెలుతురులో 😊 📎 → కెమెరా / గ్యాలరీ", "📸 Send your photo now (within 5 minutes) – smile, good light 😊 📎 → Camera / Gallery")
      : T(lang, "🎥 ఇప్పుడు 30 సెకన్ల వీడియో పంపండి (5 నిమిషాల్లో): \"నా పేరు…, నేను … పని చేశాను, నేను … లో బాగా చేస్తాను\" 📎 → కెమెరా → వీడియో", "🎥 Send a 30-second video now (within 5 minutes): \"My name is…, I worked as…, I'm good at…\" 📎 → Camera → Video") }];
  }
  if ((x = HIRE.exec(t)) || (x = ASK.exec(t))) {
    const asking = ASK.test(t);
    const code = codeOf(x[1]!);
    const c = await ops.byCode(code);
    if (!c) return [{ text: T(lang, `${code} కార్డ్ దొరకలేదు.`, `No job card ${code}.`) }];
    if (c.phone === n) return cardOut(n, lang, ops, pnid);
    if (asking) {
      const r = await ops.ask(n, c.phone);
      if (!r.ok || !r.id) return [{ text: r.reason === "too_many" ? T(lang, "ఈ రోజుకు 10 అభ్యర్థనలు అయిపోయాయి.", "You've sent 10 requests today.") : T(lang, "ఇప్పుడు కుదరలేదు. మళ్ళీ ప్రయత్నించండి.", "That didn't work. Please try again.") }];
      const out: Out[] = [{ text: T(lang, `🤝 ${c.seeker.p.name || code} గారిని అడిగాం. వారు "అవును" అంటేనే మీ ఇద్దరికీ లింక్ వస్తుంది.`, `🤝 We asked ${c.seeker.p.name || code}. Only if they say yes do you both get each other's chat link.`) }];
      if (r.active) out.push(askSeekerOut(lang, r.id, c.phone));
      return out;
    }
    const bg = c.photo ?? await ops.asset("jz_card", pnid).catch(() => null);
    const cap = cardCaption(lang, c.seeker, false);
    const out: Out[] = [bg ? { image: { id: bg, caption: cap } } : { text: cap }];
    if (c.video) out.push({ video: { id: c.video } });
    out.push({ text: T(lang, "🏢 ఈ వ్యక్తితో మాట్లాడాలా? వారి అనుమతితోనే నంబర్ వస్తుంది. ఉద్యోగానికి డబ్బు అడగకూడదు.", "🏢 Want to talk to this person? Numbers are shared only with their OK. Never ask for money."),
      buttons: [{ id: `JZ_ASK:${code}`, title: T(lang, "🤝 మాట్లాడాలి", "🤝 Ask to talk") }] });
    return out;
  }
  if ((x = ANSWER.exec(t))) {
    const r = await ops.answer(n, x[2]!, x[1] === "YES");
    if (!r.ok) return [{ text: T(lang, "ఆ అభ్యర్థన గడువు ముగిసింది.", "That request has expired.") }];
    if (!r.yes || !r.employer) return [{ text: T(lang, "సరే, చెప్పలేదు. మీ నంబర్ వెళ్ళలేదు.", "OK, declined. Your number was not shared.") }];
    return [
      { text: T(lang, `✅ యజమానితో మాట్లాడండి: ${wa(r.employer)}\n⚠️ ఉద్యోగానికి ఎప్పుడూ డబ్బు కట్టకండి.`, `✅ Chat with the employer: ${wa(r.employer)}\n⚠️ Never pay money for a job.`) },
      { to: r.employer, text: T(lang, `✅ అభ్యర్థి అవును అన్నారు! మాట్లాడండి: ${wa(n)}`, `✅ The job seeker said yes! Chat: ${wa(n)}`) },
    ];
  }
  return undefined;
}
