// Match pages (owner, 27 Nov 2026: "Start building 1"). Pure rules and texts for the generic two-sided page
// (/p/<WORD>): side A posts needs (employers), side B keeps a profile and applies (workers). The database
// (20261127050000_match_skeleton) holds the same rules; these mirrors only give quick, friendly messages.
// Rule 00: pages carry jobs and services, never medicines; phone numbers are shared only as the database allows.

export type Lang = { en: string; te: string };
export const MATCH_BRAND = { name: { en: "Fingertip Pages", te: "ఫింగర్‌టిప్ పేజీలు" }, to: "/p" as const };
export type Side = "a" | "b";
export type Frame = "jobs" | "skills" | "labour" | "service" | "rent" | "sell";

export type MxPage = {
  id: string; word: string; name: string; name_te: string | null; frame: Frame;
  a_label: string; a_label_te: string | null; b_label: string; b_label_te: string | null;
  categories: string[]; area: string | null; fee_side: Side | null; fee_note: string | null; upi_id: string | null;
  approve_a: boolean; approve_b: boolean; open_posts: number; members_b: number;
};

/** Ready-made starting points the platform owner picks when making a page. Labels stay editable by the operator. */
export const FRAMES: Record<Frame, { title: Lang; a: Lang; b: Lang; categories: string[] }> = {
  jobs: { title: { en: "Jobs page", te: "ఉద్యోగాల పేజీ" }, a: { en: "Employers", te: "యజమానులు" }, b: { en: "Job seekers", te: "ఉద్యోగార్థులు" }, categories: [] },
  skills: { title: { en: "Skilled workers", te: "నైపుణ్య కార్మికులు" }, a: { en: "Customers", te: "కస్టమర్లు" }, b: { en: "Workers", te: "కార్మికులు" }, categories: ["Electrician", "Plumber", "Carpenter", "Painter", "Mason", "AC mechanic"] },
  labour: { title: { en: "Daily labour", te: "రోజు కూలీ" }, a: { en: "Work givers", te: "పని ఇచ్చేవారు" }, b: { en: "Labourers", te: "కూలీలు" }, categories: ["Construction", "Loading", "Farm work", "Cleaning", "Helper"] },
  service: { title: { en: "Services", te: "సేవలు" }, a: { en: "Customers", te: "కస్టమర్లు" }, b: { en: "Providers", te: "సేవ అందించేవారు" }, categories: [] },
  rent: { title: { en: "Rent", te: "అద్దె" }, a: { en: "Owners", te: "యజమానులు" }, b: { en: "Tenants", te: "అద్దెదారులు" }, categories: [] },
  sell: { title: { en: "Buy & sell", te: "కొనుగోలు & అమ్మకం" }, a: { en: "Sellers", te: "అమ్మేవారు" }, b: { en: "Buyers", te: "కొనేవారు" }, categories: [] },
};

/** The first page to launch: Health Jobs (hospitals, clinics, labs and pharmacies hiring health workers). */
export const HEALTH_JOBS = {
  word: "HJOBS", name: "Health Jobs", frame: "jobs" as Frame,
  a_label: "Hospitals & clinics", b_label: "Health workers",
  categories: ["Staff nurse", "Lab technician", "Pharmacist", "Ward boy / aaya", "Receptionist", "X-ray technician", "Doctor", "Driver"],
};

export const validWord = (w: string) => /^[A-Z0-9]{3,12}$/.test(w) && !/^[0-9]+$/.test(w);
export const cleanWord = (w: string) => w.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
export const validPhone = (p: string) => /^[0-9+ -]{6,20}$/.test(p.trim());
export const validUpi = (u: string) => /^[A-Za-z0-9._-]{2,64}@[A-Za-z]{2,32}$/.test(u.trim());

