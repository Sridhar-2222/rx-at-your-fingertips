// Sanatani AI · pilgrimage plan on the phone (SX batch 2, 7 Dec 2026; issue #560 "multi-stop itinerary, share via WhatsApp").
// Pure logic, no network and no database: the plan is kept only in this phone's localStorage (YATRA_KEY) and shared
// from the person's own WhatsApp or Maps. Distances are straight-line (as the crow flies), never road distance.
export type Stop = { name: string; lat?: number | null; lng?: number | null };
export type Place = {
  id: string;
  name: string;
  town?: string | null;
  lat: number | null;
  lng: number | null;
};

export const YATRA_KEY = "rxf-yatra";
export const MAX_STOPS = 10;
export const NAME_MAX = 60;
export const NEARBY_KM = 100;

const hasPos = (s: {
  lat?: number | null;
  lng?: number | null;
}): s is { lat: number; lng: number } =>
  typeof s.lat === "number" &&
  typeof s.lng === "number" &&
  Number.isFinite(s.lat) &&
  Number.isFinite(s.lng);

/** Adds a stop at the end. Refuses an empty name, the 11th stop, or the same place twice in a row. */
export function addStop(stops: Stop[], s: Stop): Stop[] {
  const name = s.name.replace(/\s+/g, " ").trim().slice(0, NAME_MAX);
  if (!name || stops.length >= MAX_STOPS) return stops;
  const last = stops[stops.length - 1];
  if (last && last.name.toLocaleLowerCase() === name.toLocaleLowerCase()) return stops;
  return [...stops, hasPos(s) ? { name, lat: s.lat, lng: s.lng } : { name }];
}

export function removeStop(stops: Stop[], i: number): Stop[] {
  return stops.filter((_, j) => j !== i);
}

/** Moves stop i one place up (-1) or down (+1). Out of range = unchanged. */
export function moveStop(stops: Stop[], i: number, by: -1 | 1): Stop[] {
  const j = i + by;
  if (i < 0 || i >= stops.length || j < 0 || j >= stops.length) return stops;
  const out = [...stops];
  [out[i], out[j]] = [out[j] as Stop, out[i] as Stop];
  return out;
}

/** Text for WhatsApp / Copy: a numbered list of the stops, nothing personal. */
export function yatraText(stops: Stop[], title = "నా యాత్ర"): string {
  return [
    `🚩 ${title}`,
    ...stops.map((s, i) => `${i + 1}. ${s.name}`),
    "",
    "Temple Circles · rx-fingertip.lovable.app/temple/space",
  ].join("\n");
}

const at = (s: Stop) => (hasPos(s) ? `${s.lat},${s.lng}` : s.name);

/** Google Maps directions through every stop in order (from the phone's own location). Null for no stops. */
export function mapsRoute(stops: Stop[]): string | null {
  if (!stops.length) return null;
  const u = new URL("https://www.google.com/maps/dir/");
  u.searchParams.set("api", "1");
  u.searchParams.set("destination", at(stops[stops.length - 1] as Stop));
  const mid = stops.slice(0, -1).map(at);
  if (mid.length) u.searchParams.set("waypoints", mid.join("|"));
  return u.toString();
}

/** Straight-line distance in km (haversine). */
export function kmBetween(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const r = (d: number) => (d * Math.PI) / 180;
  const h =
    Math.sin(r(b.lat - a.lat) / 2) ** 2 +
    Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Temples with a location within `maxKm` of `from`, nearest first, without `skip` (the temple being viewed). */
export function nearby<T extends Place>(
  places: T[],
  from: { lat: number; lng: number },
  opts: { skip?: string | null | undefined; limit?: number; maxKm?: number } = {},
): Array<T & { km: number }> {
  const max = opts.maxKm ?? NEARBY_KM;
  return places
    .filter((p) => p.id !== opts.skip && hasPos(p))
    .map((p) => ({ ...p, km: kmBetween(from, { lat: p.lat as number, lng: p.lng as number }) }))
    .filter((p) => p.km <= max)
    .sort((a, b) => a.km - b.km)
    .slice(0, opts.limit ?? 5);
}

export const kmText = (km: number) => (km < 1 ? "1 కి.మీ లోపు" : `${Math.round(km)} కి.మీ`);

/** Reads a saved plan; anything malformed becomes an empty plan. */
export function readPlan(raw: string | null): Stop[] {
  try {
    const v = JSON.parse(raw ?? "[]") as unknown;
    if (!Array.isArray(v)) return [];
    return v.reduce<Stop[]>(
      (acc, x) =>
        x && typeof x === "object" && typeof (x as Stop).name === "string"
          ? addStop(acc, x as Stop)
          : acc,
      [],
    );
  } catch {
    return [];
  }
}

export const YATRA_EVENT = "rxf-yatra-changed";
export type AddResult = "added" | "duplicate" | "full" | "saved-not";
/** Adds one stop to the plan saved on this phone (same key as the plan screen). Name only; nothing is sent anywhere. */
export function addToSavedPlan(
  storage: { getItem(k: string): string | null; setItem(k: string, v: string): void } | undefined,
  s: Stop,
): AddResult {
  if (!storage) return "saved-not";
  try {
    const now = readPlan(storage.getItem(YATRA_KEY));
    if (now.length >= MAX_STOPS) return "full";
    const next = addStop(now, s);
    if (next.length === now.length) return "duplicate";
    storage.setItem(YATRA_KEY, JSON.stringify(next));
    return "added";
  } catch {
    return "saved-not";
  }
}
