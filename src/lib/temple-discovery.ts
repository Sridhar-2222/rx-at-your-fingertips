// Temple discovery, slice 1: pure rules for the pilgrimage list (Jyotirlingas, Pancharamas). No network, no database.
// Data is STAGED and unverified (temple-discovery-data.ts); nothing here asserts coordinates, licensed photos or routes.
import { DISCOVERY_GROUPS, DISCOVERY_TEMPLES, type DiscoveryGroup, type DiscoveryTemple } from "./temple-discovery-data";

export const DISCOVERY_NAME = "తీర్థయాత్రల జాబితా";
/** The devotee-facing section name given by the owner (12 Dec 2026), kept exact. */
export const MA_GUDI_NAME = "మా గుడి – మా దైవం – మా అనుభవాలు";

const norm = (s: string) => s.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
const byId = new Map(DISCOVERY_TEMPLES.map((t) => [t.id, t]));
export const templeById = (id: string): DiscoveryTemple | undefined => byId.get(id);
export const groupById = (id: string): DiscoveryGroup | undefined => DISCOVERY_GROUPS.find((g) => g.id === id);

/** Traditional lists first, then regional, then curated: the order the screen shows them. */
const KIND_ORDER = { traditional: 0, regional: 1, curated: 2 } as const;
export const groupsInOrder = (): DiscoveryGroup[] =>
  [...DISCOVERY_GROUPS].sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || a.id.localeCompare(b.id));

export const membersOf = (g: DiscoveryGroup): DiscoveryTemple[] =>
  g.members.map((id) => byId.get(id)).filter((t): t is DiscoveryTemple => !!t);

export const groupsOfTemple = (id: string): DiscoveryGroup[] => groupsInOrder().filter((g) => g.members.includes(id));

/** The exact canonical ids staged in PR #748 docs/sanatana/staged/records.json for these three lists (fixture, not a prefix). */
export const CANONICAL_748 = new Set([
  ...["somnath", "mallikarjuna", "mahakaleshwar", "omkareshwar", "vaidyanath", "bhimashankar", "rameshwaram", "nageshwar", "kashi", "trimbakeshwar", "kedarnath", "grishneshwar"].map((x) => `jl-${x}`),
  ...[1, 2, 3, 4, 5].map((n) => `pancharama-${n}`),
  ...Array.from({ length: 18 }, (_, i) => `shakti18-${i + 1}`),
]);

/** Every group member must exist, no id may repeat in a group, and every temple needs a canonical id from the #748 list. */
export function validateDiscovery(): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const t of DISCOVERY_TEMPLES) {
    if (seen.has(t.id)) errors.push(`duplicate temple ${t.id}`);
    seen.add(t.id);
    if (!/^(jl|pancharama|shakti18)-/.test(t.canonical)) errors.push(`${t.id}: no canonical id`);
    if (!t.state) errors.push(`${t.id}: state missing`);
    // A district may be left empty only when the record says the place depends on the list used.
    if (!t.district && t.review !== "pending_list_variant") errors.push(`${t.id}: district missing`);
    if (t.samePlace && !byId.has(t.samePlace)) errors.push(`${t.id}: unknown samePlace ${t.samePlace}`);
  }
  const gids = DISCOVERY_GROUPS.map((g) => g.id);
  if (new Set(gids).size !== gids.length) errors.push("two groups share an id");
  for (const t of DISCOVERY_TEMPLES) if (!CANONICAL_748.has(t.canonical)) errors.push(`${t.id}: ${t.canonical} is not in #748`);
  const canon = DISCOVERY_TEMPLES.map((t) => t.canonical);
  if (new Set(canon).size !== canon.length) errors.push("two temples share a canonical id");
  for (const g of DISCOVERY_GROUPS) {
    if (new Set(g.members).size !== g.members.length) errors.push(`${g.id}: repeated member`);
    for (const m of g.members) if (!byId.has(m)) errors.push(`${g.id}: unknown member ${m}`);
    if (g.members.length < 2) errors.push(`${g.id}: a group needs at least two members`);
  }
  return errors;
}

/** Counts shown on the screen and in reports. Everything is staged: verified is 0 until a person reviews a record. */
export const discoveryCounts = () => ({
  temples: DISCOVERY_TEMPLES.length,
  groups: DISCOVERY_GROUPS.length,
  verified: DISCOVERY_TEMPLES.filter((t) => t.review === "verified").length,
  staged: DISCOVERY_TEMPLES.filter((t) => t.review !== "verified").length,
  // Records at the same physical place (samePlace pairs) count once: 35 records, 31 destinations.
  destinations: DISCOVERY_TEMPLES.filter((t) => !t.samePlace).length,
});

