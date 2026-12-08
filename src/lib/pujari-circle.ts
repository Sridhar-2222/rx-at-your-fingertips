// Sanatani AI · Pujari at the centre (🟤 SX, owner 8 Dec 2026: "make it Pujari centric now, the whole plan, with circles").
// The Pujari's devotee circle (migration 20261208031325_temple_pujari_circle, LIVE 8 Dec 2026; a failed call
// hides the circle screens instead of showing an error) and the Pujari Control menu in four groups. Tests: pujari-circle.test.ts.
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type MyCircle = {
  id: string;
  name: string;
  town: string | null;
  joined_at: string;
  members: number;
  live: number;
  next: { title: string; kind: "special" | "notice"; starts_at: string | null } | null;
  pujari: boolean;
};
export type CircleStatus = { in: boolean; members: number; pujari: boolean };
export type CircleMembers = { count: number; week: number; names: { name: string; joined_at: string }[] };

const db = () => supabase as unknown as SupabaseClient;
async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await db().rpc(fn, args);
  if (error) throw new Error(error.message || "failed");
  return data as T;
}

/** Visitors: how many devotees are in the circle (null while the circle is not switched on). */
export async function circleCount(temple: string): Promise<number | null> {
  try {
    return await rpc<number>("temple_space_circle_public", { p_temple: temple });
  } catch {
    return null;
  }
}
/** Signed-in: my circles (null while the circle is not switched on, so the card hides itself). */
export async function myCircles(key: string): Promise<MyCircle[] | null> {
  try {
    return (await rpc<MyCircle[] | null>("temple_space_circle_do", { p_token: key, p_op: "mine", p_temple: null })) ?? [];
  } catch {
    return null;
  }
}
export const circleDo = <R>(key: string, op: "status" | "join" | "leave" | "members", temple: string) =>
  rpc<R>("temple_space_circle_do", { p_token: key, p_op: op, p_temple: temple });

export function circleErr(e: unknown): string {
  const m = String((e as { message?: string })?.message ?? e);
  if (/not_signed_in/.test(m)) return "ముందు WhatsApp నుండి సైన్ ఇన్ అవ్వండి";
  if (/too_many/.test(m)) return "20 వలయాల వరకే చేరవచ్చు — ఒకటి వదిలి మళ్ళీ ప్రయత్నించండి";
  if (/not_pujari/.test(m)) return "ఇది ఈ ఆలయ పూజారికి మాత్రమే";
  if (/no_temple/.test(m)) return "ఈ ఆలయం ఇప్పుడు కనిపించడం లేదు";
  if (/does not exist|function|schema cache/i.test(m)) return "పూజారి వలయం ఇంకా ప్రారంభం కాలేదు";
  return "కాసేపటి తర్వాత మళ్ళీ ప్రయత్నించండి";
}

/** "N భక్తులు" in Telugu; 1 → "1 భక్తుడు/భక్తురాలు" is avoided: always the plural, which reads naturally. */
export const membersText = (n: number) => (n <= 0 ? "ఇంకా ఎవరూ లేరు" : `${n} మంది భక్తులు`);

/** One line under a circle temple on Home: live now first, then the next programme, else nothing new. */
export function circleLine(c: Pick<MyCircle, "live" | "next">): string {
  if (c.live > 0) return "🔴 ఇప్పుడు ప్రత్యక్ష దర్శనం";
  if (c.next) return `${c.next.kind === "special" ? "🪔" : "📢"} ${c.next.title}`;
  return "కొత్త ప్రకటనలు లేవు";
}

// ---------- Pujari Control in four groups (bug B11: 15 tools in one long list) ----------
export type PujariTool =
  | "details" | "daily" | "live" | "programme" | "media" | "story" | "notice" | "special" | "help"
  | "updates" | "repeats" | "decor" | "sponsors" | "delegates" | "circle";
export type ToolGroup = { id: string; te: string; sub: string; tools: PujariTool[] };
export const PUJARI_GROUPS: ToolGroup[] = [
  { id: "today", te: "ఈ రోజు", sub: "దర్శనం, సేవలు, ప్రకటనలు, భక్తుల అభ్యర్థనలు", tools: ["live", "daily", "notice", "special", "help"] },
  { id: "devotees", te: "నా భక్తులు", sub: "వలయం, భక్తుల సమాచారం, దాతలు", tools: ["circle", "updates", "sponsors"] },
  { id: "temple", te: "నా గుడి", sub: "వివరాలు, చరిత్ర, ఫోటోలు, ముఖపేజీ, కార్యక్రమాలు", tools: ["details", "story", "media", "decor", "programme", "repeats"] },
  { id: "helpers", te: "సహాయకులు", sub: "పనులు ఒక తేదీ వరకు అప్పగించండి", tools: ["delegates"] },
];
/** How a Pujari who is not yet approved gets in: three steps, the same as the bot. */
export const PUJARI_STEPS = [
  "WhatsApp లో Bharose AI కి “పూజారి” అని పంపండి — వచ్చిన లింక్ నొక్కితే సైన్ ఇన్ అవుతారు.",
  "“నా గుడిని చేర్చండి / పూజారిగా చేరండి” నొక్కి మీ గుడి పేరు, ఊరు ఇవ్వండి.",
  "ఆమోదం వచ్చాక ఈ పేజీలోనే మీ గుడి నియంత్రణ తెరుచుకుంటుంది: దర్శనం, ప్రకటనలు, మీ భక్తుల వలయం.",
];
