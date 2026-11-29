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
/** chat (v35): a word the chat itself answers (TODAY, MONEY, DUES, STAFF, GST — chemist.ts); path is the fallback page. */
export type RoleItem = { title: T2; note: T2; path: string; chat?: string };

const papers: RoleItem = { title: ["నా పత్రాలు", "My papers"], note: ["ఫోటోలు, PDFలు దాచుకోండి", "Keep photos and PDFs safe"], path: "/vault/documents" };
const saved: RoleItem = { title: ["దాచినవి", "Saved links & notes"], note: ["లింకులు, నోట్స్", "Links and notes you saved"], path: "/vault/saved" };

/** Each role: its Vault page first, then the screens it uses most. Every path is in GO_PATHS (src/lib/wa-go.ts) and in
 *  the live wa_go_path_ok list (migration 20261129155149); a test checks against GO_PATHS. At most 10 rows (WhatsApp). */
export const ROLE_MENUS: Record<MenuRole, { name: T2; items: RoleItem[] }> = {
  patient: { name: ["రోగి / కుటుంబం", "Patient / family"], items: [
    { title: ["నా స్టోర్", "My Store"], note: ["మీ పనులన్నీ ఒకచోట", "Everything for you in one place"], path: "/vault/r/patient" },
    { title: ["నా ఆరోగ్య రికార్డులు", "My health records"], note: ["రిపోర్టులు భద్రంగా, మీకు మాత్రమే", "Reports kept private, only for you"], path: "/my-records" },
    { title: ["నా షాపులు", "My shops"], note: ["మీరు చేరిన షాపులు", "Shops you have joined"], path: "/my-shops" },
    { title: ["నా రిమైండర్లు", "My reminders"], note: ["సమయానికి ఫోన్ గుర్తు చేస్తుంది", "Your phone reminds you on time"], path: "/medicine-times" },
    { title: ["అపాయింట్‌మెంట్లు", "Appointments"], note: ["డాక్టర్, టెస్ట్ తేదీలు", "Doctor and test dates"], path: "/appointments" },
    { title: ["నా రోజు", "My day"], note: ["ఈరోజు ఏమి చేయాలి", "What today holds"], path: "/my-day" },
    papers,
  ] },
  chemist: { name: ["మెడికల్ షాప్", "Medical shop"], items: [
    { title: ["నా స్టోర్", "My Store"], note: ["షాప్ పనులు ఒకచోట", "Your shop's work in one place"], path: "/vault/r/chemist" },
    { title: ["ఈరోజు పనులు", "Today's list"], note: ["ఇక్కడే చాట్‌లో — సంఖ్యలు, డబ్బు", "Right here in chat — counts and money"], path: "/today", chat: "TODAY" },
    { title: ["డబ్బు", "Money"], note: ["అమ్మకాలు, కొనుగోళ్లు, చివరి చెల్లింపు", "Sales, purchases, last payment"], path: "/today", chat: "MONEY" },
    { title: ["బాకీలు", "Dues"], note: ["పార్టీలు, మొత్తాలు, గుర్తు సందేశం", "Parties, amounts, a reminder to send"], path: "/orders", chat: "DUES" },
    { title: ["కస్టమర్ అభ్యర్థనలు", "Customer requests"], note: ["చూసి జవాబు ఇవ్వండి", "See and answer them"], path: "/patient-orders" },
    { title: ["కొనుగోలు బిల్లులు", "Purchase bills"], note: ["బిల్లు ఫోటో తీయండి", "Take a photo of the bill"], path: "/purchase-invoice" },
    { title: ["అమ్మకం బిల్లులు", "Sales bills"], note: ["చేతి బిల్లుల ఫోటోలు", "Photos of hand-written bills"], path: "/sales-bill" },
    { title: ["సిబ్బంది", "Staff"], note: ["ఎవరికి ప్రవేశం ఉంది, చేర్చండి", "Who has access; add someone"], path: "/pharmacy", chat: "STAFF" },
    { title: ["GST తేదీలు", "GST dates"], note: ["గడువులు, ఈ నెల మొత్తాలు", "Due dates and this month's totals"], path: "/gst-books", chat: "GST" },
    papers,
  ] },
  distributor: { name: ["డిస్ట్రిబ్యూటర్", "Distributor"], items: [
    { title: ["నా హోమ్", "My home"], note: ["మీ పనులు", "Your work screens"], path: "/pharmacy" },
    { title: ["ఈరోజు పనులు", "Today's list"], note: ["ఇక్కడే చాట్‌లో — సంఖ్యలు, డబ్బు", "Right here in chat — counts and money"], path: "/today", chat: "TODAY" },
    { title: ["డబ్బు", "Money"], note: ["అమ్మకాలు, కొనుగోళ్లు, చివరి చెల్లింపు", "Sales, purchases, last payment"], path: "/today", chat: "MONEY" },
    { title: ["బాకీలు", "Dues"], note: ["పార్టీలు, మొత్తాలు, గుర్తు సందేశం", "Parties, amounts, a reminder to send"], path: "/orders", chat: "DUES" },
    { title: ["నా కెమిస్టులు", "My chemists"], note: ["లింకులు, బాకీలు", "Links and dues"], path: "/orders" },
    { title: ["సిబ్బంది", "Staff"], note: ["ఎవరికి ప్రవేశం ఉంది, చేర్చండి", "Who has access; add someone"], path: "/pharmacy", chat: "STAFF" },
    { title: ["GST తేదీలు", "GST dates"], note: ["గడువులు, ఈ నెల మొత్తాలు", "Due dates and this month's totals"], path: "/gst-books", chat: "GST" },
    { title: ["GST పుస్తకాలు", "GST books"], note: ["లాభం, GST", "Profit and GST"], path: "/gst-books" },
    { title: ["GST కొనుగోలు", "GST purchase"], note: ["కొనుగోలు బిల్లు ఫోటోతో", "Purchase bill from a photo"], path: "/gst-purchase" },
    papers,
  ] },
  doctor: { name: ["డాక్టర్ / క్లినిక్", "Doctor / clinic"], items: [
    { title: ["నా స్టోర్", "My Store"], note: ["క్లినిక్ పనులు ఒకచోట", "Your clinic's work in one place"], path: "/vault/r/doctor" },
    { title: ["పేషెంట్ రిజిస్టర్", "Patient register"], note: ["పేషెంట్లను చేర్చండి, వెతకండి", "Add or find a patient"], path: "/patient-register" },
    { title: ["క్లినిక్ డెస్క్", "Clinic desk"], note: ["OP, టోకెన్లు", "OP and tokens"], path: "/hospital-desk" },
    { title: ["నా హోమ్", "My home"], note: ["మీ పనులు", "Your work screens"], path: "/doctor" },
    papers,
  ] },
  hospital: { name: ["ఆసుపత్రి", "Hospital"], items: [
    { title: ["నా స్టోర్", "My Store"], note: ["ఆసుపత్రి పనులు ఒకచోట", "Your hospital's work in one place"], path: "/vault/r/hospital" },
    { title: ["హాస్పిటల్ డెస్క్", "Hospital desk"], note: ["OP, ల్యాబ్, వార్డు", "OP, lab and ward"], path: "/hospital-desk" },
    { title: ["పేషెంట్ రిజిస్టర్", "Patient register"], note: ["పేషెంట్లను చేర్చండి, వెతకండి", "Add or find a patient"], path: "/patient-register" },
    { title: ["GST పుస్తకాలు", "GST books"], note: ["లాభం, GST", "Profit and GST"], path: "/gst-books" },
    { title: ["నా హోమ్", "My home"], note: ["మీ పనులు", "Your work screens"], path: "/hospital" },
    papers,
  ] },
  business: { name: ["ఇతర షాప్ / వ్యాపారం", "Other shop / business"], items: [
    { title: ["నా స్టోర్", "My Store"], note: ["వ్యాపారం పనులు ఒకచోట", "Your business work in one place"], path: "/vault/r/owner" },
    { title: ["నా వ్యాపారం", "My business"], note: ["కస్టమర్లు, ధరల పట్టిక, ఖాతా", "Customers, price list, khata"], path: "/business-app" },
    { title: ["GST బిల్లు", "GST invoice"], note: ["బిల్లు తయారు చేయండి", "Make a bill"], path: "/gst-invoice" },
    { title: ["GST పుస్తకాలు", "GST books"], note: ["లాభం, GST", "Profit and GST"], path: "/gst-books" },
    saved,
    papers,
  ] },
};

