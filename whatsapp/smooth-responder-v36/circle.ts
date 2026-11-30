// v37 — Stand Circle (owner, 30 Nov 2026: drivers "keep standing in auto stands for hours" — not a game the bot plays,
// something the GROUP does, "one looking one from the other … small clicks, small voice notes"; "this is all going to be
// within … Bharose AI Store"). Only registered auto drivers. Each driver belongs to one auto stand:
//   STAND / CIRCLE / the 👥 button on the driver menu → three buttons:
//     📍 I'm here   – the stand sees you for 3 hours (LEAVE ends it)
//     👀 Who's here – first names of drivers at your stand now
//     🎙️ Stand wall – today's voice notes and shout-outs (last 5, 24 hours); then your next voice note goes on the wall
//   SHOUT <name> <words> – thank a driver of your stand; it reaches them and stays on the wall today.
//   MY STAND <name> – change stand (or name a new one).
// People pull ("STAND", "WHO"): the bot never broadcasts. Nothing about passengers, rides or medicines.
// Pure logic: every database call goes through CircleOps.
import type { Inbound, Lang, Out } from "./bot.ts";

export type CircleMe = { driver: boolean; name?: string; stand?: { id: string; name: string } | null; picking?: boolean;
  recording?: boolean; choices?: string[] };
export type WhoRes = { ok: boolean; reason?: string; stand?: string; here?: { name: string; me: boolean; mins: number }[]; notes?: number };
export type WallNote = { kind: "voice" | "shout"; name: string; to: string | null; body: string | null; media_id: string | null; me: boolean; at: string };
export type ShoutRes = { ok: boolean; reason?: string; to_phone?: string; to_name?: string; from_name?: string; stand?: string; body?: string };
export type CircleOps = {
  me(n: string): Promise<CircleMe>;
  /** true while this driver has a ride (then "here" is words for the passenger, not a stand check-in). */
  onRide(n: string): Promise<boolean>;
  ask(n: string): Promise<void>;
  join(n: string, pick: number | null, name: string | null): Promise<{ ok: boolean; reason?: string; stand?: string }>;
  here(n: string, on: boolean): Promise<WhoRes>;
  who(n: string): Promise<WhoRes>;
  record(n: string): Promise<void>;
  wall(n: string): Promise<{ ok: boolean; reason?: string; stand?: string; notes?: WallNote[] }>;
  saved(n: string, id: string): Promise<string | null>;
  shout(n: string, to: string, body: string): Promise<ShoutRes>;
};

const T = (l: Lang, te: string, en: string) => (l === "te" ? te : en);
export const CB = { menu: "CIRCLE_MENU", here: "CIRCLE_HERE", who: "CIRCLE_WHO", wall: "CIRCLE_WALL" } as const;
export const SAVED = /^CIRCLE_SAVED:([0-9a-f-]{36})$/;
export const FAILED = "CIRCLE_FAILED";
const FOOT = (l: Lang) => T(l, "— భరోసే AI స్టోర్ · స్టాండ్ సర్కిల్", "— Bharose AI Store · Stand Circle");

