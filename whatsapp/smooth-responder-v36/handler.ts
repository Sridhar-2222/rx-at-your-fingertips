// smooth-responder v36 — chat only (owner, 30 Nov 2026: "keep those features which can be performed only on BOT and
// remove everything else"; medicine work stays away too). Role menu rows are chat words (TODAY, AUTO, HOSPITALS …),
// HOSPITALS <district> answers in chat (care.ts), no reply opens a page (/go links gone; chatonly.ts cuts any left).
// smooth-responder v35 — v34 + the chemist / distributor desk in chat (chemist.ts + migration wa_chemist_desk): TODAY,
// MONEY, DUES, STAFF (ADD), GST as counts and money only; numbers open that page signed in. No medicine or patient names.
// smooth-responder v29 — v28 plus jobs entirely in chat (wajobs.ts + migration 20261128155631_hj_wa_jobs): JOBS lists
// open jobs, a number shows one, APPLY sends the HEALTH JOBS profile to the employer, POST JOB posts in 4 steps,
// MY JOBS / SHORTLIST HJ-n / CLOSE JB-n for employers; phone + proof go to the employer only after the seeker says yes.
// smooth-responder v28 — v27 plus: during a ride, a driver's HEALTH JOBS / JOBS / RESUME / JOBS LOGIN / UNDO / HELP go to
// those services instead of being relayed to the passenger (owner test, 28 Nov 2026).
// smooth-responder v27 — v26 plus: linked numbers get the full menu (with their name), a JOBS / HEALTH JOBS line in the
// menu, and "Rx File Bank" renamed to "File Bank" in replies (owner, 28 Nov 2026).
// smooth-responder v34 — v33 + role menus (rolemenu.ts): the front-desk roles 1–6 open a WhatsApp list of that role's
// Bharose AI Store screens; each row sends a one-time signed-in /go link (wa_go_create). Patients get the WhatsApp
// account on the tap; business roles are offered LINK or "New account" (never made silently).
// smooth-responder v33 — v32 + real shop figures for menu items 3–6 and worker codes (real.ts). v31 — v29e + shop owner menu (bizmenu.ts, re-written from live v30) whose app items send signed-in /go links (owner only).
// smooth-responder v25 — v24 plus auto DRIVERS in chat (drivers.ts + auto repo migration 20261128060000_whatsapp_drivers): DRIVER menu
// with buttons (Go online by location, Accept / Skip offers, Arrived, PIN start, Complete ride), driver news from the timer, buttons in Out.
// smooth-responder v24 — v23 plus BharoSearch Health Jobs in chat (hjres.ts): HEALTH JOBS → details in any form
// (resume PDF / photo, typed, voice note, handwritten photo) read by Google AI → confirm → proof (must) → opening page.
// smooth-responder v23 — v22 plus the one-step Vault: a photo / PDF is saved at once (no question), UNDO, and a word
// from a paper's name or MY PAPERS + a number sends the file itself back (vault.ts handleVault / handleVaultFind).
// v22 — v21 plus: business licences / certificates (drug licence, GST) may be saved to the Vault.
// v21 — v20 plus the WhatsApp-only Vault (vault.ts): a photo / PDF → "Save?" → 1 makes the account for the number
// and stores the file (health papers refused); MY PAPERS lists them with 10-minute links.
// v20 — v19 plus jobs pages and Bharose AI Store words (jobs.ts + mx_wa_pages / mx_page): JOBS, a page word, VAULT.
// smooth-responder v19 — v18 plus JOIN DRIVER / JOIN AUTO / JOIN PATIENT (kajoin.ts + ka_join): a Karimnagar Auto member code and app link.
// smooth-responder v18 — v17 plus the scam guard (guard.ts + wa_guard): signal words from new, unlinked numbers (or
// flooding) flag the number in the database; a flagged or blocked number gets no action and no message until the owner clears it.
// smooth-responder v17 — v16 plus book-for-later (later.ts, ride_schedules), quick ride messages both ways
// (ride_messages: passenger replies → driver app; driver app → WhatsApp via the news timer) and REGISTER.
// smooth-responder v16 — v15 plus voice for every service (owner, 26 Nov 2026): a voice note is heard by Gemini
// (GEMINI_API_KEY; audio + a short instruction, no phone numbers) and handled as the words it became (bot.ts VoiceHook).
// smooth-responder v15 — v14 plus autos in chat (autos.ts): AUTO / voice note / location pin book an auto from the auto app's
// drivers; the database timer (auto_wa_kick_svc) POSTs with x-auto-notify = its Vault key (checked by auto_wa_key_ok) for ride news.
// smooth-responder v14 — v13 plus catalogue details in shop messages (shops.ts; bs_wa_shop / bs_wa_products return more columns).
// smooth-responder v13 — v12 plus BharoSearch shops in chat (shops.ts): SHOP / MYSHOP / shop words / owner photos.
// Product photos are copied to Meta's media storage (30 days); a free Google check refuses medicine photos.
// smooth-responder v11 — v10 plus Fingertip Seva in chat (seva.ts): SEVA / JOIN / 8 → find, join, list, free today.
// A Seva member's key is HMAC(SEVA_WA_SECRET, "seva-wa:" + number); without that secret, finding works and joining waits.
// smooth-responder v7 — v6 plus forward-to-save (links and notes → Bharose AI Store → Saved via wa_save_items).
// v6 — v5 plus account actions for LINKED numbers (ops.ts) through the service-role wa_* functions.
// Still fail-closed, idempotent, queued, and live replies OFF by default (WA_LIVE_SEND + WA_TEST_RECIPIENTS).
const PIN_REPLY = false as boolean;
import { intentOf, nextStatus, outBody, parsePayload, processPayload, verifyChallenge, verifySignature, type BotStore, type Lang, type Sender, type VoiceHook } from "./bot.ts";
import { handleOps, VAULT_MIME, type Ops, type Pending } from "./ops.ts";
import { handleSeva, phoneOf, type SevaKind, type SevaOps, type SevaState } from "./seva.ts";
import { handleShops, type Kept, type ShopOps, type ShopState } from "./shops.ts";
import { BOOK_TOKEN, driverMsgText, handleAutos, newsText, passengerHome, type AutoNews, type AutoOps, type Ride } from "./autos.ts";
import { driverNewsOut, handleDriver, type DriverNews, type DriverOps } from "./drivers.ts";
import { handleLater, type Draft, type LaterOps } from "./later.ts";
import { handleKaJoin, type KaJoinOps } from "./kajoin.ts";
import { handleJobs, type JobsOps } from "./jobs.ts";
import { handleVault, handleVaultFind, type Held, type Paper, type SaveOne, type VaultOps, type VaultState, VAULT_MIME as PAPER_MIME } from "./vault.ts";
import { handleMock, type MockOps, type MockState } from "./mock.ts";
import { handleHj, HJ_PROMPT, toProfile, FILE_MIME as HJ_MIME, type HjOps, type HjState } from "./hjres.ts";
import { specialNoticeBody, type SpecialDue } from "./special.ts";
import { handleWaJobs, type Job as WaJob, type JobsOps as WaJobsOps, type JobsState as WaJobsState, type Seeker as WaSeeker } from "./wajobs.ts";
import { isHeldStatus, signalsOf, type Signal } from "./guard.ts";
import { handleBizMenu, type BizMenuOps, type BizSession } from "./bizmenu.ts";
import type { EntryRow, StaffRow } from "./real.ts";
import type { Inbound, Out } from "./bot.ts";
import { CHEM_AI_ROW, CHEMIST_OPENS, chemistAi, isChemAi, isRxDeskWord, rxDesk, wantsChemAi, type ChemAiOps } from "./chemai.ts";
import { pharmaGate, pharmaOut, pharmaWord, pinOut, pinWord, type PharmaGate, type PharmaScreen } from "./pharma.ts";
import { type BizBotOps } from "./bizbot.ts"; // v105: bizOpen / handleBizBot kept in bizbot.ts but no longer called (X1)
/** v105 (X1): v102 Business menu button ids that may still sit in old chats. */
const BIZ_OLD_TAP = /^biz\.(menu|cat|catlink|ord|kh|sh|help|[por]\.[0-9a-f-]{36})$/;
import { CHEMIST_DESK_WORD, CHEMIST_MENU_WORD, ROLE_SCREENS, appScreen, familyScreen, homeMenu, homeTap, nityaScreen, roleFromWords, roleOf, roleScreen, screenButton, sosOut, bizOppOut } from "./homemenu.ts";
import { handleRoleMenu, rowTap, type RoleMenuOps } from "./rolemenu.ts";
import { cleanBody, hostsFrom } from "./chatonly.ts";
import { handleClasses, type LtOps } from "./classes.ts";
import { handleBiz, voiceAllowed, parseStaffReport, type BizOps } from "./bizvoice.ts";
import { speak as ttsSpeak } from "./tts.ts";
import { VOICE_TEST, voiceTestOut, uploadVoiceTest } from "./voicetest.ts";
import { handleKids, kidsActive, VOICE as KIDS_VOICE, type KidsOps, type KidsRow } from "./kids.ts";
import { FAILED as CIRCLE_FAILED, handleCircle, type CircleMe, type CircleOps } from "./circle.ts";
import { handleJobZone, type JzOps } from "./jobzone.ts";
import { AUTO_PAUSED } from "./homemenu.ts";
import { routeOf } from "./router.ts";
import { planEntry, roleMenu, employerAppOut, HI_WORDS, MENU_WORDS, needsPref, RUN_WORD, driverNotReady, jobPageOut, JOB_PAGE, businessOut, bizToolsOut, BUSINESS_PAGE, chemistOut, CHEMIST_PAGE, homeOut, HOME_PAGE, type EntryPref } from "./entry.ts";
import { handlePani, instantWorkList, jobsMenu, JOB_WORDS, NAUKRI_WORDS, type PnMe, type PnOps } from "./pani.ts";
import { boardOut, handleNeed, NB, type BoardRow, type NeedOps } from "./need.ts";
import { BO, handleBizOpp, type BoOps, type BoPost } from "./bizopp.ts";
import { FAILED as IC_FAILED, POSTED as IC_POSTED, handleCircles, helloOffer, isHello, type IcMe, type IcOps } from "./circles.ts";
import { handleTemple, type TempleOps, type TEvent, type Temple, type TUser } from "./temple.ts";
import { EMERGENCY_TYPES, handleCare, type CareOps, type Hospital } from "./care.ts";
/** v36: district names of the hospital directory, read once per warm instance. */
let districtCache: string[] | null = null;
/** v121: per warm instance — the voice model that answered last, and models resting after a failure (until ms). */
let voiceGood: string | undefined;
const voiceBad = new Map<string, number>();
import { handleChem, type AddResult, type ChemOps, type ChemRaw, type ChemShop, type ChemState } from "./chemist.ts";

export type Env = (k: string) => string | undefined;
export type QueueRow = { id: number; payload: unknown; attempts: number };
export type Deps = {
  /** v30/v31: shop owner menu (business name + code); v31 sends signed-in /go links. */
  bizmenu?: BizMenuOps;
  /** v34: role menus (rolemenu.ts). v36: every row is a chat word; nothing opens a page. */
  rolemenu?: RoleMenuOps;
  /** v36: HOSPITAL / ambulance in chat (care.ts): 108/102 and hospital phone numbers from the public directory. */
  care?: CareOps;
  /** v35: chemist / distributor desk in chat (TODAY, MONEY, DUES, STAFF, GST). */
  chem?: ChemOps;
  /** v89: mock interview in chat (mock.ts). */
  mock?: MockOps;
  kaJoin?: KaJoinOps;
  jobs?: JobsOps;
  /** v24: Health Jobs applications. */
  hj?: HjOps;
  /** v29: jobs entirely in chat (JOBS, APPLY, POST JOB, MY JOBS, SHORTLIST, CLOSE). */
  waJobs?: WaJobsOps;
  /** v46: Job Zone for job seekers (jobzone.ts). */
  jobzone?: JzOps;
  /** v21: WhatsApp-only Vault (optional so older deps still work). */
  vault?: VaultOps;
  enqueue(eventKey: string, payload: unknown): Promise<{ id: number } | "duplicate">;
  claim(id: number): Promise<QueueRow | null>;
  pending(limit: number): Promise<number[]>;
  finish(id: number): Promise<void>;
  fail(id: number, attempts: number, err: string): Promise<void>;
  archive(payload: unknown): Promise<void>; // whatsapp_inbox / whatsapp_status rows
  store: BotStore;
  /** v6: account actions (optional so v5-style deps without it still work: menus only). */
  ops?: Ops;
  /** v11: Fingertip Seva in chat (optional so older deps still work). */
  seva?: SevaOps;
  /** v13: BharoSearch shops in chat (optional so older deps still work). */
  shops?: ShopOps;
  /** v15: autos in chat, and the ride news the timer asks us to send. */
  autos?: AutoOps;
  autoNews?(): Promise<{ news: AutoNews; phoneNumberId: string | null }[]>;
  /** v15: is this the timer's key? (Vault fingertip_bot_secret, compared inside the database.) */
  newsKeyOk?(key: string): Promise<boolean>;
  /** v15 (26 Nov): the owner's reply list on /auto-live (wa_reply_ok: wa_reply_allow, or "answer everyone"). */
  replyOk?(n: string): Promise<boolean>;
  /** v69: remember a role the person picked on the Hi list (wa_roles; many roles per number). Best effort. */
  roleLog?(n: string, role: string): Promise<void>;
  /** v130: a new message starts — drop the per-message copies (waiting step). */
  newMessage?(): void;
  /** v87: Chemist AI entry (Hi row + chemist words) → Rx Desk. */
  chemai?: ChemAiOps;
  /** v134: Bharose Pharma bot-gateway (PIN and signed-in links); absent when PHARMA_BOT_GATEWAY_KEY is not set. */
  pharma?: PharmaGate;
  /** Dept 02: the Business menu in chat (bizbot.ts; wa_biz_* functions, migration 20261207120000). */
  bizbot?: BizBotOps;
  /** v71 (issue #516): the saved Bharose Auto / Bharose Jobs role for a WhatsApp number (wa_entry_prefs). Best effort. */
  entry?: { get(n: string): Promise<EntryPref | null>; set(n: string, p: EntryPref): Promise<void> };
  /** v100: a one-time signed-in link to a job work page (/work/me, /work/hire); makes the WhatsApp-only account first. */
  jobLink?: (n: string, path: string) => Promise<string | null>;
  /** v16: voice notes → words (Gemini). Optional: without it voice notes go to autos as before. */
  voice?: VoiceHook;
  /** v17: book for later (ride_schedules). */
  later?: LaterOps;
  /** v25: drivers do the ride in chat (auto_wa_driver_* functions), and the news the timer asks us to send them. */
  drivers?: DriverOps;
  /** v37: Stand Circle for drivers (stand_* functions), and keeping a driver's voice note for the stand wall. */
  /** v38: Kids' Corner (kids_* tables). */
  kids?: KidsOps;
  /** v84: Bharosa Universal Voice AI (bz_* functions). Everything inside is behind temple_flows 'bharose_voice_ai' (OFF unless a row is enabled). */
  biz?: BizOps;
  /** v84: words → mp3 → Meta media id for an audio reply; null = no key / cap / switch off. */
  speak?(text: string, lang: "te" | "hi" | "en", phoneNumberId: string | null): Promise<string | null>;
  /** v105: the VOICE TEST clip uploaded to Meta for this number id → media id, or null. */
  voiceClip?(phoneNumberId: string | null): Promise<string | null>;
  /** v43: Learn & Teach in chat (lt_wa_* functions): classes, asking to join, teacher card, announce, accept. */
  classes?: LtOps;
  circle?: CircleOps & { recording(n: string): Promise<boolean>; keep(n: string, mediaId: string, phoneNumberId: string | null): Promise<string | null> };
  /** v40: Interest Circles for everyone (ic_* functions); a voice note while Post is open goes on the circle wall. */
  /** v116: నాకు పని కావాలి — daily-work sign-up by taps (pn_*_svc). */
  pani?: PnOps;
  /** v120: పనివారు కావాలి — requests matched to nearby workers (pn_need, pn_offer and pn_share functions). */
  need?: NeedOps;
  /** v127: business opportunities (bo_* service-role functions). */
  bizopp?: BoOps;
  icircles?: IcOps & { posting(n: string): Promise<boolean>; keepVoice(n: string, mediaId: string, phoneNumberId: string | null): Promise<boolean> };
  /** v44: Temple Doorway (temple_* tables, service role only). */
  temple?: TempleOps;
  /** v46: messages queued by the Temple screen (blessing, praying, live now), each handed over once. */
  templeDue?(): Promise<{ row: { to_phone: string; body: string; code: string | null; kind: string }; phoneNumberId: string | null }[]>;
  specialDue?(): Promise<{ row: SpecialDue; phoneNumberId: string | null }[]>;
  /** v41: Interest Circles evening jobs (only people inside the free 24-hour window; once a day). */
  driverNews?(): Promise<{ news: DriverNews; phoneNumberId: string | null }[]>;
  /** v17: driver messages to deliver on WhatsApp (each returned once). */
  autoMsgs?(): Promise<{ phone: string; body: string; driver_name: string | null; phoneNumberId: string | null }[]>;
  /** v18: scam guard (wa_guard). check = record the signal words, get the number's status; held = flagged or blocked. */
  guard?: { check(n: string, signals: Signal[]): Promise<string>; held(n: string): Promise<boolean> };
  background(p: Promise<unknown>): void;
  log(event: string, data?: Record<string, unknown>): void;
};

export const MAX_BODY = 1_000_000;
export const MAX_ATTEMPTS = 8;
export const DEFAULT_APP_URL = "https://rx-fingertip.lovable.app";

/** v16/v17: how Gemini turns a voice note into the bot's own words (say), plus what it said about a later booking.
 *  The bot then handles it like typed text. now = current time (for "tomorrow morning"). */
export function voicePrompt(now: number): string {
  const d = new Date(now + 330 * 60_000);
  const day = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][d.getUTCDay()];
  const stamp = `${d.toISOString().slice(0, 16).replace("T", " ")} (${day})`;
  return [
    "You are the ears of a WhatsApp helper bot in Karimnagar, Telangana, India. The audio is a voice note in Telugu, English or a mix.",
    `Now in India: ${stamp}.`,
    'Reply with JSON only: {"heard": "<the exact words, in the script they were spoken>", "say": "<what the bot should treat it as>", "when": "", "to": "", "from": "", "for": ""}.',
    "Places (use exactly these names when one is meant): కోతిరాంపూర్, అలుగునూరు, బస్ స్టాండ్, సివిల్ హాస్పిటల్, కమాన్, హుస్నాబాద్.",
    "Rules for say:",
    "- Only a number (ఒకటి, రెండు, మూడు, three, 5 ...): the digits only, e.g. \"2\".",
    "- Wants an auto / ride now: \"ఆటో\" plus the destination if named, e.g. \"బస్ స్టాండ్ ఆటో\".",
    "- Only names one of the places (e.g. telling where they are now): just that place name, e.g. \"కమాన్\".",
    "- Wants an auto for a later time (tomorrow, evening, at 7 ...): \"LATER\", and fill when = \"YYYY-MM-DDTHH:MM\" in India time (morning = 07:00, afternoon = 13:00, evening = 18:00, night = 20:00 when no hour is said), to = destination place name, from = pickup place name, for = who will travel if it is someone else (e.g. \"అమ్మ\"). Leave a field \"\" when not said.",
    "- Cancel / stop this ride or step: \"రద్దు\".",
    "- Hello / menu / help: \"0\". English: \"ENGLISH\". Telugu: \"TELUGU\". Stop all messages: \"STOP\".",
    "- Workers, services, house rent, transport, join Seva: \"SEVA\". Make my shop: \"SHOP\". My shop: \"MYSHOP\". Demo shop: \"DEMO\". Hospital demo: \"HDEMO\". Hotel: \"HOTEL\". My bookings: \"MY BOOKINGS\". Register for the app: \"REGISTER\".",
    "- Medicines, tablets, prescriptions, medical bills or payments: \"order medicine\".",
    "- Anything else (a name, an area, a product with price, a message for the driver like \"నేను కింద ఉన్నాను\"): the heard words as they are.",
    "- If nothing clear was said: heard \"\" and say \"\".",
  ].join("\n");
}

/** v56-voice (1 Dec 2026): reads one Gemini generateContent reply for a voice note. Before this, any problem was a bare
 *  "voice_error" — live logs showed gemini-3.5-flash failing in 2.5 s (not a timeout), most likely a reply cut short at
 *  maxOutputTokens 400 because thinking tokens count against it. Now the reason is returned so it can be logged, and the
 *  JSON is taken from the first "{" to the last "}" (code fences or a stray word around it no longer break it). */
export type VoiceRead =
  | { ok: true; o: Record<string, unknown> }
  | { ok: false; why: "blocked" | "empty" | "cut" | "not_json"; finish?: string; thoughts?: number };
// deno-lint-ignore no-explicit-any
export function readVoiceReply(j: any): VoiceRead {
  const c = j?.candidates?.[0];
  const finish = typeof c?.finishReason === "string" ? c.finishReason : undefined;
  const thoughts = typeof j?.usageMetadata?.thoughtsTokenCount === "number" ? j.usageMetadata.thoughtsTokenCount : undefined;
  const meta = { ...(finish ? { finish } : {}), ...(thoughts !== undefined ? { thoughts } : {}) };
  if (!c) return { ok: false, why: j?.promptFeedback?.blockReason ? "blocked" : "empty", ...meta };
  const txt = String(((c.content?.parts ?? []) as { thought?: boolean; text?: string }[]).filter((x) => !x.thought).map((x) => x.text ?? "").join("")).trim();
  if (!txt) return { ok: false, why: finish === "MAX_TOKENS" ? "cut" : finish === "SAFETY" ? "blocked" : "empty", ...meta };
  const a = txt.indexOf("{"), b = txt.lastIndexOf("}");
  if (a >= 0 && b > a) {
    try {
      const o = JSON.parse(txt.slice(a, b + 1));
      if (o && typeof o === "object" && !Array.isArray(o)) return { ok: true, o: o as Record<string, unknown> };
    } catch { /* falls through */ }
  }
  return { ok: false, why: finish === "MAX_TOKENS" ? "cut" : "not_json", ...meta };
}

