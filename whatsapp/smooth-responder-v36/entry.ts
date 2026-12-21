// v71 — Bharose Auto and Bharose Jobs: dedicated WhatsApp entrances (GitHub issue #516, owner: "Do not display unrelated
// services on entry. Keep other services as a secondary option.").
//
// wa.me/917842449808?text=AUTO → "Who are you?" with ONLY Passenger / Driver (+ Other services).
// wa.me/917842449808?text=JOBS → "Who are you?" with ONLY Job seeker / Employer (+ Other services).
// A tap saves (service, role) for that WhatsApp number (wa_entry_prefs) and opens that role's chat. Later "Hi" opens the
// last selected role directly. AUTO / JOBS typed again always show the entrance (explicit entry overrides the saved one).
// "0", MENU or ALL, and "Other services" show the old full list (homemenu.ts) — a secondary option only.
//
// Pure planning: planEntry() decides, the handler performs the chosen run (handler.ts). No database call in here.
// Rules kept: no medicine words (WhatsApp rule 00); STOP/consent is checked by the caller before this runs; a ride
// already in progress keeps its own replies (AUTO then falls through to the auto flow).
import type { Lang, Out } from "./bot.ts";
import { AUTO_PAUSED, AUTO_WORDS, autoPausedOut, homeMenu } from "./homemenu.ts";
import { shopStatus, type ShopHours } from "./shophours.ts";

export type Service = "auto" | "jobs";
export type Role = "passenger" | "driver" | "jobseeker" | "employer";
export type Run = "passenger" | "employer" | "auto" | "driver" | "jobs" | "post" | "myJobs" | "circles" | "devotee" | "pujari";
export type EntryPref = { service: Service; role: Role };
export type EntryInput = {
  text: string;
  media: boolean;
  lang: Lang;
  /** The saved (service, role) for this number, read by the caller only when needsPref() says so. */
  pref: EntryPref | null;
  /** A ride is in progress: AUTO keeps its own replies (the auto flow runs as before). */
  rideOpen: boolean;
  /** A jobs step is waiting for an answer: JOBS / Hi keep their own replies. */
  jobsWaiting: boolean;
};
export type EntryPlan =
  | { kind: "reply"; out: Out[] }
  /** v101: the Business door — the handler sends one signed-in link to the business page. */
  | { kind: "business" }
  /** Universal entry (owner, 8 Dec 2026): Hi → one native cta_url button that opens the Bharose AI home, signed in. */
  | { kind: "home" }
  /** One loop (owner, Approve G, 7 Dec 2026): MY CHEMIST — the handler sends one signed-in link to My shops. */
  | { kind: "chemist" }
  | { kind: "run"; run: Run; service: Service; role: Role; save: boolean };

const ROLE_RUN: Record<Role, Run> = { passenger: "passenger", driver: "driver", jobseeker: "jobs", employer: "employer" };
const ROLE_SERVICE: Record<Role, Service> = { passenger: "auto", driver: "auto", jobseeker: "jobs", employer: "jobs" };

/** Exact entrance words only (a sentence with "auto" in it is not an entrance and keeps its old handling). */
export const AUTO_ENTRY = /^(auto|🛺|ఆటో|ఆటొ|ఆటో కావాలి)$/iu;
export const JOBS_ENTRY = /^(jobs?|ఉద్యోగాలు|ఉద్యోగం|జాబ్స్|జాబ్|naukri)$/iu;
export const HI_WORDS = /^(hi|hello|hey|hai|hii|namaste|నమస్తే|హాయ్|హలో)$/iu;
export const MENU_WORDS = /^(0|menu|all|మెనూ|అన్నీ)$/iu;
export const SWITCH_WORDS = /^(switch|change|మార్చు|మార్చండి)$/iu;
/** v101: the work card's own words (FEST shows this week's poster with the three doors). */
export const WORK_WORDS = /^(work|fest|పని|ఫెస్ట్)$/iu;
/** v101: the Business door (card button, Hi-list row). */
export const BUSINESS_TAP = /^(ent\.b|hm\.r\.business)$/;

