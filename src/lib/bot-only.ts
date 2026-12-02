// Bot-only mode (owner, 30 Nov 2026: "assume there only back mechanism to every feature of what can be done on a WhatsApp
// screen with support of BOT and only those features remain, other features stay away for now").
//
// The Bharose AI WhatsApp bot is the only front door. Every page except the few below shows one screen that says the work
// happens in the WhatsApp chat. Nothing is deleted: the code, data, server routes (/api/*) and database stay as the back
// mechanism the bot uses. To bring the pages back, set BOT_ONLY to false (one change).
import { WHATSAPP_BOT_NUMBER } from "./launch-flags";

export const BOT_ONLY = true;

/** Pages that stay: required legal pages (Meta / Google), contact, and linking an email account to a WhatsApp number. */
export const KEPT_PATHS = ["/privacy", "/pages-privacy", "/delete-account", "/terms", "/contact", "/auth", "/reset-password", "/whatsapp-link"] as const;

/** Sections that stay open with all their pages. Groups (owner, 30 Nov 2026: "Open groups"): WhatsApp bots cannot run
 *  group chats, so Groups is the one Bharose AI Store feature kept open in bot-only mode (docs/PLAN-WA-FIRST.md rule 3).
 *  Kids' Corner (owner, 30 Nov 2026: "right from the screen you will have to develop everything"): the games, music and
 *  family videos need a screen, and the page sends nothing about the child anywhere, so it stays open too. */
// Learn & Teach (owner, 30 Nov 2026): learners and teachers each need their own screen (announcements, clips, requests).
// Temple Doorway (owner, 30 Nov 2026: "temple is going to be the screen work … make very devotee lovable"): live darshan,
// temple pages and My Temple Store need a screen; the bot's "🖥️ Temple screen" button signs devotees in.
// Driver page (owner, 1 Dec 2026: "the whole screen should turn into driver screen for the driver"): the auto driver's own screen,
// opened from the bot's "స్క్రీన్" button with a one-time link.
export const KEPT_SECTIONS = ["/vault/groups", "/kids", "/learn-teach", "/temple", "/driver", "/circle", "/passenger", "/family", "/personal", "/jobzone", "/screens", "/life", "/circles"] as const;

/** Does this pathname still show its own page in bot-only mode? ("/" shows the bot landing instead.) */
export function pageStays(pathname: string): boolean {
  if (!BOT_ONLY) return true;
  const p = pathname.replace(/\/+$/, "") || "/";
  return (KEPT_PATHS as readonly string[]).includes(p) || KEPT_SECTIONS.some((s) => p === s || p.startsWith(`${s}/`));
}

export const BOT_CHAT_URL = `https://wa.me/${WHATSAPP_BOT_NUMBER}?text=Hi`;
/** Opens the bot chat with the word already typed (the person only taps Send). */
export const botChatWith = (word: string) => `https://wa.me/${WHATSAPP_BOT_NUMBER}?text=${encodeURIComponent(word)}`;

type T = { en: string; te: string };
export const botOnlyText: {
  title: T; chat: T; emergency: T; hidden: T; linkEmail: T; groups: { icon: string; name: T; does: T }[];
  privacy: T; deleteAccount: T; terms: T; contact: T; lang: T;
} = {
  title: { en: "Bharose AI on WhatsApp", te: "భరోసే AI — WhatsApp లో" },
  chat: { en: "Chat on WhatsApp", te: "WhatsApp లో చాట్ చేయండి" },
  emergency: { en: "Emergency: call 108", te: "అత్యవసరం: 108 కి కాల్ చేయండి" },
  hidden: { en: "This page is not open now — this work happens in the WhatsApp chat.", te: "ఈ పేజీ ఇప్పుడు తెరవదు — ఈ పని WhatsApp చాట్‌లో జరుగుతుంది." },
  linkEmail: { en: "Already signed in with email before? Link your WhatsApp number once", te: "ఇంతకు ముందు ఈమెయిల్‌తో సైన్ ఇన్ అయ్యారా? మీ WhatsApp నంబర్‌ను ఒక్కసారి లింక్ చేయండి" },
  groups: [
    { icon: "👪", name: { en: "Patients and families", te: "రోగులు, కుటుంబాలు" }, does: { en: "Hospital phone numbers, 108, book an auto, keep your papers safe", te: "ఆసుపత్రి ఫోన్ నంబర్లు, 108, ఆటో బుకింగ్, మీ పత్రాలు భద్రంగా" } },
    { icon: "🏪", name: { en: "Shops and distributors", te: "షాపులు, డిస్ట్రిబ్యూటర్లు" }, does: { en: "Today's money, dues, staff and GST dates; your shop with photos and prices", te: "ఈరోజు డబ్బు, బాకీలు, సిబ్బంది, GST తేదీలు; ఫోటోలు, ధరలతో మీ షాప్" } },
    { icon: "🛺", name: { en: "Auto and goods drivers", te: "ఆటో, గూడ్స్ డ్రైవర్లు" }, does: { en: "Rides come to you in the chat", te: "రైడ్లు చాట్‌లోనే మీకు వస్తాయి" } },
    { icon: "💼", name: { en: "Jobs", te: "ఉద్యోగాలు" }, does: { en: "Find a job or hire staff", te: "ఉద్యోగం వెతకండి లేదా సిబ్బందిని తీసుకోండి" } },
    { icon: "🤝", name: { en: "Helpers and services", te: "సహాయకులు, సేవలు" }, does: { en: "Workers, services and rent near you", te: "దగ్గరలో పనివారు, సేవలు, అద్దె" } },
  ],
  privacy: { en: "Privacy", te: "గోప్యత" },
  deleteAccount: { en: "Delete account", te: "ఖాతా తొలగింపు" },
  terms: { en: "Terms", te: "నిబంధనలు" },
  contact: { en: "Contact", te: "సంప్రదించండి" },
  lang: { en: "తెలుగు", te: "English" },
};