export async function sha256Hex(s: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export const mask = (n: string) => (n.length > 4 ? "…" + n.slice(-4) : "…");

// Live sending needs ALL of: WA_LIVE_SEND=true, an access token, and the recipient in WA_TEST_RECIPIENTS
// or (26 Nov) allowed by replyOk = the owner's list on /auto-live. A failing check counts as not allowed.
// v18: nothing goes to a number the guard holds (flagged or blocked), not even to WA_TEST_RECIPIENTS. A failing
// guard lookup does not hold (the guard must not silence the whole bot); it is logged.
export function makeSender(env: Env, log: Deps["log"], replyOk?: (n: string) => Promise<boolean>, held?: (n: string) => Promise<boolean>): Sender {
  const hosts = hostsFrom(env("APP_PUBLIC_URL"));
  return async (body0, phoneNumberId) => {
    // v36: chat only — any link to our own pages left in a reply is cut out before it is sent (chatonly.ts).
    const cleaned = cleanBody(body0, hosts);
    if (cleaned.cut) log("page_link_cut", { n: cleaned.cut });
    const body = cleaned.body as typeof body0;
    const to = String((body as { to?: string }).to ?? "");
    if (held && await held(to).catch(() => { log("guard_held_failed"); return false; })) { log("reply_held"); return { id: null, status: "held", error: null }; }
    const allow = (env("WA_TEST_RECIPIENTS") ?? "").split(",").map((x) => x.trim()).filter(Boolean);
    const token = env("WHATSAPP_ACCESS_TOKEN");
    const listed = allow.includes(to) || (env("WA_LIVE_SEND") === "true" && /^\d{6,15}$/.test(to) && !!replyOk && await replyOk(to).catch(() => false));
    if (env("WA_LIVE_SEND") !== "true" || !listed) { log("reply_dry_run", { to: mask(to) }); return { id: null, status: "dry_run", error: null }; }
    if (!token || !phoneNumberId) return { id: null, status: "failed", error: "not_configured" };
    const res = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(phoneNumberId)}/messages`, {
      method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const txt = await res.text();
    if (!res.ok) { log("reply_failed", { status: res.status }); return { id: null, status: "failed", error: `${res.status} ${txt.slice(0, 200)}` }; }
    const id = (JSON.parse(txt) as { messages?: { id: string }[] }).messages?.[0]?.id ?? null;
    log("reply_accepted", { to: mask(to) });
    return { id, status: "accepted", error: null };
  };
}

/** v18: record each message's signal words (never the text) and return the numbers the guard now holds.
 *  WA_TEST_RECIPIENTS (the owner's own test numbers) are not screened. A failing check holds nothing; it is logged. */
export async function screen(payload: unknown, deps: Deps, env: Env): Promise<Set<string>> {
  const held = new Set<string>();
  if (!deps.guard) return held;
  const tests = (env("WA_TEST_RECIPIENTS") ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  for (const m of parsePayload(payload).messages) {
    if (tests.includes(m.from) || held.has(m.from)) continue;
    const st = await deps.guard.check(m.from, signalsOf(`${m.text}\n${m.media?.caption ?? ""}`)).catch(() => { deps.log("guard_check_failed"); return "ok"; });
    if (isHeldStatus(st)) { held.add(m.from); deps.log("guard_held", { status: st }); }
  }
  return held;
}

/** v29d: true when a jobs / resume step is waiting for this number, so its numbers go there before the driver side.
 *  Driver buttons and location pins always stay with the driver. Only asked for numbers with a driver side. */
export async function jobsFirst(m: { from: string; text: string; kind: string }, deps: Pick<Deps, "drivers" | "waJobs" | "hj">): Promise<boolean> {
  if (!deps.drivers || m.kind === "location" || /^DRV_[A-Z]+(:|$)/.test(m.text.trim())) return false;
  const w = deps.waJobs ? await deps.waJobs.state(m.from).catch(() => null) : null;
  if (w?.st) return true;
  const h = deps.hj ? await deps.hj.state(m.from).catch(() => null) : null;
  return !!h?.hj;
}

/** v133r2: is a step waiting for this number? Unknown counts as waiting (fail closed): no check wired, a check that
 *  throws (at once or later), or one slower than PHARMA_BUSY_MS. */
export const PHARMA_BUSY_MS = 2500;
/** v133r4 (review 14 Dec): the role log may not hold up the Pharma button; it is waited for at most PHARMA_LOG_MS. */
export const PHARMA_LOG_MS = 1500;
export function pharmaBounded(p: Promise<unknown>, ms = PHARMA_LOG_MS): Promise<"ok" | "failed" | "slow"> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve("slow"), ms);
    p.then(() => resolve("ok"), () => resolve("failed")).finally(() => clearTimeout(timer));
  });
}
export function pharmaBusy(busy: ((n: string) => Promise<boolean>) | undefined, n: string, ms = PHARMA_BUSY_MS): Promise<boolean> {
  if (!busy) return Promise.resolve(true);
  return new Promise<boolean>((resolve) => {
    const timer = setTimeout(() => resolve(true), ms);
    Promise.resolve().then(() => busy(n)).then((b) => resolve(b === false ? false : true), () => resolve(true))
      .finally(() => clearTimeout(timer));
  });
}

export async function processRow(id: number, deps0: Deps, env: Env) {
  // v81: with the auto service paused, no auto, driver or later-booking flow is wired in (nothing is deleted).
  const deps: Deps = AUTO_PAUSED ? { ...deps0, autos: undefined, drivers: undefined, later: undefined } : deps0;
  const row = await deps.claim(id);
  if (!row) return;
  deps.newMessage?.();
  try {
    await deps.archive(row.payload);
    const appUrl = env("APP_PUBLIC_URL") || DEFAULT_APP_URL;
    const ops = deps.ops;
    const seva = deps.seva;
    const shops = deps.shops;
    const autos = deps.autos;
    const later = deps.later;
    const held = await screen(row.payload, deps, env);
    // v18: a held number's voice notes are not sent to the voice service either.
    const voice0: VoiceHook | undefined = deps.voice && held.size ? (m) => (held.has(m.from) ? Promise.resolve(null) : deps.voice!(m)) : deps.voice;
    // v24: inside a Health Jobs details step, a voice note is the person's own words (heard), not a bot command.
    const voice1: VoiceHook | undefined = voice0 && deps.hj ? async (m) => {
      const v = await voice0(m);
      if (!v || !v.heard) return v;
      const st = await deps.hj!.state(m.from).catch(() => null);
      if (st?.hj?.step === "details" || st?.hj?.step === "category" || st?.hj?.step === "sub" || st?.hj?.step === "edu" || st?.hj?.step === "exp") return { heard: v.heard, say: v.heard };
      // v29: inside a POST JOB step, a voice note is the answer (role, place, pay, details), not a bot command.
      const wj = deps.waJobs ? await deps.waJobs.state(m.from).catch(() => null) : null;
      return wj?.st?.a === "post" && wj.st.step !== "confirm" ? { heard: v.heard, say: v.heard } : v;
    } : voice0;
    // v37: while a driver's Stand Circle window is open (5 minutes after Stand wall), the next voice note is KEPT as audio
    // for the stand wall, not heard as words (nothing goes to the voice service).
    const circle = deps.circle;
    const kids = deps.kids;
    const icircles = deps.icircles;
    const voiceBase: VoiceHook | undefined = circle || kids || icircles ? async (m) => {
      // v38: inside a Kids' Corner game a child's voice note is cheered and never sent anywhere (a host's clip goes on).
      const ka = kids && m.media && !held.has(m.from) ? await kidsActive(m.from, kids) : null;
      if (ka === "kid") return { heard: "", say: KIDS_VOICE, quiet: true };
      if (ka === "host") return null;
      if (circle && m.media && !held.has(m.from) && await circle.recording(m.from).catch(() => false)) {
        const id = await circle.keep(m.from, m.media.id, m.phoneNumberId).catch(() => null);
        return { heard: "", say: id ? `CIRCLE_SAVED:${id}` : CIRCLE_FAILED, quiet: true };
      }
      // v40: Interest Circles — while Post is open (5 minutes), the next voice note goes on the circle wall as audio.
      if (icircles && m.media && !held.has(m.from) && await icircles.posting(m.from).catch(() => false)) {
        const ok = await icircles.keepVoice(m.from, m.media.id, m.phoneNumberId).catch(() => false);
        return { heard: "", say: ok ? IC_POSTED : IC_FAILED, quiet: true };
      }
      return voice1 ? voice1(m) : null;
    } : voice1;
    // v84: Bharosa Voice AI. A health business's customer never has a voice note sent to the voice service (it stays an
    // 'audio' message and bizvoice answers "please type"); inside a business chat (or for registered staff saying a report)
    // the heard words are the message, not a bot command. With the switch off none of this runs.
    const biz = deps.biz;
    const voice: VoiceHook | undefined = biz && voiceBase ? async (m) => {
      if (held.has(m.from) || !m.media || !(await biz.on().catch(() => false))) return voiceBase(m);
      if (!(await voiceAllowed(m.from, biz))) return null;
      const v = await voiceBase(m);
      if (!v || !v.heard || v.quiet) return v;
      const st = await biz.state(m.from).catch(() => null);
      if (st) return { heard: v.heard, say: v.heard };
      if (parseStaffReport(v.heard).ok && await biz.staffOf(m.from).catch(() => null)) return { heard: v.heard, say: v.heard };
      return v;
    } : voiceBase;
    // v52 refactor: the same test as the old `a || b || …` chain, as one list (order of the checks does not matter: no side effects).
    const anyService = [deps.biz, deps.jobzone, deps.temple, deps.classes, deps.pani, deps.need, deps.icircles, deps.kids, deps.circle, deps.care, deps.chem, deps.mock, deps.chemai, deps.bizbot, deps.rolemenu, deps.bizmenu, deps.drivers, deps.waJobs, deps.hj, deps.vault, deps.jobs, deps.kaJoin, deps.entry, ops, seva, shops, autos, later, deps.guard].some(Boolean);
    const hookInner = anyService ? async (m: Parameters<typeof handleOps>[0], lang: Lang) => {
      // v18: a held number starts nothing (no ride search, shop, Seva or Vault step) and gets no reply.
      if (held.has(m.from)) return null;
      // v34: a tap on a role-menu row ("rm.<role>.<n>") is only ever ours, so it wins over any waiting step.
      // v36: the row becomes its chat word (TODAY, AUTO, HOSPITAL …) and goes through the bot like a typed word.
      // v61: a tap on a Hi-list row ("hm.<what>") becomes the chat word of that service (homemenu.ts).
      if (m.text.trim() === "hm.fingertip" && !m.media) return appScreen(lang, appUrl);
      if (m.text.trim() === "hm.nitya" && !m.media) return nityaScreen(lang);
      if (m.text.trim() === "hm.family" && !m.media) return familyScreen(lang);
      const hw = homeTap(m, lang);
      // An old Hi-list row tap is handled exactly like the typed word (some modules, e.g. MY PAPERS, answer typed text only).
      if (hw) m = { ...m, text: hw, kind: "text" };
      if (deps.rolemenu) {
        const tap = await rowTap(m, lang, deps.rolemenu);
        if (tap && "reply" in tap) return tap.reply;
        if (tap) m = { ...m, text: tap.word };
      }
      // v71 (issue #516): Bharose Auto (AUTO) and Bharose Jobs (JOBS) entrances. The card shows only that service's two
      // roles; a tap saves the role for this number and runs that role's existing flow. Hi opens the saved role.
      // A database problem here steps aside and the rest of the bot answers as before.
      if (deps.entry && !m.media && (m.kind === "text" || m.kind === "interactive" || m.kind === "button")) {
        const txt = m.text.trim();
        // v115: a number a friend saved gets the circle invite on its first Hi, before the role list answers.
        if (icircles && isHello(txt)) { const off = await helloOffer(lang, icircles, m.from); if (off) return off; }
        const pref = needsPref(txt) ? await deps.entry.get(m.from).catch(() => null) : null;
        const ride = /^(auto|🛺|ఆటో|ఆటొ|ఆటో కావాలి)$/iu.test(txt) && deps.autos ? !!(await deps.autos.open(m.from).catch(() => null)) : false;
        const jw = /^(jobs?|ఉద్యోగాలు|ఉద్యోగం|జాబ్స్|జాబ్|naukri|hi|hello|hey|hai|hii|namaste|నమస్తే|హాయ్|హలో|switch|change|మార్చు|మార్చండి)$/iu.test(txt) ? await jobsFirst(m, deps).catch(() => false) : false;
        const plan = planEntry({ text: txt, media: false, lang, pref, rideOpen: ride, jobsWaiting: jw });
        if (plan?.kind === "reply") return plan.out;
        // v101: the Business door — one signed-in link to the business page; without a link, the page itself (sign-in there).
        if (plan?.kind === "business") {
          // v105 (owner X1 safety correction, 7 Dec 2026): everyone gets the one link — v102's chat menu (bizOpen) is no longer
          // called. Its code stays in bizbot.ts, unused, for the record and for rollback to v104.
          const link = deps.jobLink ? await deps.jobLink(m.from, BUSINESS_PAGE).catch((e) => { deps.log("biz_link_error", { e: String(e).slice(0, 120) }); return null; }) : null;
          return [businessOut(lang, link ?? `https://rx-fingertip.lovable.app${BUSINESS_PAGE}`), bizToolsOut(lang)];
        }
        // Universal entry (owner, 8 Dec 2026): Hi → one native button to the Bharose AI home, signed in when possible
        // (a new number gets its WhatsApp-only account first); without a link the public home opens (PIN there).
        if (plan?.kind === "home") {
          const link = deps.jobLink ? await deps.jobLink(m.from, HOME_PAGE).catch((e) => { deps.log("home_link_error", { e: String(e).slice(0, 120) }); return null; }) : null;
          return [homeOut(lang, link)];
        }
        // One loop (owner, Approve G): MY CHEMIST — a WhatsApp-only account if needed, then one signed-in link to My shops.
        if (plan?.kind === "chemist") {
          const link = deps.jobLink ? await deps.jobLink(m.from, CHEMIST_PAGE).catch((e) => { deps.log("chemist_link_error", { e: String(e).slice(0, 120) }); return null; }) : null;
          if (link) return [chemistOut(lang, link)];
          return [{ text: lang === "te" ? "ఇప్పుడు తెరవలేకపోయాం. మళ్ళీ ప్రయత్నించండి." : "Could not open this. Try again." }];
        }
        if (plan?.kind === "run") {
          if (plan.save) await deps.entry.set(m.from, { service: plan.service, role: plan.role }).catch((e) => deps.log("entry_save_error", { e: String(e).slice(0, 120) }));
          // v100: both job doors send one signed-in link to the work page; without a link the old screens still answer.
          // v117 (owner, 12 Dec 2026): the job-seeker door (JOBS word, old taps) now opens only the simple pani flow.
          if (plan.run === "jobs" && deps.pani) {
            const pn = await handlePani({ ...m, text: "PN_START" }, lang, deps.pani, undefined /* v121: details inside WhatsApp, no page (owner) */).catch((e) => { deps.log("pani_error", { e: String((e as Error)?.message ?? e).slice(0, 120) }); return undefined; });
            if (pn !== undefined) return pn;
          }
          if ((plan.run === "employer" || plan.run === "jobs") && deps.jobLink) {
            const r = plan.run === "employer" ? "employer" : "jobseeker";
            const link = await deps.jobLink(m.from, JOB_PAGE[r]).catch((e) => { deps.log("job_link_error", { e: String(e).slice(0, 120) }); return null; });
            if (link) return [jobPageOut(r, lang, link)];
          }
          if (plan.run === "employer") return [employerAppOut(lang, appUrl)];
          if (plan.run === "passenger") return [roleMenu(plan.run, lang)];
          const runM = { ...m, text: RUN_WORD[plan.run] };
          const ran = await runEntry(plan.run, runM, lang, deps);
          if (ran !== undefined) return ran;
          if (plan.run === "driver") return [driverNotReady(lang)];
          return [{ text: lang === "te" ? "ఇప్పుడు తెరవలేకపోయాం. మళ్ళీ ప్రయత్నించండి." : "Could not open this. Try again." }];
        }
      }
      // v51: the full-screen auto booking page's answer (flow token auto:book) is only ever the auto side's, so it skips
      // every waiting step of other services.
      if (autos && m.flow?.token === BOOK_TOKEN) { const fa = await handleAutos(m, lang, autos); if (fa !== undefined) return fa; }
      // v44: Temple Doorway (TEMPLE, TD- invite codes, td:* taps, and its own steps while one waits). A database
      // problem here never stops the rest of the bot.
      // v105 (X1): v102's Business menu no longer runs in chat. An old menu button (biz.*) tapped from an earlier message, or a
      // catalogue step left waiting, gets the one Business link instead; nothing the business typed is repeated or saved.
      if (deps.bizbot && !held.has(m.from)) {
        const oldTap = BIZ_OLD_TAP.test(m.text.trim());
        const waiting = oldTap ? null : await deps.bizbot.getState(m.from).catch(() => null);
        if (oldTap || waiting) {
          if (waiting) await deps.bizbot.clearState(m.from).catch((e) => deps.log("bizbot_error", { e: String((e as Error)?.message ?? e).slice(0, 120) }));
          const link = deps.jobLink ? await deps.jobLink(m.from, BUSINESS_PAGE).catch((e) => { deps.log("biz_link_error", { e: String(e).slice(0, 120) }); return null; }) : null;
          return [businessOut(lang, link ?? `https://rx-fingertip.lovable.app${BUSINESS_PAGE}`), bizToolsOut(lang)];
        }
      }
      const td = deps.temple ? await handleTemple(m, lang, deps.temple).catch((e) => { deps.log("temple_error", { e: String((e as Error)?.message ?? e).slice(0, 120) }); return undefined; }) : undefined;
      if (td !== undefined) return td;
      // v127: వ్యాపార అవకాశాలు (its words, BO_* taps, its one waiting post).
      const bo = deps.bizopp ? await handleBizOpp(m, lang, deps.bizopp).catch((e) => { deps.log("bizopp_error", { e: String((e as Error)?.message ?? e).slice(0, 120) }); return undefined; }) : undefined;
      if (bo !== undefined) return bo;
      // v120: పనివారు కావాలి (its words, ND_* taps, a worker's "నాకు X పని తెలుసు", its one waiting draft).
      const nd = deps.need ? await handleNeed(m, lang, deps.need).catch((e) => { deps.log("need_error", { e: String((e as Error)?.message ?? e).slice(0, 120) }); return undefined; }) : undefined;
      if (nd !== undefined) return nd;
      // v116: నాకు పని కావాలి (its words, PN_* taps, and its one waiting question). A database problem steps aside.
      const pn = deps.pani ? await handlePani(m, lang, deps.pani, undefined /* v121: details inside WhatsApp, no page (owner) */).catch((e) => { deps.log("pani_error", { e: String((e as Error)?.message ?? e).slice(0, 120) }); return undefined; }) : undefined;
      if (pn !== undefined) return pn;
      // v51: an answer from a full-screen page goes straight to the part of the bot that sent it (by its token), so a
      // step waiting elsewhere can never take it.
      if (m.flow) {
        const tk = m.flow.token;
        const pg = tk.startsWith("hj:") && deps.hj ? await handleHj(m, lang, deps.hj)
          : tk.startsWith("wj:") && deps.waJobs ? await handleWaJobs(m, lang, deps.waJobs)
          : tk.startsWith("kids:") && kids ? await handleKids(m, lang, kids)
          : tk.startsWith("ic:") && icircles ? await handleCircles(m, lang, icircles).catch(() => undefined)
          : tk.startsWith("lt:") && deps.classes ? await handleClasses(m, lang, deps.classes).catch((e) => { deps.log("lt_error", { err: String(e).slice(0, 120) }); return undefined; })
          : undefined;
        if (pg !== undefined) return pg;
      }
      // v36: hospital and ambulance numbers in chat (HOSPITAL [district or town], 7 on the front desk).
      const cr = deps.care ? await handleCare(m, lang, deps.care) : undefined;
      if (cr !== undefined) return cr;
      // v30/v31: a shop owner's menu (logged in by business name + code) comes first while its session lasts.
      const bm = deps.bizmenu ? await handleBizMenu(m, lang, deps.bizmenu) : undefined;
      if (bm !== undefined) return bm;
      // v35: the chemist desk (its words TODAY / MONEY / DUES / STAFF / GST, and its own numbers while its step waits).
      const ch = deps.chem ? await handleChem(m, lang, deps.chem) : undefined;
      if (ch !== undefined) return ch;
      // v37: Stand Circle (drivers: STAND, I'm here, Who's here, Stand wall, SHOUT, MY STAND). Before the driver side, so
      // these words are never relayed to a passenger; "here"/"who"/numbers stay the passenger's while a ride is on.
      const sc = circle ? await handleCircle(m, lang, circle) : undefined;
      if (sc !== undefined) return sc;
      // v43: Learn & Teach (CLASSES / KIDS CLASSES / TEACH, and its own waiting steps). Before Kids' Corner so
      // "KIDS CLASSES" is ours; a database problem here never stops the rest of the bot.
      const lt = deps.classes ? await handleClasses(m, lang, deps.classes).catch((e) => { deps.log("lt_error", { err: String(e).slice(0, 120) }); return undefined; }) : undefined;
      if (lt !== undefined) return lt;
      // v38: Kids' Corner (KIDS / PLAY, its games while one is open, children's photos cheered and never kept).
      const kc = kids ? await handleKids(m, lang, kids) : undefined;
      if (kc !== undefined) return kc;
      // v40: Interest Circles (CIRCLES list, Wall / Post / Jobs / Who, REPORT, TALK, and its own waiting steps only).
      // A database problem here never stops the rest of the bot.
      const ic = icircles ? await handleCircles(m, lang, icircles).catch(() => undefined) : undefined;
      if (ic !== undefined) return ic;
      // v29d: one number can hold many roles (driver, job seeker, employer…). The menu the person opened LAST wins:
      // while a jobs / resume step waits, its numbers and words go to it first, even for a registered driver
      // (a "1" in the Jobs menu is not "I'm coming" to a passenger). Driver buttons and location pins still go to the driver.
      const jobsWaiting = await jobsFirst(m, deps);
      // v25: a registered auto driver's menu, offers, ride steps and location pin come before the passenger autos below.
      if (!jobsWaiting) {
        const dr = deps.drivers ? await handleDriver(m, lang, deps.drivers) : undefined;
        if (dr !== undefined) return dr;
      }
      // v89: mock interview (MOCK, then its own steps while they wait). A database problem steps aside.
      const mk = deps.mock ? await handleMock(m, lang, deps.mock).catch((e) => { deps.log("mock_error", { e: String(e).slice(0, 120) }); return undefined; }) : undefined;
      if (mk !== undefined) return mk;
      // v46: Job Zone (JOBS / menu 9 home, job card, stickers, status lines, tips, HIRE HJ-n). A database problem steps aside.
      const jz = deps.jobzone ? await handleJobZone(m, lang, deps.jobzone).catch((e) => { deps.log("jobzone_error", { e: String(e).slice(0, 120) }); return undefined; }) : undefined;
      if (jz !== undefined) return jz;
      // v29: jobs in chat (explicit words from anywhere; its own steps only while they wait).
      const wj = deps.waJobs ? await handleWaJobs(m, lang, deps.waJobs) : undefined;
      if (wj !== undefined) return wj;
      // v24: Health Jobs first (HEALTH JOBS, and every message while its steps wait: files go to the resume, not the Vault).
      const hj = deps.hj ? await handleHj(m, lang, deps.hj) : undefined;
      if (hj !== undefined) return hj;
      // v29d: the jobs step let this one go (Hi, 0, a word it does not own) → the driver side gets it as before.
      if (jobsWaiting) {
        const dr = deps.drivers ? await handleDriver(m, lang, deps.drivers) : undefined;
        if (dr !== undefined) return dr;
      }
      const kj = deps.kaJoin ? await handleKaJoin(m, lang, deps.kaJoin) : undefined;
      if (kj !== undefined) return kj;
      // v20: JOBS / a jobs page word / VAULT (page words never clash with shop words; JOBS and VAULT are reserved).
      const jb = deps.jobs ? await handleJobs(m, lang, appUrl, deps.jobs) : undefined;
      if (jb !== undefined) return jb;
      // v17: a later booking in progress (or LATER / MY BOOKINGS / CANCEL BOOKING) comes first.
      const l = later ? await handleLater(m, lang, later) : undefined;
      if (l !== undefined) return l;
      // v15: autos first (AUTO, voice notes, location pins, a place number while a ride waits for one).
      const a = autos ? await handleAutos(m, lang, autos) : undefined;
      if (a !== undefined) return a;
      // v13: shops first (owner photos, SHOP / MYSHOP, shop words); it steps aside while another step is waiting.
      const b = shops ? await handleShops(m, lang, appUrl, shops) : undefined;
      if (b !== undefined) return b;
      // v21: photos / PDFs → Bharose AI Store (account made from the number on "1"); MY PAPERS. Shop owners' product
      // photos were taken by shops just above.
      const v = deps.vault ? await handleVault(m, lang, deps.vault) : undefined;
      if (v !== undefined) return v;
      const s = seva ? await handleSeva(m, lang, appUrl, seva) : undefined;
      if (s !== undefined) return s;
      // v23: a word from one of the person's paper names (PAN, GST …) sends that paper; bot words above win.
      const vf = deps.vault ? await handleVaultFind(m, lang, deps.vault) : undefined;
      if (vf !== undefined) return vf;
      // v36d: a number that has booked an auto before is a passenger: Hi asks where to, a place in its own words books.
      // v84: Bharosa Voice AI first (a no-op unless the switch is on and the number is in a business chat / is registered staff).
      if (deps.biz) {
        const bz = await handleBiz(m, lang, deps.biz).catch((e) => { deps.log("biz_error", { e: String((e as Error)?.message ?? e).slice(0, 120) }); return undefined; });
        if (bz !== undefined) return bz;
      }
      const ph = autos ? await passengerHome(m, lang, autos) : undefined;
      if (ph !== undefined) return ph;
      const o = ops ? await handleOps(m, lang, appUrl, ops) : undefined;
      if (o !== undefined) return o;
      // v34: nothing else took it, and it is a front-desk role choice (1–6 or the word) → that role's Vault menu.
      return deps.rolemenu ? await handleRoleMenu(m, lang, intentOf(m.text), deps.rolemenu) : undefined;
    } : undefined;
    // v66 (owner, 1 Dec 2026: "open every function with the feature name and calling screen, so that we land into the app screen"):
    // a tap on a Hi-list row answers as before AND adds one button named after that feature that opens its screen.
    const hook = hookInner ? async (m: Parameters<typeof handleOps>[0], lang: Lang) => {
      // v69: a tap on a role row — remember the role, then open that role's screen (a page button, or the one-time link its own chat word makes).
      // v87: "Hi Chemist AI" / "Hi Pujari" … (typed, spoken, or filled in by a wa.me link) counts as a tap on that row.
      const rid0 = m.media ? "" : (m.text || "").trim();
      // v130: one role per message — the route table (router.ts) first, then "Hi <role>" names, else the words as typed.
      const rid = routeOf(rid0) ?? roleFromWords(rid0) ?? rid0;
      // Explicit welcome/menu and Temple entry never traverse the legacy service chain.
      // STOP, opt-out and duplicate checks still happen in processPayload; the guard remains enforced here.
      if (!m.media && !m.flow && (m.kind === "text" || m.kind === "interactive" || m.kind === "button")) {
        // v121: "నాకు పని కావాలి" / "ఉద్యోగం కావాలి" / "job కావాలి" → the work list at once: fixed reply, no AI, and only
        // one small write (the waiting step, so a spoken work type after the list is still understood).
        if (deps.pani && JOB_WORDS.test(rid0.replace(/[.!।]+$/u, ""))) {
          if (held.has(m.from)) return null;
          // v122: known workers go straight to their work alerts; new ones get the work list.
          const pn = await handlePani({ ...m, text: "PN_START" }, lang, deps.pani, undefined).catch((e) => { deps.log("pani_error", { e: String((e as Error)?.message ?? e).slice(0, 120) }); return undefined; });
          if (pn !== undefined) return pn;
          return [instantWorkList(lang)];
        }
        if (deps.pani && NAUKRI_WORDS.test(rid0.replace(/[.!।]+$/u, ""))) return held.has(m.from) ? null : [jobsMenu(lang)];
        if (HI_WORDS.test(rid0) || MENU_WORDS.test(rid0) || rid0 === "ent.more") {
          return held.has(m.from) ? null : homeMenu(lang);
        }
        // v116: "నాకు పని కావాలి" row → the tap-only work sign-up, inside the chat.
        if ((rid === "hm.r.worker" || rid === "hm.r.jobseeker") && deps.pani) {
          if (held.has(m.from)) return null;
          const pn = await handlePani({ ...m, text: "PN_START" }, lang, deps.pani, undefined /* v121: details inside WhatsApp, no page (owner) */).catch((e) => { deps.log("pani_error", { e: String((e as Error)?.message ?? e).slice(0, 120) }); return undefined; });
          if (pn !== undefined) return pn;
        }
        // v125: work menu rows — qualified / professional jobs and emergency numbers.
        if (rid === "hm.r.job" && deps.pani) return held.has(m.from) ? null : [jobsMenu(lang)];
        if (rid === "hm.sos") return [sosOut(lang)];
        if (rid === "hm.r.bizopp") {
          if (deps.bizopp) { const bo = await handleBizOpp({ ...m, text: BO.start }, lang, deps.bizopp).catch(() => undefined); if (bo) return bo; }
          return [bizOppOut(lang)];
        }
        if (rid === "hm.r.needworker" && deps.need) {
          if (held.has(m.from)) return null;
          const nd = await handleNeed({ ...m, text: NB.start }, lang, deps.need).catch((e) => { deps.log("need_error", { e: String((e as Error)?.message ?? e).slice(0, 120) }); return undefined; });
          if (nd !== undefined) return nd;
        }
        if (rid === "hm.r.devotee") {
          if (held.has(m.from)) return null;
          // Viewing Temple is public. Registered members keep their existing one-time sign-in link.
          // Never enter a stale registration form or unrelated business/jobs workflow just to open the page.
          // Role logging is fire-and-forget: it must never delay or fail the entry.
          try { if (deps.roleLog) void Promise.resolve(deps.roleLog(m.from, "devotee")).catch(() => deps.log("role_log_failed", { role: "devotee" })); }
          catch { deps.log("role_log_failed", { role: "devotee" }); }
          // Lookups are bounded (1.5 s each): a slow database falls back to the public page instead of stalling the tap.
          const bounded = <T,>(f: () => Promise<T> | T): Promise<T | null> => new Promise<T | null>((res) => {
            const t = setTimeout(() => res(null), 1500);
            const done = (v: T | null) => { clearTimeout(t); res(v); };
            try { Promise.resolve(f()).then(done, () => done(null)); } catch { done(null); }
          });
          const user = deps.temple ? await bounded(() => deps.temple!.user(m.from)) : null;
          const link = user?.registered_at && deps.temple?.webLink
            ? await bounded(() => deps.temple!.webLink!(m.from, "space")) : null;
          const url = link ?? "https://rx-fingertip.lovable.app/temple/space";
          return [{
            text: lang === "te" ? "🛕 గుడి, యాత్రలు, సనాతన ధర్మం, సర్కిల్స్. కింద నొక్కండి." : "🛕 Temple, pilgrimage, dharma and circles. Tap below.",
            cta: { button: lang === "te" ? "Temple తెరవండి" : "Open Temple", url },
          }];
        }
      }
      // v105: VOICE TEST / వాయిస్ టెస్ట్ → one fixed voice clip (owner's test of audio through the bot).
      if (VOICE_TEST.test(rid0)) {
        const id = deps.voiceClip ? await deps.voiceClip(m.phoneNumberId).catch(() => null) : null;
        deps.log(id ? "voice_test_sent" : "voice_test_none");
        return voiceTestOut(lang === "en" ? "en" : "te", id);
      }
      // v133 (owner FINAL DECISION 14 Dec 2026): Bharose Pharma entries. STOCK / BILLING, the chemist words, the 💊 row and
      // "Hi <chemist word>" answer with ONE Bharose Pharma button and never fall back to the old Rx Desk destination.
      // Explicit = the 💊 row tap or "Hi <chemist word>" (a wa.me link / QR start word; roleFromWords turns both into
      // CHEM_AI_ROW): always answers, and a waiting step stays as it was (not cleared). A bare typed word is left to this
      // number's waiting step when one is waiting, when the check fails or throws, when no check is wired, or when the
      // check takes longer than PHARMA_BUSY_MS (fail closed, review 7690476574). Held numbers get nothing.
      const rxNamed = /\brx\s*desk\b|\brxdesk\b|ఆర్ఎక్స్ డెస్క్/iu.test(rid0) || CHEMIST_DESK_WORD.test(rid0) || isRxDeskWord(rid0);
      const explicitChem = rid === CHEM_AI_ROW && !rxNamed;
      const pharmaScreen: PharmaScreen | null = pharmaWord(rid0) ??
        (CHEMIST_OPENS === "pharma" && !rxNamed && (explicitChem || CHEMIST_MENU_WORD.test(rid0) || isChemAi(rid0)) ? "home" : null);
      // v134: "PIN" (whole message) → a one-use Bharose Pharma sign-in PIN for THIS sender's own number only.
      // A typed word: left to a waiting step exactly like STOCK / BILLING (fail closed).
      // v136 (owner, 14 Dec 2026: "New users will be scared ... Just cancel it"): PIN reply switched off; "PIN" is ordinary text.
      if (PIN_REPLY && !pharmaScreen && pinWord(rid0)) {
        if (held.has(m.from)) return null;
        if (!(await pharmaBusy(deps.chemai?.busy, m.from))) {
          if (!deps.pharma) { deps.log("pharma_pin_no_gate", {}); return [pinOut(lang, "error")]; }
          const pin = await deps.pharma.pin(m.from).then((p) => p, (e) => { deps.log("pharma_gate_error", { e: String((e as Error)?.message ?? e).slice(0, 80) }); return "error" as const; });
          deps.log("pharma_pin", { result: pin === "error" ? "error" : pin === null ? "null" : /^\d{6}$/.test(pin) ? "sent" : pin });
          return [pinOut(lang, pin)];
        }
        deps.log("pharma_pin_left_to_step", {});
      }
      if (pharmaScreen) {
        if (held.has(m.from)) return null;
        const waiting = explicitChem ? false : await pharmaBusy(deps.chemai?.busy, m.from);
        if (!waiting) {
          if (pharmaScreen === "home" && deps.roleLog) {
            const roleLog = deps.roleLog;
            const done = await pharmaBounded(Promise.resolve().then(() => roleLog(m.from, "chemist")));
            if (done !== "ok") deps.log(done === "slow" ? "role_log_slow" : "role_log_failed", { role: "chemist" });
          }
          // v134: STOCK / BILLING get a one-time signed-in link from the Pharma gateway; any failure → the plain link.
          let signed: string | undefined;
          if (pharmaScreen !== "home" && deps.pharma) {
            signed = await deps.pharma.link(m.from, pharmaScreen).then((r) => r.url, (e) => { deps.log("pharma_gate_error", { e: String((e as Error)?.message ?? e).slice(0, 80) }); return undefined; });
          }
          deps.log("pharma_link", { screen: pharmaScreen, signed: !!signed });
          return [pharmaOut(pharmaScreen, lang, signed)];
        }
        deps.log("pharma_word_left_to_step", { screen: pharmaScreen });
      }
      // RX / RX DESK (and, on rollback CHEMIST_OPENS = "rxdesk", the chemist words): the Rx Desk reply as before.
      if (!pharmaScreen && (CHEMIST_MENU_WORD.test(rid) || CHEMIST_DESK_WORD.test(rid))) {
        // v130 (speed + one role): the role log runs alongside, and the reply is Rx Desk alone.
        const logged = deps.roleLog ? deps.roleLog(m.from, "chemist").catch(() => deps.log("role_log_failed", { role: "chemist" })) : null;
        const busy = deps.chemai?.busy ? await deps.chemai.busy(m.from).catch(() => false) : false;
        const ai = deps.chemai && !busy && !held.has(m.from) ? await rxDesk(m.from, lang, deps.chemai).catch(() => null) : null;
        const page = ai ?? roleScreen("hm.r.chemist", lang, appUrl);
        await logged;
        if (page) return page;
      }
      // v87: Chemist AI words / row (on rollback) and RX DESK names → the Rx Desk reply.
      if (!pharmaScreen && rid && deps.chemai && !held.has(m.from) && await wantsChemAi(m.from, rid, deps.chemai)) {
        if (deps.roleLog) await deps.roleLog(m.from, "chemist").catch(() => deps.log("role_log_failed", { role: "chemist" }));
        return await rxDesk(m.from, lang, deps.chemai);
      }
      // v104: the 💊 My chemist row (or "Hi my chemist") is the MY CHEMIST word: one signed-in link to My shops.
      if (rid === "hm.r.mychemist" && deps.entry) {
        const mine = await hookInner({ ...m, text: "MY CHEMIST" }, lang).catch(() => null);
        if (mine != null) return mine;
      }
      // v101: "Hi Business" (typed, spoken or from a link) takes the Business door like the card button (signed-in link).
      if (rid === "hm.r.business" && deps.entry) {
        const biz = await hookInner({ ...m, text: "ent.b" }, lang).catch(() => null);
        if (biz != null) return biz;
      }
      const spec = ROLE_SCREENS[rid];
      if (spec) {
        const role = roleOf(rid)!;
        if (deps.roleLog) await deps.roleLog(m.from, role).catch(() => deps.log("role_log_failed", { role }));
        if (deps.entry && (role === "passenger" || role === "employer")) {
          const entryId = role === "passenger" ? "ent.a.p" : "ent.j.e";
          const menu = await hookInner({ ...m, text: entryId }, lang);
          // v74 (owner, 2 Dec 2026: "after Hi, give them the screen option with each role"): every role gets its screen button after the role buttons.
          const page = roleScreen(rid, lang, appUrl);
          return [...toOuts(menu), ...(page ?? [])];
        }
        let res: Out[] = [];
        if (spec.word) {
          const r = await hookInner({ ...m, text: spec.word }, lang).catch(() => null);
          res = toOuts(r);
          if (res.some((o) => o.list)) res = []; // a role word that fell through to the Hi list is not a screen
        }
        if (res.some((o) => o.cta)) return res;
        const page = roleScreen(rid, lang, appUrl);
        if (page) return page;
        return [{ text: lang === "te" ? spec.fallback![0] : spec.fallback![1] }];
      }
      const out = await hookInner(m, lang);
      const id = m.media ? "" : (m.text || "").trim();
      if (!id.startsWith("hm.")) return out;
      const extra = id === "hm.circle" ? await hookInner({ ...m, text: "SCREEN CIRCLE" }, lang).catch(() => null) : screenButton(id, lang, appUrl);
      if (!extra) return out;
      return [...toOuts(out), ...toOuts(extra)];
    } : undefined;
    const r = await processPayload(row.payload, deps.store, makeSender(env, deps.log, deps.replyOk, deps.guard?.held), appUrl, hook, voice, deps.speak);
    await deps.finish(id);
    deps.log("processed", { id, ...r });
  } catch (e) {
    await deps.fail(id, row.attempts + 1, String((e as Error).message).slice(0, 300));
    deps.log("process_error", { id, attempt: row.attempts + 1 });
  }
}