// Search words: English and common Telugu spellings people type for the two lists.
const LIST_WORDS: Record<string, string[]> = {
  "jyotirlinga-12": ["jyotirlinga", "jyotirlingas", "jyotirling", "jyothirlinga", "జ్యోతిర్లింగాలు", "జ్యోతిర్లింగం", "జ్యోతిర్లింగ"],
  "pancharama-5": ["pancharama", "pancharamas", "pancharamalu", "పంచారామాలు", "పంచారామం"],
  shakti18: ["shakti", "sakthi", "shakthi", "peetha", "peeth", "peetham", "peethas", "ashtadasa", "ammavaru", "devi", "శక్తి", "పీఠం", "పీఠాలు", "అష్టాదశ", "అమ్మవారు"],
};

/** Telugu spellings people type for the states in the staged lists (English names are in the data itself). */
export const STATE_TE: Record<string, string> = {
  Gujarat: "గుజరాత్", "Andhra Pradesh": "ఆంధ్రప్రదేశ్ ఆంధ్ర", "Madhya Pradesh": "మధ్యప్రదేశ్ మధ్య ప్రదేశ్", Jharkhand: "ఝార్ఖండ్ జార్ఖండ్",
  Maharashtra: "మహారాష్ట్ర", "Tamil Nadu": "తమిళనాడు", "Uttar Pradesh": "ఉత్తరప్రదేశ్ ఉత్తర ప్రదేశ్", Uttarakhand: "ఉత్తరాఖండ్",
  "Sri Lanka": "శ్రీలంక", "West Bengal": "పశ్చిమ బెంగాల్ బెంగాల్", Karnataka: "కర్ణాటక", Telangana: "తెలంగాణ", Odisha: "ఒడిశా ఒరిస్సా",
  Assam: "అస్సాం", "Himachal Pradesh": "హిమాచల్ ప్రదేశ్", Bihar: "బిహార్ బీహార్", "Jammu and Kashmir": "జమ్మూ కశ్మీర్ కాశ్మీర్",
};

let HAY: Map<string, string> | null = null;
const haystack = (t: DiscoveryTemple): string => {
  if (!HAY) HAY = new Map(DISCOVERY_TEMPLES.map((x) => {
    const lists = groupsOfTemple(x.id).filter((g) => g.kind === "traditional").flatMap((g) => [g.te, g.en, ...(LIST_WORDS[g.id] ?? [])]);
    return [x.id, norm([x.te, x.en, x.deity, x.state, STATE_TE[x.state] ?? "", x.district, x.locality, x.id, ...lists].join(" "))];
  }));
  return HAY.get(t.id) ?? "";
};

/** Instant, indexed-style search: every word must match the temple's names, place, deity or one of the two traditional lists
 *  (regional and curated group names are left out: "Gujarat and Maharashtra Jyotirlingas" would make a Maharashtra temple match "gujarat"). */
export function searchTemples(query: string, groupId?: string | null): DiscoveryTemple[] {
  const pool = groupId ? membersOf(groupById(groupId) ?? { members: [] } as unknown as DiscoveryGroup) : DISCOVERY_TEMPLES;
  const q = norm(query);
  if (!q) return pool;
  const words = q.split(" ");
  return pool.filter((t) => { const hay = haystack(t); return words.every((w) => hay.includes(w)); });
}

const enc = encodeURIComponent;
const place = (t: DiscoveryTemple) => [t.en, t.locality, t.district, t.state, t.state === "Sri Lanka" ? "" : "India"].filter(Boolean).join(", ");
/** The record itself says its place depends on which list is used: the screen must say so, never present it as settled. */
export const isListVariant = (t: DiscoveryTemple) => t.review === "pending_list_variant";
/** Map and directions only after record-level verification (supervisor 7641905772): none are verified yet, so none show. */
export const hasDirections = (t: DiscoveryTemple) => t.review === "verified";
/** Another staged record at the same place (Srisailam: Mallikarjuna and Bhramaramba) — one place, many views. */
export const samePlaceAs = (t: DiscoveryTemple) =>
  DISCOVERY_TEMPLES.filter((o) => o.id !== t.id && (o.id === t.samePlace || o.samePlace === t.id));
/** Map and directions open Google Maps by NAME. No coordinate or distance is claimed. */
export const mapUrl = (t: DiscoveryTemple) => `https://www.google.com/maps/search/?api=1&query=${enc(place(t))}`;
export const routeUrl = (t: DiscoveryTemple) => `https://www.google.com/maps/dir/?api=1&destination=${enc(place(t))}`;
/** A licensed photo is shown only when the record carries one with its licence; none do yet, so this opens a Commons search. */
export const photoSearchUrl = (t: DiscoveryTemple) => `https://commons.wikimedia.org/w/index.php?search=${enc(t.photoQuery)}&ns6=1`;
export const hasLicensedPhoto = (_t: DiscoveryTemple) => false;

/** Share only actual temple-complex services, not merely services of another temple in the same city. */
export function visitFor(t: DiscoveryTemple) {
  const v=t.visit;
  if(!v?.sharedVisit)return v;
  return byId.get(v.sharedVisit)?.visit;
}
