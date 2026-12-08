// Sanatani AI · SX batch 4 (7 Dec 2026). Pujari-controlled temple home page + sponsorship box.
// Database: migration 20261207160000_temple_home_sponsors (temple_space_home_public, temple_space_home_do). Rules mirrored here:
// fixed boxes only (BOXES), the devotees' space is never a box (always reachable), commercial items (an advertisement or
// anything from a business) need temple management's OK (top person or 'committee'), cards are text only, max 90 days,
// max 6 shown, gone after their end date. No money moves in the app; revenue goes to the temple.
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { View } from "@/lib/sanatana";

export type BoxId =
  "live" | "daily" | "special" | "seva" | "sadhana" | "pilgrimage" | "knowledge" | "sponsors";
export type Box = { id: BoxId; on: boolean; title?: string | null };
export type Tone = "maroon" | "orange" | "green" | "blue" | "purple";
export type Home = { boxes: Box[]; tone: Tone; greeting: string | null };
export type SponsorKind = "ad" | "sponsorship" | "programme" | "contribution";
export type FromKind = "devotee" | "outsider" | "business" | "artist" | "institution";
export type SponsorCard = {
  id: string;
  kind: SponsorKind;
  from_kind: FromKind;
  name: string;
  title: string;
  body: string | null;
  ends_on: string;
};
export type SponsorRow = SponsorCard & {
  status: "requested" | "approved" | "rejected" | "ended";
  starts_on: string | null;
  commercial: boolean;
  commercial_ok: boolean;
  phone: string;
  at: string;
};
export type Rights = { admin: boolean; decorate: boolean; sponsors: boolean; commercial: boolean };
export type Delegate = {
  phone: string;
  name: string | null;
  activity: "decorate" | "sponsors";
  until_on: string;
};

/** Fixed feature boxes, in the default order, each opening an existing screen ("sponsors" opens the box on the page). */
export const BOXES: Array<{ id: BoxId; icon: string; te: string; view: View | null }> = [
  { id: "live", icon: "📺", te: "ప్రత్యక్ష దర్శనం", view: "live" },
  { id: "daily", icon: "🗓", te: "నిత్య కార్యక్రమాలు", view: "daily" },
  { id: "special", icon: "🪔", te: "ప్రత్యేక కార్యక్రమాలు", view: "special" },
  { id: "seva", icon: "🙏", te: "సేవలు", view: "seva" },
  { id: "sadhana", icon: "🧘", te: "దైవ కార్య వేదిక", view: "sadhana" },
  { id: "pilgrimage", icon: "🚩", te: "యాత్ర", view: "pilgrimage" },
  { id: "knowledge", icon: "📖", te: "జ్ఞానం", view: "knowledge" },
  { id: "sponsors", icon: "🤝", te: "దాతలు · ప్రకటనలు", view: null },
];
export const boxInfo = (id: BoxId) => BOXES.find((b) => b.id === id) ?? BOXES[0]!;

export const TONES: Record<Tone, { te: string; color: string }> = {
  maroon: { te: "మెరూన్", color: "#7a2331" },
  orange: { te: "కాషాయం", color: "#d9773a" },
  green: { te: "ఆకుపచ్చ", color: "#2f6b4f" },
  blue: { te: "నీలం", color: "#2f5d8c" },
  purple: { te: "ఊదా", color: "#5b3f86" },
};

export const SPONSOR_KINDS: Record<SponsorKind, string> = {
  ad: "ప్రకటన",
  sponsorship: "స్పాన్సర్‌షిప్",
  programme: "కార్యక్రమం",
  contribution: "విరాళం / సహకారం",
};
export const FROM_KINDS: Record<FromKind, string> = {
  devotee: "భక్తుడు",
  outsider: "బయటి వారు",
  business: "వ్యాపారం",
  artist: "కళాకారుడు",
  institution: "సంస్థ",
};
export const REVENUE_NOTE =
  "అధికారిక ప్రకటనల ఆదాయం ఆలయానికే చెందుతుంది. ఈ పేజీలో డబ్బు చెల్లింపులు లేవు.";
export const MAX_DAYS = 90;

/** Commercial = an advertisement, or anything from a business: needs temple management's OK before it can show. */
export const isCommercial = (s: { kind: SponsorKind; from_kind: FromKind }) =>
  s.kind === "ad" || s.from_kind === "business";

