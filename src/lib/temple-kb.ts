// Temple Knowledge DB + మా గుడి – మా దైవం – మా అనుభవాలు (CLAUDE, 12 Dec 2026). Database: 20261212233000_temple_knowledge
// (+ seed 20261212233100, built by scripts/temple-kb-build.ts). Visitors read only rows a central editor checked against a
// source and published (temple_kb_read); editors read drafts too (temple_kb_edit, device key). Devotee experiences go
// through temple_exp_do (device key) and are read with temple_exp_feed. Maps, routes and photo searches are links that
// open Google Maps or Wikimedia Commons by place NAME: we never claim a distance, time or photo we have not checked.
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type KbPlace = {
  id: string;
  name_te: string;
  name_en: string;
  deity_te: string | null;
  deity_en: string | null;
  state_te: string | null;
  state_en: string | null;
  district_en: string | null;
  place_en: string | null;
  entity_type: string;
  parent_id: string | null;
  summary_te: string | null;
  summary_en: string | null;
  lat: number | null;
  lng: number | null;
  official_url: string | null;
  source_note: string | null;
  doubt: string | null;
  verification: "unverified" | "verified";
  visibility: "hidden" | "public";
  seq?: number;
  member_note?: string | null;
};
export type KbPlaceFull = KbPlace & {
  groups: { id: string; name_te: string; name_en: string }[];
  topics: { id: string; kind: string; name_te: string; name_en: string }[];
  shrines: { id: string; name_te: string; name_en: string }[];
};
export type KbGroupRow = {
  id: string;
  kind: KbGroupKind;
  name_te: string;
  name_en: string;
  variant_note: string | null;
  expected_count: number | null;
  verification: string;
  visibility: string;
  members: number;
};
export type KbGroup = Omit<KbGroupRow, "members"> & {
  about_te: string | null;
  about_en: string | null;
  source_note: string | null;
  places: KbPlace[];
};
export type KbGroupKind = "traditional" | "curated" | "geography";
export type KbCounts = {
  places: number;
  places_public: number;
  places_verified: number;
  groups: number;
  groups_public: number;
  memberships: number;
  topics: number;
  topics_public: number;
  place_topics: number;
  experiences: number;
};

export const KIND_TE: Record<KbGroupKind, string> = {
  traditional: "సంప్రదాయ జాబితాలు",
  geography: "ప్రాంతాల వారీగా",
  curated: "ప్రత్యేక యాత్రా సముదాయాలు",
};
export const TOPIC_TE: Record<string, string> = {
  festival: "పండుగ",
  vrata: "వ్రతం",
  deeksha: "దీక్ష",
  pooja: "పూజ",
  philosophy: "తత్వం",
  river: "నది",
  knowledge: "జ్ఞానం",
};

const db = () => supabase as unknown as SupabaseClient;
async function rpc<R>(fn: string, args: Record<string, unknown>): Promise<R> {
  const { data, error } = await db().rpc(fn, args);
  if (error) throw new Error(error.message || "failed");
  return data as R;
}
/** Public reader (published rows only). */
export const kbRead = <R>(op: string, args: Record<string, unknown> = {}) =>
  rpc<R>("temple_kb_read", { p_op: op, p_args: args });
/** Central editors only: drafts included, verify / hide. */
export const kbEdit = <R>(key: string, op: string, args: Record<string, unknown> = {}) =>
  rpc<R>("temple_kb_edit", { p_token: key, p_op: op, p_args: args });
export const expFeed = (args: Record<string, unknown> = {}) =>
  rpc<Experience[]>("temple_exp_feed", { p_args: args });
export const expDo = <R>(key: string, op: string, args: Record<string, unknown> = {}) =>
  rpc<R>("temple_exp_do", { p_token: key, p_op: op, p_args: args });

export const SOON_TE = "ఈ విభాగం త్వరలో ప్రారంభమవుతుంది 🙏";
/** True when the database functions are not there yet (migration not applied on this project). */
export const notReady = (e: unknown) =>
  /PGRST202|Could not find the function|function public\.temple_(kb|exp)_\w+.* does not exist/i.test(
    String((e as { message?: string })?.message ?? e),
  );