/** v71 (issue #516): the existing flow for one entrance role. Each runs the chat word that flow already answers. */
/** A hook answer as messages: a plain string is a text message (it must never sit raw inside an Out[] list). */
export function toOuts(r: string | Out | (string | Out)[] | null | undefined): Out[] {
  if (r == null) return [];
  return (Array.isArray(r) ? r : [r]).map((o) => typeof o === "string" ? { text: o } : o);
}

async function runEntry(run: keyof typeof RUN_WORD, m: Inbound, lang: Lang, deps: Deps): Promise<Out[] | undefined> {
  if (run === "auto") return deps.autos ? handleAutos(m, lang, deps.autos) : undefined;
  if (run === "driver") return deps.drivers ? handleDriver(m, lang, deps.drivers) : undefined;
  if (run === "jobs") {
    // v92 (owner): a job seeker sees the jobs straight away (4 of them), then the options.
    const list = deps.waJobs ? await handleWaJobs({ ...m, kind: "text", text: "JOB_LIST" }, lang, deps.waJobs).catch(() => undefined) : undefined;
    const home = deps.jobzone ? await handleJobZone(m, lang, deps.jobzone) : undefined;
    return list || home ? [...(list ?? []), ...(home ?? [])] : undefined;
  }
  if (run === "circles") return deps.icircles ? handleCircles(m, lang, deps.icircles) : undefined;
  if (run === "devotee" || run === "pujari") return deps.temple ? handleTemple(m, lang, deps.temple) : undefined;
  return deps.waJobs ? handleWaJobs(m, lang, deps.waJobs) : undefined;
}

/** v15: send each ride's news once (the database marks it told when it hands it over). */
export async function sendAutoNews(deps: Deps, env: Env) {
  if (!deps.autoNews) return;
  const send = makeSender(env, deps.log, deps.replyOk, deps.guard?.held);
  for (const { news, phoneNumberId } of await deps.autoNews()) {
    const text = newsText(news);
    if (!text || !/^\d{6,15}$/.test(news.phone)) continue;
    const r = await send({ messaging_product: "whatsapp", to: news.phone, type: "text", text: { body: text, preview_url: false } }, phoneNumberId);
    await deps.store.recordOutbound({ to: news.phone, kind: "alert", reply_to: `auto:${news.ride_id}:${news.event}`, wa_message_id: r.id, status: r.status, error: r.error });
    deps.log("auto_news", { event: news.event, status: r.status });
  }
  // v25: news for drivers working in chat (offers with buttons, closed offers, cancelled rides, passenger messages).
  if (deps.driverNews) {
    for (const { news, phoneNumberId } of await deps.driverNews()) {
      const o = driverNewsOut(news);
      const body = o ? outBody(o, news.phone) : null;
      if (!body) continue;
      const r = await send(body, phoneNumberId);
      await deps.store.recordOutbound({ to: news.phone, kind: "alert", reply_to: `autodrv:${news.kind}:${news.ride_id ?? crypto.randomUUID()}`, wa_message_id: r.id, status: r.status, error: r.error });
      deps.log("auto_driver_news", { kind: news.kind, status: r.status });
    }
  }
  // v26: weekly special-category count for chemists (a number only; the database hands each chemist over once a week).
  if (deps.specialDue) {
    for (const { row, phoneNumberId } of await deps.specialDue()) {
      const body = specialNoticeBody(row);
      if (!body) continue;
      const r = await send(body, phoneNumberId);
      await deps.store.recordOutbound({ to: row.phone, kind: "alert", reply_to: `special:${row.phone}:${new Date().toISOString().slice(0, 10)}`, wa_message_id: r.id, status: r.status, error: r.error });
      deps.log("special_weekly", { status: r.status });
    }
  }
  // v44: Circles live inside the Bharose AI Store and have no jobs (owner, 30 Nov 2026: "jobs is a page, circles is a vault");
  // the v41 evening jobs message is gone (cron rxf-ic-daily-jobs unscheduled). Jobs stay on main menu 9.
  // v46: Temple screen messages (blessing / praying to the uploader, "live now" to everyone who joined). Free-form, so they
  // reach a person only inside WhatsApp's 24-hour window, the same as the chat's own temple messages.
  if (deps.templeDue) {
    for (const { row, phoneNumberId } of await deps.templeDue().catch(() => [])) {
      if (!/^\d{6,15}$/.test(row.to_phone) || !row.body) continue;
      const btn = row.kind === "live" && row.code && /^TD-[A-Z0-9]{6}$/.test(row.code)
        ? [{ id: `td:watch:${row.code}`, title: "▶️ Watch / చూడండి" }, { id: `td:p:${row.code}`, title: "🙏 Pray / ప్రార్థన" }] : undefined;
      const body = outBody({ text: row.body, ...(btn ? { buttons: btn } : {}) }, row.to_phone);
      if (!body) continue;
      const r = await send(body, phoneNumberId);
      await deps.store.recordOutbound({ to: row.to_phone, kind: "alert", reply_to: `temple:${row.kind}:${crypto.randomUUID()}`, wa_message_id: r.id, status: r.status, error: r.error });
      deps.log("temple_screen_msg", { kind: row.kind, status: r.status });
    }
  }
  // v17: the driver's quick messages.
  if (!deps.autoMsgs) return;
  for (const x of await deps.autoMsgs()) {
    if (!/^\d{6,15}$/.test(x.phone)) continue;
    const r = await send({ messaging_product: "whatsapp", to: x.phone, type: "text", text: { body: driverMsgText(x.driver_name, x.body), preview_url: false } }, x.phoneNumberId);
    await deps.store.recordOutbound({ to: x.phone, kind: "alert", reply_to: `automsg:${crypto.randomUUID()}`, wa_message_id: r.id, status: r.status, error: r.error });
    deps.log("auto_msg", { status: r.status });
  }
}

export async function drain(deps: Deps, env: Env, first?: number) {
  if (first !== undefined) await processRow(first, deps, env);
  for (const id of await deps.pending(5)) if (id !== first) await processRow(id, deps, env);
}