/** The boxes to edit: the saved ones in their order, then any fixed box not saved yet (off). */
export function editableBoxes(home: Home | null): Box[] {
  const saved = (home?.boxes ?? []).filter((b) => BOXES.some((x) => x.id === b.id));
  const rest = BOXES.filter((x) => !saved.some((b) => b.id === x.id)).map((x) => ({
    id: x.id,
    on: false,
  }));
  return [...saved, ...rest];
}
export function moveBox(boxes: Box[], i: number, by: -1 | 1): Box[] {
  const j = i + by;
  if (i < 0 || j < 0 || i >= boxes.length || j >= boxes.length) return boxes;
  const out = [...boxes];
  [out[i], out[j]] = [out[j] as Box, out[i] as Box];
  return out;
}

const PHONE = /(\+?\d[\d\s-]{8,}\d)/;
const LINK = /(https?:\/\/|www\.|\.com\b|\.in\b)/i;
/** The approach form, checked the same way the database checks it. Null = fine. */
export function askProblem(f: { name: string; title: string; body: string }): string | null {
  const all = `${f.name} ${f.title} ${f.body}`;
  if (f.name.trim().length < 2 || f.name.trim().length > 60)
    return "మీ పేరు / సంస్థ పేరు (2–60 అక్షరాలు)";
  if (f.title.trim().length < 3 || f.title.trim().length > 60) return "శీర్షిక 3–60 అక్షరాలు";
  if (f.body.length > 200) return "వివరాలు 200 అక్షరాల లోపు";
  if (PHONE.test(all) || LINK.test(all))
    return "ఫోన్ నంబర్లు, లింకులు వద్దు — పూజారి గారే మిమ్మల్ని సంప్రదిస్తారు";
  return null;
}

/** Approval dates: start today or later, end on/after start, at most 90 days. Null = fine. */
export function datesProblem(starts: string, ends: string, today: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(starts) || !/^\d{4}-\d{2}-\d{2}$/.test(ends))
    return "మొదలు, ముగింపు తేదీలు ఇవ్వండి";
  if (starts < today) return "మొదలు తేదీ ఈరోజు లేదా తర్వాత";
  if (ends < starts) return "ముగింపు తేదీ మొదలు తర్వాత ఉండాలి";
  const days = (Date.parse(ends) - Date.parse(starts)) / 86400000;
  if (days > MAX_DAYS) return `గరిష్ఠంగా ${MAX_DAYS} రోజులు`;
  return null;
}

/** Today's date in India (YYYY-MM-DD). */
export const indiaToday = (now = new Date()) =>
  new Date(now.getTime() + 330 * 60000).toISOString().slice(0, 10);

// ---------- calls ----------
const db = () => supabase as unknown as SupabaseClient;
async function call<R>(fn: string, args: Record<string, unknown>): Promise<R> {
  const { data, error } = await db().rpc(fn, args);
  if (error) throw new Error(error.message || "failed");
  return data as R;
}
/** Null when the batch 4 migration is not there (the page then looks as before). */
export async function homePublic(
  temple: string,
): Promise<{ home: Home | null; sponsors: SponsorCard[] } | null> {
  try {
    return await call("temple_space_home_public", { p_temple: temple });
  } catch {
    return null;
  }
}
export const homeDo = <R = unknown>(
  key: string,
  op: string,
  temple: string,
  args: Record<string, unknown> = {},
) => call<R>("temple_space_home_do", { p_token: key, p_op: op, p_temple: temple, p_args: args });

export function homeErr(e: unknown): string {
  const m = String((e as { message?: string })?.message ?? e);
  if (/not_signed_in/.test(m)) return "ముందు WhatsApp నుండి సైన్ ఇన్ అవ్వండి";
  if (/needs_management/.test(m)) return "ఇది వ్యాపార ప్రకటన: ముందు ఆలయ నిర్వహణ అనుమతి కావాలి";
  if (/not_management/.test(m)) return "ఆలయ నిర్వహణ (ముఖ్య పూజారి / కమిటీ) మాత్రమే అనుమతించగలరు";
  if (/not_allowed|not_pujari/.test(m)) return "ఈ పనికి మీకు అనుమతి లేదు";
  if (/not_registered/.test(m)) return "ఈ నంబర్ ఇంకా WhatsApp లో Temple Circles కి రాలేదు";
  if (/bad_text|bad_boxes/.test(m)) return "అక్షరాలు మాత్రమే — లింకులు, ఫోన్ నంబర్లు వద్దు";
  if (/bad_time/.test(m)) return "తేదీలు సరిగా ఇవ్వండి (గరిష్ఠం 90 రోజులు)";
  if (/too_many/.test(m)) return "పరిమితి దాటింది";
  if (/Could not find|does not exist/.test(m)) return "ఇది ఇంకా ప్రారంభం కాలేదు";
  return "కాసేపటి తర్వాత మళ్ళీ ప్రయత్నించండి";
}
