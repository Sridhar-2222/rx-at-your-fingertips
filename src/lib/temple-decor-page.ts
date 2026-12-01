// Temple Doorway decorated page (v49, 1 Dec 2026): data for /temple?d=<share token>. The event's details, its saved
// decoration and photos come from the temple-card Edge Function by the share token (only the uploader and the people
// they forwarded the card to have it). The owner edits the choices with temple_web_decor / temple_web_save_decor
// (device key from the WhatsApp sign-in). Pure helpers + fetches; the words and slokas live in temple-decor.ts.
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { MAIN_SUPABASE } from "@/lib/vault-app";
import type { Decor } from "@/lib/temple-decor";

export const TOKEN_RE = /^[0-9a-f]{32,64}$/;
const FN = `${MAIN_SUPABASE.url}/functions/v1/temple-card`;
export type DecorPage = {
  code: string;
  title: string;
  type: "darshan" | "video" | "friend_visit" | "family_pooja";
  status: string;
  public: boolean;
  starts_at: string | null;
  youtube_id: string | null;
  lang: "te" | "en";
  owner_name: string | null;
  decor: Decor;
  version: number;
  photos: number;
  temple: {
    name: string;
    town: string | null;
    lat: number | null;
    lng: number | null;
    deity: string | null;
    timings: string | null;
    festivals: string | null;
    about: string | null;
  } | null;
};
export const cardSrc = (token: string, version: number) => `${FN}?t=${token}&card=1&v=${version}`;
export const photoSrc = (token: string, n: number) => `${FN}?t=${token}&photo=${n}`;

/** The page's details; null when the link is wrong, cancelled or over. */
export async function loadDecorPage(token: string): Promise<DecorPage | null> {
  if (!TOKEN_RE.test(token)) return null;
  const r = await fetch(`${FN}?t=${token}&page=1`);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error("unavailable");
  return (await r.json()) as DecorPage;
}

const db = () => supabase as unknown as SupabaseClient;
/** Owner only: the saved decoration (null when none), version, photo count and share token. Throws not_yours otherwise. */
export async function myDecor(key: string, code: string) {
  const { data, error } = await db().rpc("temple_web_decor", { p_token: key, p_code: code });
  if (error) throw new Error(error.message || "failed");
  return data as {
    decor: Record<string, unknown> | null;
    version: number;
    photos: number;
    share_token: string;
  };
}
export async function saveMyDecor(key: string, code: string, d: Decor): Promise<number> {
  const { data, error } = await db().rpc("temple_web_save_decor", {
    p_token: key,
    p_code: code,
    p_decor: d,
  });
  if (error) throw new Error(error.message || "failed");
  return Number(data);
}
