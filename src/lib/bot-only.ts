// Bot-only mode (owner, 30 Nov 2026: "assume there only back mechanism to every feature of what can be done on a WhatsApp
// screen with support of BOT and only those features remain, other features stay away for now").
//
// The Bharose AI WhatsApp bot is the only front door. Every page except the few below shows one screen that says the work
// happens in the WhatsApp chat. Nothing is deleted: the code, data, server routes (/api/*) and database stay as the back
// mechanism the bot uses. To bring the pages back, set BOT_ONLY to false (one change).
import { WHATSAPP_BOT_NUMBER } from "./launch-flags";
import { GOALS } from "./rx-desk";
import { QUADRANT_PATHS } from "./chemist-quadrants";
import { reachAreasFor } from "./reach-home";

export const BOT_ONLY = true;

/** Pages that stay: required legal pages (Meta / Google), contact, and linking an email account to a WhatsApp number. */
export const KEPT_PATHS = [
  "/privacy",
  "/pages-privacy",
  "/delete-account",
  "/terms",
  "/contact",
  "/auth",
  "/reset-password",
  "/whatsapp-link",
  // 5 Dec 2026 (owner: "open the old page"): the push-alert setup page stays reachable (sign-in needed) so alerts can be tested on a phone.
  "/push-setup",
  // 5 Dec 2026 (owner): the resume edit page, opened from the bot with a 30-minute secret link.
  "/resume-edit",
] as const;

/** Sections that stay open with all their pages. Groups (owner, 30 Nov 2026: "Open groups"): WhatsApp bots cannot run
 *  group chats, so Groups is the one Bharose AI Store feature kept open in bot-only mode (docs/PLAN-WA-FIRST.md rule 3).
 *  Kids' Corner (owner, 30 Nov 2026: "right from the screen you will have to develop everything"): the games, music and
 *  family videos need a screen, and the page sends nothing about the child anywhere, so it stays open too. */
// Learn & Teach (owner, 30 Nov 2026): learners and teachers each need their own screen (announcements, clips, requests).
// Temple Doorway (owner, 30 Nov 2026: "temple is going to be the screen work … make very devotee lovable"): live darshan,
// temple pages and My Temple Store need a screen; the bot's "🖥️ Temple screen" button signs devotees in.
// Driver page (owner, 1 Dec 2026: "the whole screen should turn into driver screen for the driver"): the auto driver's own screen,
// opened from the bot's "స్క్రీన్" button with a one-time link.
// Vault + one-time links (owner, 5 Dec 2026, "MANDATORY — ANDROID APP": a WhatsApp Vault link must open the installed
// app): /go/<code> signs in from the bot and /vault… is the Store it opens, in the browser and in the Android app
// (android-shell intent filter). Pages behind them that stay hidden still show the WhatsApp screen.
export const KEPT_SECTIONS = [
  "/vault",
  "/go",
  "/kids",
  "/learn-teach",
  "/temple",
  "/driver",
  "/circle",
  "/passenger",
  "/family",
  "/personal",
  "/jobzone",
  // 6 Dec 2026: the Bharosa work home (Phase 1) opened from the bot.
  "/work",
  // 6 Dec 2026: independent Chemist AI and Hospital AI home screens (job card Phase 2).
  "/chemist-home",
  "/hospital-home",
  "/screens",
  "/life",
  "/circles",
  // 7 Dec 2026 (bot v101): the Business door's one-time link opens the business page (catalogue, orders, customers, khata).
  // It still needs sign-in; the /go link signs the WhatsApp number in.
  "/business-app",
  // 7 Dec 2026 (owner "build it", 🟩 BX): business owners train their AI front desk in the app, no bot needed.
  "/biz-exec",
  // 7 Dec 2026 (owner "Approve G — open the loop", issue #682 one-loop decision): every signed-in patient may join their
  // chemist and ask "Is it available?". The medicine list stays in the app, never in WhatsApp; data access is the same RLS.
  "/join",
  "/my-shops",
] as const;

/** Rx Desk (owner job card "RX FINGERTIP CUSTOMER-CENTRIC REDESIGN", 4 Dec 2026): the chemist owner's and staff's
 *  screen workspace, and the existing chemist screens its six goals and "All tools" open (they must stay reachable).
 *  Those screens still need sign-in and shop membership; nothing else reopens. To hide them again: set this to false. */