/** The front-desk intents that open a role menu (bot.ts intentOf names). */
export const roleOfIntent = (intent: string): MenuRole | null => (MENU_ROLES as string[]).includes(intent) ? intent as MenuRole : null;

export type RoleMenuOps = {
  appBase: string;
  /** Is this number linked to an app account (wa_links)? */
  linked(n: string): Promise<boolean>;
  /** Makes (or reuses) the WhatsApp-only account for this number and links it (vault v21 path). */
  account(n: string, name?: string): Promise<void>;
  /** One-time signed-in link code (wa_go_create), or null. */
  goCode(n: string, path: string): Promise<string | null>;
  /** Remember who they said they are (wa_contacts.segment, as the front desk always did). */
  remember(n: string, role: MenuRole): Promise<void>;
  /** v35: a row with a chat word is answered in the chat (chemist.ts); undefined = fall back to its page link. */
  chat?(m: Inbound, lang: Lang, word: string): Promise<Out[] | undefined>;
};

const tx = (lang: Lang, t: T2) => (lang === "te" ? t[0] : t[1]);
const back = (lang: Lang) => tx(lang, ["మెనూ కోసం 0 పంపండి.", "Send 0 for the menu."]);

/** The role menu as a WhatsApp list (rows ≤ 24-character titles, ≤ 72-character notes; ids come back as text). */
export function roleMenu(role: MenuRole, lang: Lang): Out[] {
  const r = ROLE_MENUS[role];
  const text = tx(lang, [
    `✅ ${r.name[0]}\nమీ భరోసే AI స్టోర్ సిద్ధం 🔐\n"మెనూ తెరవండి" నొక్కి ఒకటి ఎంచుకోండి. లింక్ మీ పేజీని మీ పేరుతో తెరుస్తుంది — పాస్‌వర్డ్ అవసరం లేదు.\n${back("te")}`,
    `✅ ${r.name[1]}\nYour Bharose AI Store is ready 🔐\nTap "Open menu" and pick one. The link opens your page already signed in — no password.\n${back("en")}`,
  ]);
  return [{ text, list: { button: tx(lang, ["మెనూ తెరవండి", "Open menu"]), rows: r.items.map((it, i) => ({
    id: `rm.${role}.${i + 1}`, title: tx(lang, it.title).slice(0, 24), description: tx(lang, it.note).slice(0, 72),
  })) } }];
}

