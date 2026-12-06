// Jobs on the app page (owner, 6 Dec 2026: "our major function shifts to app" → "go ahead with the app page jobs").
// The bot sends one signed-in link (/go → /work/me or /work/hire); everything else happens here.
// Data: hj_web_* functions (supabase/migrations/20261206200000_hj_web_jobs.sql) over the same tables the bot uses.
// The page is known by the WhatsApp number linked to the signed-in account; the database never trusts a typed number.
import { supabase } from "@/integrations/supabase/client";

export type Pair = { te: string; en: string };
export type HjProfile = {
  name?: string; title?: string; qualification?: string; experience_years?: number | null;
  town?: string; expected_salary?: string; skills?: string; shift?: string; languages?: string; past_work?: string;
};
export type WebJob = { code: string; title: string; place: string; pay: string; note: string; mine: boolean; applied: boolean };
export type WebApplication = { id: string; code: string; title: string; place: string; pay: string; status: AppStatus; open: boolean };
export type PostedJob = { code: string; title: string; place: string; pay: string; note: string; open: boolean; applicants: number };
export type AppStatus = "applied" | "shortlisted" | "shared" | "declined";
export type Me = {
  linked: boolean;
  profile?: { code: string; status: "pending" | "verified" | "rejected"; profile: HjProfile; has_proof: boolean } | null;
  jobs?: WebJob[]; applications?: WebApplication[]; posted?: PostedJob[];
};
export type Applicant = { id: string; status: AppStatus; code: string | null; verified: boolean; profile: HjProfile | null; phone: string | null };

/** Same limits as hj_clean_profile / hj_clean_text in the database. */
export const LIMITS = { name: 60, title: 80, qualification: 120, town: 60, expected_salary: 60, jobTitle: 60, place: 40, pay: 30, note: 300 } as const;

/** Education choices (the bot's menu, short). Stored as the English words so employers read one language. */
export const EDUCATION: { id: string; te: string; en: string }[] = [
  { id: "none", te: "చదువు లేదు", en: "No schooling" },
  { id: "10th", te: "10వ తరగతి", en: "10th class" },
  { id: "inter", te: "ఇంటర్", en: "Inter / 12th" },
  { id: "degree", te: "డిగ్రీ / ITI", en: "Degree / ITI / Diploma" },
  { id: "pro", te: "ప్రొఫెషనల్", en: "Professional (B.Tech, nursing…)" },
];

/** Mirrors the database rule: no web addresses and no 10-digit phone numbers inside any text. */
export function hasLinkOrPhone(s: string): boolean {
  return /(https?:|www\.|\.com|\.in\/|@)/i.test(s) || /\d{10}/.test(s.replace(/[\s-]/g, ""));
}

/** Problem with the resume form, or null. A new resume needs a name and the job wanted. */
export function profileProblem(p: HjProfile, isNew: boolean): keyof typeof PROBLEMS | null {
  const txt = [p.name, p.title, p.qualification, p.town, p.expected_salary].map((x) => (x ?? "").trim());
  if (isNew && (!txt[0] || !txt[1])) return "name_and_job_needed";
  if ((p.name ?? "").length > LIMITS.name || (p.title ?? "").length > LIMITS.title || (p.town ?? "").length > LIMITS.town
    || (p.expected_salary ?? "").length > LIMITS.expected_salary || (p.qualification ?? "").length > LIMITS.qualification) return "too_long";
  if (txt.some(hasLinkOrPhone)) return "no_links_or_numbers";
  const y = p.experience_years;
  if (y !== null && y !== undefined && (!Number.isInteger(y) || y < 0 || y > 60)) return "bad_years";
  return null;
}

/** Problem with the job form, or null. */
export function jobProblem(j: { title: string; place: string; pay: string; note: string }): keyof typeof PROBLEMS | null {
  const t = j.title.trim(), pl = j.place.trim();
  if (t.length < 2 || pl.length < 2) return "too_short";
  if (t.length > LIMITS.jobTitle || pl.length > LIMITS.place || j.pay.trim().length > LIMITS.pay || j.note.trim().length > LIMITS.note) return "too_long";
  if ([t, pl, j.pay, j.note].some(hasLinkOrPhone)) return "no_links_or_numbers";
  return null;
}