export function kbErr(e: unknown): string {
  const m = String((e as { message?: string })?.message ?? e);
  // The site may be published before the database part (20261212233000) is applied: say "soon", not "error".
  if (notReady(e)) return SOON_TE;
  if (/not_signed_in/.test(m)) return "ముందు WhatsApp నుండి Temple తెరిచి సైన్ ఇన్ అవ్వండి";
  if (/not_editor/.test(m)) return "ఇది కేంద్ర ఎడిటర్లకు మాత్రమే";
  if (/source_needed/.test(m)) return "అధికారిక మూలం (వెబ్ లింక్ లేదా పుస్తకం పేరు) రాయండి";
  if (/text_problem/.test(m)) return "ఫోన్ నంబర్లు, డబ్బు మాటలు వద్దు — పేర్లు మాత్రమే";
  if (/body_length/.test(m)) return "అనుభవం 10 నుంచి 1500 అక్షరాల మధ్య రాయండి";
  if (/temple_name/.test(m)) return "గుడి పేరు రాయండి";
  if (/too_many_today/.test(m)) return "ఈ రోజుకు 5 అనుభవాలు అయిపోయాయి — రేపు రాయండి";
  if (/own_post/.test(m)) return "మీ సొంత పోస్టును రిపోర్ట్ చేయలేరు";
  if (/visited_on/.test(m)) return "దర్శనం తేదీ సరిగా లేదు";
  if (/not_found/.test(m)) return "దొరకలేదు";
  return "ఇప్పుడు కుదరలేదు — మళ్ళీ ప్రయత్నించండి";
}

// ---------- maps, routes, photos (links only) ----------
const enc = encodeURIComponent;
export const placeQuery = (p: Pick<KbPlace, "name_en" | "place_en" | "district_en" | "state_en">) =>
  [p.name_en, p.place_en, p.district_en, p.state_en].filter(Boolean).join(", ");
/** Google Maps search for one place (coordinates are used only when a checked source gave them). */
export function mapUrl(p: KbPlace): string {
  if (p.lat !== null && p.lng !== null && p.verification === "verified")
    return `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`;
  return `https://www.google.com/maps/search/?api=1&query=${enc(placeQuery(p))}`;
}
/** Wikimedia Commons photo search: freely licensed photos with their authors. We show none ourselves until a photo,
 *  its licence and its author are checked, so a wrong temple never appears as "the" photo. */
export const photoSearchUrl = (p: KbPlace) =>
  `https://commons.wikimedia.org/w/index.php?title=Special:MediaSearch&type=image&search=${enc(`${p.name_en} ${p.state_en ?? ""}`.trim())}`;

/** Google Maps URLs take at most 3 stops in between on phones, so a long list becomes legs of up to 4 places: the first leg
 *  starts where the phone is, each next leg starts at the last place of the one before. Order = list order, not optimised;
 *  Google Maps shows the road distance and time itself. Places that are not on a road map (other worlds, rivers) are left out. */
export const STOPS_PER_LEG = 4;
export type RouteLeg = { from: KbPlace | null; stops: KbPlace[]; url: string };
export function routeLegs(places: KbPlace[]): RouteLeg[] {
  const road = places.filter((p) => p.entity_type !== "other" && p.state_en);
  const legs: RouteLeg[] = [];
  for (let i = 0; i < road.length; i += STOPS_PER_LEG) {
    const stops = road.slice(i, i + STOPS_PER_LEG);
    const from = i === 0 ? null : road[i - 1]!;
    const dest = stops[stops.length - 1]!;
    const mid = stops.slice(0, -1);
    let url = `https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=${enc(placeQuery(dest))}`;
    if (from) url += `&origin=${enc(placeQuery(from))}`;
    if (mid.length) url += `&waypoints=${mid.map((p) => enc(placeQuery(p))).join("%7C")}`;
    legs.push({ from, stops, url });
  }
  return legs;
}

// ---------- మా గుడి – మా దైవం – మా అనుభవాలు ----------
export const MA_GUDI_NAME = "మా గుడి – మా దైవం – మా అనుభవాలు";
export type ExperienceKind = "experience" | "prayer" | "visit" | "festival" | "seva";
export const EXP_KINDS: { id: ExperienceKind; te: string; icon: string }[] = [
  { id: "visit", te: "దర్శనం", icon: "🛕" },
  { id: "experience", te: "అనుభవం", icon: "🌼" },
  { id: "prayer", te: "ప్రార్థన ఫలించింది", icon: "🙏" },
  { id: "festival", te: "ఉత్సవం", icon: "🪔" },
  { id: "seva", te: "సేవ", icon: "🤝" },
];
export type Experience = {
  id: string;
  temple_name: string;
  deity: string | null;
  kind: ExperienceKind;
  body: string;
  visited_on: string | null;
  temple_id: string | null;
  place_id: string | null;
  created_at: string;
  by?: string;
  status?: "shown" | "hidden";
};
export type ExperienceForm = {
  temple_name: string;
  deity: string;
  kind: ExperienceKind;
  body: string;
  visited_on: string;
  temple_id: string | null;
};
export const EXP_LIMITS = { name: [2, 80], deity: [2, 60], body: [10, 1500], perDay: 5 } as const;

