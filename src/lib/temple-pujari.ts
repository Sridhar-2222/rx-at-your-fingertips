// Temple Doorway Pujari page (v54, 1 Dec 2026): the screen side of the PUJARI service. Every rule (who may edit, link and
// phone refusal, three announcements a day) lives in the database (temple_web_pj / temple_web_pj_do, migration
// 20261201120000_temple_pujari); this file only calls it and words the refusals. Pure helpers + one rpc wrapper.
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export type PjTemple = { id: string; name: string; town: string | null; owner: boolean };
export type PjPending = { temple: string; temple_name: string; pujari: string; name: string };
export type PjSeva = { id: string; at: string; name: string };
export type PjHome = {
  temple: {
    id: string;
    name: string;
    town: string | null;
    deity: string | null;
    about: string | null;
    timings: string | null;
    festivals: string | null;
    owner: boolean;
  };
  sevas: PjSeva[];
  devotees: number;
  pujaris: number;
  announced: string | null;
  live: { code?: string; title?: string }[];
};

const db = () => supabase as unknown as SupabaseClient;

export async function pjList(key: string) {
  const { data, error } = await db().rpc("temple_web_pj", { p_token: key });
  if (error) throw new Error(error.message || "failed");
  return data as { mine: PjTemple[]; pending: PjPending[] };
}
export async function pjDo<R = unknown>(
  key: string,
  op: "request" | "decide" | "home" | "seva_add" | "seva_del" | "info" | "announce",
  temple: string | null,
  args: Record<string, unknown> = {},
): Promise<R> {
  const { data, error } = await db().rpc("temple_web_pj_do", {
    p_token: key,
    p_op: op,
    p_temple: temple,
    p_args: args,
  });
  if (error) throw new Error(error.message || "failed");
  return data as R;
}

/** "05:30" → "5:30 AM". */
export function timeText(at: string): string {
  const h = Number(at.slice(0, 2));
  return `${h % 12 === 0 ? 12 : h % 12}:${at.slice(3)} ${h < 12 ? "AM" : "PM"}`;
}
/** <input type="time"> value ("05:30") is already the stored form; anything else is refused. */
export const timeOk = (v: string) => /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(v);

const LINKY = /(https?:\/\/|www\.|wa\.me|\.(com|in|net|org|xyz|me|ly)\b)|(\d[ -]?){8,}/i;
export const textProblem = (s: string) => LINKY.test(s);

export const pj = {
  title: p("Pujari page", "పూజారి పేజీ"),
  intro: p(
    "Keep your temple's details, daily sevas and announcements here.",
    "మీ గుడి వివరాలు, రోజువారీ సేవలు, ప్రకటనలు ఇక్కడ చూసుకోండి.",
  ),
  signIn: p(
    "Open the Pujari page from WhatsApp: send PUJARI, then tap “Open on the screen”.",
    "WhatsAppలో PUJARI పంపి, “స్క్రీన్‌లో తెరవండి” నొక్కండి.",
  ),
  ask: p("Which temple are you the Pujari of?", "మీరు ఏ గుడి పూజారి?"),
  askHelp: p(
    "The person who added the temple gets a message to approve you.",
    "గుడిని చేర్చినవారికి ఆమోదం కోసం సందేశం వెళ్తుంది.",
  ),
  askBtn: p("Ask to be Pujari", "పూజారిగా కోరండి"),
  asked: p(
    "Request sent. You will get a WhatsApp message once approved.",
    "అభ్యర్థన పంపాం. ఆమోదం కాగానే WhatsApp సందేశం వస్తుంది.",
  ),
  approve: p("Approve", "ఆమోదం"),
  decline: p("No", "వద్దు"),
  wants: p("asks to be Pujari of", "పూజారిగా ఉండాలని కోరుతున్నారు:"),
  mine: p("Your temples", "మీ గుడులు"),
  owner: p("Owner", "యజమాని"),
  pujari: p("Pujari", "పూజారి"),
  devotees: p("devotees", "భక్తులు"),
  sevas: p("Today's sevas", "ఈరోజు సేవలు"),
  noSevas: p("No sevas yet. Add the first one below.", "ఇంకా సేవలు లేవు. మొదటిది కింద చేర్చండి."),
  seva: p("Seva name", "సేవ పేరు"),
  time: p("Time", "సమయం"),
  add: p("Add seva", "సేవ చేర్చండి"),
  remove: p("Remove", "తీసేయి"),
  announce: p("Announce to devotees", "భక్తులకు ప్రకటన"),
  announceHelp: p(
    "Goes to devotees who joined this temple's darshan. WhatsApp delivers it only to people who messaged us in the last 24 hours. Three a day at most.",
    "ఈ గుడి దర్శనంలో చేరిన భక్తులకు వెళ్తుంది. 24 గంటల్లో మాకు సందేశం పంపినవారికే చేరుతుంది. రోజుకు 3 మాత్రమే.",
  ),
  announcePh: p(
    "Special pooja at 8 PM on Shivaratri",
    "శివరాత్రి రోజు రాత్రి 8 గంటలకు ప్రత్యేక పూజ",
  ),
  send: p("Send announcement", "ప్రకటన పంపండి"),
  sent: p("Announcement queued for", "ప్రకటన పంపాం:"),
  details: p("Temple details", "గుడి వివరాలు"),
  deity: p("Deity", "దేవుడు"),
  timings: p("Darshan timings", "దర్శన సమయాలు"),
  festivals: p("Festivals", "ఉత్సవాలు"),
  about: p("About the temple", "గుడి గురించి"),
  save: p("Save", "సేవ్ చేయండి"),
  saved: p("Saved.", "సేవ్ అయింది."),
  goLive: p("Go live from WhatsApp", "WhatsAppలో ప్రత్యక్ష దర్శనం మొదలుపెట్టండి"),
  goLiveHelp: p(
    "In WhatsApp send PUJARI and tap “Go live”. The darshan is linked to this temple.",
    "WhatsAppలో PUJARI పంపి “ప్రత్యక్ష దర్శనం” నొక్కండి. ఇది ఈ గుడికి జతచేయబడుతుంది.",
  ),
  liveNow: p("Live now", "ఇప్పుడు ప్రత్యక్షం"),
  noLinks: p("No links or phone numbers, please.", "లింక్‌లు, ఫోన్ నంబర్లు వద్దు."),
  badSeva: p("Add a time and a name (2–40 letters).", "సమయం, పేరు (2–40 అక్షరాలు) ఇవ్వండి."),
  bad: p("That did not work. Please try again.", "కాలేదు. మళ్ళీ ప్రయత్నించండి."),
  tooOften: p(
    "Three announcements a day at most. Try tomorrow.",
    "రోజుకు 3 ప్రకటనలు మాత్రమే. రేపు ప్రయత్నించండి.",
  ),
  notPujari: p("You are not a Pujari of this temple.", "మీరు ఈ గుడి పూజారి కాదు."),
  tooMany: p("That is the most allowed.", "ఇంతకంటే ఎక్కువ కుదరదు."),
  back: p("Back", "వెనక్కి"),
};

export function pjErr(e: unknown): T {
  const m = String((e as { message?: string })?.message ?? e);
  if (/no_links_or_phones|bad_text/.test(m)) return pj.noLinks;
  if (/bad_seva/.test(m)) return pj.badSeva;
  if (/too_often/.test(m)) return pj.tooOften;
  if (/not_pujari|not_owner/.test(m)) return pj.notPujari;
  if (/too_many/.test(m)) return pj.tooMany;
  return pj.bad;
}