/** Years from what was typed ("3", "3 years", "౩"? no — digits only); empty = null. */
export function yearsFrom(s: string): number | null | "bad" {
  const t = s.trim();
  if (!t) return null;
  const m = /^(\d{1,2})\b/.exec(t);
  return m ? Number(m[1]) : "bad";
}

export const PROBLEMS = {
  name_and_job_needed: { te: "పేరు, పని రాయండి", en: "Write your name and the job" },
  too_short: { te: "పని, ఊరు రాయండి", en: "Write the job and the place" },
  too_long: { te: "చాలా పొడవుగా ఉంది", en: "Too long" },
  no_links_or_numbers: { te: "ఫోన్ నంబర్, లింక్ వద్దు", en: "No phone numbers or links" },
  bad_years: { te: "అనుభవం సంవత్సరాలు (0–60)", en: "Experience in years (0–60)" },
  too_many: { te: "ఇప్పటికే 10 ఉద్యోగాలు తెరిచి ఉన్నాయి", en: "You already have 10 open jobs" },
  not_linked: { te: "WhatsApp నుండి తెరవండి", en: "Open this from WhatsApp" },
  failed: { te: "సేవ్ కాలేదు. మళ్లీ ప్రయత్నించండి", en: "Not saved. Try again" },
} as const satisfies Record<string, Pair>;

export const APPLY_RESULT = {
  ok: { te: "✅ అప్లై చేశారు", en: "✅ Applied" },
  again: { te: "ఇప్పటికే అప్లై చేశారు", en: "Already applied" },
  closed: { te: "ఈ ఉద్యోగం మూసివేశారు", en: "This job is closed" },
  own: { te: "ఇది మీ ఉద్యోగమే", en: "This is your own job" },
  no_profile: { te: "ముందు మీ రెజ్యూమ్ సేవ్ చేయండి", en: "Save your resume first" },
  too_many: { te: "ఈరోజు చాలా అప్లై చేశారు", en: "Too many today" },
  not_linked: PROBLEMS.not_linked,
} as const satisfies Record<string, Pair>;
/** Apply result text for any answer the database gives (unknown → "not saved"). */
export const applyText = (r: string): Pair => (APPLY_RESULT as Record<string, Pair>)[r] ?? PROBLEMS.failed;

export const STATUS: Record<AppStatus, Pair> = {
  applied: { te: "పంపారు", en: "Sent" },
  shortlisted: { te: "షార్ట్‌లిస్ట్ అయ్యారు", en: "Shortlisted" },
  shared: { te: "నంబర్ ఇచ్చారు", en: "Number shared" },
  declined: { te: "నంబర్ ఇవ్వలేదు", en: "Number not shared" },
};

/** A database error message → one of PROBLEMS (unknown → failed). */
export function problemOf(e: unknown): keyof typeof PROBLEMS {
  const m = String((e as { message?: string })?.message ?? e ?? "");
  for (const k of Object.keys(PROBLEMS) as (keyof typeof PROBLEMS)[]) if (m.includes(k)) return k;
  return "failed";
}

/** Phone link for WhatsApp chat with a shared number (+91…). */
export const waTo = (phone: string) => `https://wa.me/${phone.replace(/\D/g, "")}`;

// The generated database types do not list these functions yet, so the client is used loosely here.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
async function call<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await db.rpc(fn, args ?? {});
  if (error) throw error;
  return data as T;
}
export const hj = {
  me: () => call<Me>("hj_web_me"),
  saveProfile: (profile: HjProfile) => call<string>("hj_web_save_profile", { p_profile: profile }),
  apply: (code: string) => call<string>("hj_web_apply", { p_code: code }),
  answer: (id: string, share: boolean) => call<boolean>("hj_web_answer", { p_application: id, p_share: share }),
  postJob: (j: { title: string; place: string; pay: string; note: string }) =>
    call<string>("hj_web_post_job", { p_title: j.title, p_place: j.place, p_pay: j.pay, p_note: j.note }),
  closeJob: (code: string) => call<boolean>("hj_web_close_job", { p_code: code }),
  applicants: (code: string) => call<Applicant[]>("hj_web_applicants", { p_code: code }),
  shortlist: (id: string) => call<boolean>("hj_web_shortlist", { p_application: id }),
};