export const RX_DESK_OPEN = true;
const toolPath = (to: string) => to.split("?")[0]!.replace(/\/+$/, "");
/** Personal (patient-side) screens linked from the chemist menu stay with the bot, as before. */
const NOT_SHOP_WORK = new Set(["/my-health", "/doctors", "/learn"]);
export const RX_DESK_SECTIONS: string[] = [
  ...new Set([
    "/rx-desk",
    "/talk",
    // Rx Desk AI "Bring my shop in" (job card 5 Dec 2026): product photos one by one / many at once, and their Check & confirm.
    "/photo-pilot",
    "/photo-batch",
    "/photo-check",
    ...GOALS.flatMap((g) => g.tools.flatMap((t) => ("to" in t ? [toolPath(t.to)] : []))).map((x) =>
      x.startsWith("/biz/") ? "/biz" : x,
    ),
    ...reachAreasFor("chemist").flatMap((a) =>
      a.items.flatMap((i) => (i.to ? [toolPath(i.to)] : [])),
    ),
    // Chemist AI master structure (5 Dec 2026): the four quadrants open only these existing screens.
    ...QUADRANT_PATHS.map(toolPath).map((x) => (x.startsWith("/biz/") ? "/biz" : x)),
  ]),
].filter((x) => !NOT_SHOP_WORK.has(x));

/** Tester switch (owner "Approve A and B", 7 Dec 2026; issue #682 Stage 0.1): approved TEST accounts (public.app_testers,
 *  am_i_tester()) may open these hidden screens again so the patient → chemist → distributor flows can be tried on the
 *  live site. Everyone else still sees the WhatsApp screen. UI only: data access is the same RLS for every account. */
export const TESTER_SECTIONS = [
  "/pharmacy",
  "/welcome",
  "/my-health",
  "/my-records",
  "/medicine-times",
  "/companion",
  "/caregivers",
  "/caregiver",
  "/patient",
  "/chemist",
  "/distributor",
  "/directory",
  "/doctors",
] as const;

/** Does this pathname still show its own page in bot-only mode? ("/" shows the bot landing instead.)
 *  `tester` is true only for a signed-in account listed in public.app_testers. */
export function pageStays(pathname: string, tester = false): boolean {
  if (!BOT_ONLY) return true;
  const p = pathname.replace(/\/+$/, "") || "/";
  const under = (s: string) => p === s || p.startsWith(`${s}/`);
  return (
    (KEPT_PATHS as readonly string[]).includes(p) ||
    KEPT_SECTIONS.some(under) ||
    (RX_DESK_OPEN && RX_DESK_SECTIONS.some(under)) ||
    (tester && TESTER_SECTIONS.some(under))
  );
}

/** A hidden page that a tester could open (the page waits for the tester check before showing the WhatsApp screen). */
export function testerMayOpen(pathname: string): boolean {
  return BOT_ONLY && !pageStays(pathname) && pageStays(pathname, true);
}

export const BOT_CHAT_URL = `https://wa.me/${WHATSAPP_BOT_NUMBER}?text=Hi`;
/** Opens the bot chat with the word already typed (the person only taps Send). */
export const botChatWith = (word: string) =>
  `https://wa.me/${WHATSAPP_BOT_NUMBER}?text=${encodeURIComponent(word)}`;
/** Owner, 5 Dec 2026: a link with the name and "Hi" lands on the same Rx Desk as the Hi-list row (bot v86 roleFromWords). */
export const CHEM_AI_WORD = "Hi Chemist AI";
export const CHEM_AI_CHAT_URL = botChatWith(CHEM_AI_WORD);