const w = (t: string) => t.normalize("NFC").replace(/[.!?।]+$/u, "").replace(/\s+/g, " ").trim();
const isMenu = (t: string) => /^(stand|circle|stand circle|my circle|స్టాండ్|సర్కిల్|స్టాండ్ సర్కిల్)$/i.test(t);
const isHere = (t: string) => /^(here|i'?m here|at stand|on stand|ఇక్కడ|ఇక్కడ ఉన్నా|ఇక్కడ ఉన్నాను|ఇక్కడున్నా|ఇక్కడున్నాను|స్టాండ్ లో ఉన్నా|స్టాండ్‌లో ఉన్నా)$/i.test(t);
const isLeave = (t: string) => /^(leave|left|leaving|వెళ్తున్నా|వెళ్తున్నాను|వెళ్ళిపోతున్నా)$/i.test(t);
const isWho = (t: string) => /^(who|who'?s here|who is here|ఎవరు|ఎవరున్నారు|ఎవరు ఉన్నారు)$/i.test(t);
const isWall = (t: string) => /^(wall|stand wall|గోడ|వాల్)$/i.test(t);
const SHOUT = /^(?:shout|శభాష్)\s+(\S+)\s*(.*)$/isu;
const MY_STAND = /^(?:my stand|నా స్టాండ్)\s+(.{3,30})$/iu;

/** The three buttons (and the word list) of the circle. */
export function circleMenu(lang: Lang, me: CircleMe): Out {
  const st = me.stand?.name ?? "";
  return {
    text: T(lang,
      `👥 ${st} స్టాండ్ సర్కిల్\n📍 "ఇక్కడ ఉన్నా" – మీరు స్టాండ్ లో ఉన్నారని అందరికీ కనిపిస్తుంది (3 గంటలు)\n👀 "ఎవరున్నారు" – ఇప్పుడు స్టాండ్ లో ఎవరున్నారు\n🎙️ "స్టాండ్ గోడ" – ఈ రోజు వాయిస్ నోట్లు, తర్వాత మీదీ పంపండి\n🙌 శభాష్ పేరు మాటలు – మిత్రుడికి థ్యాంక్స్ (ఉదా: శభాష్ శ్రీను పంక్చర్ కి సాయం చేశాడు)\n${FOOT(lang)}`,
      `👥 ${st} Stand Circle\n📍 I'm here – your stand sees you're here (3 hours)\n👀 Who's here – drivers at the stand now\n🎙️ Stand wall – today's voice notes, then add yours\n🙌 SHOUT name words – thank a friend (e.g. SHOUT Srinu helped with my puncture)\n${FOOT(lang)}`),
    buttons: [
      { id: CB.here, title: T(lang, "📍 ఇక్కడ ఉన్నా", "📍 I'm here") },
      { id: CB.who, title: T(lang, "👀 ఎవరున్నారు", "👀 Who's here") },
      { id: CB.wall, title: T(lang, "🎙️ స్టాండ్ గోడ", "🎙️ Stand wall") },
    ],
  };
}

export function askStand(lang: Lang, choices: string[]): Out[] {
  return [{ text: T(lang,
    `👥 స్టాండ్ సర్కిల్: మీ ఆటో స్టాండ్ ఏది? నంబర్ పంపండి:\n${choices.map((c, i) => `${i + 1} – ${c}`).join("\n")}\nవేరే స్టాండ్ అయితే: నా స్టాండ్ <పేరు>\n${FOOT(lang)}`,
    `👥 Stand Circle: which auto stand are you at? Send the number:\n${choices.map((c, i) => `${i + 1} – ${c}`).join("\n")}\nA different stand: MY STAND <name>\n${FOOT(lang)}`) }];
}

export function whoText(lang: Lang, r: WhoRes): string {
  const here = r.here ?? [];
  const names = here.map((h) => (h.me ? T(lang, "మీరు", "you") : h.name));
  const head = here.length
    ? T(lang, `🛺 ${r.stand} స్టాండ్ లో ఇప్పుడు (${here.length}): ${names.join(", ")}`, `🛺 At ${r.stand} stand now (${here.length}): ${names.join(", ")}`)
    : T(lang, `🛺 ${r.stand} స్టాండ్ లో ఇప్పుడు ఎవరూ "ఇక్కడ ఉన్నా" అనలేదు. మొదటి వారు మీరే అవ్వండి!`, `🛺 Nobody has said "I'm here" at ${r.stand} stand yet. Be the first!`);
  const notes = r.notes ? T(lang, `\n🎙️ ఈ రోజు గోడపై ${r.notes} – "స్టాండ్ గోడ" నొక్కి వినండి.`, `\n🎙️ ${r.notes} on today's wall – tap Stand wall to hear.`) : "";
  return head + notes;
}

/** The wall: one line per note, each voice note sent as audio right after its line; then the "add yours" prompt. */
export function wallOuts(lang: Lang, stand: string, notes: WallNote[]): Out[] {
  const out: Out[] = [];
  if (!notes.length) out.push({ text: T(lang, `🎙️ ${stand} స్టాండ్ గోడ ఈ రోజు ఖాళీగా ఉంది.`, `🎙️ ${stand} stand wall is empty today.`) });
  else out.push({ text: T(lang, `🎙️ ${stand} స్టాండ్ గోడ – ఈ రోజు (చివరి ${notes.length}):`, `🎙️ ${stand} stand wall – today (last ${notes.length}):`) });
  for (const x of notes) {
    const who = x.me ? T(lang, "మీరు", "You") : x.name;
    if (x.kind === "voice" && x.media_id) {
      out.push({ text: `🎙️ ${who} · ${x.at}` });
      out.push({ audio: { id: x.media_id } });
    } else if (x.kind === "shout") {
      out.push({ text: `🙌 ${who} → ${x.to ?? ""} · ${x.at}\n"${x.body ?? ""}"` });
    }
  }
  out.push({ text: T(lang,
    "➕ మీదీ చెప్పండి: 🎤 మైక్ నొక్కి పట్టి వాయిస్ నోట్ పంపండి (5 నిమిషాల్లో). మీ స్టాండ్ వారికి మాత్రమే, 24 గంటలు.",
    "➕ Add yours: hold the 🎤 mic and send a voice note (within 5 minutes). Only your stand hears it, for 24 hours.") });
  return out;
}

/** A driver's message for the circle, or undefined when it is not one (the rest of the bot handles it). */
export async function handleCircle(m: Inbound, lang: Lang, ops: CircleOps): Promise<Out[] | undefined> {
  if (m.kind !== "text" && m.kind !== "interactive" && m.kind !== "button") return undefined;
  const t = w(m.text || "");
  if (!t || t.length > 300) return undefined;
  const n = m.from;
  const saved = SAVED.exec(t);
  const btn = t === CB.menu || t === CB.here || t === CB.who || t === CB.wall;
  const shout = SHOUT.exec(t);
  const myStand = MY_STAND.exec(t);
  const digit = /^[1-4]$/.test(t);
  const word = isMenu(t) || isHere(t) || isLeave(t) || isWho(t) || isWall(t);
  // Cheap exit: anything that cannot be a circle action never asks the database.
  if (!saved && t !== FAILED && !btn && !shout && !myStand && !digit && !word) return undefined;

  if (saved) {
    const st = await ops.saved(n, saved[1]!);
    return st ? [{ text: T(lang, `✅ మీ వాయిస్ నోట్ ${st} స్టాండ్ గోడపై ఉంది – 24 గంటలు. `,
      `✅ Your voice note is on the ${st} stand wall for 24 hours.`) }] : undefined;
  }
  if (t === FAILED) return [{ text: T(lang, "🎙️ వాయిస్ నోట్ ఉంచలేకపోయాం (1 నిమిషం లోపు ఉండాలి). మళ్ళీ \"స్టాండ్ గోడ\" నొక్కి పంపండి.", "🎙️ We couldn't keep that voice note (keep it under 1 minute). Tap Stand wall and send it again.") }];

  const me = await ops.me(n);
  if (!me.driver) return undefined;
  // During a ride "here", "who", "leave" and plain numbers are words for the passenger: only the buttons, STAND / CIRCLE,
  // SHOUT and MY STAND stay with the circle.
  if ((isHere(t) || isLeave(t) || isWho(t) || digit) && !btn && await ops.onRide(n)) return undefined;

  if (myStand) {
    const r = await ops.join(n, null, myStand[1]!.trim());
    if (!r.ok) return [{ text: T(lang, "స్టాండ్ పేరు 3–30 అక్షరాలు ఉండాలి. ఉదా: నా స్టాండ్ కోతిరాంపూర్", "A stand name needs 3–30 letters. e.g. MY STAND Kothirampur") }];
    return [{ text: T(lang, `✅ మీరు ఇప్పుడు ${r.stand} స్టాండ్ సర్కిల్ లో ఉన్నారు.`, `✅ You're now in the ${r.stand} Stand Circle.`) }, circleMenu(lang, { ...me, stand: { id: "", name: r.stand ?? "" } })];
  }
  if (!me.stand) {
    if (digit && me.picking) {
      const r = await ops.join(n, Number(t), null);
      if (r.ok) return [{ text: T(lang, `✅ మీరు ${r.stand} స్టాండ్ సర్కిల్ లో చేరారు.`, `✅ You've joined the ${r.stand} Stand Circle.`) }, circleMenu(lang, { ...me, stand: { id: "", name: r.stand ?? "" } })];
    }
    if (digit && !me.picking) return undefined;
    await ops.ask(n);
    return askStand(lang, me.choices ?? []);
  }
  if (digit) return undefined;

  if (t === CB.menu || isMenu(t)) return [circleMenu(lang, me)];
  if (t === CB.here || isHere(t)) {
    const r = await ops.here(n, true);
    return [{ text: `✅ ${T(lang, "మీరు స్టాండ్ లో ఉన్నారని అందరికీ కనిపిస్తుంది (3 గంటలు). వెళ్ళేటప్పుడు: వెళ్తున్నా", "Your stand sees you're here for 3 hours. When you go: LEAVE")}\n\n${whoText(lang, r)}` }];
  }
  if (isLeave(t)) {
    await ops.here(n, false);
    return [{ text: T(lang, "👋 సరే, స్టాండ్ నుండి మీ పేరు తీసేశాం. సురక్షితంగా వెళ్ళండి!", "👋 OK, you're off the stand list. Ride safe!") }];
  }
  if (t === CB.who || isWho(t)) {
    const r = await ops.who(n);
    return [{ text: whoText(lang, r), buttons: [{ id: CB.here, title: T(lang, "📍 ఇక్కడ ఉన్నా", "📍 I'm here") }, { id: CB.wall, title: T(lang, "🎙️ స్టాండ్ గోడ", "🎙️ Stand wall") }] }];
  }
  if (t === CB.wall || isWall(t)) {
    const r = await ops.wall(n);
    await ops.record(n);
    return wallOuts(lang, r.stand ?? me.stand.name, r.notes ?? []);
  }
  if (shout) {
    const r = await ops.shout(n, shout[1]!, (shout[2] ?? "").slice(0, 200));
    if (!r.ok) {
      const why = r.reason === "many" ? T(lang, "ఆ పేరుతో చాలా మంది ఉన్నారు – పూర్తి పేరు రాయండి.", "More than one driver has that name – write more of it.")
        : r.reason === "too_many" ? T(lang, "ఈ రోజుకి 10 శభాష్ లు అయిపోయాయి. రేపు మళ్ళీ!", "That's 10 shout-outs today. More tomorrow!")
        : T(lang, `మీ స్టాండ్ లో "${shout[1]}" పేరుతో డ్రైవర్ దొరకలేదు. "ఎవరున్నారు" తో పేర్లు చూడండి.`, `No driver called "${shout[1]}" in your stand. Tap Who's here to see names.`);
      return [{ text: `🙌 ${why}` }];
    }
    const line = `"${r.body}"`;
    return [
      { text: T(lang, `🙌 ${r.to_name} కి మీ శభాష్ వెళ్ళింది. ఈ రోజు ${r.stand} స్టాండ్ గోడపై కూడా ఉంటుంది.`, `🙌 Your shout-out went to ${r.to_name}. It's on the ${r.stand} stand wall today too.`) },
      { to: r.to_phone, text: T(lang,
        `🙌 ${r.to_name}, ${r.stand} స్టాండ్ లో ${r.from_name} మీకు శభాష్ చెప్పారు:\n${line}\nమీ కుటుంబానికి ఫార్వర్డ్ చేయండి! 👨‍👩‍👧\n${FOOT(lang)}`,
        `🙌 ${r.to_name}, ${r.from_name} gave you a shout-out at ${r.stand} stand:\n${line}\nForward this to your family! 👨‍👩‍👧\n${FOOT(lang)}`) },
    ];
  }
  return undefined;
}
