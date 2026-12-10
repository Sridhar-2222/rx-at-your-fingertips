// Sanatana AI — Temple Space (owner, 2 Dec 2026). One page /temple/space on top of Temple Doorway: devotees, live darshan,
// daily programmes, special programmes, notices, devotee pictures/videos, pilgrimage help. Same sign-in key as /temple.
// Data: migration 20261202170000_temple_space (temple_space_public / temple_space_image open to all; temple_space_do needs the key).
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { botLink, type TempleEvent } from "@/lib/temple";

export const SPACE_KEYWORD = "సనాతన";
export const spaceSignIn = () => botLink(SPACE_KEYWORD);

export type SubKind = "mala" | "bhiksha" | "annadanam" | "seva" | "pooja";
export const SUBS: { id: SubKind; icon: string; te: string }[] = [
  { id: "mala", icon: "📿", te: "మాల దీక్షలు" },
  { id: "bhiksha", icon: "🍚", te: "భిక్ష" },
  { id: "annadanam", icon: "🍛", te: "అన్నదానం" },
  { id: "seva", icon: "🤲", te: "సేవా కార్యక్రమాలు" },
  { id: "pooja", icon: "🪔", te: "ప్రత్యేక పూజలు" },
];
/** Special programmes, revised design (owner via supervisor 7577631323, 10 Dec 2026): exactly these six, in this order.
 *  `sub` = stored today (posts.sub); `view` = an existing screen that already holds it; neither = NOT STORED yet.
 *  The database only accepts sub in (mala, bhiksha, annadanam, seva, pooja) (migration 20261202170000), so monthly,
 *  bhajans and yajnas/homams need a migration (owner approval) before a Pujari can post them. */
export type ProgrammeType = { id: string; icon: string; te: string; sub?: SubKind; view?: "daily" | "sadhana" };
export const PROGRAMME_TYPES: ProgrammeType[] = [
  { id: "daily", icon: "🌅", te: "నిత్య కార్యక్రమాలు", view: "daily" },
  { id: "monthly", icon: "🌙", te: "నెలవారీ కార్యక్రమాలు" },
  { id: "mala", icon: "📿", te: "మాలలు · దీక్షలు", sub: "mala" },
  { id: "bhajan", icon: "🎶", te: "భజనలు", view: "sadhana" },
  { id: "yajna", icon: "🔥", te: "యజ్ఞాలు · హోమాలు" },
  { id: "pooja", icon: "🪔", te: "ప్రత్యేక పూజలు", sub: "pooja" },
];
export const programmeStored = (t: ProgrammeType) => !!(t.sub || t.view);

export type Post = {
  id: string;
  kind: "special" | "notice";
  sub: SubKind | null;
  title: string;
  body: string | null;
  place: string | null;
  starts_at: string | null;
  temple: string;
  temple_name: string;
  going: number;
  created_at: string;
};
export const PROGRAMME_KINDS = [
  { id: "yoga", icon: "🧘", te: "యోగా" },
  { id: "meditation", icon: "🕉️", te: "ధ్యానం" },
  { id: "pranayama", icon: "🌬️", te: "ప్రాణాయామం" },
  { id: "bhajan", icon: "🎶", te: "భజన" },
  { id: "other", icon: "🪔", te: "ఇతర" },
] as const;
export type ProgrammeKind = (typeof PROGRAMME_KINDS)[number]["id"];
export type Programme = {
  id: string;
  group_name: string;
  kind: ProgrammeKind;
  title: string;
  youtube_id: string | null;
  mode: "live" | "recorded";
  has_audio?: boolean;
  place?: string | null;
  lat?: number | null;
  lng?: number | null;
  starts_at: string | null;
  temple: string;
  temple_name: string;
};
export type Seva = { id: string; at: string; name: string };
export type Media = {
  id: string;
  kind: "photo" | "video";
  caption: string | null;
  youtube_id: string | null;
  temple: string;
  temple_name: string;
  status?: string;
  image?: string | null;
  rights?: "own" | "permission" | null;
};
/** Darshan screen split (owner spec 10 Dec 2026). Media has no date field yet, so "today's" is the NEWEST approved photo
 *  (the list arrives newest first) and everything older is the archive; the screen says "latest", never "today". */
export function darshanSplit(media: Media[]) {
  const photos = media.filter((m) => m.kind === "photo");
  const videos = media.filter((m) => m.kind === "video");
  return { latest: photos.slice(0, 1), videos: videos.slice(0, 3), archive: [...photos.slice(1), ...videos.slice(3)] };
}
export type Story = { id: string; kind: "history" | "legend"; body: string; source: string | null };
export type SpacePublic = {
  temple: {
    id: string;
    name: string;
    town: string | null;
    deity: string | null;
    about: string | null;
    timings: string | null;
    festivals: string | null;
  } | null;
  sevas: Seva[];
  posts: Post[];
  live: TempleEvent[];
  media: Media[];
  stories?: Story[];
};
export type SpaceMe = {
  admin: { id: string; name: string; town: string | null }[];
  going: string[];
  name: string | null;
};
export type Help = {
  id: string;
  topic: string;
  body: string;
  status: string;
  at: string;
  name: string;
  phone: string;
};