/** Only these lookups need the database: the caller reads the saved pref just for them. */
export const needsPref = (text: string): boolean => HI_WORDS.test(text.trim()) || SWITCH_WORDS.test(text.trim());

const T = (lang: Lang, te: string, en: string) => (lang === "te" ? te : en);

/** v101 (owner, 7 Dec 2026: "make a separate card for only these 3", "Make bot v101"): Hi, JOBS and FEST show one
 *  vibrant poster with the three work doors as buttons. WhatsApp allows 3 reply buttons and 20 characters a title, so the
 *  titles carry no emoji. Other services stay one "0" away. The poster is a public file on the live site (no personal data). */
export const WORK_POSTER = "https://rx-fingertip.lovable.app/posters/work-fest.jpg";
export function workCard(lang: Lang): Out {
  return {
    text: T(lang,
      "💼 భరోసే పని · Bharose Work\nమీకు ఏది? ఒకటి నొక్కండి.\n➕ ఇతర సేవలు: 0 పంపండి",
      "💼 Bharose Work\nWhich one is you? Tap one.\n➕ Other services: send 0"),
    header: { image: WORK_POSTER },
    buttons: [
      { id: "ent.j.s", title: T(lang, "ఉద్యోగాలు/పని కొరకు", "Jobs") },
      { id: "ent.j.e", title: T(lang, "ఉద్యోగాలు ఇచ్చేవారు", "Employers") },
      { id: "ent.b", title: T(lang, "బిజినెస్", "Business") },
    ],
  };
}
/** Universal entry: the Bharose AI home screen and its one-button welcome (no raw link in the text). */
export const HOME_PAGE = "/work";
export const HOME_BUTTON = "భరోసే AI తెరవండి";
export const HOME_FALLBACK_URL = "https://rx-fingertip.lovable.app/work";
export function homeOut(lang: Lang, link: string | null): Out {
  return {
    text: T(lang,
      "🙏 నమస్తే! భరోసే AI కి స్వాగతం.\nకింది బటన్ నొక్కండి — మీ భరోసే AI హోమ్ తెరుచుకుంటుంది.",
      "🙏 Namaste! Welcome to Bharose AI.\nTap the button below to open your Bharose AI home."),
    cta: { button: HOME_BUTTON, url: link ?? HOME_FALLBACK_URL },
  };
}
/** v101: the business page opened with one signed-in link.
 *  v105 (owner X1 safety correction, 7 Dec 2026): this one link is the WHOLE Business door. No catalogue, orders or khata
 *  in chat, and the reply never repeats anything a business typed, so no shop of any category (a pharmacy registered as a
 *  kirana included) can put medicine names or prices into WhatsApp through this door. */
export const BUSINESS_PAGE = "/business-app";
/** v128 (owner, 12 Dec 2026: "build the next feature for business owners"): after the page link, three chat tools a
 *  business owner uses most — hire a daily worker, post a job, trade board. Fixed text only, nothing the business typed. */
export function bizToolsOut(lang: Lang): Out {
  return {
    text: T(lang, "🧰 చాట్‌లోనే చేయగలిగేవి:", "🧰 You can also do these right here in chat:"),
    buttons: [
      { id: "hm.r.needworker", title: T(lang, "👷 పనివారు కావాలి", "👷 Hire a worker") },
      { id: "hm.r.employer", title: T(lang, "📢 ఉద్యోగం పెట్టండి", "📢 Post a job") },
      { id: "hm.r.bizopp", title: T(lang, "💡 వ్యాపార అవకాశాలు", "💡 Opportunities") },
    ],
  };
}
export function businessOut(lang: Lang, link: string): Out {
  return {
    text: T(lang,
      "🏪 మీ బిజినెస్ పేజీ — పని అంతా పేజీలోనే.\n(లింక్ 10 నిమిషాలు, ఒక్కసారే పనిచేస్తుంది)",
      "🏪 Your business page — all the work happens on the page.\n(The link works once, for 10 minutes)"),
    cta: { button: T(lang, "బిజినెస్ తెరవండి", "Open business"), url: link },
  };
}

