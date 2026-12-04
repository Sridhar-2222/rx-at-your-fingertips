// Family Safety (contract #507): consented trusted family, journey start/stop, location freshness, check-in, SOS handoff.
// Everything stays on this phone. No background or covert tracking: a location is shared only when the person taps.
export type Trusted = { name: string; phone: string };
export const FIND_LINKS = { android: "https://www.google.com/android/find", apple: "https://www.icloud.com/find" } as const;
export const SOS_NUMBERS = ["112", "108"] as const;

/** Indian mobile number, digits only, with country code 91; null when it is not 10 digits (or 91 + 10). */
export function cleanPhone(raw: string): string | null {
  const d = raw.replace(/\D/g, "");
  if (d.length === 10) return "91" + d;
  if (d.length === 12 && d.startsWith("91")) return d;
  return null;
}
export function mapsLink(lat: number, lng: number): string | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return `https://maps.google.com/?q=${lat.toFixed(5)},${lng.toFixed(5)}`;
}
/** How old a shared location is, in plain Telugu/English, so family never trusts a stale pin. */
export function freshness(at: number, now: number, lang: "te" | "en"): string {
  const m = Math.max(0, Math.floor((now - at) / 60000));
  if (m < 1) return lang === "te" ? "ఇప్పుడే" : "just now";
  if (m < 60) return lang === "te" ? `${m} నిమిషాల క్రితం` : `${m} min ago`;
  const h = Math.floor(m / 60);
  return lang === "te" ? `${h} గంటల క్రితం` : `${h} h ago`;
}
export type Kind = "start" | "arrived" | "checkin" | "sos";
export function familyMessage(kind: Kind, o: { name?: string; place?: string; map?: string | null; at: number; now: number }): string {
  const who = o.name?.trim() || "నేను";
  const head = { start: `${who} ప్రయాణం మొదలుపెట్టాను`, arrived: `${who} క్షేమంగా చేరుకున్నాను`, checkin: `${who} క్షేమంగా ఉన్నాను`, sos: `అత్యవసరం: ${who}కు సహాయం కావాలి` }[kind];
  const lines = [head];
  if (o.place?.trim()) lines.push(`గమ్యం: ${o.place.trim().slice(0, 60)}`);
  if (o.map) lines.push(`స్థానం (${freshness(o.at, o.now, "te")}): ${o.map}`);
  else if (kind === "sos") lines.push("స్థానం పంపలేకపోయాను. వెంటనే కాల్ చేయండి.");
  return lines.join("\n");
}
export function waLink(phone: string, text: string): string | null {
  const p = cleanPhone(phone);
  return p ? `https://wa.me/${p}?text=${encodeURIComponent(text)}` : null;
}