/** A side's name in the reader's language. */
export function sideLabel(p: Pick<MxPage, "a_label" | "a_label_te" | "b_label" | "b_label_te">, side: Side, te: boolean): string {
  if (side === "a") return (te && p.a_label_te) || p.a_label;
  return (te && p.b_label_te) || p.b_label;
}
export const pageName = (p: Pick<MxPage, "name" | "name_te">, te: boolean) => (te && p.name_te) || p.name;

/** Is the paid-until date still good today (India date, YYYY-MM-DD)? */
export function feePaid(paidUntil: string | null | undefined, today: string): boolean {
  return !!paidUntil && paidUntil >= today;
}
export function indiaToday(now = new Date()): string {
  return new Date(now.getTime() + 330 * 60_000).toISOString().slice(0, 10);
}

/**
 * One spoken sentence → profile fields. "Lakshmi staff nurse 3 years ICU Karimnagar 9876543210":
 * phone = a 10-digit Indian mobile, category = the page category named (longest match), area = a known area word
 * or the last word when it starts with a capital, name = the first one or two words, about = what's left.
 */
export function parseProfileSpeech(s: string, categories: string[], areas: string[] = []): { name: string; phone: string; category: string; area: string; about: string } {
  let text = ` ${s.replace(/[,.]/g, " ").replace(/\s+/g, " ").trim()} `;
  let phone = "";
  const ph = /(?:\+?91[\s-]?)?((?:\d[\s-]?){10})(?!\d)/.exec(text);
  if (ph) {
    const d = ph[1]!.replace(/\D/g, "");
    if (/^[6-9]\d{9}$/.test(d)) { phone = d; text = text.replace(ph[0], " "); }
  }
  let category = "";
  const lower = text.toLowerCase();
  const found = [...categories].sort((a, b) => b.length - a.length).find((c) => lower.includes(` ${c.toLowerCase().split(" /")[0]!.trim()}`));
  if (found) {
    category = found;
    const key = found.toLowerCase().split(" /")[0]!.trim();
    const i = text.toLowerCase().indexOf(key);
    text = text.slice(0, i) + " " + text.slice(i + key.length);
  }
  let area = "";
  const known = areas.find((a) => new RegExp(`\\b${a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(text));
  if (known) { area = known; text = text.replace(new RegExp(`\\b${known.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i"), " "); }
  text = text.replace(/\b(my name is|name|i am|phone|number|నా పేరు|ఫోన్|నంబర్)\b/gi, " ").replace(/\s+/g, " ").trim();
  let words = text.split(" ").filter(Boolean);
  if (!area && words.length > 2 && /^[A-Z][a-z]+$/.test(words[words.length - 1]!)) { area = words[words.length - 1]!; words = words.slice(0, -1); }
  const nameLen = words.length > 1 && /^[A-Z]/.test(words[1]!) ? 2 : 1;
  const name = words.slice(0, nameLen).join(" ");
  const about = words.slice(nameLen).join(" ");
  return { name, phone, category, area, about };
}

/**
 * One spoken sentence → a post. "Night duty staff nurse 18000 a month Karimnagar": pay = an amount with an optional
 * "a month/day", category from the page list, title = the rest (first 120 letters).
 */
export function parsePostSpeech(s: string, categories: string[]): { title: string; pay: string; category: string } {
  let text = s.replace(/\s+/g, " ").trim();
  let pay = "";
  const m = /(?:₹|rs\.?\s*)?(\d[\d,]{2,7})\s*(?:\/-)?\s*(a month|per month|monthly|a day|per day|daily|నెలకు|రోజుకు)?/i.exec(text);
  if (m) {
    pay = `₹${m[1]!.replace(/,/g, "")}${m[2] ? ` ${/day|daily|రోజు/i.test(m[2]) ? "a day" : "a month"}` : ""}`;
    text = (text.slice(0, m.index) + " " + text.slice(m.index + m[0].length)).replace(/\s+/g, " ").trim();
  }
  const lower = text.toLowerCase();
  const category = [...categories].sort((a, b) => b.length - a.length).find((c) => lower.includes(c.toLowerCase().split(" /")[0]!.trim())) ?? "";
  return { title: text.slice(0, 120), pay, category };
}

/** Friendly words for the database's error codes. */
export function mxError(msg: string, te: boolean): string {
  const pick = (en: string, tel: string) => (te ? tel : en);
  if (msg.includes("waiting_approval")) return pick("The page operator has not approved you yet.", "పేజీ నిర్వాహకులు ఇంకా అనుమతించలేదు.");
  if (msg.includes("fee_due")) return pick("Please pay the page fee first. The operator will mark it.", "ముందు పేజీ ఫీజు చెల్లించండి. నిర్వాహకులు నమోదు చేస్తారు.");
  if (msg.includes("blocked")) return pick("This page has blocked your account.", "ఈ పేజీ మీ ఖాతాను ఆపింది.");
  if (msg.includes("post_closed")) return pick("This post is closed.", "ఈ పోస్ట్ మూసివేయబడింది.");
  if (msg.includes("too_many_posts")) return pick("You already have 20 open posts. Close some first.", "ఇప్పటికే 20 పోస్టులు ఉన్నాయి. కొన్ని మూసివేయండి.");
  if (msg.includes("too_many")) return pick("You applied to many posts today. Try tomorrow.", "ఈ రోజు చాలా దరఖాస్తులు చేశారు. రేపు ప్రయత్నించండి.");
  if (msg.includes("not_member")) return pick("Join this page first.", "ముందు ఈ పేజీలో చేరండి.");
  if (msg.includes("word_taken")) return pick("That page word is already taken.", "ఈ పేజీ పదం ఇప్పటికే ఉంది.");
  if (msg.includes("bad_word")) return pick("Use 3–12 letters or numbers (not only numbers).", "3–12 అక్షరాలు లేదా అంకెలు వాడండి.");
  if (msg.includes("no_such_user")) return pick("That person must sign in to Rx Fingertip once first.", "ఆ వ్యక్తి ముందు ఒకసారి లాగిన్ అవ్వాలి.");
  if (msg.includes("not_allowed")) return pick("You can't do this on this page.", "ఈ పేజీలో మీరు ఇది చేయలేరు.");
  if (msg.includes("check constraint") || msg.includes("violates")) return pick("Please check the details (phone, length).", "వివరాలు సరిచూడండి (ఫోన్, పొడవు).");
  return pick("That didn't work. Please try again.", "పని కాలేదు. మళ్ళీ ప్రయత్నించండి.");
}

export const APP_STATUS: Record<string, Lang> = {
  applied: { en: "Applied", te: "దరఖాస్తు చేశారు" },
  shortlisted: { en: "Shortlisted", te: "ఎంపిక జాబితాలో" },
  rejected: { en: "Not selected", te: "ఎంపిక కాలేదు" },
  hired: { en: "Hired", te: "ఉద్యోగం ఇచ్చారు" },
  withdrawn: { en: "Withdrawn", te: "వెనక్కి తీసుకున్నారు" },
};

export const pageUrl = (origin: string, word: string) => `${origin.replace(/\/$/, "")}/p/${word}`;

/** Text to forward a page link (no phone numbers, no medicines). */
export function pageShareText(p: Pick<MxPage, "name" | "name_te" | "word" | "area">, url: string, te: boolean): string {
  const name = pageName(p, te);
  return `💼 ${name}${p.area ? ` · ${p.area}` : ""}\n${te ? "ఉద్యోగాలు చూడండి, ఉచితంగా చేరండి" : "See open jobs and join free"}: ${url}`;
}

/** Text for one post (title, area, pay only). */
export function postShareText(post: { title: string; area?: string | null; pay?: string | null }, page: Pick<MxPage, "name" | "name_te">, url: string, te: boolean): string {
  const bits = [post.title, post.area, post.pay].filter(Boolean).join(" · ");
  return `💼 ${bits}\n${pageName(page, te)}: ${url}`;
}