export async function handle(req: Request, deps: Deps, env: Env): Promise<Response> {
  const url = new URL(req.url);
  if (req.method === "GET") {
    const c = verifyChallenge(url.searchParams, env("WHATSAPP_VERIFY_TOKEN"));
    deps.log(c ? "challenge_ok" : "challenge_rejected", { token_configured: !!env("WHATSAPP_VERIFY_TOKEN") });
    return c ? new Response(c, { status: 200, headers: { "content-type": "text/plain" } }) : new Response("forbidden", { status: 403 });
  }
  if (req.method !== "POST") return new Response("method not allowed", { status: 405 });
  // v15: ride news from the database timer (not from Meta). The key is checked against the database's Vault key.
  const newsKey = req.headers.get("x-auto-notify");
  if (newsKey !== null) {
    const ok = newsKey.length >= 32 && newsKey.length <= 200 && !!deps.newsKeyOk && await deps.newsKeyOk(newsKey).catch(() => false);
    if (!ok) { deps.log("auto_news_rejected"); return new Response("forbidden", { status: 403 }); }
    deps.background(sendAutoNews(deps, env));
    return new Response("ok");
  }
  const secret = env("WHATSAPP_APP_SECRET");
  if (!secret) { deps.log("rejected_no_app_secret"); return new Response("not configured", { status: 503 }); }
  const len = Number(req.headers.get("content-length") ?? "0");
  if (len > MAX_BODY) return new Response("too large", { status: 413 });
  const bytes = new Uint8Array(await req.arrayBuffer());
  if (bytes.length > MAX_BODY) return new Response("too large", { status: 413 });
  // Verify the signature on the exact bytes received, before decoding anything.
  if (!(await verifySignature(bytes, req.headers.get("x-hub-signature-256"), secret))) { deps.log("rejected_bad_signature"); return new Response("bad signature", { status: 401 }); }
  let raw: string;
  try { raw = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes); } catch { deps.log("rejected_bad_utf8"); return new Response("bad body", { status: 400 }); }
  let payload: unknown;
  try { payload = JSON.parse(raw); } catch { deps.log("rejected_bad_json"); return new Response("bad json", { status: 400 }); }
  let q: { id: number } | "duplicate";
  try { q = await deps.enqueue(await sha256Hex(raw), payload); } catch (e) {
    deps.log("enqueue_failed", { err: String((e as Error).message).slice(0, 120) });
    return new Response("retry", { status: 500 });
  }
  if (q === "duplicate") { deps.log("duplicate_delivery"); deps.background(drain(deps, env)); return new Response("ok"); }
  deps.log("queued", { id: q.id });
  deps.background(drain(deps, env, q.id));
  return new Response("ok");
}

