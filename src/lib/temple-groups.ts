// Temple Circles groups (owner, 8 Dec 2026: "create space for postings for temple ... pilgrimage groups, temple groups,
// devotees and pujari group", then "Open groups, location yes, build all four"). Four kinds, one database function
// temple_group_do (device key checked inside; migration 20261208120000_temple_groups):
//   temple  : one per temple = its devotee circle + the Pujari side. Devotee posts wait for the Pujari's OK.
//   devotee : open groups any signed-in devotee may start (3 a day) or join; everyone posts.
//   yatra   : one trip; join with the organiser's 8-letter code, the organiser accepts; location only around the trip days.
//   pujari  : Pujaris and temple adders only; central editors moderate. Devotees never see it.
// Names only, never phone numbers. Pure rules mirror the SQL so the screen can say no before the database does.
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type GroupKind = "temple" | "devotee" | "yatra" | "pujari";
export type GroupRole = "admin" | "member" | "pending" | null;
export type Group = {
  id: string;
  kind: GroupKind;
  name: string;
  about: string | null;
  place: string | null;
  starts_on: string | null;
  ends_on: string | null;
  role: GroupRole;
  code: string | null;
  members: number | null;
  last_at: string | null;
};
export type GroupPost = {
  id: string;
  body: string;
  photo: string | null;
  status: "shown" | "pending" | "hidden";
  at: string;
  mine: boolean;
  name: string;
  pujari: boolean;
};
export type GroupMember = { mid: string; name: string; role: "admin" | "member" | "pending"; me: boolean };
export type GroupPlace = { name: string; lat: number; lng: number; at: string; me: boolean };

export const KIND_TEXT: Record<GroupKind, { icon: string; title: string; sub: string; who: string }> = {
  temple: {
    icon: "🛕",
    title: "గుడి సమూహం",
    sub: "మీ గుడి భక్తులు, పూజారి — ఒకే చోట",
    who: "గుడి వలయంలో చేరిన భక్తులు, ఆ గుడి పూజారి. భక్తుల పోస్టులు పూజారి ఆమోదం తర్వాతే అందరికీ కనిపిస్తాయి.",
  },
  devotee: {
    icon: "👪",
    title: "భక్తుల సమూహాలు",
    sub: "భజన, పారాయణం, సత్సంగం — ఎవరైనా చేరవచ్చు",
    who: "సైన్ ఇన్ అయిన ఏ భక్తులైనా చేరవచ్చు, సమూహం మొదలుపెట్టవచ్చు (రోజుకు 3). అందరూ పోస్ట్ చేయవచ్చు.",
  },
  yatra: {
    icon: "🚩",
    title: "యాత్రా బృందాలు",
    sub: "ఒక యాత్ర — ఒక బృందం, కోడ్‌తో చేరిక",
    who: "నిర్వాహకులు ఇచ్చిన 8 అక్షరాల కోడ్ ఉన్నవారే అడగగలరు; నిర్వాహకులు ఒప్పుకున్నాకే లోపలికి. యాత్ర రోజుల్లో మాత్రమే స్థానం పంచుకోవచ్చు.",
  },
  pujari: {
    icon: "🔱",
    title: "పూజారుల సమూహం",
    sub: "పూజారులు, గుడి నిర్వాహకులు మాత్రమే",
    who: "ఆమోదం పొందిన పూజారులు, గుడిని చేర్చినవారు మాత్రమే. భక్తులకు ఇది కనిపించదు. కేంద్ర ఎడిటర్లు పర్యవేక్షిస్తారు.",
  },
};

export const GROUP_LIMITS = {
  name: [2, 80],
  about: 300,
  place: [2, 80],
  body: 1000,
  tripDays: 60,
  photoDays: 3,
  closeAfterDays: 7,
} as const;

const db = () => supabase as unknown as SupabaseClient;
export async function groupDo<R = unknown>(
  key: string,
  op: string,
  group: string | null = null,
  args: Record<string, unknown> = {},
): Promise<R> {
  const { data, error } = await db().rpc("temple_group_do", { p_token: key, p_op: op, p_group: group, p_args: args });
  if (error) throw new Error(error.message || "failed");
  return data as R;
}