/** One loop (owner "Approve G — open the loop", issue #682): a patient sends MY CHEMIST (the shop's join page has a
 *  button that types it) and gets ONE signed-in link to My shops, where they join their chemist and ask "Is it
 *  available?". Rule 00: this reply names no medicine, and nothing about medicines is asked or shown in WhatsApp. */
export const CHEMIST_DOOR = /^(my\s*chemist|నా\s*కెమిస్ట్|నా\s*మెడికల్\s*షాప్)[\s.!?।,]*$/iu; // v104: end marks allowed
export const CHEMIST_PAGE = "/my-shops";
/** A joined shop's hours as the bot gets them (wa_my_shops_hours): shop name + the page's shop_hours fields. */
export type ShopHoursRow = Omit<ShopHours, "business_id"> & { shop_name: string };
/** v-next (owner 10 Dec 2026, shop status in WhatsApp): one line per joined shop that has set its hours, from the
 *  page's own rules (shophours.ts is a byte-for-byte copy of src/lib/shop-hours.ts). Shop name + hours only (rule 00). */
export function shopStatusLines(lang: Lang, rows: ShopHoursRow[], now: Date): string[] {
  const out: string[] = [];
  for (const r of rows.slice(0, 5)) {
    const st = shopStatus({ ...r, business_id: "" }, now);
    const name = (r.shop_name ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
    if (st && name) out.push(`${name}: ${lang === "te" ? st.text.te : st.text.en}`);
  }
  return out;
}
export function chemistOut(lang: Lang, link: string, status: string[] = []): Out {
  const head = status.length ? status.join("\n") + "\n\n" : "";
  return {
    text: head + T(lang,
      "💊 మీ కెమిస్ట్ షాప్ — వెళ్ళే ముందే అడగండి, ఉందో లేదో, ధర, ఎప్పుడు తీసుకోవచ్చో జవాబు వస్తుంది.\n(లింక్ 10 నిమిషాలు పనిచేస్తుంది)",
      "💊 Your chemist — ask before you go: they answer if it is there, the price and when to collect.\n(The link works for 10 minutes)"),
    cta: { button: T(lang, "నా కెమిస్ట్", "My chemist"), url: link },
  };
}

/** The "Who are you?" card for one service: only that service's two roles, plus the secondary list. */
export function entranceOut(service: Service, lang: Lang): Out {
  if (service === "auto") {
    return {
      text: T(lang, "🛺 భరోసే ఆటో\nమీరు ఎవరు?", "🛺 Bharose Auto\nWho are you?"),
      buttons: [
        { id: "ent.a.p", title: T(lang, "🧍 ప్రయాణికుడు", "🧍 Passenger") },
        { id: "ent.a.d", title: T(lang, "🚘 డ్రైవర్", "🚘 Driver") },
        { id: "ent.more", title: T(lang, "➕ ఇతర సేవలు", "➕ Other services") },
      ],
    };
  }
  // v101: the jobs entrance is the work card (the old two-role card stays below for reference, unused).
  if (service === "jobs") return workCard(lang);
  return {
    // v92 (owner, 6 Dec 2026): plain words, both languages on the card (nobody understood "ఉద్యోగార్థి").
    text: "💼 భరోసే ఉద్యోగాలు · Bharose Jobs\nమీకు ఏం కావాలి? · What do you need?",
    buttons: [
      { id: "ent.j.s", title: T(lang, "🙋 ఉద్యోగం కావాలి", "🙋 I need a job") },
      { id: "ent.j.e", title: T(lang, "🏢 ఉద్యోగం ఇవ్వాలి", "🏢 I want to hire") },
      { id: "ent.more", title: T(lang, "➕ ఇతర సేవలు", "➕ Other services") },
    ],
  };
}

/** SWITCH / మార్చు: choose the service again (the saved role is replaced only when a role is tapped). */
function switchOut(lang: Lang): Out {
  return {
    text: T(lang, "ఏ సేవ కావాలి?", "Which service do you want?"),
    buttons: [
      ...(AUTO_PAUSED ? [] : [{ id: "ent.a", title: T(lang, "🛺 ఆటో", "🛺 Auto") }]),
      { id: "ent.j", title: T(lang, "💼 ఉద్యోగాలు", "💼 Jobs") },
      { id: "ent.more", title: T(lang, "➕ ఇతర సేవలు", "➕ Other services") },
    ],
  };
}

/** Telugu/English line for a role that cannot open yet (driver registration is not in chat). */
export function driverNotReady(lang: Lang): Out {
  return { text: T(lang,
    "🚘 డ్రైవర్ నమోదు ఇంకా చాట్‌లో లేదు. మెనూ కోసం 0 పంపండి.",
    "🚘 Driver sign-up is not in chat yet. Send 0 for the menu.") };
}

/** A role's own entrance words as the chat word its flow answers to (the handler runs that word). */
export const RUN_WORD = {
  auto: "AUTO", driver: "DRIVER", jobs: "JOBS", post: "POST JOB", myJobs: "MY JOBS",
  circles: "CIRCLES", devotee: "SANATANA", pujari: "PUJARI",
} satisfies Record<Exclude<Run, "passenger" | "employer">, string>;

const SHORTCUTS = {
  "ent.book": { run: "auto", role: "passenger", label: ["ఆటో బుక్ చేయండి", "Book an auto"] },
  "ent.devotee": { run: "devotee", role: "passenger", label: ["భక్తుల స్థలం", "Devotee Space"] },
  "ent.pujari": { run: "pujari", role: "passenger", label: ["పూజారి పేజీ", "Pujari Page"] },
  "ent.post": { run: "post", role: "employer", label: ["ఉద్యోగం ఇవ్వండి", "Post a job"] },
  "ent.myjobs": { run: "myJobs", role: "employer", label: ["నా ఉద్యోగాలు", "My jobs"] },
  "ent.circles": { run: "circles", role: "employer", label: ["సర్కిల్స్", "Circles"] },
} as const;

export function roleMenu(role: "passenger" | "employer", lang: Lang): Out {
  return {
    text: role === "passenger" ? T(lang, "ప్రయాణికుడు", "Passenger") : T(lang, "యజమాని", "Employer"),
    buttons: Object.entries(SHORTCUTS)
      // v88 (owner, 5 Dec 2026): Circles is the Youth AI's own, not part of the employer menu.
      .filter(([id, shortcut]) => shortcut.role === role && id !== "ent.circles")
      .map(([id, { label }]) => ({ id, title: lang === "te" ? label[0] : label[1] })),
  };
}

/** v93 (owner, 6 Dec 2026): an employer works on the app page, not in chat typing. One tap opens the employer home
 *  (/jobzone/employer: voice job posting, my requests); the chat words POST JOB / MY JOBS still work. */
export function employerAppOut(lang: Lang, base = "https://rx-fingertip.lovable.app"): Out {
  return {
    text: T(lang,
      "🏢 ఉద్యోగం ఇవ్వడానికి కింద బటన్ నొక్కండి. స్క్రీన్ లో మాటతో ఉద్యోగం పెట్టవచ్చు.\n(చాట్‌లో కావాలంటే: POST JOB · MY JOBS)",
      "🏢 To give a job, tap the button below. On the screen you can post a job by voice.\n(In chat: POST JOB · MY JOBS)"),
    cta: { button: T(lang, "ఉద్యోగం ఇవ్వండి", "Post a job"), url: `${base.replace(/\/+$/, "")}/jobzone/employer` },
  };
}

/** v100 (owner, 6 Dec 2026: "our major function shifts to app … why all these formalities?" → app-page jobs): the two
 *  job doors send ONE signed-in link to the work page (/work/me or /work/hire). Resume, jobs, Apply, posting and
 *  applicants all happen there. The chat words (HEALTH JOBS, POST JOB, MY JOBS) still work for daily-wage workers. */
export const JOB_PAGE = { jobseeker: "/work/me", employer: "/work/hire" } as const;
export function jobPageOut(role: "jobseeker" | "employer", lang: Lang, link: string): Out {
  return role === "jobseeker"
    ? { text: T(lang, "🙋 మీ రెజ్యూమ్, ఉద్యోగాలు, అప్లై — అన్నీ ఒక్క స్క్రీన్‌లో.\n(లింక్ 10 నిమిషాలు పనిచేస్తుంది)",
          "🙋 Your resume, jobs and Apply — all on one screen.\n(The link works for 10 minutes)"),
        cta: { button: T(lang, "ఉద్యోగాలు తెరవండి", "Open jobs"), url: link } }
    : { text: T(lang, "🏢 ఉద్యోగం పెట్టండి, అప్లై చేసినవారిని చూడండి — ఒక్క స్క్రీన్‌లో.\n(లింక్ 10 నిమిషాలు పనిచేస్తుంది)",
          "🏢 Post a job and see who applied — on one screen.\n(The link works for 10 minutes)"),
        cta: { button: T(lang, "ఉద్యోగం పెట్టండి", "Post a job"), url: link } };
}

/** The one decision: what this message does at the entrance. undefined = not ours, the rest of the bot answers. */
export function planEntry(x: EntryInput): EntryPlan | undefined {
  if (x.media) return undefined;
  const t = x.text.trim();
  if (!t) return undefined;
  // v81: the auto service is paused — its words and buttons answer with one line; a saved passenger/driver role opens the menu.
  if (AUTO_PAUSED) {
    if (AUTO_WORDS.test(t)) return { kind: "reply", out: [autoPausedOut(x.lang)] };
    if (HI_WORDS.test(t) && !x.jobsWaiting) return { kind: "reply", out: homeMenu(x.lang) };
  }

  // Buttons from the entrance cards.
  const role = ({ "ent.a.p": "passenger", "ent.a.d": "driver", "ent.j.s": "jobseeker", "ent.j.e": "employer" } as Record<string, Role>)[t];
  if (role) return { kind: "run", run: ROLE_RUN[role], service: ROLE_SERVICE[role], role, save: true };
  const shortcut = t.startsWith("ent.") ? SHORTCUTS[t as keyof typeof SHORTCUTS] : undefined;
  if (shortcut) return {
    kind: "run", run: shortcut.run, role: shortcut.role, service: ROLE_SERVICE[shortcut.role], save: false,
  };
  if (BUSINESS_TAP.test(t)) return { kind: "business" };
  if (CHEMIST_DOOR.test(t)) return { kind: "chemist" };
  if (WORK_WORDS.test(t)) return { kind: "reply", out: [workCard(x.lang)] };
  if (t === "ent.a") return { kind: "reply", out: [entranceOut("auto", x.lang)] };
  if (t === "ent.j") return { kind: "reply", out: [entranceOut("jobs", x.lang)] };
  if (t === "ent.more" || MENU_WORDS.test(t)) return { kind: "reply", out: homeMenu(x.lang) };
  if (t.startsWith("ent.")) return { kind: "reply", out: [entranceOut("auto", x.lang)] };

  // The explicit entrances always show their card, even when a role was saved before.
  if (AUTO_ENTRY.test(t)) return x.rideOpen ? undefined : { kind: "reply", out: [entranceOut("auto", x.lang)] };
  if (JOBS_ENTRY.test(t)) return x.jobsWaiting ? undefined : { kind: "reply", out: [entranceOut("jobs", x.lang)] };

  if (SWITCH_WORDS.test(t)) return { kind: "reply", out: [switchOut(x.lang)] };

  if (HI_WORDS.test(t)) {
    if (x.jobsWaiting) return undefined;
    // Owner, 10 Dec 2026 ("I meant to open all roles, instead only jobs portal open"; 8 Dec: "Hi → choose a role"):
    // Hi, for new and existing numbers alike, shows the role list (every role, one tap each). The one-button /work home
    // (kind "home") is jobs-only, so it is no longer the Hi reply. The work card stays on WORK / FEST.
    return { kind: "reply", out: homeMenu(x.lang) };
  }
  return undefined;
}