type T = { en: string; te: string };
export const botOnlyText: {
  title: T;
  chat: T;
  emergency: T;
  hidden: T;
  linkEmail: T;
  groups: { icon: string; name: T; does: T; to: string; word: string; tone: [string, string] }[];
  privacy: T;
  deleteAccount: T;
  terms: T;
  contact: T;
  lang: T;
  rxDesk: T;
  chemAiChat: T;
} = {
  title: { en: "Fingertip AI", te: "ఫింగర్‌టిప్ AI" },
  chat: { en: "Chat on WhatsApp", te: "WhatsApp లో చాట్ చేయండి" },
  emergency: { en: "Emergency: call 108", te: "అత్యవసరం: 108 కి కాల్ చేయండి" },
  hidden: {
    en: "This page is not open now. Pick one below.",
    te: "ఈ పేజీ ఇప్పుడు తెరవదు. కింద ఒకటి ఎంచుకోండి.",
  },
  linkEmail: {
    en: "Already signed in with email before? Link your WhatsApp number once",
    te: "ఇంతకు ముందు ఈమెయిల్‌తో సైన్ ఇన్ అయ్యారా? మీ WhatsApp నంబర్‌ను ఒక్కసారి లింక్ చేయండి",
  },
  groups: [
    {
      // owner, 12 Dec 2026: "put Work first" — the employment core leads the front page.
      icon: "👷",
      name: { en: "Fingertip Work", te: "ఫింగర్‌టిప్ వర్క్" },
      does: {
        en: "Work, jobs, workers, business and emergency in one place",
        te: "పని, ఉద్యోగం, పనివారు, వ్యాపారం, అత్యవసరం — ఒకే చోట",
      },
      to: "/work",
      word: "Hi",
      tone: ["#15803d", "#0f766e"],
    },
    {
      icon: "🕉️",
      name: { en: "Temple Circles", te: "Temple Circles" },
      does: {
        en: "Temples, prayers, knowledge and daily guidance",
        te: "గుళ్లు, ప్రార్థన, జ్ఞానం, రోజువారీ మార్గదర్శనం",
      },
      to: "/temple/space",
      // The live bot still answers this word; a new word waits for the coordinator's next bot release.
      word: "Hi Sanatana AI",
      tone: ["#c2410c", "#9f1239"],
    },
    {
      icon: "💊",
      name: { en: "Bharose Chemist", te: "భరోసే కెమిస్ట్" },
      does: {
        en: "Rx Desk: money, dues, staff and GST dates",
        te: "Rx డెస్క్: డబ్బు, బాకీలు, సిబ్బంది, GST తేదీలు",
      },
      to: "/chemist-home",
      word: "Hi Chemist AI",
      tone: ["#0f766e", "#155e75"],
    },
    {
      icon: "🏥",
      name: { en: "Bharose Hospital", te: "భరోసే హాస్పిటల్" },
      does: {
        en: "Departments, staff, circles and the Bharose Store",
        te: "డిపార్ట్‌మెంట్లు, సిబ్బంది, సర్కిల్స్, భరోసే స్టోర్",
      },
      to: "/hospital-home",
      word: "Hi Hospital",
      tone: ["#1d4ed8", "#4338ca"],
    },
    {
      icon: "💼",
      name: { en: "Bharose Jobs", te: "భరోసే జాబ్స్" },
      does: { en: "Find a job or hire staff", te: "ఉద్యోగం వెతకండి లేదా సిబ్బందిని తీసుకోండి" },
      to: "/jobzone",
      word: "Hi Job seeker",
      tone: ["#0f766e", "#16a34a"],
    },
    {
      icon: "🧑‍💼",
      name: { en: "Bharose Employers", te: "భరోసే ఎంప్లాయర్స్" },
      does: { en: "Post a job and hire staff", te: "పని పెట్టండి, సిబ్బందిని తీసుకోండి" },
      to: "/jobzone/employer",
      word: "Hi Employer",
      tone: ["#5b21b6", "#7c3aed"],
    },
    {
      // 7 Dec 2026 (owner: "There is no Business option available to select"): Business Home (/business-app, kept
      // open above; sign-in first) gets its own card; WhatsApp "Hi Business" opens the same page (bot v101).
      icon: "🏪",
      name: { en: "Bharose Business", te: "భరోసే బిజినెస్" },
      does: { en: "Catalogue, customers, khata and sales", te: "క్యాటలాగ్, కస్టమర్లు, ఖాతా, అమ్మకాలు" },
      to: "/business-app",
      word: "Hi Business",
      tone: ["#b45309", "#9a3412"],
    },
    {
      icon: "🤝",
      name: { en: "Bharose Circles", te: "భరోసే సర్కిల్స్" },
      does: { en: "Circles, games and friends", te: "సర్కిల్స్, ఆటలు, స్నేహితులు" },
      to: "/screens",
      word: "Hi Youth",
      tone: ["#a21caf", "#ec4899"],
    },
  ],

  privacy: { en: "Privacy", te: "గోప్యత" },
  deleteAccount: { en: "Delete account", te: "ఖాతా తొలగింపు" },
  terms: { en: "Terms", te: "నిబంధనలు" },
  contact: { en: "Contact", te: "సంప్రదించండి" },
  lang: { en: "తెలుగు", te: "English" },
  rxDesk: {
    en: "Chemist owner or staff? Open Rx Desk",
    te: "కెమిస్ట్ యజమాని లేదా సిబ్బందా? Rx డెస్క్ తెరవండి",
  },
  chemAiChat: { en: "Chemist AI on WhatsApp", te: "WhatsApp లో కెమిస్ట్ AI" },
};