export function groupErr(e: unknown): string {
  const m = String((e as { message?: string })?.message ?? e);
  if (/not_signed_in/.test(m)) return "ముందు WhatsApp నుండి సైన్ ఇన్ అవ్వండి";
  if (/no_phone/.test(m)) return "ఫోన్ నంబర్లు వద్దు — పేర్లు మాత్రమే";
  if (/no_fee/.test(m)) return "డబ్బు / ఫీజు మాటలు వద్దు";
  if (/bad_code/.test(m)) return "కోడ్ సరిగా లేదు — నిర్వాహకులను మళ్ళీ అడగండి";
  if (/no_group/.test(m)) return "ఆ సమూహం దొరకలేదు";
  if (/not_pujari/.test(m)) return "ఇది పూజారులకు మాత్రమే";
  if (/not_member/.test(m)) return "ముందు సమూహంలో చేరండి";
  if (/not_admin/.test(m)) return "ఇది నిర్వాహకులకు మాత్రమే";
  if (/closed/.test(m)) return "ఈ యాత్ర ముగిసింది";
  if (/full/.test(m)) return "సమూహం నిండిపోయింది";
  if (/too_many/.test(m)) return "ఇప్పటికి చాలు — తర్వాత ప్రయత్నించండి";
  if (/too_often/.test(m)) return "కొంచెం ఆగి మళ్ళీ పోస్ట్ చేయండి";
  if (/bad_dates/.test(m)) return "తేదీలు సరిగా లేవు (ఈ రోజు నుండి ఏడాది లోపు, 60 రోజుల లోపు యాత్ర)";
  if (/not_trip_day/.test(m)) return "యాత్ర రోజుల్లో మాత్రమే స్థానం పంచుకోవచ్చు";
  if (/bad_text|bad_kind|bad_place/.test(m)) return "వివరాలు సరిగా లేవు";
  return "కాసేపటి తర్వాత మళ్ళీ ప్రయత్నించండి";
}

/** India date as YYYY-MM-DD. */
export const indiaDay = (now: Date = new Date()) => now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const addDays = (day: string, n: number) => {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** Same checks as the database's create: null when fine, else a short Telugu reason. */
export function groupFormProblem(
  kind: "devotee" | "yatra",
  f: { name: string; about?: string; place?: string; starts_on?: string; ends_on?: string },
  today: string = indiaDay(),
): string | null {
  const name = f.name.trim();
  if (name.length < GROUP_LIMITS.name[0] || name.length > GROUP_LIMITS.name[1]) return "పేరు 2 నుండి 80 అక్షరాలు";
  if ((f.about ?? "").trim().length > GROUP_LIMITS.about) return "వివరం 300 అక్షరాల లోపు";
  if (/\d[\d\s-]{8,}\d/.test(`${name} ${f.about ?? ""} ${f.place ?? ""}`)) return "ఫోన్ నంబర్లు వద్దు — పేర్లు మాత్రమే";
  if (kind === "devotee") return null;
  const place = (f.place ?? "").trim();
  if (place.length < GROUP_LIMITS.place[0] || place.length > GROUP_LIMITS.place[1]) return "ఏ క్షేత్రానికి? (2 నుండి 80 అక్షరాలు)";
  const s = f.starts_on ?? "";
  const e = f.ends_on ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || !/^\d{4}-\d{2}-\d{2}$/.test(e)) return "బయలుదేరే, తిరిగొచ్చే తేదీలు ఇవ్వండి";
  if (s < addDays(today, -1) || s > addDays(today, 365) || e < s || e > addDays(s, GROUP_LIMITS.tripDays))
    return "తేదీలు సరిగా లేవు (ఈ రోజు నుండి ఏడాది లోపు, 60 రోజుల లోపు యాత్ర)";
  return null;
}

/** Location may be shared from the day before the trip to the day after it (the database clears it outside). */
export function tripLocationOpen(g: Pick<Group, "kind" | "starts_on" | "ends_on">, today: string = indiaDay()): boolean {
  if (g.kind !== "yatra" || !g.starts_on || !g.ends_on) return false;
  return today >= addDays(g.starts_on, -1) && today <= addDays(g.ends_on, 1);
}

/** Codes are 8 letters/digits A-F, 0-9; spaces and dashes typed by people are dropped. */
export const normalizeCode = (c: string) => c.toUpperCase().replace(/[^A-F0-9]/g, "").slice(0, 8);
export const validCode = (c: string) => /^[A-F0-9]{8}$/.test(normalizeCode(c));

/** Text a yatra organiser sends from their own WhatsApp: the trip name and code, never a phone number. */
export const yatraInvite = (g: Pick<Group, "name" | "place" | "code">, origin: string) =>
  `🚩 ${g.name}${g.place ? ` · ${g.place}` : ""}\nTemple Circles లో మా యాత్రా బృందంలో చేరండి.\nకోడ్: ${g.code ?? ""}\n${origin}/temple/space?v=ygroups`;

export const groupMap = (p: Pick<GroupPlace, "lat" | "lng">) => `https://www.google.com/maps?q=${p.lat},${p.lng}`;

/** Groups of one kind, the ones I am in first (the database already sorts by name inside). */
export const groupsOf = (list: Group[], kind: GroupKind) =>
  list.filter((g) => g.kind === kind).sort((a, b) => Number(!a.role) - Number(!b.role));

/** "5 నిమిషాల క్రితం" style age for a post or a location. */
export function ago(iso: string, now: Date = new Date()): string {
  const min = Math.max(0, Math.round((now.getTime() - new Date(iso).getTime()) / 60000));
  if (min < 1) return "ఇప్పుడే";
  if (min < 60) return `${min} నిమిషాల క్రితం`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} గంటల క్రితం`;
  return `${Math.round(h / 24)} రోజుల క్రితం`;
}
