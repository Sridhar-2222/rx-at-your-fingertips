// Sanatani Consultations: calls to the sc_* database functions (20261206130000). Rules: consultations.ts.
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

const db = () => supabase as unknown as SupabaseClient;

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await db().rpc(fn, args);
  if (error) throw error;
  return data as T;
}

export type Service = { id: string; category: string; title: string; details: string | null; modes: string[]; minutes: number | null; fee_paise: number | null; active: boolean };
export type ScPost = { id: string; kind: "video" | "live" | "notice"; audience: "all" | "circle"; title: string; body: string | null; youtube_id: string | null; starts_at: string | null; created_at: string; hidden: boolean; word?: string; consultant_name?: string };
export type Card = { word: string; name: string; title: string | null; town: string | null; languages: string[]; categories: string[]; experience_years: number | null; has_photo: boolean; services: number; followers: number; live_now: boolean };
export type PublicPage = Card & { about: string | null; hours: string | null; photo: string | null; ai_on: boolean; service_list: Service[]; posts: ScPost[]; pinned: string | null };
export type MyPage = PublicPage & { status: "draft" | "published" | "paused"; hidden: boolean; hidden_reason: string | null; ai_notes: string | null; reports: number; visible: boolean };
export type MyBooking = { id: string; word: string; consultant_name: string; service_title: string; fee_paise: number | null; mode: string; wanted_at: string; confirmed_at: string | null; note: string | null; reply: string | null; status: string; phone: string | null };
export type Me = { consultant: MyPage | null; name: string | null; bookings: MyBooking[]; following: Card[] };
export type IncomingBooking = { id: string; service_title: string; fee_paise: number | null; mode: string; wanted_at: string; confirmed_at: string | null; note: string | null; reply: string | null; status: string; created_at: string; name: string; phone: string | null };

export const scPublic = (word: string) => rpc<PublicPage | null>("sc_public", { p_word: word });
export const scBrowse = (category: string | null, words: string | null) => rpc<Card[]>("sc_browse", { p_category: category, p_words: words, p_limit: 60 });
export const scDo = <T = unknown>(token: string, op: string, args: Record<string, unknown> = {}) => rpc<T>("sc_do", { p_token: token, p_op: op, p_args: args });
export const scEditor = <T = unknown>(token: string, op: string, args: Record<string, unknown> = {}) => rpc<T>("sc_editor", { p_token: token, p_op: op, p_args: args });

export type AssistReply = { ok: true; answered: boolean; answer: string } | { ok: false; error: string };
export async function askAssistant(token: string, word: string, question: string, lang: "te" | "en"): Promise<AssistReply> {
  try {
    const r = await fetch("/api/sanatani-assist", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token, word, question, lang }) });
    return (await r.json()) as AssistReply;
  } catch {
    return { ok: false, error: "offline" };
  }
}
