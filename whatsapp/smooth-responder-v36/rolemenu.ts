// v36 — chat only (owner, 30 Nov 2026): every row is a word this chat answers; no row opens a page or sends a /go link.
// v35 — chemist and distributor rows TODAY, MONEY, DUES, STAFF, GST are answered in the chat (chemist.ts).
// v34 — every role's menu opens its Bharose AI Store (owner, 29 Nov 2026: "we will make vault a default addition to
// each role in each role functioning in WhatsApp bot"; "Now you will build the bot menus for every role").
//
// Front desk ("Hi" → who are you? 1–6) → that role's menu as a WhatsApp LIST (tap "Open menu", pick one row).
// Each row opens one app screen through a ONE-TIME SIGNED-IN link (wa_go_create → {APP}/go/<code>, 10 minutes, once),
// so nobody types an email or password. Row ids ("rm.<role>.<n>") come back as the message text, so no session row
// is needed and a typed "2" on the front desk still means "Medical shop" as before.
//
// Accounts: a number already linked to an app account (wa_links) gets its link at once. A patient with no account gets
// the free WhatsApp-only account made from the number on the tap (same as the Vault, v21). For business roles an
// account is never made silently, because the person may already use the app with email: the reply explains LINK and
// offers ONE button "New account" (id rm.<role>.<n>.new) that makes the WhatsApp account and then sends the link.
//
// HARD RULE (AGENTS.md, 21 Nov 2026): no medicine order, bill content, list or status in WhatsApp. Rows are neutral
// screen names; the work happens in the app. A test checks the words.
import type { Inbound, Lang, Out } from "./bot.ts";

export type MenuRole = "patient" | "chemist" | "distributor" | "doctor" | "hospital" | "business";
export const MENU_ROLES: MenuRole[] = ["patient", "chemist", "distributor", "doctor", "hospital", "business"];
type T2 = [te: string, en: string];
/** v36: every row is a CHAT WORD the bot itself answers (the handler re-reads the tap as that word). No pages.
 *  desk = needs a linked account with a medical shop or distributor (chemist.ts). */
export type RoleItem = { title: T2; note: T2; chat: string; desk?: boolean };

const papers: RoleItem = { title: ["నా పత్రాలు", "My papers"], note: ["ఫోటో/PDF పంపండి — భద్రంగా దాచుతాం", "Send a photo or PDF — kept safe"], chat: "MY PAPERS" };
const hospital: RoleItem = { title: ["ఆసుపత్రి, అంబులెన్స్", "Hospital & ambulance"], note: ["108, దగ్గరి ఆసుపత్రి ఫోన్ నంబర్లు", "108 and nearby hospital phone numbers"], chat: "HOSPITALS" };
const auto: RoleItem = { title: ["ఆటో బుక్ చేయండి", "Book an auto"], note: ["ఎక్కడికి — వాయిస్‌తో చెప్పండి", "Say where to — a voice note works"], chat: "AUTO" };
const later: RoleItem = { title: ["తర్వాతకు ఆటో", "Auto for later"], note: ["రేపు లేదా ఒక సమయానికి", "Tomorrow or at a set time"], chat: "LATER" };
const seva: RoleItem = { title: ["సేవలు, సహాయకులు", "Helpers & services"], note: ["పనివారు, అద్దె, రవాణా", "Workers, rent, transport"], chat: "SEVA" };
const jobs: RoleItem = { title: ["ఉద్యోగాలు", "Jobs"], note: ["ఉద్యోగం వెతకండి లేదా ఇవ్వండి", "Find a job or hire"], chat: "JOBS" };
const hire: RoleItem = { title: ["సిబ్బందిని తీసుకోండి", "Hire staff"], note: ["ఉద్యోగ ప్రకటన ఇవ్వండి", "Post a job"], chat: "JOBS" };
// v101: hospital / clinic staff register a patient in one line (hospital.ts; needs a linked hospital staff account).
const reg: RoleItem = { title: ["పేషెంట్ నమోదు", "Register a patient"], note: ["REG పేరు వయసు ఊరు ఫోన్", "REG name age place phone"], chat: "REG" };
const desk = (title: T2, note: T2, chat: string): RoleItem => ({ title, note, chat, desk: true });
const today = desk(["ఈరోజు పనులు", "Today's list"], ["డబ్బు, బాకీలు, GST", "Money, dues and GST"], "TODAY");
const money = desk(["డబ్బు", "Money"], ["అమ్మకాలు, కొనుగోళ్లు, చివరి చెల్లింపు", "Sales, purchases, last payment"], "MONEY");
const dues = desk(["బాకీలు", "Dues"], ["పార్టీలు, మొత్తాలు, గుర్తు సందేశం", "Parties, amounts, a reminder to send"], "DUES");
const staff = desk(["సిబ్బంది", "Staff"], ["ఎవరికి ప్రవేశం ఉంది, చేర్చండి", "Who has access; add someone"], "STAFF");
const gst = desk(["GST తేదీలు", "GST dates"], ["గడువులు, ఈ నెల మొత్తాలు", "Due dates and this month's totals"], "GST");

