// 🟩 BX Training Centre data calls. Everything goes through the checked bz_* functions (20261207112123):
// owners only reach their own businesses, the platform owner reaches all. Self-service: 20261207150000. No direct table reads or writes.
import { supabase } from "@/integrations/supabase/client";
import type { OwnerBiz } from "./train";

type Res = { ok?: boolean; why?: string; [k: string]: unknown } | null;
const call = async (fn: string, args?: Record<string, unknown>): Promise<Res> => {
  const { data, error } = await supabase.rpc(fn as never, (args ?? {}) as never);
  if (error) throw new Error(error.message);
  return data as Res;
};

export async function myBusinesses(): Promise<OwnerBiz[]> {
  const { data, error } = await supabase.rpc("bz_my_businesses" as never);
  if (error) throw new Error(error.message);
  return (Array.isArray(data) ? data : []) as OwnerBiz[];
}

/** topic null = private answer (never shown to customers). */
export const saveAnswer = (word: string, key: string, topic: string | null, body: string) =>
  call("bz_owner_save", { p_word: word, p_key: key, p_topic: topic, p_body: body });
export const removeAnswer = (word: string, key: string) => call("bz_owner_remove", { p_word: word, p_key: key });
export const liveOff = (word: string) => call("bz_owner_live_off", { p_word: word });

/** Owner self-service (20261207150000): register (becomes the owner), go live when ready, rename. */
export const register = (name: string, kind: string) => call("bz_register", { p_name: name, p_kind: kind });
export const goLive = (word: string) => call("bz_owner_go_live", { p_word: word });
export const rename = (word: string, name: string) => call("bz_owner_rename", { p_word: word, p_name: name });

export type AdminBiz = {
  word: string; name: string; kind: string; active: boolean; live: boolean; cap: number; facts: number; owners: string[]; today: number;
  held?: boolean; self?: boolean; by?: string | null;
};
export async function adminList(): Promise<AdminBiz[] | null> {
  const { data, error } = await supabase.rpc("bz_admin_list" as never);
  if (error) throw new Error(error.message);
  return data === null ? null : ((data ?? []) as AdminBiz[]);
}
export const adminCreate = (word: string, name: string, kind: string) => call("bz_admin_create", { p_word: word, p_name: name, p_kind: kind });
export const adminAddOwner = (word: string, email: string) => call("bz_admin_add_owner", { p_word: word, p_email: email });
export const adminRemove = (word: string) => call("bz_admin_remove", { p_word: word });
export const adminSetLive = (word: string, on: boolean, cap: number) => call("bz_admin_set_live", { p_word: word, p_on: on, p_cap: cap });

/** Plain-words reason for a refused call. */
export function whyWords(why: string | undefined, te: boolean): string {
  const m: Record<string, [string, string]> = {
    not_owner: ["ఈ వ్యాపారం మీ ఖాతాకు జోడించలేదు.", "This business is not linked to your account."],
    not_allowed: ["ఇది ప్లాట్‌ఫామ్ యజమాని మాత్రమే చేయగలరు.", "Only the platform owner can do this."],
    word_taken: ["ఈ పదం ఇప్పటికే వాడుతున్నారు.", "This word is already in use."],
    bad_word: ["పదం 3–20 ఇంగ్లీష్ అక్షరాలు/అంకెలు మాత్రమే.", "The word must be 3–20 English letters or digits."],
    bad_name: ["పేరు 2–80 అక్షరాలు ఉండాలి.", "The name must be 2–80 characters."],
    no_account: ["ఈ ఇమెయిల్‌తో ఖాతా లేదు. ముందు వారు సైన్ ఇన్ అవ్వాలి.", "No account with this email. They must sign in once first."],
    bad_cap: ["రోజుకు కాల్స్ 1–2000 మధ్య ఉండాలి.", "Calls a day must be 1–2000."],
    too_many: ["200 వివరాలు నిండాయి.", "The 200-detail limit is reached."],
    bad_body: ["జవాబు 1–600 అక్షరాలు ఉండాలి.", "The answer must be 1–600 characters."],
    limit: ["ఒక ఖాతాకు 2 వ్యాపారాలు మాత్రమే నమోదు చేయవచ్చు.", "One account can register up to 2 businesses."],
    not_ready: ["ముందు ముఖ్యమైన జవాబులు, అత్యవసర సంప్రదింపు ఇవ్వండి.", "First give the required answers and the escalation contact."],
    held: ["Fingertip టీమ్ ఆపింది. వారిని సంప్రదించండి.", "Paused by the Fingertip team. Please contact them."],
    sign_in: ["ముందు సైన్ ఇన్ అవ్వండి.", "Please sign in first."],
    bad_kind: ["వ్యాపారం రకం ఎంచుకోండి.", "Please pick the type of business."],
    no_business: ["ఈ వ్యాపారం కనబడలేదు.", "This business was not found."],
  };
  const pick = (why && m[why]) || ["సేవ్ కాలేదు. మళ్లీ ప్రయత్నించండి.", "Could not save. Please try again."];
  return te ? pick[0] : pick[1];
}
