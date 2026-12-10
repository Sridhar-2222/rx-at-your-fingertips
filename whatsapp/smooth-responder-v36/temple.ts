// v44 — Temple Doorway (owner, 30 Nov 2026: "Complete Temple Doorway as a WhatsApp-first service with registration,
// bilingual menus, Watcher/Uploader role switching, live darshan, video sharing, family poojas, blessings, location
// sharing and event management. The browser video player is an accessory. WhatsApp remains the primary interface.")
// Private repo for the service: Sridhar-2222/temple-doorway (docs, migrations, acceptance evidence).
//
// Entry: TEMPLE / DARSHAN / గుడి / దేవాలయం, a forwarded invite code (TD-XXXXXX or "TEMPLE TD-XXXXXX"), or a tap on a
// row/button whose id starts with "td:". Never Hi, MENU or numbers on their own: those stay with the rest of the bot.
// While a Temple step waits (30 minutes), its own answers come here; Hi / 0 / menu / another bot word leave it.
// Nothing medicine-related. No AI. Phone numbers are never shown to other people.
// Pure logic: every database / Meta call goes through TempleOps.
import { nityaScreen } from "./homemenu.ts";
import type { Inbound, Lang, Out } from "./bot.ts";
import { PUJARI, handlePujari } from "./pujari.ts";
import { GROUPS_WORD, YATRA_CODE, handleGroups } from "./tgroups.ts";
import { DEITIES, FRAMES, MAX_PHOTOS, OCCASIONS, SLOKAS, THEMES, decorOf, slokaOf, slokaText, type Decor } from "./decor.ts";

export type Role = "watcher" | "uploader";
export type Step =
  | "reg_lang" | "reg_name" | "reg_role" | "menu"
  | "live_title" | "live_temple" | "live_link" | "vis"
  | "video_title" | "video_file" | "visit_title" | "visit_file"
  | "pooja_title" | "pooja_when" | "pooja_link"
  | "temple_name" | "temple_town" | "temple_loc"
  | "bless_text" | "join_code" | "ev_link"
  | "dec_theme" | "dec_deity" | "dec_sloka" | "dec_occ" | "dec_photos"
  | "pj_sev" | "pj_ann" | "pj_ann_ok" | "pj_info"
  | "gr_post" | "gr_new" | "gr_loc";
export type TUser = {
  phone_e164: string; display_name: string | null; role: Role; language: Lang; state: Step | null;
  state_data: Record<string, unknown>; registered_at: string | null; last_at: string | null;
};
export type EvType = "darshan" | "video" | "friend_visit" | "family_pooja";
export type EvStatus = "scheduled" | "live" | "ended" | "cancelled";
export type TEvent = {
  id: string; code: string; owner_phone_e164: string; owner_name: string | null; title: string; event_type: EvType;
  status: EvStatus; is_public: boolean; youtube_url: string | null; video_media_id: string | null; temple_id: string | null;
  starts_at: string | null; expires_at: string | null; share_token: string;
};
export type NewEvent = Omit<TEvent, "id" | "code" | "share_token" | "owner_name">;
export type Temple = { id: string; name: string; town: string | null; lat: number | null; lng: number | null; added_by: string };
/** v48: the optional details a WhatsApp screen can add to a new temple (the same columns the Temple screen edits). */
export type TempleInfo = { deity?: string | null; about?: string | null; timings?: string | null; festivals?: string | null };
/** v48: the WhatsApp Flow screens (temple_flows table: name → published flow id). */
export type FlowName = "temple_signup" | "temple_add" | "temple_live" | "temple_pooja" | "temple_bless" | "temple_decor";
export type Act = "watch" | "praying_now" | "blessing" | "report";
export type TempleOps = {
  user(n: string): Promise<TUser | null>;
  saveUser(n: string, patch: Partial<TUser>): Promise<void>;
  removeUser(n: string): Promise<void>;
  /** Makes the code (TD-XXXXXX) and the 128-bit player token. */
  createEvent(e: NewEvent): Promise<TEvent>;
  updateEvent(id: string, patch: Partial<Pick<TEvent, "status" | "is_public" | "youtube_url" | "expires_at">>): Promise<void>;
  event(code: string): Promise<TEvent | null>;
  myEvents(n: string): Promise<TEvent[]>;
  /** Public, live, not expired, not hidden (newest 9). */
  liveEvents(): Promise<TEvent[]>;
  /** Events this number joined with a code (not cancelled, not expired; newest 9). */
  joinedEvents(n: string): Promise<TEvent[]>;
  join(eventId: string, n: string): Promise<void>;
  joined(eventId: string, n: string): Promise<boolean>;
  invitees(eventId: string): Promise<string[]>;
  act(eventId: string, n: string, action: Act, note?: string | null): Promise<void>;
  countActs(eventId: string, action: Act): Promise<number>;
  /** How many times this number did this action (on any event, or one event) since a time. */
  actsSince(n: string, action: Act, sinceIso: string, eventId?: string): Promise<number>;
  blessings(eventId: string): Promise<{ name: string | null; note: string; at: string }[]>;
  addTemple(t: Omit<Temple, "id"> & TempleInfo): Promise<Temple>;
  temples(): Promise<Temple[]>;
  templesBy(n: string): Promise<number>;
  temple(id: string): Promise<Temple | null>;
  /** Re-upload a sender's video (mp4/3gpp, ≤16 MB) to our number; the new media id, or null. */
  keepVideo(mediaId: string, phoneNumberId: string | null): Promise<string | null>;
  /** Browser player link (accessory), or null while no player address is set. */
  playerUrl(token: string): string | null;
  botNumber: string;
  /** v46: a one-time link that opens the Temple screen signed in (15 minutes, single use), or null. */
  webLink?(n: string, path?: "space" | "ananda"): Promise<string | null>;
  /** One-time link that opens an app page signed in as the account linked to this number (wa_go_create), or null. */
  goLink?(n: string, path: string): Promise<string | null>;
  /** v48: the published WhatsApp Flow id for a screen, or null (then the typed chat steps are used, as before). */
  flowId?(name: FlowName): Promise<string | null>;
  /** v51 Decorate & share: the event's saved decoration (raw JSON) and its version, or null. */
  decor?(eventId: string): Promise<{ decor: Record<string, unknown>; version: number } | null>;
  /** Saves the decoration; returns the new version. */
  saveDecor?(eventId: string, d: Decor): Promise<number>;
  photoCount?(eventId: string): Promise<number>;
  /** A WhatsApp photo → the event's private photos (≤5 MB JPG/PNG/WebP, 5 per event). */
  keepPhoto?(eventId: string, mediaId: string, phoneNumberId: string | null): Promise<"ok" | "limit" | "bad">;
  /** The card picture's address (temple-card) for a share token + version, or null. */
  cardUrl?(token: string, version: number): string | null;
  /** The decorated page on the Temple screen, or null. */
  pageUrl?(token: string): string | null;
  /** v54 Pujari: one call per action (temple_pj_do). Throws the database's refusal word (not_pujari, too_often, …). */
  pujari?(n: string, op: string, temple: string | null, args: Record<string, unknown>): Promise<unknown>;
  /** Temple Circles groups in the bot: one call per action (temple_group_wa). Throws the database's refusal word. */
  groups?(n: string, op: string, group: string | null, args: Record<string, unknown>): Promise<unknown>;
};

export const STEP_MINUTES = 30;
export const MAX_TEMPLES_PER_PERSON = 5;
export const MAX_NOTIFY = 100;
export const BLESS_PER_HOUR = 5;
export const WRONG_CODES_PER_HOUR = 10;
export const REPORTS_TO_HIDE = 3;
const T = (l: Lang, te: string, en: string) => (l === "te" ? te : en);
const FOOT = (l: Lang) => T(l, "— భరోసే AI · గుడి వాకిలి 🛕", "— Bharose AI · Temple Doorway 🛕");
const w = (t: string) => t.normalize("NFC").replace(/\s+/g, " ").trim();

export const ENTRY = /^(temple|temples|temple doorway|darshan|దేవాలయం|దేవాలయాలు|గుడి|గుడి వాకిలి|దర్శనం)$/iu;
const LEAVE = /^(hi+|hello|hey|hai|menu|0|namaste|నమస్తే|హాయ్|హలో)$/iu;
const EXIT = /^(exit|exit temple|bye temple|బయటకు)$/iu;
const DELETE = /^(delete temple|temple delete|గుడి తీసేయి)$/iu;
const WEB = /^(temple screen|temple page|temple site|గుడి స్క్రీన్|గుడి పేజీ)$/iu;
/** v74 Sanatana AI — Temple Space: the keyword sends the one-time link to /temple/space (same sign-in as the Temple screen). */
/** v79 Ananda Vedika (issue #560): these words send the one-time link to /ananda. */
const GAMES = /^(games|game|fun|ఆటలు|ఆనంద వేదిక|ananda vedika|ananda|anand vedika)$/iu;
const SPACE = /^(temple circles|temple circle|temple ai|టెంపుల్ ai|temple|గుడి|దేవాలయం|సనాతన|భక్తులు|సనాతన ai|సనాతన్|sanatana|sanatana ai|sanatan|sanathana|sanathana ai|sanathan|bhakthula sthalam|bhaktula sthalam|bhakthulu|bhaktulu|భక్తుల స్థలం|భక్తుల స్థలము)$/iu;
/** Owner shortcut: the word "drive" sends a one-time link that opens the Google Drive page already signed in. */
const DRIVE = /^(drive|google drive|sanatana drive|సనాతన డ్రైవ్|డ్రైవ్)$/iu;
const SKIP = /^(skip|no|వద్దు|స్కిప్)$/iu;
/** Words that belong to the rest of the bot: typed during a Temple step they leave Temple and go there. */
const BOT_WORD = /^(auto|ఆటో|later|jobs?|ఉద్యోగాలు|health jobs|resume|post job|hiring|my jobs|shop|myshop|circles|groups|youth|kids|play|hospital|ambulance|108|my papers|నా పత్రాలు|seva|vault|driver|stand|help|stop|undo|telugu|english|తెలుగు|classes|class|learn|tuition|teach|teacher|kids classes|తరగతులు|క్లాసులు)$/iu;
export const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE_RE = new RegExp(`^(?:(?:temple|గుడి|దర్శనం)\\s+)?TD[-\\s]?([${CODE_CHARS}]{6})$`, "iu");
const REPORT_RE = new RegExp(`^report\\s+TD[-\\s]?([${CODE_CHARS}]{6})$`, "iu");
/** "TD-ABC234" in a message (also typed in lower case, with a space or without the dash). */
export function codeIn(t: string): string | null {
  const m = CODE_RE.exec(w(t).toUpperCase().replace(/^TEMPLE/, "TEMPLE"));
  return m ? `TD-${m[1]!.toUpperCase()}` : null;
}

/** Only real YouTube video / live / shorts links, made into one standard https link. */
export function youtubeOf(t: string): string | null {
  const s = w(t);
  if (!/^https?:\/\/\S+$/i.test(s)) return null;
  let u: URL;
  try { u = new URL(s); } catch { return null; }
  if (u.username || u.password || (u.port && u.port !== "443" && u.port !== "80")) return null;
  const host = u.hostname.toLowerCase();
  const ID = /^[A-Za-z0-9_-]{11}$/;
  let id: string | null = null;
  if (host === "youtu.be") id = u.pathname.slice(1).split("/")[0] ?? null;
  else if (["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com"].includes(host)) {
    if (u.pathname === "/watch") id = u.searchParams.get("v");
    else { const p = /^\/(live|shorts|embed)\/([^/]+)/.exec(u.pathname); id = p ? p[2]! : null; }
  }
  return id && ID.test(id) ? `https://www.youtube.com/watch?v=${id}` : null;
}

/** Plain words only: no links and no phone numbers (blessings, titles, names). */
export function textProblem(t: string): "link" | "phone" | null {
  if (/(https?:\/\/|www\.|\.(com|in|net|org|xyz|me|ly)\b|wa\.me)/i.test(t)) return "link";
  if (/(\d[\s-]?){8,}/.test(t)) return "phone";
  return null;
}

const IST = 5.5 * 3_600_000;
/** When a pooja is: today/tomorrow/day after/"5 Dec"/"5/12" + "7 am"/"6:30 pm"/"18:00", Telugu ఈరోజు/రేపు/ఎల్లుండి +
 *  ఉదయం/మధ్యాహ్నం/సాయంత్రం/రాత్రి. India time. A bare hour under 13 without am/pm is not guessed. */