const db = () => supabase as unknown as SupabaseClient;
async function call<R>(fn: string, args: Record<string, unknown>): Promise<R> {
  const { data, error } = await db().rpc(fn, args);
  if (error) throw new Error(error.message || "failed");
  return data as R;
}
export const spacePublic = (temple: string | null) =>
  call<SpacePublic>("temple_space_public", { p_temple: temple });
/** Registration time of the signed-in devotee (migration 20261203100000_sanatana_since); null if not applied yet. */
export async function spaceSince(key: string): Promise<string | null> {
  try {
    const r = await call<{ since?: string } | null>("temple_space_since", { p_token: key });
    return r?.since ?? null;
  } catch {
    return null;
  }
}
/** Group programmes (migration 20261203140000_sadhana_programmes); an empty list until that is applied. */
export async function spaceProgrammes(temple: string | null): Promise<Programme[]> {
  try {
    return (await call<Programme[] | null>("temple_space_programmes", { p_temple: temple })) ?? [];
  } catch {
    return [];
  }
}
export const programmeAudio = (id: string) =>
  call<string | null>("temple_space_programme_audio", { p_id: id });
/** Audio clips are stored inside the row (no file storage), so they must stay short: about 30 seconds. */
export const MAX_AUDIO_BYTES = 250_000;
export function audioToDataUrl(file: File): Promise<string> {
  if (file.size > MAX_AUDIO_BYTES) return Promise.reject(new Error("bad_audio"));
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = () => rej(new Error("bad_audio"));
    r.readAsDataURL(file);
  });
}
export const mapsLink = (lat: number, lng: number) => `https://www.google.com/maps?q=${lat},${lng}`;
export const programmeDo = <R = unknown>(
  key: string,
  op: "add" | "end" | "del",
  temple: string,
  args: Record<string, unknown> = {},
) =>
  call<R>("temple_space_programme_do", { p_token: key, p_op: op, p_temple: temple, p_args: args });
export const spaceImage = (id: string) => call<string | null>("temple_space_image", { p_id: id });
export const spaceDo = <R = unknown>(
  key: string,
  op: string,
  temple: string | null = null,
  args: Record<string, unknown> = {},
) => call<R>("temple_space_do", { p_token: key, p_op: op, p_temple: temple, p_args: args });

export function spaceErr(e: unknown): string {
  const m = String((e as { message?: string })?.message ?? e);
  if (/not_signed_in/.test(m)) return "ముందు WhatsApp నుండి సైన్ ఇన్ అవ్వండి";
  if (/not_pujari/.test(m)) return "ఇది పూజారికి మాత్రమే";
  if (/bad_link/.test(m)) return "YouTube లింక్ సరిగా లేదు";
  if (/bad_text|no_links/.test(m)) return "అక్షరాలు మాత్రమే — లింకులు, ఫోన్ నంబర్లు వద్దు";
  if (/bad_image/.test(m)) return "ఫోటో సరిపోలేదు, మరొకటి ప్రయత్నించండి";
  if (/too_often/.test(m)) return "ఈ రోజుకు చాలు, రేపు మళ్ళీ ప్రయత్నించండి";
  if (/rights_needed/.test(m)) return "ఫోటో మీదేనా, అనుమతితో వాడుతున్నారా — ఒకటి ఎంచుకోండి";
  if (/too_many/.test(m)) return "ఇప్పటికే 20 కథనాలు ఉన్నాయి, కొన్ని తొలగించండి";
  if (/bad_audio/.test(m)) return "ఆడియో చిన్నదిగా ఉండాలి (30 సెకన్ల లోపు, 250 KB లోపు)";
  if (/bad_place/.test(m)) return "ప్రదేశం సరిగా లేదు";
  if (/bad_choice/.test(m)) return "ఎంపిక సరిగా లేదు";
  if (/not_editor/.test(m)) return "ఈ మార్పు కేంద్ర ఎడిటర్లకు మాత్రమే";
  if (/bad_time/.test(m)) return "తేదీ సరిగా లేదు";
  return "కాసేపటి తర్వాత మళ్ళీ ప్రయత్నించండి";
}

/** Shrinks a phone photo to a small JPEG data URL (≤ ~150 KB) so no file storage is needed. */
export async function shrinkPhoto(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  let side = 960;
  for (let i = 0; i < 5; i++) {
    const k = Math.min(1, side / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(bmp.width * k));
    c.height = Math.max(1, Math.round(bmp.height * k));
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    const url = c.toDataURL("image/jpeg", 0.72);
    if (url.length <= 240000) return url;
    side = Math.round(side * 0.75);
  }
  throw new Error("bad_image");
}

export type KshetraRow = {
  id: string;
  name: string;
  place: string;
  state: string;
  deity: string;
  known: string;
  hidden?: boolean;
};
/** Central list: the database rows when the editors have saved any, else null (the screen then uses its built-in list). */
export async function kshetraList(): Promise<KshetraRow[] | null> {
  try {
    const r = await call<KshetraRow[]>("temple_space_kshetras", {});
    return Array.isArray(r) && r.length ? r : null;
  } catch {
    return null;
  }
}
export const kshetraDo = <R = unknown>(
  key: string,
  op: string,
  args: Record<string, unknown> = {},
) => call<R>("temple_space_kshetra_do", { p_token: key, p_op: op, p_args: args });