/** Each role: only what finishes inside this chat. At most 10 rows (WhatsApp list limit). */
export const ROLE_MENUS: Record<MenuRole, { name: T2; items: RoleItem[] }> = {
  patient: { name: ["రోగి / కుటుంబం", "Patient / family"], items: [hospital, auto, later, papers, seva, jobs] },
  chemist: { name: ["మెడికల్ షాప్", "Medical shop"], items: [today, money, dues, staff, gst, papers, hire] },
  distributor: { name: ["డిస్ట్రిబ్యూటర్", "Distributor"], items: [today, money, dues, staff, gst, papers, hire] },
  doctor: { name: ["డాక్టర్ / క్లినిక్", "Doctor / clinic"], items: [hire, papers, seva, hospital] },
  hospital: { name: ["ఆసుపత్రి", "Hospital"], items: [reg, hire, papers, seva] },
  business: { name: ["ఇతర షాప్ / వ్యాపారం", "Other shop / business"], items: [
    { title: ["వాట్సాప్‌లో నా షాప్", "My shop on WhatsApp"], note: ["ఫోటో + ధర పంపితే షాప్‌లో చేరుతుంది", "Send a photo + price to add it"], chat: "SHOP" },
    { title: ["కస్టమర్ అభ్యర్థనలు", "Customer requests"], note: ["ఎవరు ఏమి అడిగారు", "Who asked for what"], chat: "MYSHOP" },
    papers, hire, seva,
  ] },
};

/** The front-desk intents that open a role menu (bot.ts intentOf names). */
export const roleOfIntent = (intent: string): MenuRole | null => (MENU_ROLES as string[]).includes(intent) ? intent as MenuRole : null;

export type RoleMenuOps = {
  /** Remember who they said they are (wa_contacts.segment, as the front desk always did). */
  remember(n: string, role: MenuRole): Promise<void>;
  /** v36: does this number have a linked account with a medical shop or distributor (chemist desk)? */
  hasDesk(n: string): Promise<"yes" | "not_linked" | "no_shop">;
  /** The one page kept for linking an existing email account to this number ({APP}/whatsapp-link). */
  linkPage: string;
};

const tx = (lang: Lang, t: T2) => (lang === "te" ? t[0] : t[1]);
const back = (lang: Lang) => tx(lang, ["మెనూ కోసం 0 పంపండి.", "Send 0 for the menu."]);

/** The role menu as a WhatsApp list (rows ≤ 24-character titles, ≤ 72-character notes; ids come back as text). */
export function roleMenu(role: MenuRole, lang: Lang): Out[] {
  const r = ROLE_MENUS[role];
  const text = tx(lang, [
    `✅ ${r.name[0]}\n"మెనూ తెరవండి" నొక్కి ఒకటి ఎంచుకోండి — అన్నీ ఇక్కడే ఈ చాట్‌లో.\n${back("te")}`,
    `✅ ${r.name[1]}\nTap "Open menu" and pick one — everything happens right here in this chat.\n${back("en")}`,
  ]);
  return [{ text, list: { button: tx(lang, ["మెనూ తెరవండి", "Open menu"]), rows: r.items.map((it, i) => ({
    id: `rm.${role}.${i + 1}`, title: tx(lang, it.title).slice(0, 24), description: tx(lang, it.note).slice(0, 72),
  })) } }];
}

/** "rm.chemist.3" (".new" from v35 buttons still accepted) → the row (null for anything else). */
export function parseRow(text: string): { role: MenuRole; n: number } | null {
  const m = /^rm\.([a-z]+)\.(\d{1,2})(\.new)?$/.exec(text.trim());
  if (!m) return null;
  const role = roleOfIntent(m[1]!);
  const n = Number(m[2]);
  if (!role || n < 1 || n > ROLE_MENUS[role].items.length) return null;
  return { role, n };
}

/** v36: a row tap → its chat word, or a reply when the desk is not set up for this number. */
export async function rowTap(m: Inbound, lang: Lang, ops: RoleMenuOps): Promise<{ word: string } | { reply: Out[] } | null> {
  if (m.media) return null;
  const row = parseRow(m.text);
  if (!row) return null;
  const item = ROLE_MENUS[row.role].items[row.n - 1]!;
  if (item.desk) {
    const d = await ops.hasDesk(m.from).catch(() => "not_linked" as const);
    if (d === "not_linked") return { reply: [{ text: tx(lang, [
      `🔐 ${tx(lang, item.title)}\nఈ WhatsApp నంబర్ మీ షాప్ ఖాతాకు ఇంకా లింక్ కాలేదు. ఒక్కసారి మాత్రమే: ${ops.linkPage} తెరిచి మీ ఈమెయిల్‌తో సైన్ ఇన్ అయి, చూపిన కోడ్‌ను ఇక్కడ LINK <కోడ్> గా పంపండి.\n${back("te")}`,
      `🔐 ${tx(lang, item.title)}\nThis WhatsApp number is not linked to your shop's account yet. Once only: open ${ops.linkPage}, sign in with your email, and send the code shown there here as LINK <code>.\n${back("en")}`]) }] };
    if (d === "no_shop") return { reply: [{ text: tx(lang, [
      `${tx(lang, item.title)}: ఈ నంబర్‌కు లింక్ అయిన ఖాతాలో మెడికల్ షాప్ లేదా డిస్ట్రిబ్యూటర్ లేదు.\n${back("te")}`,
      `${tx(lang, item.title)}: the account linked to this number has no medical shop or distributor.\n${back("en")}`]) }] };
  }
  return { word: item.chat };
}

/** A front-desk role choice (1–6 or the word) → that role's chat menu. undefined = not ours. */
export async function handleRoleMenu(m: Inbound, lang: Lang, intent: string | null, ops: RoleMenuOps): Promise<Out[] | undefined> {
  if (m.media) return undefined;
  const role = intent ? roleOfIntent(intent) : null;
  if (!role) return undefined;
  await ops.remember(m.from, role).catch(() => {});
  return roleMenu(role, lang);
}
