// Transport trips (owner, 21 Nov 2026): passenger says the village, shares location; drivers see who is waiting.
export type Trip = {
  id: string;
  user_id: string;
  to_place: string;
  lat: number;
  lng: number;
  phone: string | null;
  status: string;
  created_at: string;
  expires_at: string;
};

/** Spoken/typed village name: letters (any script), digits, spaces, dot, hyphen; 2–60 chars; null if unusable. */
export function cleanPlace(s: string): string | null {
  const v = s
    .normalize("NFC")
    .replace(/[^\p{L}\p{M}\p{N} .\-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
  return v.length >= 2 ? v : null;
}
/** About 10 m: enough for a driver to find the person. */
export const roundCoord = (n: number) => Math.round(n * 10_000) / 10_000;
export const inIndia = (lat: number, lng: number) =>
  lat >= 6 && lat <= 38 && lng >= 68 && lng <= 98;
export function cleanPhone(s: string): string | null {
  const v = s.replace(/[^\d+ -]/g, "").trim();
  return /^\+?[0-9 -]{6,20}$/.test(v) ? v : null;
}
/** Straight-line distance in km. */
export function distanceKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const r = (d: number) => (d * Math.PI) / 180,
    R = 6371;
  const x =
    Math.sin(r(b.lat - a.lat) / 2) ** 2 +
    Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
export function distanceText(km: number, te: boolean): string {
  if (km < 1) return te ? `${Math.round(km * 1000)} మీ.` : `${Math.round(km * 1000)} m`;
  return te ? `${km.toFixed(1)} కి.మీ.` : `${km.toFixed(1)} km`;
}
export function minutesAgo(iso: string, now = Date.now(), te = false): string {
  const m = Math.max(0, Math.round((now - Date.parse(iso)) / 60_000));
  return te ? (m < 1 ? "ఇప్పుడే" : `${m} ని. క్రితం`) : m < 1 ? "just now" : `${m} min ago`;
}
/** Open, unexpired, nearest first when the driver's place is known, else newest first. */
export function waiting(
  trips: readonly Trip[],
  here: { lat: number; lng: number } | null,
  now = Date.now(),
): Trip[] {
  const open = trips.filter((t) => t.status === "open" && Date.parse(t.expires_at) > now);
  return here
    ? [...open].sort((a, b) => distanceKm(here, a) - distanceKm(here, b))
    : [...open].sort((a, b) => b.created_at.localeCompare(a.created_at));
}
export const mapUrl = (t: { lat: number; lng: number }) =>
  `https://www.google.com/maps/search/?api=1&query=${t.lat},${t.lng}`;