/** "rm.chemist.3" / "rm.chemist.3.new" → the row (null for anything else). */
export function parseRow(text: string): { role: MenuRole; n: number; isNew: boolean } | null {
  const m = /^rm\.([a-z]+)\.(\d{1,2})(\.new)?$/.exec(text.trim());
  if (!m) return null;
  const role = roleOfIntent(m[1]!);
  const n = Number(m[2]);
  if (!role || n < 1 || n > ROLE_MENUS[role].items.length) return null;
  return { role, n, isNew: Boolean(m[3]) };
}

/** Handles a role choice from the front desk (intent) or a row tap. undefined = not ours. */
export async function handleRoleMenu(m: Inbound, lang: Lang, intent: string | null, ops: RoleMenuOps): Promise<Out[] | undefined> {
  if (m.media) return undefined;
  const row = parseRow(m.text);
  if (!row) {
    const role = intent ? roleOfIntent(intent) : null;
    if (!role) return undefined;
    await ops.remember(m.from, role).catch(() => {});
    return roleMenu(role, lang);
  }
  const item = ROLE_MENUS[row.role].items[row.n - 1]!;
  const title = tx(lang, item.title);
  if (!(await ops.linked(m.from))) {
    if (row.role === "patient" || row.isNew) {
      await ops.account(m.from, m.name);
    } else {
      // A business person may already use the app with email: never make a second account without asking.
      const base0 = ops.appBase.replace(/\/$/, "");
      return [{
        text: tx(lang, [
          `🔐 ${title}\nఈ నంబర్‌ను మీ ఖాతాకు ఒకసారి లింక్ చేయాలి.\n• ఇప్పటికే ఈమెయిల్‌తో సైన్ ఇన్ అవుతున్నారా? ${base0}/whatsapp-link తెరిచి, సైన్ ఇన్ అయి, కోడ్ తీసుకుని ఇక్కడ LINK <కోడ్> పంపండి.\n• కొత్తవారా? క్రింద "కొత్త ఖాతా" నొక్కండి — ఈ WhatsApp నంబరే మీ ఉచిత ఖాతా.\n${back("te")}`,
          `🔐 ${title}\nThis number needs to be linked to your account once.\n• Already sign in with email? Open ${base0}/whatsapp-link, sign in, get the code and send LINK <code> here.\n• New? Tap "New account" below — this WhatsApp number becomes your free account.\n${back("en")}`,
        ]),
        buttons: [{ id: `rm.${row.role}.${row.n}.new`, title: tx(lang, ["కొత్త ఖాతా", "New account"]) }],
      }];
    }
  }
  if (item.chat && ops.chat) {
    const said = await ops.chat({ ...m, text: item.chat }, lang, item.chat).catch(() => undefined);
    if (said) return said;
  }
  const code = await ops.goCode(m.from, item.path);
  const base = ops.appBase.replace(/\/$/, "");
  if (!code) {
    return [{ text: tx(lang, [
      `${title}: ${base}${item.path}\n(లింక్ ఇప్పుడు తయారు కాలేదు; పేజీలో సైన్ ఇన్ అవ్వండి.)\n${back("te")}`,
      `${title}: ${base}${item.path}\n(A signed-in link could not be made just now; please sign in on the page.)\n${back("en")}`,
    ]) }];
  }
  return [{ text: tx(lang, [
    `🔐 ${title}\nనొక్కండి — మీ పేరుతో తెరుచుకుంటుంది (ఒకసారి మాత్రమే, 10 నిమిషాలు):\n${base}/go/${code}\nఇంకోసారి కావాలంటే మెనూలో మళ్ళీ నొక్కండి. ${back("te")}`,
    `🔐 ${title}\nTap — it opens signed in (works once, for 10 minutes):\n${base}/go/${code}\nNeed it again? Tap the menu again. ${back("en")}`,
  ]) }];
}
