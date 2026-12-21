// SEC-16 Kshetra Packages (owner, 17 Dec 2026): stored travel details for a temple or a pilgrimage list, read through
// temple_kb_pack (20261217170000). Stored knowledge only (SEC-16 1.1-phase2, 17 Dec 2026); live road, weather and
// booking come from the official site and Google Maps. Until the database change is live, every read is "not found".
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type PackTravel = {
  place_id: string;
  name_en: string;
  deity: string | null;
  district: string | null;
  nearest_airport: string | null;
  nearest_railway: string | null;
  bus_hub: string | null;
  altitude_m: number | null;
  trek_required: string | null;
  lat: number | null;
  lon: number | null;
  timings_general: string | null;
  dress_code: string | null;
  photography_rule: string | null;
  etiquette_note: string | null;
  medical_weather_note: string | null;
  senior_disabled_assist: string | null;
  local_languages: string | null;
  nearby_sacred_places: string | null;
  official_url: string | null;
  verified_date: string | null;
};
export type PackCircuit = {
  circuit_id: string;
  name_en: string;
  group_id: string | null;
  best_season: string | null;
  mandatory_rules: string | null;
  official_url: string | null;
  religious_tradition?: string | null;
  states_covered?: string | null;
  verified_date?: string | null;
};
export type PackWater = {
  water_id: string;
  name: string;
  type: string | null;
  collection_rule: string | null;
  safety_note: string | null;
};
export type PackRitual = {
  ritual_id: string;
  puja_name: string;
  mantra_or_sankalpa: string | null;
  sequence: string | null;
  mandatory_vs_tradition: string | null;
};
export type PackService = {
  service_id: string;
  category: string | null;
  provider_name: string;
  details: string | null;
  food_water_guidance: string | null;
  contact_phone: string | null;
  official_url: string | null;
  booking_portals: string | null;
  emergency_numbers: string | null;
};
export type PackPhrase = { phrase_id: string; intent: string } & Record<
  "english" | "hindi" | "garhwali_pahadi" | "gujarati" | "marathi" | "telugu" | "tamil",
  string | null
>;
export type PackPlan = {
  plan_id: string;
  origin_region: string;
  starting_hubs: string | null;
  entry_gateway: string | null;
  route_sequence: string | null;
  recommended_days: string | null;
  overnight_stops: string | null;
  alternative_routes: string | null;
};
export type PackSegment = {
  segment_id: string;
  from_point: string;
  to_point: string;
  intermediate_towns: string | null;
  distance_km: number | null;
  est_duration: string | null;
  mode: string | null;
  trek_km: number | null;
  notes: string | null;
};
export type PlacePack =
  | { found: false }
  | {
      found: true;
      source: string;
      travel: PackTravel;
      circuits: PackCircuit[];
      waters: PackWater[];
      rituals: PackRitual[];
      services: PackService[];
      phrases: PackPhrase[];
    };
export type GroupPack =
  | { found: false }
  | {
      found: true;
      source: string;
      circuit: PackCircuit;
      plans: PackPlan[];
      segments: PackSegment[];
      services: PackService[];
    };

const db = () => supabase as unknown as SupabaseClient;
/** A missing function (database change not live yet) reads as "nothing stored", never as an error on screen. */
export async function packRead<R extends { found: boolean }>(
  op: "place" | "group",
  id: string,
): Promise<R> {
  const { data, error } = await db().rpc("temple_kb_pack", { p_op: op, p_args: { id } });
  if (error) {
    if (/does not exist|Could not find the function|PGRST202|not_found/i.test(error.message ?? ""))
      return { found: false } as R;
    throw new Error(error.message || "failed");
  }
  return (data ?? { found: false }) as R;
}

export const STORED_NOTE_TE =
  "📦 దాచిన సమాచారం (SEC-16, 17 డిసెంబర్ 2026). రోడ్డు, వాతావరణం, బుకింగ్ ప్రస్తుత వివరాలకు అధికారిక సైట్, Google Maps చూడండి.";
export const ENGLISH_NOTE_TE = "వివరాలు ప్రస్తుతం ఆంగ్లంలో ఉన్నాయి.";

/** Live route from where the phone is: coordinates when stored, otherwise the place name. */
export const liveRouteUrl = (t: Pick<PackTravel, "lat" | "lon" | "name_en">) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    t.lat !== null && t.lon !== null ? `${t.lat},${t.lon}` : t.name_en,
  )}`;
export const segmentRouteUrl = (s: Pick<PackSegment, "from_point" | "to_point">) =>
  `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(s.from_point)}&destination=${encodeURIComponent(s.to_point)}`;

/** Emergency numbers such as "112, 108" -> ["112", "108"]; only short official numbers become call buttons. */
export const callNumbers = (s: string | null | undefined) =>
  (s ?? "")
    .split(/[,/]/)
    .map((x) => x.trim())
    .filter((x) => /^\d{3,5}$/.test(x));
/** Web links inside a text field (booking portals). */
export const linksIn = (s: string | null | undefined) =>
  Array.from(new Set((s ?? "").match(/https:\/\/[^\s,;)]+/g) ?? []));

/** Phrase columns to show: Telugu and English always, then the temple's local languages. */
export function phraseColumns(localLanguages: string | null | undefined) {
  const cols: { key: keyof PackPhrase; te: string }[] = [
    { key: "telugu", te: "తెలుగు" },
    { key: "english", te: "English" },
  ];
  const l = (localLanguages ?? "").toLowerCase();
  const more: [string, keyof PackPhrase, string][] = [
    ["hindi", "hindi", "हिन्दी"],
    ["garhwali", "garhwali_pahadi", "गढ़वाली"],
    ["gujarati", "gujarati", "ગુજરાતી"],
    ["marathi", "marathi", "मराठी"],
    ["tamil", "tamil", "தமிழ்"],
  ];
  for (const [word, key, te] of more) if (l.includes(word)) cols.push({ key, te });
  if (cols.length === 2) cols.push({ key: "hindi", te: "हिन्दी" });
  return cols;
}