export function parseWhen(text: string, now: number): { at: number } | { problem: "time" | "ampm" | "past" | "far" } {
  const s = w(text).toLowerCase();
  const istNow = new Date(now + IST);
  let y = istNow.getUTCFullYear(), mo = istNow.getUTCMonth(), d = istNow.getUTCDate();
  const MON = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  let rest = s;
  const dm = /\b(\d{1,2})\s*(?:\/|-|\s)\s*(\d{1,2}|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/.exec(s);
  if (/(tomorrow|రేపు)/.test(s)) d += 1;
  else if (/(day after|ఎల్లుండి)/.test(s)) d += 2;
  else if (dm && (/[a-z]/.test(dm[2]!) || /\//.test(dm[0]))) {
    const mm = /[a-z]/.test(dm[2]!) ? MON.indexOf(dm[2]!.slice(0, 3)) : Number(dm[2]) - 1;
    if (mm < 0 || mm > 11) return { problem: "time" };
    d = Number(dm[1]); if (mm < mo || (mm === mo && d < istNow.getUTCDate())) y += 1;
    mo = mm; rest = s.replace(dm[0], " ");
  }
  const tm = /\b(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?(?![\d/])/.exec(rest);
  if (!tm) return { problem: "time" };
  let h = Number(tm[1]); const min = tm[2] ? Number(tm[2]) : 0;
  const ap = tm[3]?.replace(/\./g, "");
  const te = /(ఉదయం|పొద్దున)/.test(s) ? "am" : /(మధ్యాహ్నం|సాయంత్రం|రాత్రి)/.test(s) ? "pm" : null;
  if (h > 23 || min > 59) return { problem: "time" };
  const cue = ap ?? te;
  if (cue) { if (h > 12 || h === 0) return { problem: "time" }; if (cue === "pm" && h < 12) h += 12; if (cue === "am" && h === 12) h = 0; }
  else if (h < 13) return { problem: "ampm" };
  const at = Date.UTC(y, mo, d, h, min) - IST;
  if (at < now - 60 * 60_000) return { problem: "past" };
  if (at > now + 60 * 86_400_000) return { problem: "far" };
  return { at };
}
export function whenText(iso: string | null, l: Lang): string {
  if (!iso) return "";
  const t = new Date(Date.parse(iso) + IST);
  const h = t.getUTCHours(), m = t.getUTCMinutes();
  const hh = ((h + 11) % 12) + 1, ap = h < 12 ? "AM" : "PM";
  const mon = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][t.getUTCMonth()];
  return `${t.getUTCDate()} ${mon}, ${hh}:${String(m).padStart(2, "0")} ${ap}${l === "te" ? " (IST)" : " IST"}`;
}

const TYPE_NAME: Record<EvType, [string, string]> = {
  darshan: ["🔴 ప్రత్యక్ష దర్శనం", "🔴 Live darshan"], video: ["🎥 గుడి వీడియో", "🎥 Temple video"],
  friend_visit: ["🚶 మిత్రుల దర్శనం", "🚶 Friend's visit"], family_pooja: ["🪔 కుటుంబ పూజ", "🪔 Family pooja"],
};
const STATUS_NAME: Record<EvStatus, [string, string]> = {
  scheduled: ["త్వరలో", "coming up"], live: ["ఇప్పుడు", "now"], ended: ["ముగిసింది", "ended"], cancelled: ["రద్దు", "cancelled"],
};

export function watcherMenu(l: Lang, name: string | null): Out {
  const rows: [string, string, string][] = [
    ["td:w_live", "🔴 ప్రత్యక్ష దర్శనం", "🔴 Live darshan now"], ["td:w_temples", "🛕 దేవాలయాలు", "🛕 Temple list"],
    ["td:w_visits", "🚶 మిత్రుల దర్శనం", "🚶 Friends' visits"], ["td:w_poojas", "🪔 కుటుంబ పూజ", "🪔 Family poojas"],
    ["td:w_pray", "🙏 ఇప్పుడు ప్రార్థన", "🙏 Praying now"], ["td:w_bless", "🌸 ఆశీర్వాదం పంపండి", "🌸 Send a blessing"],
    ["td:w_join", "🔑 కోడ్‌తో చేరండి", "🔑 Join with a code"], ["td:role", "📹 పంచుకునే పాత్ర", "📹 Become uploader"],
    ["td:lang", "🔤 English", "🔤 తెలుగు"], ["td:web", "🖥️ స్క్రీన్‌లో తెరవండి", "🖥️ Temple screen"],
  ];
  return { text: T(l, `🛕 గుడి వాకిలి${name ? ` · ${name}` : ""}\n🙏 చూసే పాత్ర (Watcher)\nసేవను ఎంచుకోండి. ప్రధాన మెనూ: Hi\n${FOOT(l)}`,
    `🛕 Temple Doorway${name ? ` · ${name}` : ""}\n🙏 Watcher\nChoose a service. Main menu: Hi\n${FOOT(l)}`),
    list: { button: T(l, "సేవలు", "Services"), rows: rows.map(([id, te, en]) => ({ id, title: T(l, te, en) })) } };
}
export function uploaderMenu(l: Lang, name: string | null): Out {
  const rows: [string, string, string][] = [
    ["td:u_live", "🔴 ప్రత్యక్ష దర్శనం", "🔴 Start live darshan"], ["td:u_video", "🎥 గుడి వీడియో", "🎥 Share temple video"],
    ["td:u_visit", "🚶 దర్శనం పంచుకోండి", "🚶 Share temple visit"], ["td:u_pooja", "🪔 ఇంటి పూజ", "🪔 Family pooja"],
    ["td:u_temple", "📍 గుడిని చేర్చండి", "📍 Add a temple"], ["td:u_manage", "🗂️ నా కార్యక్రమాలు", "🗂️ Manage my events"],
    ["td:u_share", "📤 లింక్ పంపండి", "📤 Share invite"], ["td:role", "🙏 చూసే పాత్ర", "🙏 Become watcher"],
    ["td:lang", "🔤 English", "🔤 తెలుగు"], ["td:web", "🖥️ స్క్రీన్‌లో తెరవండి", "🖥️ Temple screen"],
  ];
  return { text: T(l, `🛕 గుడి వాకిలి${name ? ` · ${name}` : ""}\n📹 పంచుకునే పాత్ర (Uploader)\nసేవను ఎంచుకోండి. ప్రధాన మెనూ: Hi\n${FOOT(l)}`,
    `🛕 Temple Doorway${name ? ` · ${name}` : ""}\n📹 Uploader\nChoose a service. Main menu: Hi\n${FOOT(l)}`),
    list: { button: T(l, "సేవలు", "Services"), rows: rows.map(([id, te, en]) => ({ id, title: T(l, te, en) })) } };
}
const menuOf = (u: TUser): Out => (u.role === "uploader" ? uploaderMenu : watcherMenu)(u.language, u.display_name);
const NUM_TO_ROW: Record<Role, string[]> = {
  watcher: ["td:w_live", "td:w_temples", "td:w_visits", "td:w_poojas", "td:w_pray", "td:w_bless", "td:w_join", "td:role", "td:lang"],
  uploader: ["td:u_live", "td:u_video", "td:u_visit", "td:u_pooja", "td:u_temple", "td:u_manage", "td:u_share", "td:role", "td:lang"],
};

export function inviteText(e: TEvent, l: Lang, botNumber: string, templeName: string | null): string {
  const link = `https://wa.me/${botNumber}?text=${encodeURIComponent(`TEMPLE ${e.code}`)}`;
  const who = e.owner_name ? T(l, `${e.owner_name} ఆహ్వానిస్తున్నారు`, `${e.owner_name} invites you`) : T(l, "మీకు ఆహ్వానం", "You are invited");
  const when = e.starts_at ? `\n🕰️ ${whenText(e.starts_at, l)}` : "";
  return T(l,
    `🛕 ${who}\n${TYPE_NAME[e.event_type][0]}: ${e.title}${templeName ? `\n📍 ${templeName}` : ""}${when}\nచూడటానికి ఇది నొక్కండి: ${link}\nలేదా +${botNumber} కు ${e.code} పంపండి.`,
    `🛕 ${who}\n${TYPE_NAME[e.event_type][1]}: ${e.title}${templeName ? `\n📍 ${templeName}` : ""}${when}\nTap to join: ${link}\nor send ${e.code} to +${botNumber}.`);
}

function eventLine(e: TEvent, l: Lang): { title: string; description: string } {
  const st = STATUS_NAME[e.status];
  return { title: e.title.slice(0, 24), description: `${TYPE_NAME[e.event_type][l === "te" ? 0 : 1]} · ${T(l, st[0], st[1])}${e.starts_at ? ` · ${whenText(e.starts_at, l)}` : ""}`.slice(0, 72) };
}
function eventList(l: Lang, evs: TEvent[], prefix: string, intro: string, empty: string): Out[] {
  if (!evs.length) return [{ text: `${empty}\n${FOOT(l)}`, buttons: [{ id: "td:menu", title: T(l, "🛕 మెనూ", "🛕 Menu") }] }];
  return [{ text: `${intro}\n${FOOT(l)}`, list: { button: T(l, "ఎంచుకోండి", "Choose"),
    rows: [...evs.slice(0, 9).map((e) => ({ id: `${prefix}${e.code}`, ...eventLine(e, l) })), { id: "td:menu", title: T(l, "🛕 మెనూ", "🛕 Menu") }] } }];
}
const usable = (e: TEvent | null, now: number): e is TEvent =>
  !!e && e.status !== "cancelled" && (!e.expires_at || Date.parse(e.expires_at) > now);

export type TempleCtx = { ops: TempleOps; now: number };

/** The Temple Doorway handler. undefined = not ours (the rest of the bot takes the message). */
const NITYA = /^(nitya bhakti|nitya|నిత్య భక్తి|నిత్యభక్తి)$/iu;
/** v64: a direct Nitya Bhakti button. The typed word opens it at once; the Temple menu is followed by the button. */
export async function handleTemple(m: Inbound, lang: Lang, ops: TempleOps, now = Date.now()): Promise<Out[] | undefined> {
  const text = w(m.text ?? "");
  if (!m.media && NITYA.test(text)) return nityaScreen(lang);
  const out = await handleTempleMain(m, lang, ops, now);
  if (out && ENTRY.test(text) && out.some((o) => o.list?.rows.some((r) => r.id === "td:web"))) return [...out, ...nityaScreen(lang)];
  return out;
}
async function handleTempleMain(m: Inbound, lang: Lang, ops: TempleOps, now = Date.now()): Promise<Out[] | undefined> {
  const text = w(m.text ?? "");
  const tap = text.startsWith("td:") ? text : null;
  const code = tap ? null : codeIn(text);
  const web = !tap && WEB.test(text);
  const space = !tap && SPACE.test(text);
  const games = !tap && GAMES.test(text);
  if (!tap && DRIVE.test(text) && ops.goLink) {
    const l0: Lang = lang;
    const link = await ops.goLink(m.from, "/sanatana-drive");
    if (!link) return [{ text: T(l0, "ఈ నంబర్‌కు యజమాని ఖాతా లింక్ కాలేదు, లేదా లింక్ ఇప్పుడు అందుబాటులో లేదు.", "This number is not linked to the owner account, or the link is not available right now.") }];
    return [{ text: T(l0, "📁 Google Drive — తెరవడానికి కింద నొక్కండి. ఈ బటన్ 10 నిమిషాలు, ఒక్కసారే పనిచేస్తుంది. యజమానికి మాత్రమే.", "📁 Google Drive — tap below to open. This button works once, for 10 minutes. Owner only."), cta: { button: T(l0, "Google Drive", "Google Drive"), url: link } }];
  }
  const entry = !tap && (ENTRY.test(text) || web || space || games);
  const pj = (!tap && PUJARI.test(text)) || !!tap?.startsWith("td:pj:");
  const grp = (!tap && !m.media && (GROUPS_WORD.test(text) || YATRA_CODE.test(text))) || tap === "td:gr" || !!tap?.startsWith("td:gr:");
  const report = !tap ? REPORT_RE.exec(text) : null;
  const del = DELETE.test(text);
  // v48: a filled WhatsApp screen of ours (flow_token "td:…") is ours whenever it arrives, even after a step expired.
  const flow = m.flow && m.flow.token.startsWith("td:") ? m.flow : null;
  let u = await ops.user(m.from);
  const fresh = !!u?.state && !!u.last_at && now - Date.parse(u.last_at) < STEP_MINUTES * 60_000;
  if (!tap && !code && !entry && !pj && !grp && !report && !del && !fresh && !flow) return undefined;
  const l: Lang = u?.registered_at ? u.language : lang;
  const ctx: TempleCtx = { ops, now };

  if (del) {
    if (!u) return [{ text: T(l, "గుడి వాకిలిలో మీ వివరాలు ఏవీ లేవు.", "Temple Doorway has nothing saved for this number.") }];
    await ops.removeUser(m.from);
    return [{ text: T(l, "✅ మీ గుడి వాకిలి వివరాలు, మీ కార్యక్రమాలు తీసేశాం.", "✅ Your Temple Doorway details and your events are deleted.") }];
  }
  // A waiting step lets go of greetings and other bot words (the rest of the bot answers them).
  if (fresh && !tap && !code && !entry && !report && !grp) {
    if (LEAVE.test(text) || text === "MY_STORE" || (u!.state !== "bless_text" && BOT_WORD.test(text))) { await ops.saveUser(m.from, { state: null, state_data: {} }); return undefined; }
  }
  if (tap === "td:exit" || (fresh && EXIT.test(text))) {
    if (u) await ops.saveUser(m.from, { state: null, state_data: {}, last_at: new Date(now).toISOString() });
    return [{ text: T(l, "🙏 గుడి వాకిలి మూసేశాం. మళ్ళీ రావడానికి TEMPLE పంపండి.", "🙏 Temple Doorway closed. Send TEMPLE to come back anytime.") }];
  }
  if (report) return await doReport(m.from, `TD-${report[1]!.toUpperCase()}`, l, ctx);

  // First time: language → name → role (three taps), keeping an invite code to open afterwards.
  if (!u) {
    await ops.saveUser(m.from, { display_name: null, role: "watcher", language: lang, state: "reg_lang", state_data: code ? { code } : {}, last_at: new Date(now).toISOString() });
    return [regLang()];
  }
  // The wrong-code counter rides along with every state change, so opening the menu never resets it.
  const save = async (patch: Partial<TUser>) => {
    const sd = patch.state_data;
    const carry = sd && u!.state_data.wrong_at && sd.wrong_at === undefined ? { ...sd, wrong: u!.state_data.wrong, wrong_at: u!.state_data.wrong_at } : sd;
    const p = carry ? { ...patch, state_data: carry } : patch;
    await ops.saveUser(m.from, { ...p, last_at: new Date(now).toISOString() }); u = { ...u!, ...p };
  };
  if (!u.registered_at) return await registration(m, u, text, tap, code, save, ctx, flow);
  if (flow) return await onFlow(m, u, flow, save, ctx);
  // v54: PUJARI, td:pj:* taps and the typed answers of a waiting pj_* step.
  if (pj || (fresh && u.state?.startsWith("pj_") && !code && !entry)) return await handlePujari(m, u, text, tap, save, ops);
  // Temple Circles groups: the groups word, YATRA <code>, td:gr taps and the answers of a waiting gr_* step.
  if (grp || (fresh && u.state?.startsWith("gr_") && !code && !entry)) return await handleGroups(m, u, text, tap, save, ops, now);

  if (code) { const keep = { wrong: u.state_data.wrong, wrong_at: u.state_data.wrong_at }; await save({ state: "menu", state_data: keep }); return await openInvite(m.from, u, code, ctx); }
  if (web) return await onTap(m, u, "td:web", save, ctx);
  if (space) return await onTap(m, u, "td:space", save, ctx);
  if (games) return await onTap(m, u, "td:ananda", save, ctx);
  if (entry || tap === "td:menu") { await save({ state: "menu", state_data: {} }); return [menuOf(u)]; }
  if (tap) return await onTap(m, u, tap, save, ctx);
  return await onStep(m, u, text, save, ctx);
}

function regLang(): Out {
  return { text: "🛕 గుడి వాకిలికి స్వాగతం · Welcome to Temple Doorway\nభాష ఎంచుకోండి · Choose your language\n— Bharose AI",
    buttons: [{ id: "td:rl:te", title: "తెలుగు" }, { id: "td:rl:en", title: "English" }] };
}
function regName(l: Lang, profile: string | undefined): Out {
  return { text: T(l, "మిమ్మల్ని ఏ పేరుతో పిలవాలి? మీ పేరు పంపండి (మీ ఆశీర్వాదాలతో ఈ పేరే కనిపిస్తుంది).", "What should we call you? Send your name (it is shown with your blessings and invites)."),
    ...(profile && !textProblem(profile) ? { buttons: [{ id: "td:rn:profile", title: `✅ ${profile}`.slice(0, 20) }] } : {}) };
}
function regRole(l: Lang): Out {
  return { text: T(l,
    "మీ పాత్ర ఎంచుకోండి (ఎప్పుడైనా మార్చుకోవచ్చు):\n🙏 చూసేవారు — దర్శనం చూసి, ప్రార్థించి, ఆశీర్వదిస్తారు\n📹 పంచుకునేవారు — ప్రత్యక్ష దర్శనం, వీడియో, పూజను పంచుకుంటారు\nమేము మీ పేరు, భాష, పాత్ర, మీ కార్యక్రమాలు మాత్రమే ఉంచుతాం. తీసేయడానికి: DELETE TEMPLE",
    "Choose your role (you can switch anytime):\n🙏 Watcher — watch darshan, pray and send blessings\n📹 Uploader — share live darshan, videos and family poojas\nWe keep only your name, language, role and your events. To delete: DELETE TEMPLE"),
    buttons: [{ id: "td:rr:watcher", title: T(l, "🙏 చూసేవారు", "🙏 Watcher") }, { id: "td:rr:uploader", title: T(l, "📹 పంచుకునేవారు", "📹 Uploader") }] };
}

async function registration(m: Inbound, u: TUser, text: string, tap: string | null, code: string | null,
  save: (p: Partial<TUser>) => Promise<void>, ctx: TempleCtx, flow: Inbound["flow"] | null = null): Promise<Out[]> {
  const keep = { ...u.state_data, ...(code ? { code } : {}) };
  if (tap?.startsWith("td:rl:")) {
    const language: Lang = tap === "td:rl:te" ? "te" : "en";
    await save({ language, state: "reg_name", state_data: keep });
    return [await signupScreen(ctx.ops, language, m.name) ?? regName(language, m.name)];
  }
  // v48: the sign-up screen (name + role in one go). Typed answers still work through the steps below.
  if (flow?.token === "td:reg") {
    const name = w(flow.data.name ?? "");
    const role: Role = flow.data.role === "uploader" ? "uploader" : "watcher";
    if (name.length < 2 || name.length > 30 || textProblem(name)) {
      await save({ state: "reg_name", state_data: keep });
      return [{ text: T(u.language, "పేరు 2–30 అక్షరాలు ఉండాలి (ఫోన్ నంబర్లు, లింక్‌లు వద్దు).", "Your name should be 2–30 letters (no phone numbers or links).") }, await signupScreen(ctx.ops, u.language, undefined) ?? regName(u.language, undefined)];
    }
    await save({ display_name: name, state: "reg_role", state_data: keep });
    return await registration({ ...m, flow: undefined }, { ...u, display_name: name, state: "reg_role", state_data: keep }, `td:rr:${role}`, `td:rr:${role}`, null, save, ctx);
  }
  if (u.state === "reg_name" || tap === "td:rn:profile") {
    const name = tap === "td:rn:profile" ? (m.name ?? "") : text;
    if (!tap && (name.length < 2 || name.length > 30 || textProblem(name) || /^td:/.test(name) || code)) return [regName(u.language, m.name)];
    if (name.length < 2 || textProblem(name)) return [regName(u.language, undefined)];
    await save({ display_name: name.slice(0, 30), state: "reg_role", state_data: keep });
    return [regRole(u.language)];
  }
  if (tap?.startsWith("td:rr:") && u.state === "reg_role") {
    const role: Role = tap === "td:rr:uploader" ? "uploader" : "watcher";
    const pending = typeof keep.code === "string" ? keep.code : null;
    await save({ role, registered_at: new Date(ctx.now).toISOString(), state: "menu", state_data: {} });
    const done: Out = { text: T(u.language, `✅ నమస్కారం ${u.display_name ?? ""}! మీరు సిద్ధం.`, `✅ Namaskaram ${u.display_name ?? ""}! You are all set.`) };
    if (pending) return [done, ...(await openInvite(m.from, { ...u, role }, pending, ctx))];
    return [done, menuOf({ ...u, role })];
  }
  if (u.state === "reg_role") return [regRole(u.language)];
  if (code) await save({ state_data: keep });
  return [regLang()];
}

async function openInvite(n: string, u: TUser, code: string, ctx: TempleCtx): Promise<Out[]> {
  const l = u.language;
  const since = new Date(ctx.now - 3_600_000).toISOString();
  const tries = Number(u.state_data.wrong ?? 0);
  const triesAt = String(u.state_data.wrong_at ?? "");
  if (tries >= WRONG_CODES_PER_HOUR && triesAt > since) return [{ text: T(l, "చాలా తప్పు కోడ్‌లు. ఒక గంట తర్వాత మళ్ళీ ప్రయత్నించండి.", "Too many wrong codes. Please try again in an hour.") }];
  const e = await ctx.ops.event(code);
  if (!usable(e, ctx.now)) {
    await ctx.ops.saveUser(n, { state: "menu", state_data: { wrong: triesAt > since ? tries + 1 : 1, wrong_at: new Date(ctx.now).toISOString() }, last_at: new Date(ctx.now).toISOString() });
    return [{ text: T(l, `ఈ కోడ్ ${code} తో కార్యక్రమం దొరకలేదు, లేదా ముగిసింది.`, `No open event found for ${code} (it may have ended).`), buttons: [{ id: "td:menu", title: T(l, "🛕 మెనూ", "🛕 Menu") }] }];
  }
  if (e.owner_phone_e164 !== n) await ctx.ops.join(e.id, n);
  return await eventCard(n, u, e, ctx, true);
}

async function eventCard(n: string, u: TUser, e: TEvent, ctx: TempleCtx, joinedNow = false): Promise<Out[]> {
  const l = u.language;
  const tp = e.temple_id ? await ctx.ops.temple(e.temple_id) : null;
  const praying = await ctx.ops.countActs(e.id, "praying_now");
  const st = STATUS_NAME[e.status];
  const rows = [
    { id: `td:watch:${e.code}`, title: T(l, "▶️ చూడండి", "▶️ Watch") },
    { id: `td:p:${e.code}`, title: T(l, "🙏 ఇప్పుడు ప్రార్థన", "🙏 I'm praying now") },
    { id: `td:b:${e.code}`, title: T(l, "🌸 ఆశీర్వాదం పంపండి", "🌸 Send a blessing") },
    ...(tp?.lat != null && tp?.lng != null ? [{ id: `td:loc:${e.code}`, title: T(l, "📍 గుడి లొకేషన్", "📍 Temple location") }] : []),
    ...(e.owner_phone_e164 === n ? [{ id: `td:m:${e.code}`, title: T(l, "🗂️ నిర్వహించండి", "🗂️ Manage") }] : []),
    { id: "td:menu", title: T(l, "🛕 మెనూ", "🛕 Menu") },
  ];
  const head = joinedNow && e.owner_phone_e164 !== n ? T(l, "✅ మీరు చేరారు. ఇది మొదలైనప్పుడు మీకు సందేశం వస్తుంది.\n", "✅ You joined. You will get a message when it goes live.\n") : "";
  return [{ text: T(l,
    `${head}${TYPE_NAME[e.event_type][0]} · ${st[0]}\n${e.title}${tp ? `\n📍 ${tp.name}${tp.town ? `, ${tp.town}` : ""}` : ""}${e.starts_at ? `\n🕰️ ${whenText(e.starts_at, l)}` : ""}${e.owner_name ? `\n👤 ${e.owner_name}` : ""}${praying ? `\n🙏 ${praying} మంది ప్రార్థిస్తున్నారు` : ""}\nకోడ్: ${e.code}\n${FOOT(l)}`,
    `${head}${TYPE_NAME[e.event_type][1]} · ${st[1]}\n${e.title}${tp ? `\n📍 ${tp.name}${tp.town ? `, ${tp.town}` : ""}` : ""}${e.starts_at ? `\n🕰️ ${whenText(e.starts_at, l)}` : ""}${e.owner_name ? `\n👤 ${e.owner_name}` : ""}${praying ? `\n🙏 ${praying} praying` : ""}\nCode: ${e.code}\n${FOOT(l)}`),
    list: { button: T(l, "ఎంచుకోండి", "Choose"), rows } }];
}

/** May this number see this event? Owner, joined with the code, or a public event. */
async function canSee(n: string, e: TEvent, ctx: TempleCtx): Promise<boolean> {
  return e.owner_phone_e164 === n || e.is_public || await ctx.ops.joined(e.id, n);
}

async function onTap(m: Inbound, u: TUser, tap: string, save: (p: Partial<TUser>) => Promise<void>, ctx: TempleCtx): Promise<Out[]> {
  const l = u.language, n = m.from, ops = ctx.ops;
  const menuBtn = [{ id: "td:menu", title: T(l, "🛕 మెనూ", "🛕 Menu") }];
  if (tap === "td:role") {
    const role: Role = u.role === "uploader" ? "watcher" : "uploader";
    await save({ role, state: "menu", state_data: {} });
    return [{ text: T(l, role === "uploader" ? "✅ ఇప్పుడు మీరు పంచుకునేవారు (Uploader)." : "✅ ఇప్పుడు మీరు చూసేవారు (Watcher).", role === "uploader" ? "✅ You are now an Uploader." : "✅ You are now a Watcher.") }, menuOf({ ...u, role })];
  }
  if (tap === "td:lang") {
    const language: Lang = u.language === "te" ? "en" : "te";
    await save({ language, state: "menu", state_data: {} });
    return [menuOf({ ...u, language })];
  }
  if (tap === "td:ananda") {
    await save({ state: "menu", state_data: {} });
    const link = ops.webLink ? await ops.webLink(n, "ananda") : null;
    if (!link) return [{ text: T(l, "ఆనంద వేదిక ఇప్పుడు అందుబాటులో లేదు. కొంచెం తర్వాత ప్రయత్నించండి.", "Ananda Vedika is not available right now. Please try again a little later."), buttons: menuBtn }];
    return [{ text: T(l, "🎲 ఆనంద వేదిక — కలిసి ఆడుదాం! తెరవడానికి కింద నొక్కండి. ఈ బటన్ 15 నిమిషాలు, ఒక్కసారే పనిచేస్తుంది.", "🎲 Ananda Vedika — let's play together! Tap below to open. This button works once, for 15 minutes."), cta: { button: T(l, "ఆనంద వేదిక", "Ananda Vedika"), url: link } }];
  }
  if (tap === "td:space") {
    await save({ state: "menu", state_data: {} });
    const link = ops.webLink ? await ops.webLink(n, "space") : null;
    if (!link) return [{ text: T(l, "సనాతన AI ఇప్పుడు అందుబాటులో లేదు. కొంచెం తర్వాత ప్రయత్నించండి.", "Sanatana AI is not available right now. Please try again a little later."), buttons: menuBtn }];
    return [{ text: T(l, "🛕 Temple AI\nమన గుడి · తీర్థయాత్రలు · సనాతన ధర్మం · సర్కిల్స్\nతెరవడానికి కింద నొక్కండి. ఈ బటన్ 15 నిమిషాలు, ఒక్కసారే పనిచేస్తుంది.", "🛕 Temple AI\nOur temple · Pilgrimage · Sanatana Dharma · Circles\nTap below to open. This button works once, for 15 minutes."), cta: { button: T(l, "Temple AI తెరవండి", "Open Temple AI"), url: link } }];
  }
  if (tap === "td:web") {
    await save({ state: "menu", state_data: {} });
    const link = ops.webLink ? await ops.webLink(n, "space") : null;
    if (!link) return [{ text: T(l, "గుడి వాకిలి స్క్రీన్ ఇప్పుడు అందుబాటులో లేదు. కొంచెం తర్వాత ప్రయత్నించండి.", "The Temple screen is not available right now. Please try again a little later."), buttons: menuBtn }];
    return [{ text: T(l, "🖥️ సనాతన AI స్క్రీన్ తెరవడానికి కింద నొక్కండి. ఈ బటన్ 15 నిమిషాలు, ఒక్కసారే పనిచేస్తుంది.", "🖥️ Tap below to open the Sanatana AI screen. This button works once, for 15 minutes."), cta: { button: T(l, "సనాతన AI స్క్రీన్", "Sanatana AI screen"), url: link } }];
  }
  // Registration buttons tapped again later just open the menu.
  if (/^td:(rl|rn|rr):/.test(tap)) { await save({ state: "menu", state_data: {} }); return [menuOf(u)]; }

  // ---- Watcher side
  if (tap === "td:w_live") {
    await save({ state: "menu", state_data: {} });
    return eventList(l, await ops.liveEvents(), "td:e:", T(l, "🔴 ఇప్పుడు జరుగుతున్న దర్శనాలు:", "🔴 Live darshan now:"),
      T(l, "ఇప్పుడు ప్రత్యక్ష దర్శనం ఏదీ లేదు. మీకు వచ్చిన కోడ్‌తో చేరవచ్చు (🔑).", "No live darshan right now. You can join with a code someone sent you (🔑)."));
  }
  if (tap === "td:w_visits" || tap === "td:w_poojas") {
    await save({ state: "menu", state_data: {} });
    const want: EvType[] = tap === "td:w_poojas" ? ["family_pooja"] : ["friend_visit", "video", "darshan"];
    const evs = (await ops.joinedEvents(n)).filter((e) => want.includes(e.event_type));
    return eventList(l, evs, "td:e:", tap === "td:w_poojas" ? T(l, "🪔 మీరు చేరిన కుటుంబ పూజలు:", "🪔 Family poojas you joined:") : T(l, "🚶 మీతో పంచుకున్న దర్శనాలు:", "🚶 Visits shared with you:"),
      T(l, "ఇంకా ఏదీ లేదు. కుటుంబం/మిత్రులు పంపిన TD- కోడ్ ఇక్కడ పంపండి.", "Nothing yet. Send the TD- code a friend or family member shared with you."));
  }
  if (tap === "td:w_pray" || tap === "td:w_bless") {
    await save({ state: "menu", state_data: {} });
    const seen = new Map<string, TEvent>();
    for (const e of [...await ops.joinedEvents(n), ...await ops.liveEvents()]) if (e.status === "live" || e.status === "scheduled") seen.set(e.code, e);
    return eventList(l, [...seen.values()], tap === "td:w_pray" ? "td:p:" : "td:b:", T(l, "ఏ దర్శనం/పూజ?", "Which darshan or pooja?"),
      T(l, "ఇప్పుడు ఏ కార్యక్రమం లేదు.", "No darshan or pooja is open right now."));
  }
  if (tap === "td:w_join") { await save({ state: "join_code", state_data: { wrong: u.state_data.wrong, wrong_at: u.state_data.wrong_at } }); return [{ text: T(l, "మీకు వచ్చిన కోడ్ పంపండి (ఉదా: TD-7KQ2MX).", "Send the code you received (e.g. TD-7KQ2MX).") }]; }
  if (tap === "td:w_temples") {
    await save({ state: "menu", state_data: {} });
    const ts = await ops.temples();
    if (!ts.length) return [{ text: T(l, "ఇంకా దేవాలయాలు చేర్చలేదు.", "No temples added yet."), buttons: menuBtn }];
    return [{ text: T(l, `🛕 దేవాలయాలు:\n${FOOT(l)}`, `🛕 Temples:\n${FOOT(l)}`), list: { button: T(l, "ఎంచుకోండి", "Choose"),
      rows: [...ts.slice(0, 9).map((t) => ({ id: `td:t:${t.id}`, title: t.name.slice(0, 24), description: `${t.town ?? ""}${t.lat != null ? " · 📍" : ""}`.slice(0, 72) })), ...menuBtn] } }];
  }
  let mt = /^td:t:([0-9a-f-]{36})$/.exec(tap);
  if (mt && u.state === "live_temple") return await afterTemple(u, mt[1]!, save, ctx);
  if (tap === "td:tskip" && u.state === "live_temple") return await afterTemple(u, null, save, ctx);
  if (mt) {
    const tp = await ops.temple(mt[1]!);
    if (!tp) return [{ text: T(l, "ఆ దేవాలయం దొరకలేదు.", "That temple was not found."), buttons: menuBtn }];
    const live = (await ops.liveEvents()).filter((e) => e.temple_id === tp.id);
    const out: Out[] = [];
    if (tp.lat != null && tp.lng != null) out.push({ location: { lat: tp.lat, lng: tp.lng, name: tp.name, ...(tp.town ? { address: tp.town } : {}) } });
    out.push(...eventList(l, live, "td:e:", T(l, `🛕 ${tp.name}${tp.town ? `, ${tp.town}` : ""}\nఇక్కడి ప్రత్యక్ష దర్శనాలు:`, `🛕 ${tp.name}${tp.town ? `, ${tp.town}` : ""}\nLive here now:`),
      T(l, `🛕 ${tp.name}${tp.town ? `, ${tp.town}` : ""}\nఇప్పుడు ప్రత్యక్ష దర్శనం లేదు.`, `🛕 ${tp.name}${tp.town ? `, ${tp.town}` : ""}\nNo live darshan here right now.`)));
    return out;
  }

  // Event actions: td:<act>:TD-XXXXXX
  // v51: Decorate & share chat lists (theme / deity / sloka / occasion), only while their step waits.
  const mdc = /^td:(dt|dd|ds|do):([a-z0-9_]{1,20})$/.exec(tap);
  if (mdc) return await decorChat(m, u, mdc[1]!, mdc[2]!, save, ctx);
  const ma = /^td:(e|watch|p|b|loc|m|golive|end|share|link|bl|cancel|dec|dph|card):(TD-[A-Z0-9]{6})$/.exec(tap);
  if (ma) {
    const [, act, code] = ma;
    const e: TEvent | null = await ops.event(code!);
    const ownerView = !!e && act === "m" && e.owner_phone_e164 === n;
    if (!usable(e, ctx.now) && !ownerView) return [{ text: T(l, "ఈ కార్యక్రమం ముగిసింది లేదా దొరకలేదు.", "This event has ended or was not found."), buttons: menuBtn }];
    const ev = e!;
    const owner = ev.owner_phone_e164 === n;
    if (["m", "golive", "end", "share", "link", "bl", "cancel", "dec", "dph", "card"].includes(act!)) {
      if (!owner) return [{ text: T(l, "ఇది మీ కార్యక్రమం కాదు.", "Only the person who created this event can manage it."), buttons: menuBtn }];
      return await manage(n, u, ev, act!, save, ctx);
    }
    if (!await canSee(n, ev, ctx)) return [{ text: T(l, "ఈ కార్యక్రమం చూడటానికి దాని కోడ్ కావాలి.", "You need this event's code to open it."), buttons: menuBtn }];
    await save({ state: "menu", state_data: {} });
    if (act === "e") return await eventCard(n, u, ev, ctx);
    if (act === "watch") return await watch(n, u, ev, ctx);
    if (act === "loc") {
      const tp = ev.temple_id ? await ops.temple(ev.temple_id) : null;
      if (tp?.lat == null || tp?.lng == null) return [{ text: T(l, "ఈ గుడికి లొకేషన్ లేదు.", "No location saved for this temple."), buttons: menuBtn }];
      return [{ location: { lat: tp.lat, lng: tp.lng, name: tp.name, ...(tp.town ? { address: tp.town } : {}) } }];
    }
    if (act === "p") return await pray(n, u, ev, ctx);
    if (act === "b") {
      const recent = await ops.actsSince(n, "blessing", new Date(ctx.now - 3_600_000).toISOString());
      if (recent >= BLESS_PER_HOUR) return [{ text: T(l, "ఈ గంటలో చాలా ఆశీర్వాదాలు పంపారు. కొంచెం తర్వాత పంపండి 🙏", "You have sent many blessings this hour. Please send more a little later 🙏"), buttons: menuBtn }];
      await save({ state: "bless_text", state_data: { code: ev.code } });
      return [await blessScreen(ops, l, ev) ?? { text: T(l, `🌸 "${ev.title}" కోసం మీ ఆశీర్వాదం రాయండి (300 అక్షరాల లోపు).`, `🌸 Write your blessing for "${ev.title}" (up to 300 letters).`) }];
    }
  }

  // ---- Uploader side
  const upl = tap.startsWith("td:u_");
  if (upl && u.role !== "uploader") { await save({ state: "menu", state_data: {} }); return [{ text: T(l, "ఇది పంచుకునేవారి కోసం. ముందుగా 📹 పంచుకునే పాత్రకు మారండి.", "This is for uploaders. Switch to 📹 Uploader first.") }, menuOf(u)]; }
  if (tap === "td:u_live") {
    await save({ state: "live_title", state_data: { type: "darshan" } });
    const scr = await liveScreen(ops, l, ctx.now);
    return [scr ?? { text: T(l, "🔴 ప్రత్యక్ష దర్శనం. ముందుగా పేరు పంపండి.\nఉదా: శ్రీ రామాలయం ఉదయం హారతి", "🔴 Live darshan. First send a title.\nExample: Morning aarti at Sri Rama Temple") }];
  }
  if (tap === "td:u_video") { await save({ state: "video_title", state_data: { type: "video" } }); return [{ text: T(l, "🎥 గుడి వీడియో. ముందుగా పేరు పంపండి.", "🎥 Temple video. First send a title.") }]; }
  if (tap === "td:u_visit") { await save({ state: "visit_title", state_data: { type: "friend_visit" } }); return [{ text: T(l, "🚶 దర్శనం పంచుకోండి. ఏ గుడికి వెళ్ళారు? పేరు పంపండి.", "🚶 Share a temple visit. Send a title (e.g. Our visit to Vemulawada).") }]; }
  if (tap === "td:u_pooja") {
    await save({ state: "pooja_title", state_data: { type: "family_pooja" } });
    const scr = await poojaScreen(ops, l, ctx.now);
    return [scr ?? { text: T(l, "🪔 కుటుంబ పూజ. పూజ పేరు పంపండి.\nఉదా: సత్యనారాయణ వ్రతం", "🪔 Family pooja. Send the pooja's name.\nExample: Satyanarayana Vratham") }];
  }
  if (tap === "td:u_temple") {
    if (await ops.templesBy(n) >= MAX_TEMPLES_PER_PERSON) return [{ text: T(l, `ఒక్కొక్కరు ${MAX_TEMPLES_PER_PERSON} దేవాలయాలు మాత్రమే చేర్చవచ్చు.`, `Each person can add up to ${MAX_TEMPLES_PER_PERSON} temples.`), buttons: menuBtn }];
    await save({ state: "temple_name", state_data: {} });
    return [await templeScreen(ops, l) ?? { text: T(l, "📍 గుడి పేరు పంపండి.", "📍 Send the temple's name.") }];
  }
  if (tap === "td:u_manage" || tap === "td:u_share") {
    await save({ state: "menu", state_data: {} });
    const mine = (await ops.myEvents(n)).filter((e) => e.status !== "cancelled");
    return eventList(l, mine, tap === "td:u_share" ? "td:share:" : "td:m:", tap === "td:u_share" ? T(l, "📤 ఏ కార్యక్రమం ఆహ్వానం పంపాలి?", "📤 Which event's invite?") : T(l, "🗂️ మీ కార్యక్రమాలు:", "🗂️ Your events:"),
      T(l, "మీరు ఇంకా ఏ కార్యక్రమం చేయలేదు.", "You have not created any events yet."));
  }
  if (tap.startsWith("td:vis:") && u.state === "vis") return await finishCreate(n, u, tap === "td:vis:pub", save, ctx, m);
  if (tap === "td:skip") return (await onStep(m, u, "skip", save, ctx)) ?? [menuOf(u)];
  await save({ state: "menu", state_data: {} });
  return [menuOf(u)];
}

async function watch(n: string, u: TUser, e: TEvent, ctx: TempleCtx): Promise<Out[]> {
  const l = u.language;
  if (n !== e.owner_phone_e164) await ctx.ops.act(e.id, n, "watch");
  const player = ctx.ops.playerUrl(e.share_token);
  const after = { text: T(l, "🙏 దర్శనం తర్వాత:", "🙏 After darshan:"), buttons: [
    { id: `td:p:${e.code}`, title: T(l, "🙏 ప్రార్థన", "🙏 Praying now") }, { id: `td:b:${e.code}`, title: T(l, "🌸 ఆశీర్వాదం", "🌸 Blessing") }, { id: "td:menu", title: T(l, "🛕 మెనూ", "🛕 Menu") }] };
  if (e.video_media_id) return [{ video: { id: e.video_media_id } }, after];
  if (e.youtube_url) return [{ text: `▶️ ${e.title}\n${e.youtube_url}${player ? `\n${T(l, "బ్రౌజర్‌లో", "In the browser")}: ${player}` : ""}` }, after];
  return [{ text: T(l, `🕰️ "${e.title}" ఇంకా మొదలవలేదు${e.starts_at ? ` (${whenText(e.starts_at, l)})` : ""}. మొదలైనప్పుడు మీకు సందేశం వస్తుంది.`,
    `🕰️ "${e.title}" has not started yet${e.starts_at ? ` (${whenText(e.starts_at, l)})` : ""}. You will get a message when it goes live.`), buttons: after.buttons }];
}

async function pray(n: string, u: TUser, e: TEvent, ctx: TempleCtx): Promise<Out[]> {
  const l = u.language;
  const hour = new Date(ctx.now - 3_600_000).toISOString();
  const already = await ctx.ops.actsSince(n, "praying_now", hour, e.id) > 0;
  if (!already) await ctx.ops.act(e.id, n, "praying_now");
  const count = await ctx.ops.countActs(e.id, "praying_now");
  const out: Out[] = [{ text: T(l, `🙏 మీరు "${e.title}" తో ప్రార్థిస్తున్నారు. మొత్తం ${count} మంది.`, `🙏 You are praying with "${e.title}". ${count} praying in all.`),
    buttons: [{ id: `td:b:${e.code}`, title: T(l, "🌸 ఆశీర్వాదం", "🌸 Blessing") }, { id: "td:menu", title: T(l, "🛕 మెనూ", "🛕 Menu") }] }];
  if (!already && n !== e.owner_phone_e164) {
    const ow = await ctx.ops.user(e.owner_phone_e164);
    const ol = ow?.language ?? "en";
    out.push({ to: e.owner_phone_e164, text: T(ol, `🙏 ${u.display_name ?? "ఒకరు"} మీ "${e.title}" తో ఇప్పుడు ప్రార్థిస్తున్నారు (మొత్తం ${count}).`, `🙏 ${u.display_name ?? "Someone"} is praying with your "${e.title}" now (${count} in all).`) });
  }
  return out;
}

async function doReport(n: string, code: string, l: Lang, ctx: TempleCtx): Promise<Out[]> {
  const e = await ctx.ops.event(code);
  if (!e || !e.is_public || e.owner_phone_e164 === n) return [{ text: T(l, "రిపోర్ట్ చేయడానికి అలాంటి బహిరంగ కార్యక్రమం లేదు.", "No public event with that code to report.") }];
  if (await ctx.ops.actsSince(n, "report", "1970-01-01T00:00:00Z", e.id) === 0) await ctx.ops.act(e.id, n, "report");
  if (await ctx.ops.countActs(e.id, "report") >= REPORTS_TO_HIDE) await ctx.ops.updateEvent(e.id, { is_public: false });
  return [{ text: T(l, "✅ ధన్యవాదాలు. మేము పరిశీలిస్తాం.", "✅ Thank you. We will look at it.") }];
}

async function manage(n: string, u: TUser, e: TEvent, act: string, save: (p: Partial<TUser>) => Promise<void>, ctx: TempleCtx): Promise<Out[]> {
  const l = u.language, ops = ctx.ops;
  const back = [{ id: `td:m:${e.code}`, title: T(l, "🗂️ కార్యక్రమం", "🗂️ Event") }, { id: "td:menu", title: T(l, "🛕 మెనూ", "🛕 Menu") }];
  await save({ state: "menu", state_data: {} });
  if (act === "golive") {
    if (!e.youtube_url && !e.video_media_id) { await save({ state: "ev_link", state_data: { code: e.code } }); return [{ text: T(l, "ప్రారంభించే ముందు YouTube లైవ్ లింక్ పంపండి.", "Before going live, send the YouTube Live link.") }]; }
    const exp = new Date(Math.max(ctx.now + 86_400_000, e.expires_at ? Date.parse(e.expires_at) : 0)).toISOString();
    await ops.updateEvent(e.id, { status: "live", expires_at: exp });
    const people = (await ops.invitees(e.id)).filter((p) => p !== n).slice(0, MAX_NOTIFY);
    const out: Out[] = [{ text: T(l, `🔴 "${e.title}" ఇప్పుడు ప్రత్యక్షం. చేరిన ${people.length} మందికి సందేశం పంపాం.`, `🔴 "${e.title}" is live. We told the ${people.length} people who joined.`), buttons: back }];
    for (const p of people) {
      const pl = (await ops.user(p))?.language ?? l;
      out.push({ to: p, text: T(pl, `🔴 ${e.owner_name ?? ""} — "${e.title}" ఇప్పుడు ప్రత్యక్షం 🙏`, `🔴 ${e.owner_name ?? ""} — "${e.title}" is live now 🙏`).trim(),
        buttons: [{ id: `td:watch:${e.code}`, title: T(pl, "▶️ చూడండి", "▶️ Watch") }, { id: `td:p:${e.code}`, title: T(pl, "🙏 ప్రార్థన", "🙏 Praying now") }] });
    }
    return out;
  }
  if (act === "dec" || act === "dph" || act === "card") return await decorStart(m0(n), u, e, act, save, ctx);
  if (act === "end") { await ops.updateEvent(e.id, { status: "ended" }); return [{ text: T(l, `⚪ "${e.title}" ముగించాం.`, `⚪ "${e.title}" ended.`), buttons: back }]; }
  if (act === "cancel") { await ops.updateEvent(e.id, { status: "cancelled" }); return [{ text: T(l, `❌ "${e.title}" రద్దు చేశాం. కోడ్ ఇక పనిచేయదు.`, `❌ "${e.title}" cancelled. Its code no longer works.`), buttons: [{ id: "td:menu", title: T(l, "🛕 మెనూ", "🛕 Menu") }] }]; }
  if (act === "link") { await save({ state: "ev_link", state_data: { code: e.code } }); return [{ text: T(l, "కొత్త YouTube లింక్ పంపండి.", "Send the new YouTube link.") }]; }
  if (act === "share") {
    const tp = e.temple_id ? await ops.temple(e.temple_id) : null;
    return [{ text: T(l, "👇 ఈ సందేశాన్ని కుటుంబం, మిత్రులు, గ్రూపులకు ఫార్వర్డ్ చేయండి:", "👇 Forward this message to family, friends and groups:") }, { text: inviteText(e, l, ops.botNumber, tp?.name ?? null) }];
  }
  if (act === "bl") {
    const bl = await ops.blessings(e.id);
    if (!bl.length) return [{ text: T(l, "ఇంకా ఆశీర్వాదాలు రాలేదు.", "No blessings yet."), buttons: back }];
    return [{ text: `🌸 ${e.title}\n` + bl.slice(0, 15).map((b) => `• ${b.name ?? T(l, "ఒకరు", "Someone")}: ${b.note}`).join("\n").slice(0, 3800), buttons: back }];
  }
  // act === "m": the event's management card
  const [joined, praying, watching, blessed] = [(await ops.invitees(e.id)).length, await ops.countActs(e.id, "praying_now"), await ops.countActs(e.id, "watch"), await ops.countActs(e.id, "blessing")];
  const st = STATUS_NAME[e.status];
  const canLive = e.status === "scheduled" || e.status === "ended";
  const rows = [
    ...(canLive ? [{ id: `td:golive:${e.code}`, title: T(l, "🔴 ఇప్పుడు ప్రారంభించండి", "🔴 Go live now") }] : []),
    ...(e.status === "live" ? [{ id: `td:end:${e.code}`, title: T(l, "⚪ ముగించండి", "⚪ End") }] : []),
    ...(ops.saveDecor && e.status !== "cancelled" ? [{ id: `td:dec:${e.code}`, title: T(l, "🎨 అలంకరించి పంపండి", "🎨 Decorate & share") }] : []),
    { id: `td:share:${e.code}`, title: T(l, "📤 ఆహ్వానం పంపండి", "📤 Share invite") },
    { id: `td:link:${e.code}`, title: T(l, "🔗 లింక్ మార్చండి", "🔗 Add/change link") },
    { id: `td:bl:${e.code}`, title: T(l, "🌸 ఆశీర్వాదాలు", "🌸 Blessings") },
    { id: `td:watch:${e.code}`, title: T(l, "▶️ చూడండి", "▶️ Watch") },
    ...(e.status !== "cancelled" ? [{ id: `td:cancel:${e.code}`, title: T(l, "❌ రద్దు", "❌ Cancel event") }] : []),
    { id: "td:menu", title: T(l, "🛕 మెనూ", "🛕 Menu") },
  ];
  return [{ text: T(l,
    `🗂️ ${e.title}\n${TYPE_NAME[e.event_type][0]} · ${st[0]} · ${e.is_public ? "🌍 అందరికీ" : "👨‍👩‍👧 కుటుంబం"}${e.starts_at ? `\n🕰️ ${whenText(e.starts_at, l)}` : ""}\n👥 చేరినవారు ${joined} · ▶️ ${watching} · 🙏 ${praying} · 🌸 ${blessed}\nకోడ్: ${e.code}`,
    `🗂️ ${e.title}\n${TYPE_NAME[e.event_type][1]} · ${st[1]} · ${e.is_public ? "🌍 everyone" : "👨‍👩‍👧 family only"}${e.starts_at ? `\n🕰️ ${whenText(e.starts_at, l)}` : ""}\n👥 joined ${joined} · ▶️ ${watching} · 🙏 ${praying} · 🌸 ${blessed}\nCode: ${e.code}`),
    list: { button: T(l, "ఎంచుకోండి", "Choose"), rows } }];
}

async function afterTemple(u: TUser, templeId: string | null, save: (p: Partial<TUser>) => Promise<void>, _ctx: TempleCtx): Promise<Out[]> {
  await save({ state: "live_link", state_data: { ...u.state_data, temple_id: templeId } });
  return [{ text: T(u.language, "ఇప్పుడు YouTube లైవ్ లింక్ పంపండి.\nఉదా: https://youtube.com/live/…", "Now send the YouTube Live link.\nExample: https://youtube.com/live/…") }];
}

function askVisibility(l: Lang): Out {
  return { text: T(l, "ఎవరు చూడాలి?\n🌍 అందరూ — 'ప్రత్యక్ష దర్శనం' జాబితాలో కనిపిస్తుంది\n👨‍👩‍👧 కుటుంబం — కోడ్ ఉన్నవారు మాత్రమే", "Who can see it?\n🌍 Everyone — shown in the Live darshan list\n👨‍👩‍👧 Family only — only people with the code"),
    buttons: [{ id: "td:vis:pub", title: T(l, "🌍 అందరూ", "🌍 Everyone") }, { id: "td:vis:fam", title: T(l, "👨‍👩‍👧 కుటుంబం", "👨‍👩‍👧 Family only") }] };
}

async function finishCreate(n: string, u: TUser, isPublic: boolean, save: (p: Partial<TUser>) => Promise<void>, ctx: TempleCtx, _m: Inbound): Promise<Out[]> {
  const l = u.language, d = u.state_data;
  const type = (d.type as EvType) ?? "darshan";
  const starts = typeof d.starts_at === "string" ? d.starts_at : null;
  const status: EvStatus = type === "family_pooja" ? (starts && Date.parse(starts) > ctx.now ? "scheduled" : (d.youtube_url ? "live" : "scheduled")) : "live";
  const life = type === "darshan" ? 86_400_000 : 30 * 86_400_000;
  const expires = type === "family_pooja" && starts ? Date.parse(starts) + 86_400_000 : ctx.now + life;
  const e = await ctx.ops.createEvent({
    owner_phone_e164: n, title: String(d.title ?? "Temple Doorway").slice(0, 80), event_type: type, status, is_public: isPublic && type !== "family_pooja" && type !== "friend_visit",
    youtube_url: typeof d.youtube_url === "string" ? d.youtube_url : null, video_media_id: typeof d.video_media_id === "string" ? d.video_media_id : null,
    temple_id: typeof d.temple_id === "string" ? d.temple_id : null, starts_at: starts, expires_at: new Date(expires).toISOString(),
  });
  await save({ state: "menu", state_data: {} });
  const tp = e.temple_id ? await ctx.ops.temple(e.temple_id) : null;
  const ev = { ...e, owner_name: u.display_name };
  return [
    { text: T(l, `✅ సిద్ధం! కోడ్: ${e.code}\n👇 కింది సందేశాన్ని కుటుంబం, మిత్రులు, గ్రూపులకు ఫార్వర్డ్ చేయండి.`, `✅ Ready! Code: ${e.code}\n👇 Forward the next message to family, friends and groups.`) },
    { text: inviteText(ev, l, ctx.ops.botNumber, tp?.name ?? null) },
    { text: T(l, "నిర్వహించడానికి:", "To manage it:"), buttons: [
      ...(ctx.ops.saveDecor ? [{ id: `td:dec:${e.code}`, title: T(l, "🎨 అలంకరించండి", "🎨 Decorate") }] : []),
      { id: `td:m:${e.code}`, title: T(l, "🗂️ నిర్వహించండి", "🗂️ Manage") }, { id: "td:menu", title: T(l, "🛕 మెనూ", "🛕 Menu") }] },
  ];
}

async function onStep(m: Inbound, u: TUser, text: string, save: (p: Partial<TUser>) => Promise<void>, ctx: TempleCtx): Promise<Out[] | undefined> {
  const l = u.language, n = m.from, ops = ctx.ops, d = u.state_data;
  const titleOk = (t: string) => t.length >= 3 && t.length <= 80 && !textProblem(t);
  const badTitle = { text: T(l, "పేరు 3–80 అక్షరాలు ఉండాలి (లింక్‌లు, ఫోన్ నంబర్లు వద్దు).", "The title should be 3–80 letters (no links or phone numbers).") };
  switch (u.state) {
    case "menu": {
      const k = /^[1-9]$/.test(text) ? NUM_TO_ROW[u.role][Number(text) - 1] : undefined;
      if (k) return await onTap(m, u, k, save, ctx);
      // Anything else typed at the menu is not Temple's: let the rest of the bot answer it.
      await save({ state: null, state_data: {} });
      return undefined;
    }
    case "join_code": {
      const c = codeIn(text);
      if (!c) return [{ text: T(l, "కోడ్ ఇలా ఉంటుంది: TD-7KQ2MX. మళ్ళీ పంపండి.", "A code looks like TD-7KQ2MX. Please send it again.") }];
      return await openInvite(n, u, c, ctx);
    }
    case "bless_text": {
      const e = await ops.event(String(d.code ?? ""));
      if (!usable(e, ctx.now) || !await canSee(n, e, ctx)) { await save({ state: "menu", state_data: {} }); return [{ text: T(l, "ఈ కార్యక్రమం ముగిసింది.", "This event has ended.") }]; }
      if (!text || m.media) return [{ text: T(l, "ఆశీర్వాదం మాటల్లో రాయండి 🙏", "Please write your blessing in words 🙏") }];
      if (text.length > 300 || textProblem(text)) return [{ text: T(l, "300 అక్షరాల లోపు, లింక్‌లు/ఫోన్ నంబర్లు లేకుండా రాయండి.", "Please keep it under 300 letters, with no links or phone numbers.") }];
      return await sendBlessing(n, u, e, text, save, ctx);
    }
    case "live_title":
      if (!titleOk(text)) return [badTitle];
      if (typeof d.temple_id === "string") return await afterTemple({ ...u, state_data: { ...d, title: text } }, d.temple_id, save, ctx); // v54: a Pujari goes live for their own temple
      {
        await save({ state: "live_temple", state_data: { ...d, title: text } });
        const ts = await ops.temples();
        return [{ text: T(l, "ఏ గుడి? జాబితా నుండి ఎంచుకోండి, లేదా గుడి పేరు రాయండి, లేదా దాటవేయండి.", "Which temple? Pick from the list, type the temple's name, or skip."),
          list: { button: T(l, "గుడి", "Temple"), rows: [...ts.slice(0, 8).map((t) => ({ id: `td:t:${t.id}`, title: t.name.slice(0, 24), description: (t.town ?? "").slice(0, 72) })), { id: "td:tskip", title: T(l, "⏭️ దాటవేయి", "⏭️ Skip") }] } }];
      }
    case "live_temple": {
      if (SKIP.test(text)) return await afterTemple(u, null, save, ctx);
      if (text.length < 2 || text.length > 60 || textProblem(text)) return [{ text: T(l, "గుడి పేరు 2–60 అక్షరాలు ఉండాలి.", "The temple's name should be 2–60 letters.") }];
      if (await ops.templesBy(n) >= MAX_TEMPLES_PER_PERSON) return await afterTemple(u, null, save, ctx);
      const tp = await ops.addTemple({ name: text, town: null, lat: null, lng: null, added_by: n });
      return await afterTemple(u, tp.id, save, ctx);
    }
    case "live_link": case "ev_link": {
      const yt = youtubeOf(text);
      if (!yt) return [{ text: T(l, "YouTube లింక్ మాత్రమే పంపండి (youtube.com/live/…, youtube.com/watch?v=… లేదా youtu.be/…).", "Please send a YouTube link only (youtube.com/live/…, youtube.com/watch?v=… or youtu.be/…).") }];
      if (u.state === "ev_link") {
        const e = await ops.event(String(d.code ?? ""));
        if (!e || e.owner_phone_e164 !== n) { await save({ state: "menu", state_data: {} }); return [menuOf(u)]; }
        await ops.updateEvent(e.id, { youtube_url: yt });
        await save({ state: "menu", state_data: {} });
        return [{ text: T(l, "✅ లింక్ మార్చాం.", "✅ Link saved."), buttons: [{ id: `td:golive:${e.code}`, title: T(l, "🔴 ప్రారంభించండి", "🔴 Go live now") }, { id: `td:m:${e.code}`, title: T(l, "🗂️ కార్యక్రమం", "🗂️ Event") }] }];
      }
      await save({ state: "vis", state_data: { ...d, youtube_url: yt } });
      return [askVisibility(l)];
    }
    case "video_title": case "visit_title":
      if (!titleOk(text)) return [badTitle];
      await save({ state: u.state === "video_title" ? "video_file" : "visit_file", state_data: { ...d, title: text } });
      return [{ text: T(l, "ఇప్పుడు వీడియో పంపండి (16 MB లోపు), లేదా YouTube లింక్ పంపండి.", "Now send the video (up to 16 MB), or a YouTube link.") }];
    case "video_file": case "visit_file": {
      let patch: Record<string, unknown> | null = null;
      if (m.kind === "video" && m.media) {
        const id = await ops.keepVideo(m.media.id, m.phoneNumberId);
        if (!id) return [{ text: T(l, "ఈ వీడియో తీసుకోలేకపోయాం (16 MB లోపు MP4 పంపండి), లేదా YouTube లింక్ పంపండి.", "We could not take this video (send an MP4 up to 16 MB), or send a YouTube link.") }];
        patch = { video_media_id: id };
      } else {
        const yt = youtubeOf(text);
        if (yt) patch = { youtube_url: yt };
      }
      if (!patch) return [{ text: T(l, "వీడియో ఫైల్ లేదా YouTube లింక్ పంపండి.", "Please send a video file or a YouTube link.") }];
      const next = { ...d, ...patch };
      if (u.state === "visit_file") { await save({ state: "vis", state_data: next }); return await finishCreate(n, { ...u, state_data: next }, false, save, ctx, m); }
      await save({ state: "vis", state_data: next });
      return [askVisibility(l)];
    }
    case "vis":
      return [askVisibility(l)];
    case "pooja_title":
      if (!titleOk(text)) return [badTitle];
      await save({ state: "pooja_when", state_data: { ...d, title: text } });
      return [{ text: T(l, "పూజ ఎప్పుడు? ఉదా: రేపు ఉదయం 7, ఈరోజు సాయంత్రం 6:30, 5 Dec 7 am", "When is the pooja? e.g. tomorrow 7 am, today 6:30 pm, 5 Dec 7 am") }];
    case "pooja_when": {
      const r = parseWhen(text, ctx.now);
      if ("problem" in r) {
        const msg = r.problem === "ampm" ? T(l, "ఉదయమా సాయంత్రమా? am/pm లేదా ఉదయం/సాయంత్రం చేర్చండి.", "Morning or evening? Please add am/pm.")
          : r.problem === "past" ? T(l, "ఆ సమయం దాటిపోయింది. రాబోయే సమయం పంపండి.", "That time has passed. Please send a time ahead.")
          : r.problem === "far" ? T(l, "60 రోజుల లోపు సమయం పంపండి.", "Please choose a time within 60 days.")
          : T(l, "సమయం అర్థం కాలేదు. ఉదా: రేపు ఉదయం 7", "I could not read the time. e.g. tomorrow 7 am");
        return [{ text: msg }];
      }
      await save({ state: "pooja_link", state_data: { ...d, starts_at: new Date(r.at).toISOString() } });
      return [{ text: T(l, `🕰️ ${whenText(new Date(r.at).toISOString(), l)}\nYouTube లైవ్ లింక్ ఉంటే పంపండి. తర్వాత చేర్చాలంటే దాటవేయండి.`, `🕰️ ${whenText(new Date(r.at).toISOString(), l)}\nSend the YouTube Live link if you have it, or skip and add it later.`),
        buttons: [{ id: "td:skip", title: T(l, "⏭️ తర్వాత", "⏭️ Later") }] }];
    }
    case "pooja_link": {
      const yt = SKIP.test(text) ? null : youtubeOf(text);
      if (!SKIP.test(text) && !yt) return [{ text: T(l, "YouTube లింక్ పంపండి, లేదా 'skip'.", "Send a YouTube link, or 'skip'."), buttons: [{ id: "td:skip", title: T(l, "⏭️ తర్వాత", "⏭️ Later") }] }];
      const next = { ...d, youtube_url: yt };
      return await finishCreate(n, { ...u, state_data: next }, false, save, ctx, m);
    }
    case "dec_photos": {
      const e = await ops.event(String(d.code ?? ""));
      if (!e || e.owner_phone_e164 !== n || !usable(e, ctx.now)) { await save({ state: "menu", state_data: {} }); return [menuOf(u)]; }
      if (m.kind === "image" && m.media && ops.keepPhoto) {
        const r = await ops.keepPhoto(e.id, m.media.id, m.phoneNumberId);
        const count = ops.photoCount ? await ops.photoCount(e.id) : 0;
        await save({ state: "dec_photos", state_data: { code: e.code } });
        const make = [{ id: `td:card:${e.code}`, title: T(l, "✅ కార్డు చేయండి", "✅ Make my card") }];
        if (r === "bad") return [{ text: T(l, "ఈ ఫోటో తీసుకోలేకపోయాం (5 MB లోపు JPG/PNG పంపండి).", "We could not take this photo (send a JPG/PNG under 5 MB)."), buttons: make }];
        if (r === "limit" || count >= MAX_PHOTOS) return [{ text: T(l, `📷 ${MAX_PHOTOS} ఫోటోలు అయిపోయాయి. ఇప్పుడు కార్డు చేద్దాం.`, `📷 ${MAX_PHOTOS} photos saved — that's the most. Let's make the card.`), buttons: make }];
        return [{ text: T(l, `📷 ${count}/${MAX_PHOTOS} ఫోటోలు ఉంచాం. ఇంకా పంపవచ్చు, లేదా కార్డు చేయండి.`, `📷 ${count}/${MAX_PHOTOS} photos kept. Send more, or make the card.`), buttons: make }];
      }
      if (SKIP.test(text) || /^(done|అయిపోయింది|card|కార్డు)$/iu.test(text)) return await makeCard(n, u, e, save, ctx);
      return [{ text: T(l, "ఫోటో పంపండి, లేదా కార్డు చేయండి.", "Send a photo, or make the card."), buttons: [{ id: `td:card:${e.code}`, title: T(l, "✅ కార్డు చేయండి", "✅ Make my card") }] }];
    }
    case "dec_theme": case "dec_deity": case "dec_sloka": case "dec_occ":
      // A typed word while a decorate list waits: show the same list again (Hi / menu words already left above).
      return await decorChat(m, u, "again", "", save, ctx);
    case "temple_name":
      if (text.length < 2 || text.length > 60 || textProblem(text)) return [{ text: T(l, "గుడి పేరు 2–60 అక్షరాలు ఉండాలి.", "The temple's name should be 2–60 letters.") }];
      await save({ state: "temple_town", state_data: { name: text } });
      return [{ text: T(l, "ఏ ఊరు/పట్టణం?", "Which town or village?") }];
    case "temple_town":
      if (text.length < 2 || text.length > 40 || textProblem(text)) return [{ text: T(l, "ఊరి పేరు 2–40 అక్షరాలు ఉండాలి.", "The town's name should be 2–40 letters.") }];
      await save({ state: "temple_loc", state_data: { ...d, town: text } });
      return [{ text: T(l, "📍 గుడి దగ్గర ఉంటే లొకేషన్ పంపండి (కింది బటన్), లేకపోతే 'skip'.", "📍 If you are at the temple, send its location (button below), or send 'skip'."), askLocation: true }];
    case "temple_loc": {
      if (!m.loc && !SKIP.test(text)) return [{ text: T(l, "లొకేషన్ పంపండి లేదా 'skip'.", "Send the location, or 'skip'."), askLocation: true }];
      if (await ops.templesBy(n) >= MAX_TEMPLES_PER_PERSON) { await save({ state: "menu", state_data: {} }); return [menuOf(u)]; }
      const info = (k: string) => (typeof d[k] === "string" && (d[k] as string).length >= 2 ? d[k] as string : null);
      const tp = await ops.addTemple({ name: String(d.name), town: String(d.town), lat: m.loc?.lat ?? null, lng: m.loc?.lng ?? null, added_by: n,
        deity: info("deity"), about: info("about"), timings: info("timings"), festivals: info("festivals") });
      await save({ state: "menu", state_data: {} });
      return [{ text: T(l, `✅ ${tp.name} చేర్చాం${tp.lat != null ? " (📍 లొకేషన్‌తో)" : ""}.`, `✅ ${tp.name} added${tp.lat != null ? " (with 📍 location)" : ""}.`), buttons: [{ id: "td:u_live", title: T(l, "🔴 దర్శనం", "🔴 Live darshan") }, { id: "td:menu", title: T(l, "🛕 మెనూ", "🛕 Menu") }] }];
    }
    default:
      await save({ state: null, state_data: {} });
      return undefined;
  }
}

// ---- v48: WhatsApp Flow screens (forms inside WhatsApp). Every screen is optional: without a published flow id the
// typed steps above run exactly as before, and a typed answer still works while a screen is open.
const IST_MS = 5.5 * 3_600_000;
const istDate = (ms: number) => new Date(ms + IST_MS).toISOString().slice(0, 10);
const HEAD = (l: Lang) => T(l, "🛕 గుడి వాకిలి", "🛕 Temple Doorway");
const CTA = (l: Lang) => T(l, "పంపండి 🙏", "Send 🙏");
const OPEN = (l: Lang) => T(l, "📝 నింపండి", "📝 Fill in");
const OR_TYPE = (l: Lang) => T(l, "\n(లేదా ఇక్కడే టైప్ చేయవచ్చు.)", "\n(Or just type it here.)");
/** Pooja times on the screen: 5:00 AM to 9:30 PM, every 30 minutes (India time). */
export const POOJA_TIMES = Array.from({ length: 34 }, (_, i) => {
  const h = 5 + Math.floor(i / 2), mm = i % 2 ? "30" : "00";
  return { id: `${String(h).padStart(2, "0")}:${mm}`, title: `${((h + 11) % 12) + 1}:${mm} ${h < 12 ? "AM" : "PM"}` };
});

async function flowOut(ops: TempleOps, name: FlowName, token: string, screen: string, text: string, l: Lang, data: Record<string, unknown>): Promise<Out | null> {
  const id = ops.flowId ? await ops.flowId(name).catch(() => null) : null;
  if (!id) return null;
  return { text, flow: { id, token, cta: OPEN(l), screen, data: { title: HEAD(l), cta: CTA(l), ...data } } };
}
function signupScreen(ops: TempleOps, l: Lang, profile: string | undefined) {
  const name = profile && !textProblem(profile) ? w(profile).slice(0, 30) : "";
  return flowOut(ops, "temple_signup", "td:reg", "REGISTER", T(l, "మీ పేరు, పాత్ర ఒకే స్క్రీన్‌లో నింపండి 👇", "Fill your name and role on one screen 👇") + OR_TYPE(l), l, {
    intro: T(l, "మీ ఆశీర్వాదాలు, ఆహ్వానాలతో ఈ పేరే కనిపిస్తుంది. పాత్రను ఎప్పుడైనా మార్చుకోవచ్చు.", "This name is shown with your blessings and invites. You can switch your role anytime."),
    l_name: T(l, "మీ పేరు", "Your name"), l_role: T(l, "మీ పాత్ర", "Your role"), name,
    roles: [{ id: "watcher", title: T(l, "🙏 చూసేవారు", "🙏 Watcher"), description: T(l, "దర్శనం చూసి, ప్రార్థించి, ఆశీర్వదిస్తారు", "Watch darshan, pray and send blessings") },
      { id: "uploader", title: T(l, "📹 పంచుకునేవారు", "📹 Uploader"), description: T(l, "ప్రత్యక్ష దర్శనం, వీడియో, పూజను పంచుకుంటారు", "Share live darshan, videos and family poojas") }],
  });
}
function templeScreen(ops: TempleOps, l: Lang) {
  return flowOut(ops, "temple_add", "td:tpl", "ADD_TEMPLE", T(l, "📍 గుడి వివరాలు ఒకే స్క్రీన్‌లో 👇 తర్వాత లొకేషన్ అడుగుతాం.", "📍 Temple details on one screen 👇 We ask for the location after.") + OR_TYPE(l), l, {
    intro: T(l, "భక్తులకు ఈ గుడి గురించి చెప్పండి. పేరు, ఊరు తప్పనిసరి; మిగతావి మీ ఇష్టం.", "Tell devotees about this temple. Name and town are needed; the rest is up to you."),
    l_name: T(l, "గుడి పేరు", "Temple name"), l_town: T(l, "ఊరు / పట్టణం", "Town or village"), l_deity: T(l, "దేవుడు / దేవత (ఐచ్ఛికం)", "Deity (optional)"),
    l_timings: T(l, "దర్శన సమయాలు (ఐచ్ఛికం)", "Darshan timings (optional)"), l_festivals: T(l, "పండుగలు (ఐచ్ఛికం)", "Festivals (optional)"),
    l_about: T(l, "గుడి గురించి (ఐచ్ఛికం)", "About the temple (optional)"),
  });
}
async function liveScreen(ops: TempleOps, l: Lang, _now: number) {
  const ts = await ops.temples();
  return flowOut(ops, "temple_live", "td:live", "LIVE", T(l, "🔴 ప్రత్యక్ష దర్శనం — వివరాలు ఒకే స్క్రీన్‌లో 👇", "🔴 Live darshan — all details on one screen 👇") + OR_TYPE(l), l, {
    intro: T(l, "YouTube లో లైవ్ మొదలుపెట్టి, ఆ లింక్ ఇక్కడ పెట్టండి.", "Start the live on YouTube, then put its link here."),
    l_title: T(l, "పేరు (ఉదా: ఉదయం హారతి)", "Title (e.g. Morning aarti)"), l_temple: T(l, "గుడి", "Temple"), l_link: T(l, "YouTube లైవ్ లింక్", "YouTube Live link"),
    h_link: "youtube.com/live/…", l_vis: T(l, "ఎవరు చూడాలి?", "Who can see it?"),
    temples: [...ts.slice(0, 9).map((t) => ({ id: t.id, title: t.name.slice(0, 30), ...(t.town ? { description: t.town.slice(0, 60) } : {}) })), { id: "none", title: T(l, "జాబితాలో లేదు", "Not in the list") }],
    vis: [{ id: "pub", title: T(l, "🌍 అందరూ", "🌍 Everyone"), description: T(l, "ప్రత్యక్ష దర్శనం జాబితాలో కనిపిస్తుంది", "Shown in the Live darshan list") },
      { id: "fam", title: T(l, "👨‍👩‍👧 కుటుంబం", "👨‍👩‍👧 Family only"), description: T(l, "కోడ్ ఉన్నవారు మాత్రమే", "Only people with the code") }],
  });
}
function poojaScreen(ops: TempleOps, l: Lang, now: number) {
  return flowOut(ops, "temple_pooja", "td:pooja", "POOJA", T(l, "🪔 కుటుంబ పూజ — పేరు, తేదీ, సమయం ఒకే స్క్రీన్‌లో 👇", "🪔 Family pooja — name, date and time on one screen 👇") + OR_TYPE(l), l, {
    intro: T(l, "కుటుంబానికి, మిత్రులకు ఆహ్వానం పంపడానికి కోడ్ ఇస్తాం.", "We give you a code to invite family and friends."),
    l_title: T(l, "పూజ పేరు", "Pooja name"), l_date: T(l, "తేదీ", "Date"), l_time: T(l, "సమయం (భారత కాలం)", "Time (India)"),
    l_link: T(l, "YouTube లైవ్ లింక్ (ఐచ్ఛికం)", "YouTube Live link (optional)"), h_link: T(l, "తర్వాత కూడా చేర్చవచ్చు", "You can add it later"),
    min_date: istDate(now), max_date: istDate(now + 60 * 86_400_000), times: POOJA_TIMES,
  });
}
function blessScreen(ops: TempleOps, l: Lang, e: TEvent) {
  return flowOut(ops, "temple_bless", `td:bless:${e.code}`, "BLESS", T(l, `🌸 "${e.title}" కోసం ఆశీర్వాదం 👇`, `🌸 A blessing for "${e.title}" 👇`) + OR_TYPE(l), l, {
    event: `🌸 ${e.title}`.slice(0, 80), l_text: T(l, "మీ ఆశీర్వాదం (300 అక్షరాల లోపు)", "Your blessing (up to 300 letters)"),
  });
}

async function sendBlessing(n: string, u: TUser, e: TEvent, text: string, save: (p: Partial<TUser>) => Promise<void>, ctx: TempleCtx): Promise<Out[]> {
  const l = u.language, ops = ctx.ops;
  await ops.act(e.id, n, "blessing", text);
  await save({ state: "menu", state_data: {} });
  const out: Out[] = [{ text: T(l, "🌸 మీ ఆశీర్వాదం పంపాం. ధన్యవాదాలు 🙏", "🌸 Your blessing was sent. Thank you 🙏"), buttons: [{ id: "td:menu", title: T(l, "🛕 మెనూ", "🛕 Menu") }] }];
  if (e.owner_phone_e164 !== n) {
    const ol = (await ops.user(e.owner_phone_e164))?.language ?? "en";
    out.push({ to: e.owner_phone_e164, text: T(ol, `🌸 ${u.display_name ?? "ఒకరు"} గారి ఆశీర్వాదం ("${e.title}"):\n${text}`, `🌸 Blessing from ${u.display_name ?? "someone"} ("${e.title}"):\n${text}`) });
  }
  return out;
}

/** "2026-12-05" (or a millisecond timestamp, older screens) + "07:30" (India time) → UTC ms, or null. */
export function poojaAt(date: string, time: string): number | null {
  const tm = /^(\d{2}):(\d{2})$/.exec(time);
  if (!tm || Number(tm[1]) > 23 || Number(tm[2]) > 59) return null;
  let y: number, mo: number, d: number;
  const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (dm) { y = Number(dm[1]); mo = Number(dm[2]) - 1; d = Number(dm[3]); }
  else if (/^\d{12,14}$/.test(date)) { const t = new Date(Number(date) + IST_MS); y = t.getUTCFullYear(); mo = t.getUTCMonth(); d = t.getUTCDate(); }
  else return null;
  if (mo > 11 || d < 1 || d > 31) return null;
  return Date.UTC(y, mo, d, Number(tm[1]), Number(tm[2])) - IST_MS;
}

/** A filled screen (flow_token td:tpl / td:live / td:pooja / td:bless:<code>). Every field is checked like a typed answer. */
async function onFlow(m: Inbound, u: TUser, flow: NonNullable<Inbound["flow"]>, save: (p: Partial<TUser>) => Promise<void>, ctx: TempleCtx): Promise<Out[]> {
  const l = u.language, n = m.from, ops = ctx.ops, f = flow.data, now = ctx.now;
  const menuBtn = [{ id: "td:menu", title: T(l, "🛕 మెనూ", "🛕 Menu") }];
  const v = (k: string) => w(f[k] ?? "");
  const again = async (msg: string, scr: Out | null) => [{ text: msg }, ...(scr ? [scr] : [])] as Out[];
  if (flow.token === "td:reg") { await save({ state: "menu", state_data: {} }); return [menuOf(u)]; } // already registered
  const upl = ["td:tpl", "td:live", "td:pooja"].includes(flow.token);
  if (upl && u.role !== "uploader") { await save({ state: "menu", state_data: {} }); return [{ text: T(l, "ఇది పంచుకునేవారి కోసం. ముందుగా 📹 పంచుకునే పాత్రకు మారండి.", "This is for uploaders. Switch to 📹 Uploader first.") }, menuOf(u)]; }

  if (flow.token === "td:tpl") {
    if (await ops.templesBy(n) >= MAX_TEMPLES_PER_PERSON) return [{ text: T(l, `ఒక్కొక్కరు ${MAX_TEMPLES_PER_PERSON} దేవాలయాలు మాత్రమే చేర్చవచ్చు.`, `Each person can add up to ${MAX_TEMPLES_PER_PERSON} temples.`), buttons: menuBtn }];
    const name = v("name"), town = v("town");
    const opt: [string, number][] = [["deity", 60], ["timings", 200], ["festivals", 300], ["about", 600]];
    const bad = name.length < 2 || name.length > 60 || textProblem(name) || town.length < 2 || town.length > 40 || textProblem(town)
      || opt.some(([k, max]) => { const x = v(k); return x.length > max || (x.length > 0 && (x.length < 2 || textProblem(x))); });
    if (bad) return await again(T(l, "పేరు 2–60, ఊరు 2–40 అక్షరాలు; ఫోన్ నంబర్లు, లింక్‌లు వద్దు. మళ్ళీ నింపండి.", "Name 2–60 and town 2–40 letters; no phone numbers or links. Please fill it again."), await templeScreen(ops, l));
    const info = Object.fromEntries(opt.map(([k]) => [k, v(k) || null]));
    await save({ state: "temple_loc", state_data: { name, town, ...info } });
    return [{ text: T(l, `📍 ${name} — గుడి దగ్గర ఉంటే లొకేషన్ పంపండి (కింది బటన్), లేకపోతే 'skip'.`, `📍 ${name} — if you are at the temple, send its location (button below), or send 'skip'.`), askLocation: true }];
  }
  if (flow.token === "td:live") {
    const title = v("title"), yt = youtubeOf(v("link"));
    if (title.length < 3 || title.length > 80 || textProblem(title)) return await again(T(l, "పేరు 3–80 అక్షరాలు ఉండాలి (లింక్‌లు, ఫోన్ నంబర్లు వద్దు).", "The title should be 3–80 letters (no links or phone numbers)."), await liveScreen(ops, l, now));
    if (!yt) return await again(T(l, "YouTube లింక్ మాత్రమే పెట్టండి (youtube.com/live/…, youtu.be/…).", "Please put a YouTube link only (youtube.com/live/…, youtu.be/…)."), await liveScreen(ops, l, now));
    const tid = /^[0-9a-f-]{36}$/.test(v("temple")) && await ops.temple(v("temple")) ? v("temple") : null;
    const next = { type: "darshan", title, temple_id: tid, youtube_url: yt };
    await save({ state: "vis", state_data: next });
    return await finishCreate(n, { ...u, state_data: next }, v("vis") !== "fam", save, ctx, m);
  }
  if (flow.token === "td:pooja") {
    const title = v("title"), link = v("link");
    if (title.length < 3 || title.length > 80 || textProblem(title)) return await again(T(l, "పూజ పేరు 3–80 అక్షరాలు ఉండాలి.", "The pooja's name should be 3–80 letters."), await poojaScreen(ops, l, now));
    const at = poojaAt(v("date"), v("time"));
    if (at === null) return await again(T(l, "తేదీ, సమయం ఎంచుకోండి.", "Please choose the date and time."), await poojaScreen(ops, l, now));
    if (at < now - 60 * 60_000) return await again(T(l, "ఆ సమయం దాటిపోయింది. రాబోయే సమయం ఎంచుకోండి.", "That time has passed. Please choose a time ahead."), await poojaScreen(ops, l, now));
    if (at > now + 61 * 86_400_000) return await again(T(l, "60 రోజుల లోపు సమయం ఎంచుకోండి.", "Please choose a time within 60 days."), await poojaScreen(ops, l, now));
    const yt = link ? youtubeOf(link) : null;
    if (link && !yt) return await again(T(l, "లింక్ YouTube ది కాదు. ఖాళీగా వదిలేయండి లేదా YouTube లింక్ పెట్టండి.", "That is not a YouTube link. Leave it empty or put a YouTube link."), await poojaScreen(ops, l, now));
    const next = { type: "family_pooja", title, starts_at: new Date(at).toISOString(), youtube_url: yt };
    return await finishCreate(n, { ...u, state_data: next }, false, save, ctx, m);
  }
  const mdf = /^td:decor:(TD-[A-Z0-9]{6})$/.exec(flow.token);
  if (mdf) return await decorFlow(n, u, mdf[1]!, f, save, ctx);
  const mb = /^td:bless:(TD-[A-Z0-9]{6})$/.exec(flow.token);
  if (mb) {
    const e = await ops.event(mb[1]!);
    if (!usable(e, now) || !await canSee(n, e, ctx)) { await save({ state: "menu", state_data: {} }); return [{ text: T(l, "ఈ కార్యక్రమం ముగిసింది.", "This event has ended."), buttons: menuBtn }]; }
    const recent = await ops.actsSince(n, "blessing", new Date(now - 3_600_000).toISOString());
    if (recent >= BLESS_PER_HOUR) return [{ text: T(l, "ఈ గంటలో చాలా ఆశీర్వాదాలు పంపారు. కొంచెం తర్వాత పంపండి 🙏", "You have sent many blessings this hour. Please send more a little later 🙏"), buttons: menuBtn }];
    const text = v("text");
    if (!text || text.length > 300 || textProblem(text)) return await again(T(l, "300 అక్షరాల లోపు, లింక్‌లు/ఫోన్ నంబర్లు లేకుండా రాయండి.", "Please keep it under 300 letters, with no links or phone numbers."), await blessScreen(ops, l, e));
    return await sendBlessing(n, u, e, text, save, ctx);
  }
  await save({ state: "menu", state_data: {} });
  return [menuOf(u)];
}

// ---- v51: Decorate & share. Choices → saved decoration → photos (chat) → card picture to forward + decorated page.
const m0 = (n: string): Inbound => ({ id: "", from: n, text: "", kind: "text", phoneNumberId: null });

async function decorStart(m: Inbound, u: TUser, e: TEvent, act: string, save: (p: Partial<TUser>) => Promise<void>, ctx: TempleCtx): Promise<Out[]> {
  const l = u.language, ops = ctx.ops;
  if (!ops.saveDecor || !ops.decor) return [{ text: T(l, "అలంకరణ ఇప్పుడు అందుబాటులో లేదు.", "Decorating is not available right now."), buttons: [{ id: "td:menu", title: T(l, "🛕 మెనూ", "🛕 Menu") }] }];
  if (act === "card") return await makeCard(m.from, u, e, save, ctx);
  if (act === "dph") {
    await save({ state: "dec_photos", state_data: { code: e.code } });
    const have = ops.photoCount ? await ops.photoCount(e.id) : 0;
    return [{ text: T(l, `📷 ఫోటోలు పంపండి (మొత్తం ${MAX_PHOTOS} వరకు; ఇప్పటికి ${have}). దేవుడు, గుడి, కుటుంబం, ప్రసాదం…`, `📷 Send photos (up to ${MAX_PHOTOS} in all; ${have} so far): the deity, the temple, family, prasadam…`),
      buttons: [{ id: `td:card:${e.code}`, title: T(l, "✅ కార్డు చేయండి", "✅ Make my card") }] }];
  }
  const cur = decorOf((await ops.decor(e.id))?.decor ?? {}).decor;
  await save({ state: "dec_theme", state_data: { code: e.code, decor: cur } });
  const scr = await decorScreen(ops, l, e, cur);
  if (scr) return [scr];
  return [themeList(l)];
}

const SHOWS: [string, string, string][] = [["temple", "🛕 గుడి పేరు", "🛕 Temple name"], ["time", "🕰️ సమయం", "🕰️ Time"], ["name", "👤 నా పేరు", "👤 My name"], ["meaning", "📖 శ్లోకార్థం", "📖 Sloka meaning"]];
function decorScreen(ops: TempleOps, l: Lang, e: TEvent, d: Decor) {
  const occ = d.occasion ?? (e.event_type === "family_pooja" ? "pooja" : "darshan");
  return flowOut(ops, "temple_decor", `td:decor:${e.code}`, "LOOK", T(l, `🎨 "${e.title}" ను అలంకరించండి — రూపం, శ్లోకాలు, వివరాలు 👇`, `🎨 Decorate "${e.title}" — look, slokas and details 👇`) + OR_TYPE(l), l, {
    title: T(l, "🎨 అలంకరించండి", "🎨 Decorate"), next: T(l, "తర్వాత ➜", "Next ➜"), cta: T(l, "కార్డు చేయండి 🙏", "Make my card 🙏"),
    intro: T(l, "మీ కార్డుకు రూపం ఎంచుకోండి. తర్వాత శ్లోకాలు, వివరాలు.", "Choose a look for your card. Slokas and details come next."),
    l_theme: T(l, "నేపథ్యం", "Background"), themes: THEMES.map((t) => ({ id: t.id, title: T(l, t.te, t.en).slice(0, 30), description: T(l, t.hint_te, t.hint_en) })), theme: d.theme,
    l_frame: T(l, "అంచు", "Border"), frames: FRAMES.map((f) => ({ id: f.id, title: T(l, f.te, f.en).slice(0, 30) })), frame: d.frame,
    l_slokas: T(l, "శ్లోకాలు (3 వరకు)", "Slokas (up to 3)"),
    slokas: SLOKAS.map((s) => { const dt = DEITIES.find((x) => x.id === s.deity)!; return { id: s.id, title: `${T(l, dt.te, dt.en).split(" ")[0]} ${T(l, s.name_te, s.name_en)}`.slice(0, 30), description: s.lines[0]!.slice(0, 80) }; }),
    sel: d.slokas, l_own: T(l, "మీ మాటలు (ఐచ్ఛికం)", "Your own lines (optional)"), own: d.own_lines ?? "",
    l_occ: T(l, "సందర్భం", "Occasion"), occasions: OCCASIONS.map((o) => ({ id: o.id, title: T(l, o.te, o.en).slice(0, 30) })), occ,
    l_family: T(l, "కుటుంబం పేర్లు (ఐచ్ఛికం)", "Family names (optional)"), family: d.family ?? "",
    l_show: T(l, "కార్డుపై చూపించండి", "Show on the card"), shows: SHOWS.map(([id, te, en]) => ({ id, title: T(l, te, en) })),
    show: [d.show_temple && "temple", d.show_time && "time", d.show_name && "name", d.meaning && "meaning"].filter(Boolean),
  });
}
const themeList = (l: Lang): Out => ({ text: T(l, "🎨 మీ కార్డుకు నేపథ్యం ఎంచుకోండి:", "🎨 Choose a background for your card:"),
  list: { button: T(l, "నేపథ్యం", "Background"), rows: THEMES.map((t) => ({ id: `td:dt:${t.id}`, title: T(l, t.te, t.en).slice(0, 24), description: T(l, t.hint_te, t.hint_en) })) } });
const deityList = (l: Lang): Out => ({ text: T(l, "🕉️ ఏ దేవుని శ్లోకం?", "🕉️ A sloka for which deity?"),
  list: { button: T(l, "దేవుడు", "Deity"), rows: DEITIES.map((x) => ({ id: `td:dd:${x.id}`, title: T(l, x.te, x.en).slice(0, 24) })) } });
const slokaList = (l: Lang, deity: string): Out => ({ text: T(l, "శ్లోకం ఎంచుకోండి:", "Choose a sloka:"),
  list: { button: T(l, "శ్లోకం", "Sloka"), rows: [...SLOKAS.filter((s) => s.deity === deity).map((s) => ({ id: `td:ds:${s.id}`, title: T(l, s.name_te, s.name_en).slice(0, 24), description: s.lines[0]!.slice(0, 72) })),
    { id: "td:ds:none", title: T(l, "⏭️ శ్లోకం వద్దు", "⏭️ No sloka") }] } });
const occList = (l: Lang): Out => ({ text: T(l, "సందర్భం ఏమిటి?", "What is the occasion?"),
  list: { button: T(l, "సందర్భం", "Occasion"), rows: [...OCCASIONS.map((o) => ({ id: `td:do:${o.id}`, title: T(l, o.te, o.en).slice(0, 24) })), { id: "td:do:none", title: T(l, "⏭️ దాటవేయి", "⏭️ Skip") }] } });

/** The chat lists (when the screen is not available): theme → deity → sloka → occasion → saved. */
async function decorChat(m: Inbound, u: TUser, kind: string, v: string, save: (p: Partial<TUser>) => Promise<void>, ctx: TempleCtx): Promise<Out[]> {
  const l = u.language, ops = ctx.ops, sd = u.state_data;
  const e = await ops.event(String(sd.code ?? ""));
  if (!e || e.owner_phone_e164 !== m.from || !usable(e, ctx.now) || !ops.saveDecor || !String(u.state ?? "").startsWith("dec_")) { await save({ state: "menu", state_data: {} }); return [menuOf(u)]; }
  const cur = decorOf((sd.decor ?? {}) as Record<string, unknown>).decor;
  if (kind === "again") return [u.state === "dec_deity" ? deityList(l) : u.state === "dec_sloka" ? slokaList(l, String(sd.deity ?? "all")) : u.state === "dec_occ" ? occList(l) : themeList(l)];
  if (kind === "dt" && THEMES.some((t) => t.id === v)) { await save({ state: "dec_deity", state_data: { ...sd, decor: { ...cur, theme: v } } }); return [deityList(l)]; }
  if (kind === "dd" && DEITIES.some((x) => x.id === v)) { await save({ state: "dec_sloka", state_data: { ...sd, deity: v } }); return [slokaList(l, v)]; }
  if (kind === "ds" && (v === "none" || slokaOf(v))) { await save({ state: "dec_occ", state_data: { ...sd, decor: { ...cur, slokas: v === "none" ? [] : [v] } } }); return [occList(l)]; }
  if (kind === "do" && (v === "none" || OCCASIONS.some((o) => o.id === v))) return await afterDecor(m.from, u, e, { ...cur, occasion: v === "none" ? null : v as Decor["occasion"] }, save, ctx);
  return [themeList(l)];
}

/** A filled decorate screen (flow_token td:decor:<code>). */
async function decorFlow(n: string, u: TUser, code: string, data: Record<string, string>, save: (p: Partial<TUser>) => Promise<void>, ctx: TempleCtx): Promise<Out[]> {
  const l = u.language, ops = ctx.ops;
  const e = await ops.event(code);
  if (!e || e.owner_phone_e164 !== n || !usable(e, ctx.now) || !ops.saveDecor) { await save({ state: "menu", state_data: {} }); return [{ text: T(l, "ఈ కార్యక్రమం ముగిసింది లేదా మీది కాదు.", "This event has ended or is not yours.") }, menuOf(u)]; }
  const { decor, problem } = decorOf(data as Record<string, unknown>);
  if (problem) {
    const scr = await decorScreen(ops, l, e, decor);
    return [{ text: T(l, "మీ మాటల్లో ఫోన్ నంబర్లు, లింక్‌లు వద్దు. మళ్ళీ నింపండి.", "No phone numbers or links in your words, please. Fill it again.") }, ...(scr ? [scr] : [])];
  }
  return await afterDecor(n, u, e, decor, save, ctx);
}

async function afterDecor(n: string, u: TUser, e: TEvent, d: Decor, save: (p: Partial<TUser>) => Promise<void>, ctx: TempleCtx): Promise<Out[]> {
  const l = u.language, ops = ctx.ops;
  await ops.saveDecor!(e.id, d);
  const have = ops.photoCount ? await ops.photoCount(e.id) : 0;
  await save({ state: "dec_photos", state_data: { code: e.code } });
  const make = { id: `td:card:${e.code}`, title: T(l, "✅ కార్డు చేయండి", "✅ Make my card") };
  if (d.theme === "photo" && !have) return [{ text: T(l, "✅ ఎంపికలు ఉంచాం. 📷 ఇప్పుడు కార్డు నేపథ్యానికి మీ ఫోటో పంపండి.", "✅ Choices saved. 📷 Now send the photo for your card's background.") }];
  return [{ text: T(l, `✅ ఎంపికలు ఉంచాం.\n📷 ఫోటోలు చేర్చాలంటే ఇప్పుడే పంపండి (${MAX_PHOTOS} వరకు) — అవి పూర్తి పేజీలో కనిపిస్తాయి. లేదా కార్డు చేయండి.`,
    `✅ Choices saved.\n📷 To add photos, send them now (up to ${MAX_PHOTOS}) — they show on the full page. Or make the card.`), buttons: [make] }];
}

/** The card picture (by link, drawn by temple-card) with a forwardable caption, then Edit / Share / page. */
async function makeCard(n: string, u: TUser, e: TEvent, save: (p: Partial<TUser>) => Promise<void>, ctx: TempleCtx): Promise<Out[]> {
  const l = u.language, ops = ctx.ops;
  await save({ state: "menu", state_data: {} });
  const saved = ops.decor ? await ops.decor(e.id) : null;
  const d = decorOf(saved?.decor ?? {}).decor;
  const url = ops.cardUrl ? ops.cardUrl(e.share_token, saved?.version ?? 0) : null;
  const link = `https://wa.me/${ops.botNumber}?text=${encodeURIComponent(`TEMPLE ${e.code}`)}`;
  const page = ops.pageUrl ? ops.pageUrl(e.share_token) : null;
  const words = slokaText(d, l);
  const caption = `🛕 ${e.title}${words ? `\n\n${words.slice(0, 600)}` : ""}\n\n${T(l, "చేరడానికి నొక్కండి", "Tap to join")}: ${link}`.slice(0, 1000);
  const tail: Out = { text: T(l, `👆 ఈ కార్డును కుటుంబం, మిత్రులు, గ్రూపులకు ఫార్వర్డ్ చేయండి లేదా స్టేటస్‌లో పెట్టండి.${page ? `\n🖥️ పూర్తి పేజీ (ఫోటోలు, శ్లోకాలు): ${page}` : ""}`,
    `👆 Forward this card to family, friends and groups, or put it on your Status.${page ? `\n🖥️ Full page (photos, slokas): ${page}` : ""}`),
    buttons: [{ id: `td:dec:${e.code}`, title: T(l, "✏️ మార్చండి", "✏️ Change") }, { id: `td:dph:${e.code}`, title: T(l, "📷 ఫోటోలు", "📷 Photos") }, { id: `td:m:${e.code}`, title: T(l, "🗂️ కార్యక్రమం", "🗂️ Event") }] };
  if (!url) return [{ text: caption }, tail];
  return [{ image: { link: url, caption } }, tail];
}