// ---- Supabase wiring (only used when deployed) ----
// deno-lint-ignore no-explicit-any
export function supabaseDeps(db: any, background: (p: Promise<unknown>) => void, env?: Env): Deps {
  const must = <T extends { error: unknown }>(r: T) => { if (r.error) throw new Error(String((r.error as { message?: string }).message ?? r.error)); return r; };
  const log: Deps["log"] = (event, data = {}) => console.log(JSON.stringify({ fn: "smooth-responder", event, ...data }));
  // v130 (speed): the waiting step (wa_pending) was read up to 9 times for one message, once by each module. Now it is read
  // once per number and shared. Any write to it — or a link/unlink, which clears it in the database — drops the copy, a copy
  // is never older than 8 s, and processRow clears all copies before each message. Each caller gets its own clone.
  type PendingRow = { action: string; payload: Record<string, unknown>; expires_at: string };
  const pendingCache = new Map<string, { at: number; r: Promise<{ data: PendingRow | null; error: unknown }> }>();
  const pendingRead = async (n: string): Promise<{ data: PendingRow | null; error: unknown }> => {
    const hit = pendingCache.get(n);
    let p = hit && Date.now() - hit.at < 8_000 ? hit.r : null;
    if (!p) {
      p = Promise.resolve(db.from("wa_pending").select("action, payload, expires_at").eq("wa_number", n).maybeSingle()) as Promise<{ data: PendingRow | null; error: unknown }>;
      pendingCache.set(n, { at: Date.now(), r: p });
      p.then((r) => { if (r.error) pendingCache.delete(n); }, () => pendingCache.delete(n));
    }
    const r = await p;
    return { data: r.data ? structuredClone(r.data) : null, error: r.error };
  };
  const pendingTable = (n: string) => { pendingCache.delete(n); return db.from("wa_pending"); };
  // v48 + v51: WhatsApp Flow screens. temple_flows (server-only) maps a page name (temple_* and bharose_*) to its
  // published flow id; enabled=false or no row = the typed chat steps. Read at most once a minute per running copy,
  // so switching a page off takes effect quickly. Shared by the Temple, jobs, Kids, Circles and Learn & Teach pages.
  const flowCache = { at: 0, map: new Map<string, string>() };
  const flowIdOf = async (name: string): Promise<string | null> => {
    if (Date.now() - flowCache.at > 60_000) {
      const r = await db.from("temple_flows").select("name, flow_id").eq("enabled", true);
      if (r.error) { log("temple_flows_failed"); return null; }
      flowCache.map = new Map(((r.data ?? []) as { name: string; flow_id: string }[]).filter((x) => /^\d{6,25}$/.test(x.flow_id)).map((x) => [x.name, x.flow_id]));
      flowCache.at = Date.now();
    }
    return flowCache.map.get(name) ?? null;
  };
  const store: BotStore = {
    async claimEvent(id, from, kind) {
      const ins = await db.from("wa_events").insert({ wa_message_id: id, from_number: from, kind });
      if (!ins.error) return true;
      if (ins.error.code !== "23505") throw new Error(ins.error.message);
      const ex = must(await db.from("wa_events").select("processed_at, processing_error").eq("wa_message_id", id).single());
      return !ex.data.processed_at || !!ex.data.processing_error;
    },
    async finishEvent(id, intent, error) { must(await db.from("wa_events").update({ intent, processed_at: new Date().toISOString(), processing_error: error }).eq("wa_message_id", id)); },
    async getContact(n) { const r = must(await db.from("wa_contacts").select("opted_in, lang").eq("wa_number", n).maybeSingle()); return r.data ? { opted_in: r.data.opted_in, lang: (r.data.lang === "en" ? "en" : "te") as Lang } : null; },
    async upsertContact(n, c) {
      const now = new Date().toISOString();
      must(await db.from("wa_contacts").upsert({ wa_number: n, ...c, ...(c.opted_in === false ? { opted_out_at: now } : {}), last_inbound_at: now, updated_at: now }));
    },
    async recordOutbound(o) { must(await db.from("wa_outbound").upsert({ to_number: o.to, kind: o.kind, reply_to: o.reply_to, wa_message_id: o.wa_message_id, status: o.status, error: o.error, status_at: new Date().toISOString() }, { onConflict: "reply_to" })); },
    async applyStatus(s) {
      const r = must(await db.from("wa_outbound").select("status").eq("wa_message_id", s.id).maybeSingle());
      if (!r.data) return;
      const st = nextStatus(r.data.status, s.status);
      if (st !== r.data.status || s.error) must(await db.from("wa_outbound").update({ status: st, status_at: s.at ?? new Date().toISOString(), error: s.error }).eq("wa_message_id", s.id));
    },
  };
  const ops: Ops = {
    async whoami(n) {
      const r = must(await db.rpc("wa_whoami", { p_number: n }));
      const row = (r.data ?? [])[0];
      return { linked: !!row?.linked, first_name: row?.first_name ?? "" };
    },
    async claimLink(n, code) { pendingCache.delete(n); return must(await db.rpc("wa_claim_link", { p_number: n, p_code: code })).data; },
    async shopByCode(code) { return (must(await db.rpc("preview_join_code", { p_code: code })).data ?? [])[0]?.shop_name ?? null; },
    async unlink(n) { pendingCache.delete(n); return !!must(await db.rpc("wa_unlink_number", { p_number: n })).data; },
    async myShops(n) { return must(await db.rpc("wa_my_shops", { p_number: n })).data ?? []; },
    async submitPreorder(n, biz, request, items) { must(await db.rpc("wa_submit_preorder", { p_number: n, p_business: biz, p_request: request, p_items: items })); },
    async getPending(n) {
      const r = must(await pendingRead(n));
      if (!r.data || new Date(r.data.expires_at).getTime() < Date.now()) return null;
      return { action: r.data.action, ...r.data.payload } as Pending;
    },
    async setPending(n, p) {
      const { action, ...payload } = p;
      must(await pendingTable(n).upsert({ wa_number: n, action, payload, expires_at: new Date(Date.now() + 15 * 60_000).toISOString() }));
    },
    async clearPending(n) { must(await pendingTable(n).delete().eq("wa_number", n)); },
    async saveMedia(n, mediaId, mime, kind) {
      // Download from Meta with the business token, store in the person's OWN vault folder, then record it
      // through wa_add_record (same table rules as the app). Never sent to any AI.
      const token = env?.("WHATSAPP_ACCESS_TOKEN");
      if (!token) return "not_configured";
      if (!VAULT_MIME.includes(mime)) return "bad_type";
      const who = must(await db.rpc("wa_whoami", { p_number: n })).data?.[0];
      if (!who?.linked || !who.user_id) throw new Error("not_linked");
      const meta = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(mediaId)}`, { headers: { Authorization: `Bearer ${token}` } });
      if (!meta.ok) throw new Error(`media_meta_${meta.status}`);
      const info = await meta.json() as { url?: string; mime_type?: string; file_size?: number };
      if (!info.url || !/^https:\/\/[a-z0-9.-]+\.(fbsbx|facebook|whatsapp)\.(com|net)\//i.test(info.url)) throw new Error("media_url");
      if ((info.file_size ?? 0) > 10 * 1024 * 1024) return "too_big";
      const realMime = String(info.mime_type ?? mime).toLowerCase().split(";")[0]!.trim();
      if (!VAULT_MIME.includes(realMime)) return "bad_type";
      const file = await fetch(info.url, { headers: { Authorization: `Bearer ${token}` } });
      if (!file.ok) throw new Error(`media_get_${file.status}`);
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (bytes.length > 10 * 1024 * 1024) return "too_big";
      const record = crypto.randomUUID();
      const ext = realMime === "application/pdf" ? "pdf" : realMime.split("/")[1]!.replace("jpeg", "jpg");
      const path = `${who.user_id}/wa-${record}.${ext}`;
      must(await db.storage.from("patient-vault").upload(path, bytes, { contentType: realMime, upsert: false }));
      const label = kind === "prescription" ? "Prescription" : kind === "report" ? "Report" : "Document";
      const title = `${label} from WhatsApp ${new Date().toISOString().slice(0, 10)}`;
      try {
        must(await db.rpc("wa_add_record", { p_number: n, p_record: record, p_kind: kind, p_title: title, p_path: path }));
      } catch (e) {
        await db.storage.from("patient-vault").remove([path]);
        throw e;
      }
      log("vault_saved", { kind });
      return "saved";
    },
    newRequestId() { return crypto.randomUUID(); },
    async saveItems(n, items) {
      const r = must(await db.rpc("wa_save_items", { p_number: n, p_items: items }));
      const d = (r.data ?? {}) as { ids?: string[]; duplicates?: number };
      log("saved_items", { saved: d.ids?.length ?? 0, duplicates: d.duplicates ?? 0 });
      return { ids: d.ids ?? [], duplicates: d.duplicates ?? 0 };
    },
    async setItemCategory(n, ids, category) {
      return Number(must(await db.rpc("wa_set_saved_category", { p_number: n, p_ids: ids, p_category: category })).data ?? 0);
    },
  };
  // v11: Seva. The key never leaves the server; the database stores only its SHA-256 (ka_device), like the app's phone key.
  const sevaSecret = env?.("SEVA_WA_SECRET") ?? "";
  const ready = sevaSecret.length >= 32;
  const keyOf = async (n: string) => {
    if (!ready) throw new Error("seva_not_ready");
    const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(sevaSecret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const sig = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(`seva-wa:${n}`));
    return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
  };
  const seva: SevaOps = {
    ready,
    async state(n) {
      const r = must(await pendingRead(n));
      if (!r.data || new Date(r.data.expires_at).getTime() < Date.now()) return { seva: null, other: false };
      return r.data.action === "seva" ? { seva: r.data.payload as SevaState, other: false } : { seva: null, other: true };
    },
    async setState(n, st) {
      must(await pendingTable(n).upsert({ wa_number: n, action: "seva", payload: st, expires_at: new Date(Date.now() + 15 * 60_000).toISOString() }));
    },
    async clearState(n) { must(await pendingTable(n).delete().eq("wa_number", n).eq("action", "seva")); },
    async catalog() { return (must(await db.rpc("seva_catalog")).data ?? []) as SevaKind[]; },
    async me(n) {
      if (!ready) return null;
      const row = (must(await db.rpc("seva_wa_me", { p_key: await keyOf(n) })).data ?? [])[0];
      return row ? { code: row.code, name: row.name, area: row.area ?? null, free_today: !!row.free_today } : null;
    },
    async myListings(n) { return must(await db.rpc("seva_my_listings", { p_key: await keyOf(n) })).data ?? []; },
    async join(n, name, area) {
      const r = must(await db.rpc("seva_wa_join", { p_key: await keyOf(n), p_name: name, p_phone: phoneOf(n), p_area: area }));
      log("seva_joined");
      return String(r.data);
    },
    async list(n, kind, item, side, on) { must(await db.rpc("seva_listing_set", { p_key: await keyOf(n), p_kind: kind, p_item: item, p_side: side, p_on: on })); },
    async addItem(n, kind, label, side) { return String(must(await db.rpc("seva_add_item", { p_key: await keyOf(n), p_kind: kind, p_label: label, p_side: side })).data); },
    async people(kind, item, side) { return must(await db.rpc("seva_wa_people", { p_kind: kind, p_item: item, p_side: side, p_limit: 5 })).data ?? []; },
    async freeToday(n, on) { must(await db.rpc("seva_free_today", { p_key: await keyOf(n), p_on: on })); },
  };
  // v13: BharoSearch shops. Photos: download from Meta → (free Google photo check when a key is set) → upload to
  // Meta's media storage (kept 30 days; we store only the new media id and an expiry 29 days ahead).
  const metaGet = async (mediaId: string, token: string) => {
    const meta = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(mediaId)}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!meta.ok) throw new Error(`media_meta_${meta.status}`);
    const info = await meta.json() as { url?: string; mime_type?: string; file_size?: number };
    if (!info.url || !/^https:\/\/[a-z0-9.-]+\.(fbsbx|facebook|whatsapp)\.(com|net)\//i.test(info.url)) throw new Error("media_url");
    return info;
  };
  const photoCheck = async (bytes: Uint8Array, mime: string): Promise<Kept["check"]> => {
    const key = env?.("GEMINI_API_KEY") || env?.("GEMMA_API_KEY");
    if (!key) return "unsure"; // no key on the Edge Function: the owner confirms it is not a medicine
    let bin = ""; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    const prompt = "Look at this product photo from a small shop. Is the product a medicine or pharmaceutical/health product "
      + "(tablets, capsules, strips, syrup, injection, ointment, medical drops, prescription)? Answer with exactly one word: MEDICINE, NOT_MEDICINE or UNSURE.";
    for (const model of [env?.("FREE_AI_MODEL"), "gemini-3.8-flash", "gemini-3.5-flash-lite"].filter((x, i, a): x is string => !!x && a.indexOf(x) === i)) {
      try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": key }, signal: AbortSignal.timeout(20_000),
          body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }, { inline_data: { mime_type: mime, data: btoa(bin) } }] }],
            generationConfig: { maxOutputTokens: 10, temperature: 0, thinkingConfig: { thinkingLevel: "minimal" } } }),
        });
        if (!res.ok) { log("photo_check_status", { model, status: res.status }); continue; }
        // deno-lint-ignore no-explicit-any
        const j = await res.json() as any;
        const word = String((j?.candidates?.[0]?.content?.parts ?? []).filter((x: { thought?: boolean }) => !x.thought).map((x: { text?: string }) => x.text ?? "").join("")).toUpperCase();
        if (/NOT_MEDICINE|NOT MEDICINE/.test(word)) return "ok";
        if (/MEDICINE/.test(word)) return "medicine";
        return "unsure";
      } catch { log("photo_check_error", { model }); }
    }
    return "unsure";
  };
  const shopsOps: ShopOps = {
    botNumber: (env?.("BS_BOT_NUMBER") ?? "917842449808").replace(/\D/g, "") || "917842449808",
    async state(n) {
      const r = must(await pendingRead(n));
      if (!r.data || new Date(r.data.expires_at).getTime() < Date.now()) return { shop: null, other: false };
      return r.data.action === "shop" ? { shop: r.data.payload as ShopState, other: false } : { shop: null, other: true };
    },
    async setState(n, st) {
      must(await pendingTable(n).upsert({ wa_number: n, action: "shop", payload: st, expires_at: new Date(Date.now() + 15 * 60_000).toISOString() }));
    },
    async clearState(n) { must(await pendingTable(n).delete().eq("wa_number", n).eq("action", "shop")); },
    async me(n) { return (must(await db.rpc("bs_wa_me", { p_number: n })).data ?? [])[0] ?? null; },
    async create(n, name, area, kind, word) {
      const r = must(await db.rpc("bs_wa_create_shop", { p_number: n, p_name: name, p_area: area, p_kind: kind, p_word: word }));
      log("shop_created");
      return String(r.data);
    },
    async keepPhoto(mediaId, mime, phoneNumberId) {
      const token = env?.("WHATSAPP_ACCESS_TOKEN");
      if (!token || !phoneNumberId) return "not_configured";
      const info = await metaGet(mediaId, token);
      if ((info.file_size ?? 0) > 5 * 1024 * 1024) return "too_big";
      const realMime = String(info.mime_type ?? mime).toLowerCase().split(";")[0]!.trim();
      if (realMime !== "image/jpeg" && realMime !== "image/png") return "bad_type";
      const file = await fetch(info.url!, { headers: { Authorization: `Bearer ${token}` } });
      if (!file.ok) throw new Error(`media_get_${file.status}`);
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (bytes.length > 5 * 1024 * 1024) return "too_big";
      const check = await photoCheck(bytes, realMime);
      if (check === "medicine") { log("shop_photo_refused"); return { media_id: "", expires: "", check }; }
      const form = new FormData();
      form.append("messaging_product", "whatsapp");
      form.append("type", realMime);
      form.append("file", new Blob([bytes], { type: realMime }), realMime === "image/png" ? "product.png" : "product.jpg");
      const up = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(phoneNumberId)}/media`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: form });
      if (!up.ok) throw new Error(`media_upload_${up.status}`);
      const id = String((await up.json() as { id?: string }).id ?? "");
      if (!/^[0-9A-Za-z_-]{1,100}$/.test(id)) throw new Error("media_upload_id");
      return { media_id: id, expires: new Date(Date.now() + 29 * 86_400_000).toISOString(), check };
    },
    async addProduct(n, section, name, price, mediaId, expires) {
      const r = must(await db.rpc("bs_wa_add_product", { p_number: n, p_section: section, p_name: name, p_price_paise: price, p_media_id: mediaId, p_expires: expires }));
      log("shop_product_added");
      return String(r.data);
    },
    async myProducts(n) { return must(await db.rpc("bs_wa_my_products", { p_number: n })).data ?? []; },
    async hide(n, id) { return !!must(await db.rpc("bs_wa_hide_product", { p_number: n, p_product: id })).data; },
    async myRequests(n) { return must(await db.rpc("bs_wa_my_requests", { p_number: n })).data ?? []; },
    async shopByWord(word) { return (must(await db.rpc("bs_wa_shop", { p_word: word })).data ?? [])[0] ?? null; },
    async sections(shop) { return (must(await db.rpc("bs_wa_sections", { p_shop: shop })).data ?? []).map((x: { section: string; items: number }) => ({ section: x.section, items: Number(x.items) })); },
    async products(shop, section, offset) { return must(await db.rpc("bs_wa_products", { p_shop: shop, p_section: section, p_offset: offset })).data ?? []; },
    async request(customer, product) {
      const row = (must(await db.rpc("bs_wa_request", { p_customer: customer, p_product: product })).data ?? [])[0];
      if (!row) throw new Error("not_found");
      log("shop_request");
      return row;
    },
    photoUrl(path) {
      const base = (env?.("SUPABASE_URL") ?? "").replace(/\/$/, "");
      return `${base}/storage/v1/object/public/bs-photos/${path.split("/").map(encodeURIComponent).join("/")}`;
    },
  };
  // v15: autos. Rides live in public.ride_requests (auto app); the *_svc functions are service-role only.
  const rideOf = (r: { id?: string; status?: string; destination_name?: string | null; ride_code?: string } | null): Ride | null =>
    r && r.id ? { id: r.id, status: String(r.status), destination_name: r.destination_name ?? null, ride_code: String(r.ride_code ?? "") } : null;
  const autos: AutoOps = {
    async awaiting(n) { return rideOf(must(await db.rpc("awaiting_ride_svc", { p_passenger_phone: n })).data); },
    async open(n) { return rideOf(must(await db.rpc("open_ride_svc", { p_passenger_phone: n })).data); },
    async book(n, said, place) {
      const r = rideOf(must(await db.rpc("auto_wa_book_svc", { p_phone: n, p_transcript: said, p_destination: place })).data);
      if (!r) throw new Error("auto_book_failed");
      log("auto_booked", { place: place ?? "?" });
      return r;
    },
    async setPlace(id, place) { return rideOf(must(await db.rpc("set_destination_svc", { p_ride_id: id, p_destination: place })).data); },
    async search(id, lat, lng) {
      const rows = must(await db.rpc("start_search_svc", { p_ride_id: id, p_lat: lat, p_lng: lng })).data ?? [];
      log("auto_search", { drivers: rows.length });
      return rows.length;
    },
    async fromPlace(id, place) {
      const n = must(await db.rpc("auto_wa_pickup_svc", { p_ride_id: id, p_place: place })).data;
      log("auto_pickup_place", { place, drivers: n });
      return n === null || n === undefined ? null : Number(n);
    },
    async radiusKm() {
      const r = must(await db.from("dispatch_settings").select("search_radius_m").limit(1).maybeSingle());
      return Math.round(Number(r.data?.search_radius_m ?? 3000) / 100) / 10;
    },
    async isPassenger(n) {
      const r = must(await db.from("ride_requests").select("id").eq("passenger_phone", n).limit(1));
      return (r.data ?? []).length > 0;
    },
    async flowId(name) { return await flowIdOf(name); },
    async cancel(n) { return !!must(await db.rpc("cancel_by_phone_svc", { p_passenger_phone: n })).data?.ok; },
    async say(n, body) {
      const r = must(await db.rpc("auto_wa_ride_say_svc", { p_phone: n, p_body: body })).data ?? {};
      log("auto_say", { ok: !!r.ok });
      return { ok: !!r.ok, reason: r.reason };
    },
    async register(n, name) {
      const r = must(await db.rpc("auto_wa_register_svc", { p_phone: n, p_name: name })).data ?? {};
      log("auto_register", { ok: !!r.ok, new: !!r.new });
      return { ok: !!r.ok, code: r.code, new: !!r.new, reason: r.reason };
    },
    async hear(mediaId) {
      // Voice note → Telugu words with Sarvam (only when SARVAM_API_KEY is set). Short notes only (cost cap).
      const key = env?.("SARVAM_API_KEY"); const token = env?.("WHATSAPP_ACCESS_TOKEN");
      if (!key || !token) return null;
      try {
        const info = await metaGet(mediaId, token);
        if ((info.file_size ?? 0) > 200_000) return "";
        const file = await fetch(info.url!, { headers: { Authorization: `Bearer ${token}` } });
        if (!file.ok) return "";
        const bytes = new Uint8Array(await file.arrayBuffer());
        if (bytes.length > 200_000) return "";
        const mime = String(info.mime_type ?? "audio/ogg").split(";")[0]!.trim();
        const form = new FormData();
        form.append("file", new Blob([bytes], { type: mime }), "voice.ogg");
        form.append("model", "saaras:v4");
        form.append("language_code", "te-IN");
        const r = await fetch("https://api.sarvam.ai/speech-to-text", { method: "POST", headers: { "api-subscription-key": key }, body: form, signal: AbortSignal.timeout(15_000) });
        if (!r.ok) { log("auto_voice_status", { status: r.status }); return ""; }
        return String(((await r.json()) as { transcript?: string }).transcript ?? "").trim().slice(0, 300);
      } catch { log("auto_voice_error"); return ""; }
    },
  };
  // v16: voice for every service. Gemini hears the note and says what the bot should treat it as (the bot's own words).
  // Only the audio and this instruction are sent: no phone number, no name. Notes over ~1 MB (about a minute) are not sent.
  const voice: VoiceHook = async (m) => {
    const key = (env?.("GEMINI_API_KEY") ?? env?.("GEMMA_API_KEY") ?? "").trim();
    const token = env?.("WHATSAPP_ACCESS_TOKEN");
    if (!key || !token || !m.media) return null;
    const info = await metaGet(m.media.id, token);
    if ((info.file_size ?? 0) > 1_000_000) return { heard: "", say: "" };
    const file = await fetch(info.url!, { headers: { Authorization: `Bearer ${token}` } });
    if (!file.ok) return null;
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (bytes.length > 1_000_000) return { heard: "", say: "" };
    let bin = ""; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    const mime = String(info.mime_type ?? m.media.mime ?? "audio/ogg").split(";")[0]!.trim() || "audio/ogg";
    // v53d (1 Dec 2026, owner: "audio … getting delayed"): logs showed gemini-3-flash-preview failing and 3.8-flash 503 before
    // 3.5-flash answered (~35 s a voice note). The model that works goes first; each try waits at most 12 s.
    // v56-voice: 400 output tokens were too few once the model "thinks" (thinking tokens count against the limit, so the
    // JSON came back cut and every model failed); now 2048. Each failure logs why (timeout / http / cut / not_json …).
    const b64 = btoa(bin);
    // v121 (owner, 12 Dec 2026: "send voice first to whichever service is working"): with GROQ_API_KEY set (free tier),
    // Groq Whisper writes the words first (8 s at most) and the bot's own rules read them; Gemini only when that fails.
    const groq = (env?.("GROQ_API_KEY") ?? "").trim();
    if (groq) {
      const t0 = Date.now();
      try {
        const fd = new FormData();
        fd.append("file", new Blob([bytes], { type: mime }), "note.ogg");
        fd.append("model", env?.("GROQ_VOICE_MODEL") || "whisper-large-v3-turbo");
        fd.append("response_format", "json");
        const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", { method: "POST", headers: { Authorization: `Bearer ${groq}` }, body: fd, signal: AbortSignal.timeout(8_000) });
        if (res.ok) {
          const heard = String(((await res.json()) as { text?: string }).text ?? "").trim().replace(/[.!।]+$/u, "").slice(0, 500);
          log("voice_heard", { model: "groq", heard_chars: heard.length, understood: !!heard, ms: Date.now() - t0 });
          if (heard) return { heard, say: heard };
        } else log("voice_status", { model: "groq", status: res.status, ms: Date.now() - t0 });
      } catch (e) { log("voice_error", { model: "groq", why: String((e as { name?: string })?.name ?? "fetch"), ms: Date.now() - t0 }); }
    }
    // v121: a Gemini model that failed (busy, over the free limit, timeout) is skipped for 10 minutes; the last one that
    // answered goes first, so one slow model no longer adds 12 s to every voice note.
    const models = [env?.("VOICE_AI_MODEL"), voiceGood, "gemini-3.5-flash", "gemini-3.8-flash", "gemini-3-flash-preview"]
      .filter((x, i, a): x is string => !!x && a.indexOf(x) === i);
    const fresh = models.filter((x) => (voiceBad.get(x) ?? 0) < Date.now());
    for (const model of fresh.length ? fresh : models) {
      const t0 = Date.now();
      const bad = () => voiceBad.set(model, Date.now() + 10 * 60_000);
      try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": key }, signal: AbortSignal.timeout(12_000),
          body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: voicePrompt(Date.now()) }, { inline_data: { mime_type: mime, data: b64 } }] }],
            generationConfig: { maxOutputTokens: 2048, temperature: 0, responseMimeType: "application/json" } }),
        });
        if (!res.ok) { bad(); log("voice_status", { model, status: res.status, ms: Date.now() - t0 }); continue; }
        const r = readVoiceReply(await res.json());
        if (!r.ok) { bad(); log("voice_error", { model, why: r.why, finish: r.finish, thoughts: r.thoughts, ms: Date.now() - t0 }); continue; }
        voiceGood = model;
        const str = (k: string, max: number) => String(r.o[k] ?? "").trim().slice(0, max);
        const heard = str("heard", 500), say = str("say", 500);
        log("voice_heard", { model, heard_chars: heard.length, understood: !!say, later: say === "LATER", ms: Date.now() - t0 });
        const later = { when: str("when", 20), to: str("to", 40), from: str("from", 40), for: str("for", 40) };
        return say === "LATER" ? { heard, say, later } : { heard, say };
      } catch (e) {
        const name = (e as { name?: string })?.name;
        bad();
        log("voice_error", { model, why: name === "TimeoutError" || name === "AbortError" ? "timeout" : "fetch", ms: Date.now() - t0 });
      }
    }
    return null;
  };
  // v17: book for later. Rows live in public.ride_schedules; the auto_later_* functions are service-role only.
  const draftOf = (r: Record<string, unknown> | null): Draft | null => r && r.id ? {
    id: String(r.id), for_whom: (r.for_whom as string) ?? null, destination_name: (r.destination_name as string) ?? null,
    pickup_place: (r.pickup_place as string) ?? null, pickup_lat: r.pickup_lat == null ? null : Number(r.pickup_lat),
    pickup_lng: r.pickup_lng == null ? null : Number(r.pickup_lng), at: (r.at as string) ?? null } : null;
  const later: LaterOps = {
    now: () => Date.now(),
    async draft(n) { return draftOf(must(await db.rpc("auto_later_get_svc", { p_phone: n })).data); },
    async set(n, patch) {
      const d = draftOf(must(await db.rpc("auto_later_set_svc", { p_phone: n, p_patch: patch })).data);
      if (!d) throw new Error("later_set_failed");
      return d;
    },
    async confirm(n) {
      const d = draftOf(must(await db.rpc("auto_later_confirm_svc", { p_phone: n })).data);
      if (!d) throw new Error("later_confirm_failed");
      log("auto_later_booked");
      return d;
    },
    async cancel(n) { return Number(must(await db.rpc("auto_later_cancel_svc", { p_phone: n })).data ?? 0); },
    async drop(n) { return Number(must(await db.rpc("auto_later_drop_svc", { p_phone: n })).data ?? 0); },
    async list(n) { return ((must(await db.rpc("auto_later_list_svc", { p_phone: n })).data ?? []) as Record<string, unknown>[]).map(draftOf).filter((x): x is Draft => !!x); },
  };
  // v20: jobs pages for JOBS / page words (service role may read the page card and the active list).
  const jobs: JobsOps = {
    async page(word) {
      const p = must(await db.rpc("mx_page", { p_word: word })).data as { word: string; name: string; name_te: string | null; area: string | null; open_posts: number } | null;
      return p ? { word: p.word, name: p.name, name_te: p.name_te, area: p.area, open_posts: Number(p.open_posts) || 0 } : null;
    },
    async pages() {
      const rows = (must(await db.rpc("mx_wa_pages")).data ?? []) as { word: string; name: string; name_te: string | null; area: string | null; open_posts: number }[];
      return rows.map((r) => ({ ...r, open_posts: Number(r.open_posts) || 0 }));
    },
  };
  // v21: WhatsApp-only Vault. Files go Meta → customer-vault/<user>/wa-<uuid>.<ext> → wa_add_document; never to any AI.
  const VAULT_ACTIONS = ["vault_hold", "vault_pick"];
  const userOf = async (n: string) => (((must(await db.rpc("wa_whoami", { p_number: n })).data ?? []) as { linked: boolean; user_id: string | null }[])[0]?.user_id) ?? null;
  const vault: VaultOps = {
    async state(n) {
      const r = must(await pendingRead(n));
      if (!r.data || new Date(r.data.expires_at).getTime() < Date.now()) return { vault: null, other: false };
      return VAULT_ACTIONS.includes(r.data.action) ? { vault: r.data.payload as VaultState, other: false } : { vault: null, other: true };
    },
    async setPick(n, items) {
      const keep = items.slice(0, 10).map((p) => ({ id: p.id, title: p.title.slice(0, 120), mime: p.mime, created_at: p.created_at }));
      must(await pendingTable(n).upsert({ wa_number: n, action: "vault_pick", payload: { step: "pick", ids: keep.map((p) => p.id), items: keep }, expires_at: new Date(Date.now() + 15 * 60_000).toISOString() }));
    },
    async clear(n) { must(await pendingTable(n).delete().eq("wa_number", n).in("action", VAULT_ACTIONS)); },
    async account(n, name) {
      if (await userOf(n)) return { created: false };
      let uid = (must(await db.rpc("wa_auto_account_user", { p_number: n })).data as string | null) ?? null;
      let created = false;
      if (!uid) {
        const r = await db.auth.admin.createUser({ phone: n, phone_confirm: true, user_metadata: { source: "whatsapp", ...(name ? { full_name: name } : {}) } });
        if (r.error) log("wa_account_create_error", { err: String(r.error.message).slice(0, 120) });
        uid = r.data?.user?.id ?? ((must(await db.rpc("wa_auto_account_user", { p_number: n })).data as string | null) ?? null);
        if (!uid) throw new Error("wa_account_failed");
        created = !r.error;
      }
      must(await db.rpc("wa_auto_link", { p_number: n, p_user: uid }));
      log("wa_account", { created });
      return { created };
    },
    async save(n, f: Held, title): Promise<SaveOne> {
      const token = env?.("WHATSAPP_ACCESS_TOKEN");
      if (!token) throw new Error("not_configured");
      const uid = await userOf(n);
      if (!uid) throw new Error("not_linked");
      const info = await metaGet(f.id, token);
      if ((info.file_size ?? 0) > 10 * 1024 * 1024) return "too_big";
      const mime = String(info.mime_type ?? f.mime).toLowerCase().split(";")[0].trim();
      if (!PAPER_MIME.includes(mime)) return "bad_type";
      const got = await fetch(info.url!, { headers: { Authorization: `Bearer ${token}` } });
      if (!got.ok) throw new Error(`media_get_${got.status}`);
      const bytes = new Uint8Array(await got.arrayBuffer());
      if (bytes.length > 10 * 1024 * 1024) return "too_big";
      if (bytes.length < 1) return "bad_type";
      const ext = mime === "application/pdf" ? "pdf" : mime.split("/")[1].replace("jpeg", "jpg");
      const path = `${uid}/wa-${crypto.randomUUID()}.${ext}`;
      must(await db.storage.from("customer-vault").upload(path, bytes, { contentType: mime, upsert: false }));
      try {
        must(await db.rpc("wa_add_document", { p_number: n, p_path: path, p_mime: mime, p_size: bytes.length, p_title: title }));
      } catch (e) {
        await db.storage.from("customer-vault").remove([path]);
        if (String((e as Error).message).includes("vault_full")) return "limit";
        throw e;
      }
      log("vault_paper_saved", { pdf: mime === "application/pdf" });
      return "saved";
    },
    async papers(n) { return (must(await db.rpc("wa_my_documents", { p_number: n })).data ?? []) as Paper[]; },
    // v23: lookup by words in the paper's name; UNDO (own WhatsApp-saved paper from the last hour, checked in SQL).
    async find(n, words) { return (must(await db.rpc("wa_find_documents", { p_number: n, p_words: words })).data ?? []) as Paper[]; },
    async remove(n, id) {
      const path = must(await db.rpc("wa_delete_document", { p_number: n, p_doc: id })).data as string | null;
      if (!path) return false;
      const r = await db.storage.from("customer-vault").remove([path]);
      if (r.error) log("vault_remove_file_error", { err: String(r.error.message).slice(0, 120) });
      log("vault_paper_removed");
      return true;
    },
    async link(n, id) {
      const path = must(await db.rpc("wa_document_path", { p_number: n, p_doc: id })).data as string | null;
      if (!path) return null;
      const r = must(await db.storage.from("customer-vault").createSignedUrl(path, 600));
      return r.data?.signedUrl ?? null;
    },
  };
  // v38: Kids' Corner. kids_* tables are service-role only (migration 20261130120000_kids_corner). Only a HOST's clip is
  // ever downloaded (and re-uploaded to our number); children's photos, clips and voice notes are never fetched.
  // v84: Bharosa Voice AI storage (migration 20261204200000_bharosa_voice_ai; every function is service-role only).
  const bzRpc = async (fn: string, args: Record<string, unknown>) => must(await db.rpc(fn, args)).data;
  const bizOps: BizOps = {
    on: async () => !!(await flowIdOf("bharose_voice_ai")),
    healthVoice: async () => !!(await flowIdOf("bharose_voice_health")),
    site: () => String(env?.("APP_PUBLIC_URL") || ""),
    async open(word, phone) { const r = await bzRpc("bz_open", { p_word: word, p_phone: phone }); return r ? { biz: { id: r.id, word: r.word, name: r.name, kind: r.kind }, role: r.role } : null; },
    async staffOf(phone) { const r = await bzRpc("bz_staff_of", { p_phone: phone }); return r ? { biz: { id: r.id, word: r.word, name: r.name, kind: r.kind }, role: r.role } : null; },
    async state(phone) { return (await bzRpc("bz_state_get", { p_phone: phone })) ?? null; },
    async setState(phone, st) { await bzRpc("bz_state_set", { p_phone: phone, p_state: st }); },
    async kb(biz) { return ((await bzRpc("bz_kb_list", { p_biz: biz })) ?? []) as Awaited<ReturnType<BizOps["kb"]>>; },
    async addLead(biz, phone, kind, text, key) { const r = await bzRpc("bz_lead_add", { p_biz: biz, p_phone: phone, p_kind: kind, p_text: text, p_key: key }); return { id: Number(r?.id ?? 0), dup: !r || !!r.dup }; },
    async addReport(biz, phone, kind, paise, note, key) { const r = await bzRpc("bz_report_add", { p_biz: biz, p_phone: phone, p_kind: kind, p_paise: paise, p_note: note, p_key: key }); if (!r) throw new Error("not_staff"); return { id: Number(r.id), dup: !!r.dup }; },
    async addKb(biz, phone, topic, title, body) { return !!(await bzRpc("bz_kb_add", { p_biz: biz, p_phone: phone, p_topic: topic, p_title: title, p_body: body })); },
    async summary(biz, phone, day) { return (await bzRpc("bz_summary", { p_biz: biz, p_phone: phone, p_day: day })) ?? null; },
    async owners(biz) { return ((await bzRpc("bz_owners", { p_biz: biz })) ?? []) as string[]; },
    now: () => Date.now(),
  };
  // v84: audio reply = Sarvam TTS (only if SARVAM_API_KEY already exists AND temple_flows 'bharose_voice_reply' is on) → mp3 → our Meta media id.
  const speakOut = async (text: string, lang: "te" | "hi" | "en", pnid: string | null): Promise<string | null> => {
    const key = env?.("SARVAM_API_KEY")?.trim();
    const token = env?.("WHATSAPP_ACCESS_TOKEN");
    if (!key || !token || !pnid || !(await flowIdOf("bharose_voice_reply"))) return null;
    const r = await ttsSpeak(text, lang, key, { claim: async (n) => !!(await bzRpc("bz_tts_claim", { p_n: n, p_cap: 20000 })) });
    if (!r) { log("tts_none"); return null; }
    const form = new FormData();
    form.append("messaging_product", "whatsapp"); form.append("type", "audio/mpeg");
    form.append("file", new Blob([r.mp3 as BlobPart], { type: "audio/mpeg" }), "reply.mp3");
    const up = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(pnid)}/media`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: form });
    if (!up.ok) { log("tts_upload", { status: up.status }); return null; }
    const id = String((await up.json() as { id?: string }).id ?? "");
    log("tts_sent", { chars: r.chars, ms: r.ms });
    return /^[0-9A-Za-z_-]{1,100}$/.test(id) ? id : null;
  };
  const kidsOps: KidsOps = {
    flowId: flowIdOf, // v51: full-screen pages (temple_flows)
    async get(n) {
      const r = must(await db.from("kids_players").select("consent_at, nickname, state, day, plays").eq("phone", n).maybeSingle());
      return (r.data as KidsRow | null) ?? null;
    },
    async save(n, row) { must(await db.from("kids_players").upsert({ phone: n, ...row, updated_at: new Date().toISOString() })); },
    async remove(n) { must(await db.from("kids_players").delete().eq("phone", n)); log("kids_deleted"); },
    async clip() {
      const r = must(await db.from("kids_clips").select("title, kind, media_id").gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false }).limit(1).maybeSingle());
      return (r.data as { title: string; kind: "audio" | "video"; media_id: string } | null) ?? null;
    },
    async isHost(n) { return !!must(await db.from("kids_hosts").select("phone").eq("phone", n).maybeSingle()).data; },
    async keep(mediaId, phoneNumberId, kind) {
      const token = env?.("WHATSAPP_ACCESS_TOKEN");
      if (!token || !phoneNumberId) return null;
      const info = await metaGet(mediaId, token);
      if ((info.file_size ?? 0) > 16 * 1024 * 1024) return null;
      const mime = String(info.mime_type ?? "").toLowerCase().split(";")[0]!.trim();
      if (kind === "video" ? !/^video\/(mp4|3gpp)$/.test(mime) : !/^audio\/(ogg|mpeg|mp4|aac|amr)$/.test(mime)) return null;
      const file = await fetch(info.url!, { headers: { Authorization: `Bearer ${token}` } });
      if (!file.ok) return null;
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (bytes.length > 16 * 1024 * 1024) return null;
      const form = new FormData();
      form.append("messaging_product", "whatsapp");
      form.append("type", mime);
      form.append("file", new Blob([bytes], { type: mime }), kind === "video" ? "show.mp4" : "show.ogg");
      const up = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(phoneNumberId)}/media`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: form });
      if (!up.ok) { log("kids_clip_upload", { status: up.status }); return null; }
      const id = String((await up.json() as { id?: string }).id ?? "");
      return /^[0-9A-Za-z_-]{1,100}$/.test(id) ? id : null;
    },
    async addClip(n, title, kind, mediaId) {
      must(await db.from("kids_clips").insert({ host_phone: n, title: title.slice(0, 60), kind, media_id: mediaId }));
      log("kids_clip_added", { kind });
    },
  };
  // A voice note (≤1 MB audio) downloaded from Meta and uploaded again to our number, so it can be sent back as audio later
  // (Stand Circle wall v37, Interest Circles wall v40). v42: also a photo (≤5 MB JPG/PNG/WebP) or a video clip (≤16 MB MP4/3GP)
  // for the circle wall. Returns the new media id, or null.
  const KEEP = {
    audio: { max: 1024 * 1024, mime: /^audio\/(ogg|mpeg|mp4|aac|amr)$/, file: (m: string) => (m === "audio/ogg" ? "note.ogg" : "note.audio") },
    photo: { max: 5 * 1024 * 1024, mime: /^image\/(jpeg|png|webp)$/, file: (m: string) => (m === "image/png" ? "photo.png" : m === "image/webp" ? "photo.webp" : "photo.jpg") },
    video: { max: 16 * 1024 * 1024, mime: /^video\/(mp4|3gpp)$/, file: (m: string) => (m === "video/3gpp" ? "clip.3gp" : "clip.mp4") },
  } as const;
  async function keepMediaFile(mediaId: string, phoneNumberId: string | null, tag: string, kind: keyof typeof KEEP): Promise<string | null> {
    const token = env?.("WHATSAPP_ACCESS_TOKEN");
    if (!token || !phoneNumberId) return null;
    const k = KEEP[kind];
    const info = await metaGet(mediaId, token);
    if ((info.file_size ?? 0) > k.max) { log(`${tag}_too_big`); return null; }
    const mime = String(info.mime_type ?? "").toLowerCase().split(";")[0]!.trim() || (kind === "audio" ? "audio/ogg" : "");
    if (!k.mime.test(mime)) { log(`${tag}_type`); return null; }
    const file = await fetch(info.url!, { headers: { Authorization: `Bearer ${token}` } });
    if (!file.ok) throw new Error(`media_get_${file.status}`);
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (bytes.length > k.max) return null;
    const form = new FormData();
    form.append("messaging_product", "whatsapp");
    form.append("type", mime);
    form.append("file", new Blob([bytes], { type: mime }), k.file(mime));
    const up = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(phoneNumberId)}/media`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: form });
    if (!up.ok) { log(`${tag}_upload`, { status: up.status }); return null; }
    const id = String((await up.json() as { id?: string }).id ?? "");
    return /^[0-9A-Za-z_-]{1,100}$/.test(id) ? id : null;
  }
  const keepAudio = (mediaId: string, phoneNumberId: string | null, tag: string) => keepMediaFile(mediaId, phoneNumberId, tag, "audio");
  // v42: the voice note kept by the voice hook, waiting for the "IC_POSTED" turn of the same message (same instance).
  const icKept = new Map<string, { id: string; at: number }>();
  // v43: Learn & Teach. lt_wa_* functions are service-role only (migration 20261130170000_learn_teach_bot); each acts
  // as the number's own account, so the page's rules (no phones or fee words, children's promise, phones after YES) hold.
  const ltRpc = async (fn: string, args: Record<string, unknown>) => must(await db.rpc(fn, args)).data;
  const classes: LtOps = {
    flowId: flowIdOf, // v51: full-screen pages (temple_flows)
    async state(n) { return ((await ltRpc("lt_wa_state_get", { p_number: n })) ?? null) as Awaited<ReturnType<LtOps["state"]>>; },
    async setState(n, s) { await ltRpc("lt_wa_state_set", { p_number: n, p_state: s ?? {} }); },
    async browse(kids) { return ((await ltRpc("lt_wa_browse", { p_kids: kids, p_q: "" })) ?? []) as Awaited<ReturnType<LtOps["browse"]>>; },
    async my(n) { return ((await ltRpc("lt_wa_my", { p_number: n })) ?? null) as Awaited<ReturnType<LtOps["my"]>>; },
    async account(n, name) { await vault.account(n, name); },
    async saveTeacher(n, c, share) {
      await ltRpc("lt_wa_save_teacher", { p_number: n, p_name: c.name, p_kind: c.kind, p_subjects: c.subjects ?? [], p_town: c.town ?? null, p_kids_ok: !!c.kids, p_share_phone: share });
      log("lt_teacher_saved", { kids: !!c.kids });
    },
    async announce(n, a, kids, ages) {
      await ltRpc("lt_wa_announce", { p_number: n, p_kind: a.kind, p_title: a.title, p_when: a.when ?? null, p_for_kids: kids, p_age_from: ages?.[0] ?? null, p_age_to: ages?.[1] ?? null });
      log("lt_announced", { kids });
    },
    async remove(n, id) { await ltRpc("lt_wa_remove", { p_number: n, p_post: id }); },
    async ask(n, post, name, share) { const r = await ltRpc("lt_wa_ask", { p_number: n, p_post: post, p_name: name, p_share_phone: share }); log("lt_asked"); return r; },
    async answer(n, req, accept) { const r = await ltRpc("lt_wa_answer", { p_number: n, p_request: req, p_accept: accept }); log("lt_answered", { accept }); return r; },
  };
  // v44: Temple Doorway. temple_* tables are service-role only (migration temple_doorway). Only a video sent during the
  // Share-video step is downloaded and re-uploaded to our number (≤16 MB, MP4/3GP).
  const EV_COLS = "id, code, owner_phone_e164, title, event_type, status, is_public, youtube_url, video_media_id, temple_id, starts_at, expires_at, share_token, owner:temple_bot_users!temple_events_owner_phone_e164_fkey(display_name)";
  // deno-lint-ignore no-explicit-any
  const evOf = (r: any): TEvent => ({ ...r, owner_name: r?.owner?.display_name ?? null, owner: undefined });
  const nowIso = () => new Date().toISOString();
  const TD_ALPHA = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const rand = (len: number, alpha: string) => { const b = crypto.getRandomValues(new Uint8Array(len)); return Array.from(b, (x) => alpha[x % alpha.length]).join(""); };
  const templeOps: TempleOps = {
    botNumber: (env?.("BS_BOT_NUMBER") ?? "917842449808").replace(/\D/g, "") || "917842449808",
    async user(n) {
      const r = must(await db.from("temple_bot_users").select("phone_e164, display_name, role, language, state, state_data, registered_at, last_at").eq("phone_e164", n).maybeSingle());
      return (r.data as TUser | null) ?? null;
    },
    async saveUser(n, patch) { must(await db.from("temple_bot_users").upsert({ phone_e164: n, ...patch, updated_at: nowIso() })); },
    async removeUser(n) { must(await db.from("temple_bot_users").delete().eq("phone_e164", n)); log("temple_deleted"); },
    async createEvent(e) {
      for (let i = 0; i < 5; i++) {
        const code = `TD-${rand(6, TD_ALPHA)}`;
        const share_token = rand(32, "0123456789abcdef");
        const r = await db.from("temple_events").insert({ ...e, code, share_token, mode: "normal" }).select(EV_COLS).single();
        if (!r.error) { log("temple_event", { type: e.event_type, pub: e.is_public }); return evOf(r.data); }
        if (r.error.code !== "23505") throw new Error(r.error.message);
      }
      throw new Error("temple_code_clash");
    },
    async updateEvent(id, patch) { must(await db.from("temple_events").update({ ...patch, updated_at: nowIso() }).eq("id", id)); },
    async event(code) {
      const r = must(await db.from("temple_events").select(EV_COLS).eq("code", code).maybeSingle());
      return r.data ? evOf(r.data) : null;
    },
    async myEvents(n) {
      const r = must(await db.from("temple_events").select(EV_COLS).eq("owner_phone_e164", n).order("created_at", { ascending: false }).limit(9));
      return (r.data ?? []).map(evOf);
    },
    async liveEvents() {
      const r = must(await db.from("temple_events").select(EV_COLS).eq("is_public", true).eq("status", "live").gt("expires_at", nowIso()).order("updated_at", { ascending: false }).limit(9));
      return (r.data ?? []).map(evOf);
    },
    async joinedEvents(n) {
      const j = must(await db.from("temple_invites").select("event_id").eq("phone_e164", n).order("joined_at", { ascending: false }).limit(30));
      const ids = (j.data ?? []).map((x: { event_id: string }) => x.event_id);
      if (!ids.length) return [];
      const r = must(await db.from("temple_events").select(EV_COLS).in("id", ids).neq("status", "cancelled").gt("expires_at", nowIso()).order("created_at", { ascending: false }).limit(9));
      return (r.data ?? []).map(evOf);
    },
    async join(eventId, n) {
      const c = must(await db.from("temple_invites").select("event_id", { count: "exact", head: true }).eq("event_id", eventId));
      if ((c.count ?? 0) >= 500) return;
      must(await db.from("temple_invites").upsert({ event_id: eventId, phone_e164: n }, { onConflict: "event_id,phone_e164", ignoreDuplicates: true }));
    },
    async joined(eventId, n) { return !!must(await db.from("temple_invites").select("event_id").eq("event_id", eventId).eq("phone_e164", n).maybeSingle()).data; },
    async invitees(eventId) {
      const r = must(await db.from("temple_invites").select("phone_e164").eq("event_id", eventId).limit(500));
      return (r.data ?? []).map((x: { phone_e164: string }) => x.phone_e164);
    },
    async act(eventId, n, action, note) { must(await db.from("temple_participation").insert({ event_id: eventId, watcher_phone_e164: n, action, note: note ?? null })); },
    async countActs(eventId, action) {
      const r = must(await db.from("temple_participation").select("id", { count: "exact", head: true }).eq("event_id", eventId).eq("action", action));
      return r.count ?? 0;
    },
    async actsSince(n, action, sinceIso, eventId) {
      let q = db.from("temple_participation").select("id", { count: "exact", head: true }).eq("watcher_phone_e164", n).eq("action", action).gte("created_at", sinceIso);
      if (eventId) q = q.eq("event_id", eventId);
      return must(await q).count ?? 0;
    },
    async blessings(eventId) {
      const r = must(await db.from("temple_participation").select("note, created_at, who:temple_bot_users!temple_participation_watcher_fkey(display_name)").eq("event_id", eventId).eq("action", "blessing").order("created_at", { ascending: false }).limit(15));
      // deno-lint-ignore no-explicit-any
      return (r.data ?? []).map((x: any) => ({ name: x.who?.display_name ?? null, note: String(x.note ?? ""), at: x.created_at }));
    },
    async addTemple(t) { return must(await db.from("temple_temples").insert(t).select("id, name, town, lat, lng, added_by").single()).data as Temple; },
    async temples() { return (must(await db.from("temple_temples").select("id, name, town, lat, lng, added_by").eq("hidden", false).order("created_at", { ascending: false }).limit(9)).data ?? []) as Temple[]; },
    async templesBy(n) { return must(await db.from("temple_temples").select("id", { count: "exact", head: true }).eq("added_by", n)).count ?? 0; },
    async temple(id) { return (must(await db.from("temple_temples").select("id, name, town, lat, lng, added_by").eq("id", id).maybeSingle()).data as Temple | null) ?? null; },
    // v54 Pujari (migration 20261201121000_temple_pujari): one private function does every action and its checks.
    async pujari(n, op, temple, args) { return must(await db.rpc("temple_pj_do", { p_phone: n, p_op: op, p_temple: temple, p_args: args })).data; },
    async groups(n, op, group, args) { return must(await db.rpc("temple_group_wa", { p_phone: n, p_op: op, p_group: group, p_args: args })).data; },
    async keepVideo(mediaId, phoneNumberId) { return await keepMediaFile(mediaId, phoneNumberId, "temple_video", "video"); },
    // v46: one-time Temple screen link (temple_web_link_svc keeps only the code's hash; 15 minutes, single use).
    async webLink(n, path) {
      const code = must(await db.rpc("temple_web_link_svc", { p_number: n })).data as string | null;
      if (!code || !/^[0-9a-f]{24}$/.test(code)) return null;
      const site = (env?.("APP_PUBLIC_URL") || "https://rx-fingertip.lovable.app").replace(/\/+$/, "");
      log("temple_web_link");
      return path === "ananda" ? `${site}/ananda?c=${code}` : `${site}/temple${path === "space" ? "/space" : ""}?c=${code}`;
    },
    // Owner shortcut: a one-time signed-in /go link to a listed app page (wa_go_create; same link the shop menu uses).
    async goLink(n, path) {
      const code = must(await db.rpc("wa_go_create", { p_number: n, p_path: path })).data as string | null;
      if (!code) return null;
      const site = (env?.("APP_PUBLIC_URL") || "https://rx-fingertip.lovable.app").replace(/\/+$/, "");
      log("wa_go_link", { made: true, path });
      return `${site}/go/${code}`;
    },
    // v48: WhatsApp Flow screens. temple_flows (server-only) maps a screen to its published flow id; enabled=false or no
    // row = the typed steps. Read at most once a minute per running copy, so switching a screen off takes effect quickly.
    async flowId(name) { return await flowIdOf(name); },
    // v51: Decorate & share (temple_decor / temple_decor_photos, private bucket temple-media; migration 20261201031816).
    async decor(eventId) {
      const r = must(await db.from("temple_decor").select("decor, version").eq("event_id", eventId).maybeSingle()).data as { decor: Record<string, unknown>; version: number } | null;
      return r ?? null;
    },
    async saveDecor(eventId, d) {
      const old = must(await db.from("temple_decor").select("version").eq("event_id", eventId).maybeSingle()).data as { version: number } | null;
      const version = (old?.version ?? 0) + 1;
      must(await db.from("temple_decor").upsert({ event_id: eventId, decor: d, version, updated_at: nowIso() }));
      log("temple_decor_saved");
      return version;
    },
    async photoCount(eventId) { return must(await db.from("temple_decor_photos").select("id", { count: "exact", head: true }).eq("event_id", eventId)).count ?? 0; },
    async keepPhoto(eventId, mediaId, _pnid) {
      const token = env?.("WHATSAPP_ACCESS_TOKEN");
      if (!token) return "bad";
      if ((must(await db.from("temple_decor_photos").select("id", { count: "exact", head: true }).eq("event_id", eventId)).count ?? 0) >= 5) return "limit";
      const info = await metaGet(mediaId, token);
      const mime = String(info.mime_type ?? "").toLowerCase().split(";")[0]!.trim();
      if (!/^image\/(jpeg|png|webp)$/.test(mime) || (info.file_size ?? 0) > 5 * 1024 * 1024) { log("temple_photo_type"); return "bad"; }
      const file = await fetch(info.url!, { headers: { Authorization: `Bearer ${token}` } });
      if (!file.ok) return "bad";
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (bytes.length > 5 * 1024 * 1024) return "bad";
      const path = `${eventId}/${crypto.randomUUID()}.${mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg"}`;
      const up = await db.storage.from("temple-media").upload(path, bytes, { contentType: mime, upsert: false });
      if (up.error) { log("temple_photo_upload", { e: up.error.message.slice(0, 80) }); return "bad"; }
      const ins = await db.from("temple_decor_photos").insert({ event_id: eventId, path, mime, sort: Date.now() % 1_000_000_000 });
      if (ins.error) { await db.storage.from("temple-media").remove([path]); return /photo_limit/.test(ins.error.message) ? "limit" : "bad"; }
      log("temple_photo_kept");
      return "ok";
    },
    cardUrl(token, version) {
      const base = (env?.("SUPABASE_URL") ?? "").replace(/\/+$/, "");
      return /^https:\/\/[a-z0-9.-]+$/.test(base) && /^[0-9a-f]{32,64}$/.test(token) ? `${base}/functions/v1/temple-card?t=${token}&card=1&v=${version}` : null;
    },
    // v51b: the decorated page is published (1 Dec 2026), so its link always goes with the card.
    pageUrl(token) {
      const site = (env?.("APP_PUBLIC_URL") || "https://rx-fingertip.lovable.app").replace(/\/+$/, "");
      return /^[0-9a-f]{32,64}$/.test(token) ? `${site}/temple?d=${token}` : null;
    },
    playerUrl(token) {
      const base = (env?.("TEMPLE_PLAYER_URL") ?? "").trim();
      return /^https:\/\/[^\s?#]+$/.test(base) ? `${base}?t=${encodeURIComponent(token)}` : null;
    },
  };
  // v40: Interest Circles. ic_* functions are service-role only (migration 20261130120000_interest_circles).
  const icRpc = async (fn: string, args: Record<string, unknown>) => must(await db.rpc(fn, args)).data;
  // v116: నాకు పని కావాలి (migration 20261212120000_pani_workers; service-role functions only).
  // v120: పనివారు కావాలి (migration 20261212170000_pani_need_worker; service-role functions only).
  const rpc = async <R>(fn: string, args: Record<string, unknown>): Promise<R> => { const { data, error } = await db.rpc(fn, args); if (error) throw error; return data as R; };
  const need: NeedOps = {
    draft: (n) => rpc("pn_need_get_svc", { p_phone: n }),
    save: (n, p) => rpc("pn_need_save_svc", { p_phone: n, p }),
    offer: (r, w) => rpc("pn_offer_svc", { p_request: r, p_worker: w }),
    share: (o, a) => rpc("pn_share_svc", { p_offer: o, p_asker: a }),
    skills: (n, s) => rpc("pn_skill_svc", { p_phone: n, p_skills: s }),
    board: async (n) => (await rpc<BoardRow[] | null>("pn_board_svc", { p_phone: n })) ?? [],
    view: (id) => rpc("pn_view_svc", { p_id: id }),
  };
  // v127: business opportunities (migration 20261212220000_biz_opportunities; service-role functions only).
  const bizopp: BoOps = {
    start: (n, k, name) => rpc("bo_start_svc", { p_phone: n, p_kind: k, p_name: name }),
    draft: async (n) => (await rpc<{ kind?: "offer" | "need" | null } | null>("bo_draft_svc", { p_phone: n })) ?? {},
    publish: (n, t, v) => rpc("bo_publish_svc", { p_phone: n, p_text: t, p_village: v }),
    list: async (n) => (await rpc<BoPost[] | null>("bo_list_svc", { p_phone: n })) ?? [],
    mine: async (n) => (await rpc<BoPost[] | null>("bo_mine_svc", { p_phone: n })) ?? [],
    view: (id) => rpc("bo_view_svc", { p_id: id }),
    interest: (id, n, name) => rpc("bo_interest_svc", { p_post: id, p_phone: n, p_name: name }),
    share: (i, o) => rpc("bo_share_svc", { p_interest: i, p_owner: o }),
    close: (id, n) => rpc("bo_close_svc", { p_post: id, p_phone: n }),
  };
  const pani: PnOps = {
    async me(n) { const { data, error } = await db.rpc("pn_get_svc", { p_phone: n }); if (error) throw error; return (data ?? { known: false }) as PnMe; },
    async save(n, p) { const { data, error } = await db.rpc("pn_save_svc", { p_phone: n, p }); if (error) throw error; const r = (data ?? { ok: false }) as { ok: boolean; reason?: string }; if (!r.ok) log("pani_save", { reason: r.reason ?? null }); return r; },
    // v122: the worker's board = open "పనివారు కావాలి" alerts near them (one call).
    // v131: with a work type, only requests for that work (or "any labour"); without, everything near them.
    async board(n, l, head, work) { const all = await need.board(n); return boardOut(l, work ? all.filter((r) => r.skill === work || r.skill === "any") : all, head ?? ""); },
  };
  const icircles: NonNullable<Deps["icircles"]> = {
    flowId: flowIdOf, // v51: full-screen pages (temple_flows)
    async me(n) { return ((await icRpc("ic_me_svc", { p_phone: n })) ?? { known: false }) as IcMe; },
    async list(n) { return ((await icRpc("ic_list_svc", { p_phone: n })) ?? []) as Awaited<ReturnType<IcOps["list"]>>; },
    async pick(n, k) { const r = (await icRpc("ic_pick_svc", { p_phone: n, p_n: k })) ?? { ok: false }; log("ic_pick", { ok: !!r.ok, reason: r.reason ?? null }); return r; },
    async name(n, name) { return (await icRpc("ic_name_svc", { p_phone: n, p_name: name })) ?? { ok: false }; },
    async postOpen(n) { return (await icRpc("ic_post_open_svc", { p_phone: n })) ?? { ok: false }; },
    async postCancel(n) { await icRpc("ic_post_cancel_svc", { p_phone: n }); },
    async post(n, kind, body, mediaId, link) {
      const r = (await icRpc("ic_post_svc", { p_phone: n, p_kind: kind, p_body: body, p_media_id: mediaId, p_link: link })) ?? { ok: false };
      log("ic_post", { kind, ok: !!r.ok, reason: r.reason ?? null, pings: Array.isArray(r.notify) ? r.notify.length : 0 });
      return r;
    },
    async wall(n) { return (await icRpc("ic_wall_svc", { p_phone: n })) ?? { ok: false }; },
    async report(n, k) { const r = (await icRpc("ic_report_svc", { p_phone: n, p_n: k })) ?? { ok: false }; log("ic_report", { ok: !!r.ok, hidden: !!r.hidden }); return r; },
    async who(n) { return (await icRpc("ic_who_svc", { p_phone: n })) ?? { ok: false }; },
    async leave(n) { return (await icRpc("ic_leave_svc", { p_phone: n })) ?? { ok: false }; },
    async talk(n, name) { const r = (await icRpc("ic_talk_svc", { p_phone: n, p_name: name })) ?? { ok: false }; log("ic_talk", { ok: !!r.ok, reason: r.reason ?? null }); return r; },
    async answer(n, id, yes) { return (await icRpc("ic_talk_answer_svc", { p_phone: n, p_id: id, p_yes: yes })) ?? { ok: false }; },
    // v114: join by code, saved friend numbers, "Hi" offer, no invites (migration 20261212100000_circles_join_invite).
    async joinCode(n, code) { const r = (await icRpc("ic_join_code_svc", { p_phone: n, p_code: code })) ?? { ok: false }; log("ic_join_code", { ok: !!r.ok, reason: r.reason ?? null }); return r; },
    async invite(n, to) { const r = (await icRpc("ic_invite_svc", { p_phone: n, p_to: to })) ?? { ok: false }; log("ic_invite", { ok: !!r.ok, reason: r.reason ?? null }); return r; },
    async hello(n) { return (await icRpc("ic_hello_svc", { p_phone: n })) ?? { ok: false }; },
    async joinInvite(n) { const r = (await icRpc("ic_join_invite_svc", { p_phone: n })) ?? { ok: false }; log("ic_join_invite", { ok: !!r.ok, reason: r.reason ?? null }); return r; },
    async optOut(n) { return (await icRpc("ic_optout_svc", { p_phone: n })) ?? { ok: false }; },
    async posting(n) { const r = (await icRpc("ic_me_svc", { p_phone: n })) as IcMe | null; return !!r?.posting; },
    async keepVoice(n, mediaId, phoneNumberId) {
      const id = await keepAudio(mediaId, phoneNumberId, "ic_note");
      if (!id) return false;
      icKept.set(n, { id, at: Date.now() });
      return true;
    },
    async takeKept(n) {
      const k = icKept.get(n);
      icKept.delete(n);
      return k && Date.now() - k.at < 120_000 ? k.id : null;
    },
    async keepMedia(_n, mediaId, kind, phoneNumberId) { return await keepMediaFile(mediaId, phoneNumberId, `ic_${kind}`, kind); },
    async home(n) { return (await icRpc("ic_home_svc", { p_phone: n })) ?? { ok: false }; },
    async top(n) { return (await icRpc("ic_top_svc", { p_phone: n })) ?? { ok: false }; },
    // v56: one-time Circles page link (ic_web_link_svc keeps only the code's hash; 10 minutes, single use).
    async screenLink(n) {
      const code = must(await db.rpc("ic_web_link_svc", { p_number: n })).data as string | null;
      if (!code || !/^[0-9a-f]{24}$/.test(code)) return null;
      const site = (env?.("APP_PUBLIC_URL") || "https://rx-fingertip.lovable.app").replace(/\/+$/, "");
      log("ic_web_link");
      return `${site}/circle?c=${code}`;
    },
    async react(n, k, e) { const r = (await icRpc("ic_react_svc", { p_phone: n, p_n: k, p_emoji: e })) ?? { ok: false }; log("ic_react", { ok: !!r.ok, reason: r.reason ?? null }); return r; },
    async mute(n, on) { return (await icRpc("ic_mute_svc", { p_phone: n, p_mute: on })) ?? { ok: false }; },
  };
  // v37: Stand Circle. stand_* functions are service-role only (migration 20261130090000_stand_circle). A wall voice note
  // is downloaded from Meta and uploaded again to our number (Meta keeps it 30 days; the wall drops it after 24 hours).
  const circle: NonNullable<Deps["circle"]> = {
    async me(n) { return (must(await db.rpc("stand_me_svc", { p_phone: n })).data ?? { driver: false }) as CircleMe; },
    async onRide(n) { const r = must(await db.rpc("auto_wa_driver_me_svc", { p_phone: n })).data ?? {}; return !!r.ride; },
    async ask(n) { must(await db.rpc("stand_ask_svc", { p_phone: n })); },
    async join(n, pick, name) {
      const r = must(await db.rpc("stand_join_svc", { p_phone: n, p_pick: pick, p_name: name })).data ?? {};
      log("stand_join", { ok: !!r.ok, reason: r.reason ?? null });
      return r;
    },
    async here(n, on) { return must(await db.rpc("stand_here_svc", { p_phone: n, p_here: on })).data ?? { ok: false }; },
    async who(n) { return must(await db.rpc("stand_who_svc", { p_phone: n })).data ?? { ok: false }; },
    async record(n) { must(await db.rpc("stand_record_svc", { p_phone: n })); },
    async wall(n) { return must(await db.rpc("stand_wall_svc", { p_phone: n })).data ?? { ok: false }; },
    async saved(n, id) { return (must(await db.rpc("stand_saved_svc", { p_phone: n, p_id: id })).data as string | null) ?? null; },
    async shout(n, to, body) {
      const r = must(await db.rpc("stand_shout_svc", { p_phone: n, p_to: to, p_body: body })).data ?? {};
      log("stand_shout", { ok: !!r.ok, reason: r.reason ?? null });
      return r;
    },
    async talk(n, to) {
      const r = must(await db.rpc("stand_talk_svc", { p_phone: n, p_to: to })).data ?? {};
      log("stand_talk", { ok: !!r.ok, reason: r.reason ?? null });
      return r;
    },
    async answer(n, id, yes) {
      const r = must(await db.rpc("stand_talk_answer_svc", { p_phone: n, p_id: id, p_yes: yes })).data ?? {};
      log("stand_talk_answer", { ok: !!r.ok, yes: !!r.yes });
      return r;
    },
    async pending(n) { return (must(await db.rpc("stand_talk_pending_svc", { p_phone: n })).data ?? []) as { id: string; from_name: string }[]; },
    async group(n, link) {
      const r = must(await db.rpc("stand_group_svc", { p_phone: n, p_link: link })).data ?? {};
      log("stand_group", { ok: !!r.ok, reason: r.reason ?? null });
      return r;
    },
    async recording(n) { return !!must(await db.rpc("stand_recording_svc", { p_phone: n })).data; },
    async keep(n, mediaId, phoneNumberId) {
      const id = await keepAudio(mediaId, phoneNumberId, "stand_note");
      if (!id) return null;
      const r = must(await db.rpc("stand_note_svc", { p_phone: n, p_media_id: id })).data ?? {};
      log("stand_note", { ok: !!r.ok, reason: r.reason ?? null });
      return r.ok ? String(r.id) : null;
    },
  };
  // v25: auto drivers in chat. The auto_wa_driver_* functions are service-role only (auto repo migration 20261128060000).
  const drivers: DriverOps = {
    // v51: the full-screen driver home picture once a day (drv_home_seen), from the same picture store as the Job Zone.
    async homeScreen(n, phoneNumberId) {
      const today = new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 10);
      const seen = must(await db.from("drv_home_seen").select("seen_on").eq("phone", n).maybeSingle()).data as { seen_on: string } | null;
      if (seen?.seen_on === today) return null;
      const id = await jobzone.asset("drv_home", phoneNumberId);
      if (id) must(await db.from("drv_home_seen").upsert({ phone: n, seen_on: today }, { onConflict: "phone" }));
      return id;
    },
    // v54: one-time driver page link (drv_web_link_svc keeps only the code's hash; 10 minutes, single use; only for an active driver).
    async screenLink(n) {
      const code = must(await db.rpc("drv_web_link_svc", { p_number: n })).data as string | null;
      if (!code || !/^[0-9a-f]{24}$/.test(code)) return null;
      const site = (env?.("APP_PUBLIC_URL") || "https://rx-fingertip.lovable.app").replace(/\/+$/, "");
      log("drv_web_link");
      return `${site}/driver?c=${code}`;
    },
    async me(n) {
      const r = must(await db.rpc("auto_wa_driver_me_svc", { p_phone: n })).data ?? {};
      return r.ok ? { name: String(r.name ?? ""), status: String(r.status), online: !!r.online, offer: r.offer ?? null, ride: r.ride ?? null } : null;
    },
    async loc(n, lat, lng) {
      const r = must(await db.rpc("auto_wa_driver_loc_svc", { p_phone: n, p_lat: lat, p_lng: lng })).data ?? {};
      log("auto_driver_loc", { ok: !!r.ok });
      return { ok: !!r.ok, reason: r.reason, hours: r.hours };
    },
    async off(n) { const r = must(await db.rpc("auto_wa_driver_off_svc", { p_phone: n })).data ?? {}; log("auto_driver_off", { ok: !!r.ok }); return { ok: !!r.ok, reason: r.reason }; },
    async accept(n, rideId) {
      const r = must(await db.rpc("auto_wa_driver_accept_svc", { p_phone: n, p_ride: rideId })).data ?? {};
      log("auto_driver_accept", { ok: !!r.ok, reason: r.reason ?? "" });
      return { ok: !!r.ok, reason: r.reason, passenger_phone: r.passenger_phone, destination_name: r.destination_name, pickup_place: r.pickup_place, pickup_lat: r.pickup_lat, pickup_lng: r.pickup_lng };
    },
    async skip(n, rideId) { const r = must(await db.rpc("auto_wa_driver_skip_svc", { p_phone: n, p_ride: rideId })).data ?? {}; log("auto_driver_skip", { ok: !!r.ok }); return { ok: !!r.ok }; },
    async arrived(n) { const r = must(await db.rpc("auto_wa_driver_arrived_svc", { p_phone: n })).data ?? {}; log("auto_driver_arrived", { ok: !!r.ok }); return { ok: !!r.ok, reason: r.reason }; },
    async start(n, code) {
      const r = must(await db.rpc("auto_wa_driver_start_svc", { p_phone: n, p_code: code })).data ?? {};
      log("auto_driver_start", { ok: !!r.ok, reason: r.reason ?? "" });
      return { ok: !!r.ok, reason: r.reason, left: r.left, already: !!r.already };
    },
    async done(n) { const r = must(await db.rpc("auto_wa_driver_done_svc", { p_phone: n })).data ?? {}; log("auto_driver_done", { ok: !!r.ok }); return { ok: !!r.ok, reason: r.reason, online: !!r.online }; },
    async say(n, body) { const r = must(await db.rpc("auto_wa_driver_say_svc", { p_phone: n, p_body: body })).data ?? {}; return { ok: !!r.ok, reason: r.reason }; },
  };
  // v19: Karimnagar Auto join. Phone key = HMAC(SEVA_WA_SECRET, "ka-wa:"+number): the same number always gets the same member.
  const kaJoin: KaJoinOps | undefined = ready ? {
    admins: (env?.("WA_ADMIN_NUMBERS") || env?.("WA_TEST_RECIPIENTS") || "").split(",").map((x) => x.trim()).filter((x) => /^\d{6,15}$/.test(x)),
    async join(n, role, name, letters) {
      const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(sevaSecret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
      const sig = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(`ka-wa:${n}`));
      const key = [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
      const code = String(must(await db.rpc("ka_join", { p_key: key, p_role: role, p_name: name, p_letters: letters })).data);
      log("ka_join", { role });
      return { code, key };
    },
  } : undefined;
  // v24: Health Jobs. State in wa_pending (action hj_resume, 60 minutes). Files: Meta → Gemini (details) or Meta →
  // private hj-proofs/<number>/<uuid> (proof; never to AI). Profile row hj_wa_profiles (service role only).
  const hjGet = async (id: string, mime0: string) => {
    const token = env?.("WHATSAPP_ACCESS_TOKEN");
    if (!token) throw new Error("not_configured");
    const info = await metaGet(id, token);
    if ((info.file_size ?? 0) > 10 * 1024 * 1024) return "too_big" as const;
    const mime = String(info.mime_type ?? mime0).toLowerCase().split(";")[0]!.trim();
    if (!HJ_MIME.includes(mime)) return "bad_type" as const;
    const got = await fetch(info.url!, { headers: { Authorization: `Bearer ${token}` } });
    if (!got.ok) throw new Error(`media_get_${got.status}`);
    const bytes = new Uint8Array(await got.arrayBuffer());
    if (bytes.length > 10 * 1024 * 1024) return "too_big" as const;
    if (bytes.length < 1) return "bad_type" as const;
    return { bytes, mime };
  };
  const hj: HjOps = {
    flowId: flowIdOf, // v51: full-screen pages (temple_flows)
    appUrl: env?.("HJ_APP_URL") || "https://karimnagar-health-connect.lovable.app",
    // v91: EDIT RESUME. A 30-minute secret link to the edit page on the main site (hj_edit_link, server only).
    async editLink(n) {
      const r = await db.rpc("hj_edit_link", { p_number: n });
      if (r.error) throw new Error(r.error.message);
      return typeof r.data === "string" && r.data ? `${(env?.("APP_PUBLIC_URL") || DEFAULT_APP_URL).replace(/\/$/, "")}/resume-edit?c=${r.data}` : null;
    },
    async state(n) {
      const r = must(await pendingRead(n));
      if (!r.data || new Date(r.data.expires_at).getTime() < Date.now()) return { hj: null, other: false };
      return r.data.action === "hj_resume" ? { hj: r.data.payload as HjState, other: false } : { hj: null, other: true };
    },
    async set(n, st) {
      must(await pendingTable(n).upsert({ wa_number: n, action: "hj_resume", payload: st, expires_at: new Date(Date.now() + 60 * 60_000).toISOString() }));
    },
    async clear(n) { must(await pendingTable(n).delete().eq("wa_number", n)); },
    async read(input) {
      const key = (env?.("GEMINI_API_KEY") ?? env?.("GEMMA_API_KEY") ?? "").trim();
      if (!key) return null;
      const parts: unknown[] = [{ text: HJ_PROMPT }];
      if ("text" in input) parts.push({ text: "Details:\n" + input.text.slice(0, 4000) });
      else {
        const f = await hjGet(input.media.id, input.media.mime);
        if (typeof f === "string") return null;
        let bin = ""; for (let i = 0; i < f.bytes.length; i += 0x8000) bin += String.fromCharCode(...f.bytes.subarray(i, i + 0x8000));
        parts.push({ inline_data: { mime_type: f.mime, data: btoa(bin) } });
      }
      for (const model of [env?.("FREE_AI_MODEL"), "gemini-3.8-flash", "gemini-3.5-flash-lite"].filter((x, i, a): x is string => !!x && a.indexOf(x) === i)) {
        try {
          const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
            method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": key }, signal: AbortSignal.timeout(40_000),
            body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: { maxOutputTokens: 800, temperature: 0, responseMimeType: "application/json" } }),
          });
          if (!res.ok) { log("hj_read_status", { model, status: res.status }); continue; }
          // deno-lint-ignore no-explicit-any
          const j = await res.json() as any;
          const txt = String((j?.candidates?.[0]?.content?.parts ?? []).filter((x: { thought?: boolean }) => !x.thought).map((x: { text?: string }) => x.text ?? "").join("")).trim();
          const p = toProfile(JSON.parse(txt.replace(/^```(?:json)?|```$/g, "").trim()));
          log("hj_read", { model, ok: !!p });
          return p;
        } catch { log("hj_read_error", { model }); }
      }
      return null;
    },
    async finish(n, p, proof) {
      const f = await hjGet(proof.id, proof.mime);
      if (typeof f === "string") return f;
      const ext = f.mime === "application/pdf" ? "pdf" : f.mime.split("/")[1]!.replace("jpeg", "jpg");
      const path = `${n}/${crypto.randomUUID()}.${ext}`;
      must(await db.storage.from("hj-proofs").upload(path, f.bytes, { contentType: f.mime, upsert: false }));
      const old = must(await db.from("hj_wa_profiles").select("proof_paths").eq("wa_number", n).maybeSingle());
      const paths = [...((old.data?.proof_paths as string[] | undefined) ?? []), path].slice(-5);
      const r = must(await db.from("hj_wa_profiles").upsert({ wa_number: n, profile: p, proof_paths: paths, status: "pending", updated_at: new Date().toISOString() }, { onConflict: "wa_number" }).select("code").single());
      log("hj_profile_saved", { pdf: f.mime === "application/pdf" });
      return { code: r.data.code as string };
    },
  };
  // v29: jobs in chat. Tables hj_wa_jobs / hj_wa_applications are server-only (service role); state in wa_pending 'hj_jobs'.
  const jobOf = (r: Record<string, unknown>): WaJob => ({ id: String(r.id), code: String(r.code), title: String(r.title), place: String(r.place),
    pay: String(r.pay ?? ""), note: String(r.note ?? ""), employer: String(r.employer_number), status: String(r.status) });
  const JOB_COLS = "id, code, title, place, pay, note, employer_number, status";
  const seekerOf = (r: Record<string, unknown> | null): WaSeeker | null => r ? { number: String(r.wa_number), code: String(r.code),
    p: r.profile as WaSeeker["p"], proofs: (r.proof_paths as string[] | null) ?? [] } : null;
  const waJobs: WaJobsOps = {
    flowId: flowIdOf, // v51: full-screen pages (temple_flows)
    async state(n) {
      const r = must(await pendingRead(n));
      if (!r.data || new Date(r.data.expires_at).getTime() < Date.now()) return { st: null, other: false };
      return r.data.action === "hj_jobs" ? { st: r.data.payload as WaJobsState, other: false } : { st: null, other: true };
    },
    async set(n, st, hours = 1) {
      must(await pendingTable(n).upsert({ wa_number: n, action: "hj_jobs", payload: st, expires_at: new Date(Date.now() + hours * 3600_000).toISOString() }));
    },
    async offer(n, st, hours) {
      const cur = await waJobs.state(n);
      if (cur.other) return false;
      await waJobs.set(n, st, hours);
      return true;
    },
    async clear(n) { must(await pendingTable(n).delete().eq("wa_number", n).eq("action", "hj_jobs")); },
    async open(limit) {
      const r = must(await db.from("hj_wa_jobs").select(JOB_COLS).eq("status", "open").gt("closes_at", new Date().toISOString())
        .order("created_at", { ascending: false }).limit(limit));
      return ((r.data ?? []) as Record<string, unknown>[]).map(jobOf);
    },
    async get(code) {
      const r = must(await db.from("hj_wa_jobs").select(JOB_COLS + ", closes_at").eq("code", code).maybeSingle());
      if (!r.data) return null;
      const j = jobOf(r.data as Record<string, unknown>);
      return new Date(String((r.data as Record<string, unknown>).closes_at)).getTime() < Date.now() ? { ...j, status: "closed" } : j;
    },
    async post(n, d) {
      const c = must(await db.from("hj_wa_jobs").select("id", { count: "exact", head: true }).eq("employer_number", n).eq("status", "open"));
      if ((c.count ?? 0) >= 10) return "too_many";
      const r = must(await db.from("hj_wa_jobs").insert({ employer_number: n, title: d.title, place: d.place, pay: d.pay, note: d.note }).select("code").single());
      log("wajob_posted", {});
      return { code: String(r.data.code) };
    },
    async mine(n) {
      const r = must(await db.from("hj_wa_jobs").select(JOB_COLS).eq("employer_number", n).eq("status", "open").order("created_at", { ascending: false }).limit(10));
      const jobs = ((r.data ?? []) as Record<string, unknown>[]).map(jobOf);
      if (!jobs.length) return [];
      const a = must(await db.from("hj_wa_applications").select("job_id, seeker_number, status").in("job_id", jobs.map((j) => j.id)).order("created_at"));
      const apps = (a.data ?? []) as { job_id: string; seeker_number: string; status: string }[];
      const nums = [...new Set(apps.map((x) => x.seeker_number))];
      const p = nums.length ? must(await db.from("hj_wa_profiles").select("wa_number, code").in("wa_number", nums)) : { data: [] };
      const codeBy = new Map(((p.data ?? []) as { wa_number: string; code: string }[]).map((x) => [x.wa_number, x.code]));
      return jobs.map((j) => ({ ...j, applicants: apps.filter((x) => x.job_id === j.id).map((x) => ({ code: codeBy.get(x.seeker_number) ?? "HJ-?", status: x.status })) }));
    },
    async close(n, code) {
      const r = must(await db.from("hj_wa_jobs").update({ status: "closed" }).eq("code", code).eq("employer_number", n).eq("status", "open").select("id"));
      return (r.data ?? []).length > 0;
    },
    async seeker(n) {
      const r = must(await db.from("hj_wa_profiles").select("wa_number, code, profile, proof_paths").eq("wa_number", n).maybeSingle());
      return seekerOf(r.data as Record<string, unknown> | null);
    },
    async apply(n, job) {
      const r = await db.from("hj_wa_applications").insert({ job_id: job.id, seeker_number: n });
      if (r.error) { if ((r.error as { code?: string }).code === "23505") return "again"; throw new Error(r.error.message); }
      log("wajob_applied", {});
      return "ok";
    },
    async shortlist(employer, seekerCode, jobCode) {
      const sp = must(await db.from("hj_wa_profiles").select("wa_number, code, profile, proof_paths").eq("code", seekerCode).maybeSingle());
      const seeker = seekerOf(sp.data as Record<string, unknown> | null);
      if (!seeker) return null;
      let q = db.from("hj_wa_applications").select(`id, status, created_at, hj_wa_jobs!inner(${JOB_COLS})`)
        .eq("seeker_number", seeker.number).in("status", ["applied", "shortlisted"])
        .eq("hj_wa_jobs.employer_number", employer).eq("hj_wa_jobs.status", "open");
      if (jobCode) q = q.eq("hj_wa_jobs.code", jobCode);
      const a = must(await q.order("created_at", { ascending: false }).limit(1));
      const row = (a.data ?? [])[0] as Record<string, unknown> | undefined;
      if (!row) return null;
      must(await db.from("hj_wa_applications").update({ status: "shortlisted", updated_at: new Date().toISOString() }).eq("id", String(row.id)));
      log("wajob_shortlisted", {});
      return { job: jobOf(row.hj_wa_jobs as Record<string, unknown>), seeker };
    },
    async share(seeker, jobCode, yes) {
      const a = must(await db.from("hj_wa_applications").select(`id, hj_wa_jobs!inner(${JOB_COLS})`)
        .eq("seeker_number", seeker).eq("status", "shortlisted").eq("hj_wa_jobs.code", jobCode).limit(1));
      const row = (a.data ?? [])[0] as Record<string, unknown> | undefined;
      if (!row) return null;
      must(await db.from("hj_wa_applications").update({ status: yes ? "shared" : "declined", updated_at: new Date().toISOString() }).eq("id", String(row.id)));
      log("wajob_share", { yes });
      return { job: jobOf(row.hj_wa_jobs as Record<string, unknown>) };
    },
    async startResume(n, l) {
      const r = await handleHj({ id: "jobs-menu", from: n, text: "HEALTH JOBS", kind: "text", phoneNumberId: null }, l, hj);
      return Array.isArray(r) ? r : [{ text: r ?? "" }];
    },
    async proofLinks(paths) {
      const out: string[] = [];
      for (const p of paths.slice(-3)) {
        const r = await db.storage.from("hj-proofs").createSignedUrl(p, 600);
        if (r.data?.signedUrl) out.push(r.data.signedUrl);
      }
      return out;
    },
  };
  // v46: Job Zone. jz_people / jz_intros / bot_assets are service-role only (migration 20261201090000_job_zone).
  const jzAssetCache = new Map<string, { id: string; at: number }>();
  const jobzone: JzOps = {
    async idle(n) { const s = await waJobs.state(n); return !s.st && !s.other; },
    async me(n) {
      const [seeker, row] = await Promise.all([waJobs.seeker(n), db.from("jz_people").select("photo_media_id, video_media_id, wait_kind, wait_until").eq("phone", n).maybeSingle()]);
      const r = must(row).data as { photo_media_id: string | null; video_media_id: string | null; wait_kind: "photo" | "video" | null; wait_until: string | null } | null;
      const waiting = r?.wait_kind && r.wait_until && Date.parse(r.wait_until) > Date.now() ? r.wait_kind : null;
      return { seeker, photo: r?.photo_media_id ?? null, video: r?.video_media_id ?? null, waiting };
    },
    async newJobs() {
      const r = must(await db.from("hj_wa_jobs").select("id", { count: "exact", head: true }).eq("status", "open")
        .gt("closes_at", new Date().toISOString()).gt("created_at", new Date(Date.now() - 86_400_000).toISOString()));
      return r.count ?? 0;
    },
    async wait(n, kind) {
      must(await db.from("jz_people").upsert({ phone: n, wait_kind: kind, wait_until: new Date(Date.now() + 5 * 60_000).toISOString() }, { onConflict: "phone" }));
    },
    async keep(n, kind, mediaId, phoneNumberId) {
      const id = await keepMediaFile(mediaId, phoneNumberId, `jz_${kind}`, kind);
      if (!id) return false;
      const now = new Date().toISOString();
      must(await db.from("jz_people").upsert(kind === "photo" ? { phone: n, photo_media_id: id, photo_at: now, wait_kind: null, wait_until: null }
        : { phone: n, video_media_id: id, video_at: now, wait_kind: null, wait_until: null }, { onConflict: "phone" }));
      log("jz_kept", { kind });
      return true;
    },
    async asset(name, phoneNumberId) {
      const hit = jzAssetCache.get(name);
      if (hit && Date.now() - hit.at < 20 * 86_400_000) return hit.id;
      const r = must(await db.from("bot_assets").select("mime, content, media_id, media_at").eq("id", name).maybeSingle()).data as { mime: string; content: string; media_id: string | null; media_at: string | null } | null;
      if (!r) return null;
      if (r.media_id && r.media_at && Date.now() - Date.parse(r.media_at) < 25 * 86_400_000) { jzAssetCache.set(name, { id: r.media_id, at: Date.parse(r.media_at) }); return r.media_id; }
      const token = env?.("WHATSAPP_ACCESS_TOKEN");
      if (!token || !phoneNumberId) return null;
      const bytes = Uint8Array.from(atob(r.content), (c) => c.charCodeAt(0));
      const form = new FormData();
      form.append("messaging_product", "whatsapp");
      form.append("type", r.mime);
      form.append("file", new Blob([bytes], { type: r.mime }), `${name}.${r.mime === "image/webp" ? "webp" : r.mime === "image/png" ? "png" : "jpg"}`);
      const up = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(phoneNumberId)}/media`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: form });
      if (!up.ok) { log("jz_asset_upload", { status: up.status }); return null; }
      const id = String((await up.json() as { id?: string }).id ?? "");
      if (!/^[0-9A-Za-z_-]{1,100}$/.test(id)) return null;
      must(await db.from("bot_assets").update({ media_id: id, media_at: new Date().toISOString() }).eq("id", name));
      jzAssetCache.set(name, { id, at: Date.now() });
      return id;
    },
    async byCode(code) {
      const sp = must(await db.from("hj_wa_profiles").select("wa_number, code, profile, proof_paths").eq("code", code).maybeSingle());
      const seeker = seekerOf(sp.data as Record<string, unknown> | null);
      if (!seeker) return null;
      const row = must(await db.from("jz_people").select("photo_media_id, video_media_id").eq("phone", seeker.number).maybeSingle()).data as { photo_media_id: string | null; video_media_id: string | null } | null;
      return { phone: seeker.number, seeker, photo: row?.photo_media_id ?? null, video: row?.video_media_id ?? null };
    },
    async ask(employer, seekerPhone) {
      const today = must(await db.from("jz_intros").select("id", { count: "exact", head: true }).eq("employer", employer).gt("created_at", new Date(Date.now() - 86_400_000).toISOString()));
      if ((today.count ?? 0) >= 10) return { ok: false, reason: "too_many" };
      const ins = must(await db.from("jz_intros").insert({ employer, seeker: seekerPhone }).select("id").single());
      const c = must(await db.from("wa_contacts").select("last_inbound_at, opted_out_at").eq("wa_number", seekerPhone).maybeSingle()).data as { last_inbound_at: string | null; opted_out_at: string | null } | null;
      const active = !!c?.last_inbound_at && !c.opted_out_at && Date.now() - Date.parse(c.last_inbound_at) < 23 * 3_600_000;
      log("jz_ask", { active });
      return { ok: true, id: (ins.data as { id: string }).id, active };
    },
    async pending(seekerPhone) {
      const r = must(await db.from("jz_intros").select("id").eq("seeker", seekerPhone).eq("status", "pending").gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false }).limit(1).maybeSingle());
      return (r.data as { id: string } | null) ?? null;
    },
    async answer(seekerPhone, id, yes) {
      const r = must(await db.from("jz_intros").update({ status: yes ? "yes" : "no" }).eq("id", id).eq("seeker", seekerPhone).eq("status", "pending")
        .gt("expires_at", new Date().toISOString()).select("employer"));
      const row = ((r.data ?? []) as { employer: string }[])[0];
      if (!row) return { ok: false };
      log("jz_answer", { yes });
      return { ok: true, yes, employer: row.employer };
    },
  };
  // v30/v31: shop owner menu. Login = wa_biz_login (service role); 15-minute session in wa_biz_sessions.
  // v31: app items send a one-time signed-in link (wa_go_create → {APP}/go/<code>), owner only for now.
  const bizmenu: BizMenuOps = {
    appBase: (env?.("APP_PUBLIC_URL") || "https://rx-fingertip.lovable.app").replace(/\/$/, ""),
    async login(name, code) {
      return ((must(await db.rpc("wa_biz_login", { p_name: name, p_code: code })).data ?? []) as Awaited<ReturnType<BizMenuOps["login"]>>[])[0] ?? null;
    },
    async session(n) {
      const r = must(await db.from("wa_biz_sessions").select("business_id, business_name, kind, worker_n, expires_at").eq("wa_number", n).maybeSingle()).data;
      if (!r || new Date(r.expires_at).getTime() < Date.now()) return null;
      return { business_id: r.business_id, business_name: r.business_name, member: r.kind === "owner" ? { kind: "owner" } : { kind: "worker", n: r.worker_n } } as BizSession;
    },
    async setSession(n, s) {
      must(await db.from("wa_biz_sessions").upsert({ wa_number: n, business_id: s.business_id, business_name: s.business_name, kind: s.member.kind,
        worker_n: s.member.kind === "worker" ? s.member.n : null, expires_at: new Date(Date.now() + 15 * 60_000).toISOString() }));
    },
    async clearSession(n) { must(await db.from("wa_biz_sessions").delete().eq("wa_number", n)); },
    async appRole(n, businessId) {
      const link = must(await db.from("wa_links").select("user_id").eq("wa_number", n).maybeSingle()).data;
      if (!link?.user_id) return null;
      const m = must(await db.from("business_members").select("role").eq("business_id", businessId).eq("user_id", link.user_id).maybeSingle()).data;
      return m?.role ? String(m.role) : null;
    },
    async goCode(n, path) {
      const code = must(await db.rpc("wa_go_create", { p_number: n, p_path: path })).data as string | null;
      log("wa_go_link", { made: !!code, path });
      return code ?? null;
    },
    // v33: real figures for items 3–6 (ported from claude/bot-menu-prototype). Totals and counts only.
    async monthMoney(businessId, from, to) {
      const cv = db.schema("customer_vault");
      const biz = (must(await cv.from("businesses").select("id").eq("fingertip_business_id", businessId)).data ?? []) as { id: string }[];
      if (!biz.length) return null;
      const books = (must(await cv.from("books").select("id").in("business_id", biz.map((b) => b.id))).data ?? []) as { id: string }[];
      if (!books.length) return null;
      const rows = (must(await cv.from("invoices").select("kind, status, taxable_paise")
        .in("book_id", books.map((b) => b.id)).gte("invoice_date", from).lt("invoice_date", to).limit(10000)).data ?? []) as
        { kind: string; status: string; taxable_paise: number | null }[];
      const out = { salesPaise: 0, salesN: 0, buyPaise: 0, buyN: 0, notPosted: 0 };
      for (const r of rows) {
        if (r.status === "cancelled") continue;
        if (r.status !== "posted") { out.notPosted++; continue; }
        const v = Number(r.taxable_paise ?? 0);
        if (r.kind === "sale") { out.salesPaise += v; out.salesN++; }
        else if (r.kind === "purchase") { out.buyPaise += v; out.buyN++; }
      }
      return out;
    },
    async openEntries(businessId) {
      const rows = (must(await db.from("chemist_capture_drafts").select("operation, status, review_state")
        .eq("business_id", businessId).limit(5000)).data ?? []) as { operation: string; status: string; review_state: string | null }[];
      const out: EntryRow[] = [];
      for (const r of rows) {
        if (r.operation !== "purchase" && r.operation !== "sale" && r.operation !== "product") continue;
        const state = r.review_state === "correction_requested" ? "back"
          : r.status === "draft" ? "open"
          : r.review_state === "pending_review" ? "check" : null;
        if (state) out.push({ section: r.operation, state });
      }
      return out;
    },
    async workers(businessId) {
      const rows = (must(await db.from("wa_business_logins").select("worker_n").eq("business_id", businessId).eq("kind", "worker")).data ?? []) as { worker_n: number }[];
      return rows.map((r) => r.worker_n);
    },
    async addWorker(businessId, n, codeHash) {
      const dup = must(await db.from("wa_business_logins").select("id").eq("business_id", businessId).eq("code_hash", codeHash)).data ?? [];
      if (dup.length) return false;
      const r = await db.from("wa_business_logins").insert({ business_id: businessId, kind: "worker", worker_n: n, code_hash: codeHash });
      if (r.error) { if (r.error.code === "23505") return false; throw r.error; }
      log("wa_biz_worker_added", { n });
      return true;
    },
    async removeWorker(businessId, n) {
      const gone = must(await db.from("wa_business_logins").delete().eq("business_id", businessId).eq("kind", "worker").eq("worker_n", n).select("id")).data ?? [];
      must(await db.from("wa_biz_sessions").delete().eq("business_id", businessId).eq("kind", "worker").eq("worker_n", n));
      log("wa_biz_worker_removed", { n, found: gone.length > 0 });
      return gone.length > 0;
    },
    async staffSince(businessId, sinceIso) {
      const members = (must(await db.from("business_members").select("user_id, role").eq("business_id", businessId)).data ?? []) as { user_id: string; role: string }[];
      const rows = (must(await db.from("chemist_capture_drafts").select("created_by, operation")
        .eq("business_id", businessId).gte("created_at", sinceIso).limit(5000)).data ?? []) as { created_by: string; operation: string }[];
      const ids = [...new Set([...members.map((m) => m.user_id), ...rows.map((r) => r.created_by)])];
      const profs = ids.length
        ? (must(await db.from("profiles").select("user_id, full_name").in("user_id", ids)).data ?? []) as { user_id: string; full_name: string | null }[]
        : [];
      return ids.map((id, i): StaffRow => {
        const mine = rows.filter((r) => r.created_by === id);
        return {
          name: profs.find((p) => p.user_id === id)?.full_name?.trim() || `Staff ${i + 1}`,
          role: members.find((m) => m.user_id === id)?.role ?? "former member",
          purchase: mine.filter((r) => r.operation === "purchase").length,
          sale: mine.filter((r) => r.operation === "sale").length,
          product: mine.filter((r) => r.operation === "product").length,
        };
      });
    },
  };
  // v34: role menus. Accounts: linked = wa_links; a new WhatsApp-only account uses the Vault's path (vault.account).
  // v36: rows are chat words; desk rows check the linked shop first (wa_chem_shops). No /go links.
  const rolemenu: RoleMenuOps = {
    async remember(n, role) { await store.upsertContact(n, { segment: role, segment_at: new Date().toISOString() }); },
    async hasDesk(n) {
      if (!(await userOf(n))) return "not_linked";
      const shops = (must(await db.rpc("wa_chem_shops", { p_number: n })).data ?? []) as unknown[];
      return shops.length ? "yes" : "no_shop";
    },
    linkPage: `${bizmenu.appBase}/whatsapp-link`,
  };
  // v35: chemist / distributor desk. Reads go through service-role wa_chem_* functions that act as the linked person and
  // check membership themselves; product and patient names never leave the database (hashes only).
  const ADD_ERRORS: AddResult[] = ["not_allowed", "user_not_found", "already_member", "bad_role"];
  const mock: MockOps = {
    async state(n) {
      const r = must(await pendingRead(n)).data;
      if (!r || new Date(r.expires_at).getTime() < Date.now()) return { mock: null, other: false };
      return r.action === "mock" ? { mock: r.payload as MockState, other: false } : { mock: null, other: true };
    },
    async set(n, st) {
      must(await pendingTable(n).upsert({ wa_number: n, action: "mock", payload: st, expires_at: new Date(Date.now() + 30 * 60_000).toISOString() }));
    },
    async clear(n) { must(await pendingTable(n).delete().eq("wa_number", n).eq("action", "mock")); },
  };
  const chem: ChemOps = {
    appBase: bizmenu.appBase,
    async linked(n) { return !!(await userOf(n)); },
    async shops(n) { return (must(await db.rpc("wa_chem_shops", { p_number: n })).data ?? []) as ChemShop[]; },
    async data(n, business) { return must(await db.rpc("wa_chem_inputs", { p_number: n, p_business: business })).data as ChemRaw; },
    async staff(n, business) {
      const r = await db.rpc("wa_chem_staff", { p_number: n, p_business: business });
      if (r.error) { if (String(r.error.message).includes("not_allowed")) return "not_allowed"; throw new Error(r.error.message); }
      return (r.data ?? []) as { name: string; role: string }[];
    },
    async addStaff(n, business, email, role) {
      const r = await db.rpc("wa_chem_add_staff", { p_number: n, p_business: business, p_email: email, p_role: role });
      if (r.error) return ADD_ERRORS.find((e) => String(r.error!.message).includes(e)) ?? "failed";
      log("wa_chem_staff_added", { role });
      return "added";
    },
    goCode: bizmenu.goCode,
    async state(n) {
      const r = must(await pendingRead(n)).data;
      if (!r || r.action !== "chem" || new Date(r.expires_at).getTime() < Date.now()) return null;
      return r.payload as ChemState;
    },
    async setState(n, st) {
      const r = must(await pendingRead(n)).data;
      if (r && r.action !== "chem" && new Date(r.expires_at).getTime() > Date.now()) return false; // never replace another step
      must(await pendingTable(n).upsert({ wa_number: n, action: "chem", payload: st, expires_at: new Date(Date.now() + 15 * 60_000).toISOString() }));
      return true;
    },
    async clear(n) { must(await pendingTable(n).delete().eq("wa_number", n).eq("action", "chem")); },
    today() { return new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10); },
  };
  // v36: hospital phone numbers from the public directory (same table and rules as the transport page).
  const care: CareOps = {
    async districts() {
      if (!districtCache) {
        const rows = (must(await db.from("telangana_healthcare_directory").select("district").limit(5000)).data ?? []) as { district: string | null }[];
        districtCache = [...new Set(rows.map((r) => r.district).filter((d): d is string => !!d))];
      }
      return districtCache;
    },
    async hospitals(district, town) {
      let q = db.from("telangana_healthcare_directory").select("hospital_name, city_or_mandal, district, contact_number, facility_type")
        .in("facility_type", [...EMERGENCY_TYPES]).not("contact_number", "is", null);
      if (district) q = q.eq("district", district);
      if (town) q = q.ilike("city_or_mandal", `%${town.replace(/[%_,()]/g, "")}%`);
      return (must(await q.limit(1000)).data ?? []) as Hospital[];
    },
  };
  return {
    newMessage() { pendingCache.clear(); },
    async roleLog(n: string, role: string) { must(await db.from("wa_roles").upsert({ number: n, role }, { onConflict: "number,role" })); },
    // v100: job work pages. A new WhatsApp number gets its WhatsApp-only account (same path as the File Bank), then a
    // one-time /go link (wa_go_create: single use, 10 minutes, only the hash kept).
    async jobLink(n: string, path: string) {
      await vault.account(n, null);
      const code = must(await db.rpc("wa_go_create", { p_number: n, p_path: path })).data as string | null;
      log("job_link", { made: !!code, path });
      if (!code) return null;
      return `${(env?.("APP_PUBLIC_URL") || "https://rx-fingertip.lovable.app").replace(/\/+$/, "")}/go/${code}`;
    },
    // v71 (issue #516): saved Bharose Auto / Jobs role per number (wa_entry_prefs, service role only).
    entry: {
      async get(n: string) {
        const r = must(await db.from("wa_entry_prefs").select("service, role").eq("number", n).maybeSingle());
        return r.data ? (r.data as EntryPref) : null;
      },
      async set(n: string, p: EntryPref) {
        must(await db.from("wa_entry_prefs").upsert({ number: n, service: p.service, role: p.role, updated_at: new Date().toISOString() }, { onConflict: "number" }));
      },
    },
    care,
    chem,
    mock,
    // v87: Chemist AI → Rx Desk (one-time signed-in link for a linked shop member; words wait for any open step).
    // v134: Bharose Pharma gateway; the key is read exactly as stored (it may contain line breaks), never trimmed.
    pharma: pharmaGate(env?.("PHARMA_BOT_GATEWAY_KEY") || undefined),
    chemai: {
      appBase: chem.appBase,
      linked: chem.linked,
      shops: chem.shops,
      goCode: chem.goCode,
      async busy(n: string) {
        const r = must(await pendingRead(n)).data;
        return !!r && r.action !== "chem" && new Date(r.expires_at).getTime() > Date.now();
      },
    },
    // Dept 02: Business menu in chat. Every call acts as the linked person through wa_biz_* (page rules apply).
    bizbot: {
      appBase: (env?.("APP_PUBLIC_URL") || "https://rx-fingertip.lovable.app").replace(/\/+$/, ""),
      async mine(n: string) { return (must(await db.rpc("wa_biz_mine", { p_number: n })).data ?? []) as Awaited<ReturnType<BizBotOps["mine"]>>; },
      async summary(n: string, b: string) { return must(await db.rpc("wa_biz_summary", { p_number: n, p_business: b })).data as Awaited<ReturnType<BizBotOps["summary"]>>; },
      async addItem(n: string, b: string, name: string, pricePaise: number | null, photoPath: string | null) {
        try { return String(must(await db.rpc("wa_biz_catalog_add", { p_number: n, p_business: b, p_name: name, p_price_paise: pricePaise, p_photo_path: photoPath })).data); }
        catch (e) { if (photoPath) await db.storage.from("catalog-media").remove([photoPath]).catch(() => {}); throw e; }
      },
      async orders(n: string, b: string) { return (must(await db.rpc("wa_biz_orders", { p_number: n, p_business: b })).data ?? []) as Awaited<ReturnType<BizBotOps["orders"]>>; },
      async ready(n: string, b: string, order: string) { must(await db.rpc("wa_biz_order_ready", { p_number: n, p_business: b, p_order: order })); },
      async storePhoto(b: string, mediaId: string) {
        const token = env?.("WHATSAPP_ACCESS_TOKEN");
        if (!token || !/^[0-9a-f-]{36}$/.test(b)) return null;
        const info = await metaGet(mediaId, token);
        const mime = String(info.mime_type ?? "").toLowerCase().split(";")[0]!.trim();
        if (!/^image\/(jpeg|png|webp)$/.test(mime) || (info.file_size ?? 0) > 5 * 1024 * 1024) return null;
        const file = await fetch(info.url!, { headers: { Authorization: `Bearer ${token}` } });
        if (!file.ok) return null;
        const bytes = new Uint8Array(await file.arrayBuffer());
        if (bytes.length > 5 * 1024 * 1024) return null;
        const path = `${b}/${crypto.randomUUID()}.${mime === "image/jpeg" ? "jpg" : mime.split("/")[1]}`;
        must(await db.storage.from("catalog-media").upload(path, bytes, { contentType: mime, upsert: false }));
        log("bizbot_photo", { kb: Math.round(bytes.length / 1024) });
        return path;
      },
      async link(n: string, path: string) {
        // No account is ever made here: only a number already linked to an account gets a signed-in link.
        const code = must(await db.rpc("wa_go_create", { p_number: n, p_path: path })).data as string | null;
        return code ? `${(env?.("APP_PUBLIC_URL") || "https://rx-fingertip.lovable.app").replace(/\/+$/, "")}/go/${code}` : null;
      },
      async getState(n: string) {
        const r = must(await pendingRead(n)).data;
        return r && r.action === "biz" && new Date(r.expires_at).getTime() > Date.now() ? r.payload as Awaited<ReturnType<BizBotOps["getState"]>> : null;
      },
      async setState(n: string, st: NonNullable<Awaited<ReturnType<BizBotOps["getState"]>>>) {
        must(await pendingTable(n).upsert({ wa_number: n, action: "biz", payload: st, expires_at: new Date(Date.now() + 30 * 60_000).toISOString() }));
      },
      async clearState(n: string) { must(await pendingTable(n).delete().eq("wa_number", n).eq("action", "biz")); },
    },
    rolemenu,
    bizmenu,
    hj,
    waJobs,
    jobzone,
    kaJoin,
    jobs,
    vault,
    biz: bizOps, speak: speakOut,
    voiceClip: (pnid) => uploadVoiceTest(env?.("WHATSAPP_ACCESS_TOKEN")?.trim(), pnid),
    store, ops, seva, shops: shopsOps, autos, voice, later, drivers, circle, kids: kidsOps, classes, pani, need, bizopp, icircles, temple: templeOps, background, log,
    async templeDue() {
      const rows = (must(await db.rpc("temple_outbox_due_svc")).data ?? []) as { to_phone: string; body: string; code: string | null; kind: string }[];
      const out: { row: (typeof rows)[number]; phoneNumberId: string | null }[] = [];
      for (const row of rows) {
        const last = must(await db.from("whatsapp_inbox").select("phone_number_id").eq("from_number", row.to_phone).order("received_at", { ascending: false }).limit(1).maybeSingle());
        out.push({ row, phoneNumberId: last.data?.phone_number_id ?? null });
      }
      return out;
    },
    async specialDue() {
      const rows = (must(await db.rpc("special_wa_due_svc")).data ?? []) as SpecialDue[];
      const out: { row: SpecialDue; phoneNumberId: string | null }[] = [];
      for (const row of rows) {
        const last = must(await db.from("whatsapp_inbox").select("phone_number_id").eq("from_number", row.phone).order("received_at", { ascending: false }).limit(1).maybeSingle());
        out.push({ row, phoneNumberId: last.data?.phone_number_id ?? null });
      }
      return out;
    },
    async driverNews() {
      const rows = (must(await db.rpc("auto_wa_driver_due_svc")).data ?? []) as DriverNews[];
      const out: { news: DriverNews; phoneNumberId: string | null }[] = [];
      for (const news of rows) {
        const last = must(await db.from("whatsapp_inbox").select("phone_number_id").eq("from_number", news.phone).order("received_at", { ascending: false }).limit(1).maybeSingle());
        out.push({ news, phoneNumberId: last.data?.phone_number_id ?? null });
      }
      return out;
    },
    async autoMsgs() {
      const rows = (must(await db.rpc("auto_wa_msgs_due_svc")).data ?? []) as { phone: string; body: string; driver_name: string | null }[];
      const out: { phone: string; body: string; driver_name: string | null; phoneNumberId: string | null }[] = [];
      for (const x of rows) {
        const last = must(await db.from("whatsapp_inbox").select("phone_number_id").eq("from_number", x.phone).order("received_at", { ascending: false }).limit(1).maybeSingle());
        out.push({ ...x, phoneNumberId: last.data?.phone_number_id ?? null });
      }
      return out;
    },
    async replyOk(n) { return must(await db.rpc("wa_reply_ok", { p_number: n })).data === true; },
    guard: {
      async check(n, signals) { return String(must(await db.rpc("wa_guard_check", { p_number: n, p_signals: signals })).data ?? "ok"); },
      async held(n) { return must(await db.rpc("wa_guard_held", { p_number: n })).data === true; },
    },
    async newsKeyOk(key) { return must(await db.rpc("auto_wa_key_ok", { p_key: key })).data === true; },
    async autoNews() {
      const rows = (must(await db.rpc("auto_wa_due_svc")).data ?? []) as AutoNews[];
      const out: { news: AutoNews; phoneNumberId: string | null }[] = [];
      for (const news of rows) {
        // Reply from the same business number the passenger wrote to.
        const last = must(await db.from("whatsapp_inbox").select("phone_number_id").eq("from_number", news.phone).order("received_at", { ascending: false }).limit(1).maybeSingle());
        out.push({ news, phoneNumberId: last.data?.phone_number_id ?? null });
      }
      return out;
    },
    async enqueue(event_key, payload) {
      const r = await db.from("whatsapp_webhook_queue").insert({ event_key, payload }).select("id").single();
      if (r.error?.code === "23505") return "duplicate";
      must(r); return { id: r.data.id };
    },
    async claim(id) {
      const r = must(await db.from("whatsapp_webhook_queue").update({ status: "processing" }).eq("id", id).eq("status", "pending").lte("available_at", new Date().toISOString()).select("id, payload, attempts").maybeSingle());
      return r.data ?? null;
    },
    async pending(limit) {
      const r = must(await db.from("whatsapp_webhook_queue").select("id").eq("status", "pending").lte("available_at", new Date().toISOString()).order("attempts").order("created_at").limit(limit));
      return (r.data ?? []).map((x: { id: number }) => x.id);
    },
    async finish(id) { must(await db.from("whatsapp_webhook_queue").update({ status: "completed", processed_at: new Date().toISOString(), last_error: null }).eq("id", id)); },
    async fail(id, attempts, err) {
      const wait = Math.min(3600, 30 * 2 ** attempts);
      must(await db.from("whatsapp_webhook_queue").update({ status: attempts >= MAX_ATTEMPTS ? "failed" : "pending", attempts, last_error: err, available_at: new Date(Date.now() + wait * 1000).toISOString() }).eq("id", id));
    },
    async archive(payload) {
      const { messages, statuses } = parsePayload(payload);
      // deno-lint-ignore no-explicit-any
      const entries = ((payload as any)?.entry ?? []).flatMap((e: any) => e?.changes ?? []).map((c: any) => c?.value ?? {});
      for (const v of entries) {
        const pid = v?.metadata?.phone_number_id ?? null;
        for (const m of (v?.messages ?? [])) {
          if (!messages.some((x) => x.id === m?.id)) continue;
          const ts = Number(m.timestamp);
          must(await db.from("whatsapp_inbox").upsert({
            wa_message_id: m.id, phone_number_id: pid, from_number: m.from, contact_name: v?.contacts?.[0]?.profile?.name ?? null,
            msg_type: m.type ?? null, text_body: m.text?.body ?? null, media_id: m.image?.id ?? m.document?.id ?? m.audio?.id ?? m.video?.id ?? null,
            sent_at: Number.isFinite(ts) && ts > 0 ? new Date(ts * 1000).toISOString() : null, raw: m,
          }, { onConflict: "wa_message_id", ignoreDuplicates: true }));
        }
        for (const s of (v?.statuses ?? [])) {
          if (!statuses.some((x) => x.id === s?.id)) continue;
          const ts = Number(s.timestamp); const er = s.errors?.[0];
          must(await db.from("whatsapp_status").insert({
            wa_message_id: s.id, phone_number_id: pid, recipient: s.recipient_id ?? null, status: s.status ?? null,
            error_code: er?.code ?? null, error_title: er?.title ?? null, error_message: er?.message ?? null, error_details: er?.error_data?.details ?? null,
            status_at: Number.isFinite(ts) && ts > 0 ? new Date(ts * 1000).toISOString() : null, raw: s,
          }));
        }
      }
    },
  };
}
