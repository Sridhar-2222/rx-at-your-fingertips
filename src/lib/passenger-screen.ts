// Passenger screen (owner job card, 2 Dec 2026). Booking stays in the WhatsApp chat: the page writes the one-line
// request the bot already understands ("auto to <place>", bot v36c oneLinePlace) and opens the chat with it.
import { chatLink } from "./role-shell";

/** Clean place words for the chat: one line, no links or phone numbers, max 40 characters; empty → null. */
export function cleanPlace(s: string): string | null {
  const t = s.normalize("NFC").replace(/https?:\/\/\S+/gi, "").replace(/\d[\d\s-]{7,}\d/g, "").replace(/[\r\n\t]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 40);
  return t.length >= 2 ? t : null;
}
export const bookText = (place: string) => `auto to ${place}`;
export const bookLink = (place: string) => chatLink(bookText(place));

/** Text a passenger sends to family from their own phone: where they are going, where they are now, when. */
export function journeyText(place: string | null, map: string | null, at = new Date()): string {
  const time = at.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
  return [
    `ఆటోలో బయలుదేరాను · I am leaving by auto (${time})`,
    place ? `వెళ్తున్నది · Going to: ${place}` : null,
    map ? `నేను ఇప్పుడు ఇక్కడ · I am here now: ${map}` : null,
    `చేరగానే చెప్తాను · I will tell you when I reach`,
  ].filter(Boolean).join("\n");
}