/** Same checks as the database (it checks again). Returns a Telugu message or null. */
export function expProblem(f: ExperienceForm, today = new Date()): string | null {
  const name = f.temple_name.trim(),
    deity = f.deity.trim(),
    body = f.body.trim();
  if (name.length < EXP_LIMITS.name[0] || name.length > EXP_LIMITS.name[1])
    return "గుడి పేరు రాయండి";
  if (deity && (deity.length < EXP_LIMITS.deity[0] || deity.length > EXP_LIMITS.deity[1]))
    return "దైవం పేరు 2 నుంచి 60 అక్షరాలు";
  if (body.length < EXP_LIMITS.body[0] || body.length > EXP_LIMITS.body[1])
    return "అనుభవం 10 నుంచి 1500 అక్షరాల మధ్య రాయండి";
  if (/\d[\d\s-]{8,}\d/.test(`${name} ${deity} ${body}`))
    return "ఫోన్ నంబర్లు వద్దు — పేర్లు మాత్రమే";
  if (f.visited_on) {
    const d = new Date(`${f.visited_on}T00:00:00`);
    if (Number.isNaN(d.getTime()) || d.getTime() > today.getTime()) return "దర్శనం తేదీ సరిగా లేదు";
  }
  return null;
}
export const expArgs = (f: ExperienceForm) => ({
  temple_name: f.temple_name.trim(),
  deity: f.deity.trim() || null,
  kind: f.kind,
  body: f.body.trim(),
  visited_on: f.visited_on || null,
  temple_id: f.temple_id,
});
export const kindOf = (k: string) => EXP_KINDS.find((x) => x.id === k) ?? EXP_KINDS[1]!;

// ---------- share, listen (16 Dec 2026, owner "Yes": Share on WhatsApp, Listen, Mic, A+) ----------
// Temple names and devotees' own words only; never phone numbers or medicines (WhatsApp rule).
export const SITE = "https://rx-fingertip.lovable.app";
export const placeLink = (id: string, origin = SITE) =>
  `${origin}/temple/space?v=kbgroups&p=${encodeURIComponent(id)}`;
export const maGudiLink = (origin = SITE) => `${origin}/temple/space?v=magudi`;
export const waLink = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;
export function placeShareText(
  p: Pick<KbPlace, "id" | "name_te" | "deity_te" | "state_te" | "state_en">,
  groups: { name_te: string }[],
  origin = SITE,
): string {
  return [
    "🙏 " + p.name_te,
    p.deity_te ? `దైవం: ${p.deity_te}` : null,
    groups.length ? groups.map((g) => g.name_te).join(" · ") : null,
    placeLink(p.id, origin),
  ]
    .filter(Boolean)
    .join("\n");
}
export function expShareText(
  e: Pick<Experience, "temple_name" | "deity" | "body" | "by">,
  origin = SITE,
): string {
  const body = e.body.length > 400 ? `${e.body.slice(0, 400)}…` : e.body;
  return [
    `🌼 ${e.temple_name}${e.deity ? ` · ${e.deity}` : ""}`,
    body,
    e.by ? `— ${e.by}` : null,
    `${MA_GUDI_NAME}: ${maGudiLink(origin)}`,
  ]
    .filter(Boolean)
    .join("\n");
}
/** Text read aloud: the temple name and its short description (src/data/temple-about.te.json). */
export const placeSpeech = (
  p: Pick<KbPlace, "name_te" | "deity_te" | "state_te" | "summary_te">,
  about?: string | null,
) =>
  about
    ? `${p.name_te}. ${about}`
    : [p.name_te, p.deity_te ? `దైవం ${p.deity_te}` : null, p.state_te, p.summary_te]
        .filter(Boolean)
        .join(". ");
/** About 5 sentences per temple, built by scripts/temple-about-build.py from our collected data. Loaded only when a temple opens. */
export const loadAbout = () =>
  import("@/data/temple-about.te.json").then((m) => m.default as Record<string, string>);
/** For a temple not in our list: search the web or the map by the name the person typed or said. */
export const webSearchUrl = (q: string) =>
  `https://www.google.com/search?q=${encodeURIComponent(`${q.trim()} temple`)}`;
export const mapSearchUrl = (q: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${q.trim()} temple`)}`;
export const expSpeech = (e: Pick<Experience, "temple_name" | "deity" | "body">) =>
  [e.temple_name, e.deity, e.body].filter(Boolean).join(". ");
/** ?p=<place id> opens that place directly (shared links). */
export const placeFromUrl = (search: string) => {
  const v = new URLSearchParams(search).get("p");
  return v && /^[a-z0-9][a-z0-9-]{1,59}$/.test(v) ? v : null;
};
