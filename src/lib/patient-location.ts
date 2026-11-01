import type { Lang } from "./content";

export type LocationPin = { latitude: number; longitude: number; accuracy: number; capturedAt: number };
export const GPS_OPTIONS = { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 } as const;
export const POOR_ACCURACY_METRES = 100;

export function isLocationCommand(text: string): boolean {
  const s = text.toLowerCase().replace(/[.,!?]/g, " ").replace(/\s+/g, " ").trim();
  return /^(?:please )?(?:send|share) my (?:current )?location(?: please)?$/.test(s)
    || /^(?:నా|నా ప్రస్తుత) (?:లొకేషన్|లొకేషను|లోకేషన్|స్థానం|ప్రదేశం|చిరునామా) (?:పంపు|పంపండి|పంచుకో|షేర్ చేయి|షేర్ చేయండి)$/.test(s);
}

export function capturePin(position: Pick<GeolocationPosition, "coords" | "timestamp">): LocationPin | null {
  const { latitude, longitude, accuracy } = position.coords;
  if (![latitude, longitude, accuracy, position.timestamp].every(Number.isFinite)
    || Math.abs(latitude) > 90 || Math.abs(longitude) > 180 || accuracy < 0
    || position.timestamp <= 0 || !Number.isFinite(new Date(position.timestamp).getTime())) return null;
  return { latitude, longitude, accuracy, capturedAt: position.timestamp };
}

export function mapsLink(pin: LocationPin): string {
  return `https://www.google.com/maps/search/?api=1&query=${pin.latitude},${pin.longitude}`;
}

export function locationTime(pin: LocationPin, lang: Lang): string {
  return new Date(pin.capturedAt).toLocaleString(lang === "te" ? "te-IN" : "en-IN", { timeZone: "Asia/Kolkata" }) + " IST";
}

export function deliveryMessage(shop: string, address: string, pin: LocationPin | null, lang: Lang): string {
  const parts = [shop ? (lang === "te" ? `${shop} కోసం నా డెలివరీ స్థానం.` : `My delivery location for ${shop}.`) : (lang === "te" ? "నా మెడికల్ షాప్ కోసం నా డెలివరీ స్థానం." : "My delivery location for my chemist.")];
  if (address.trim()) parts.push((lang === "te" ? "ఇల్లు / గుర్తు: " : "House / landmark: ") + address.trim().slice(0, 300));
  if (pin) parts.push(
    mapsLink(pin),
    (lang === "te" ? "సుమారు ఖచ్చితత్వం: " : "Approximate accuracy: ") + `${Math.ceil(pin.accuracy)} m`,
    (lang === "te" ? "సేకరించిన సమయం: " : "Captured: ") + locationTime(pin, lang),
    lang === "te" ? "ఇది సేకరించినప్పటి స్థానం మాత్రమే; నిరంతర ట్రాకింగ్ కాదు." : "Location at capture only; not continuous tracking.",
  );
  return parts.join("\n");
}

/** In-memory generation only: late GPS/speech/share callbacks cannot cross a reset or unmount. */
export function createLocationRun() {
  let generation = 0;
  return { begin: () => ++generation, invalidate: () => { generation++; }, accepts: (run: number) => generation === run };
}

export function canConfirmShare(confirmed: boolean, recipientChoiceAvailable: boolean, pin: LocationPin | null, address: string): boolean {
  return confirmed && recipientChoiceAvailable && (pin !== null || address.trim().length > 0);
}

export function gpsError(code: number): "denied" | "unavailable" | "timeout" {
  return code === 1 ? "denied" : code === 3 ? "timeout" : "unavailable";
}
export function shareError(error: unknown): "cancelled" | "shareFailed" {
  return error instanceof Error && error.name === "AbortError" ? "cancelled" : "shareFailed";
}