// Jobs screen (contract #507): public list of open jobs (no employer number), actions hand over to the WhatsApp chat.
import { WHATSAPP_BOT_NUMBER } from "./launch-flags";
export type OpenJob = { code: string; title: string; place: string; pay: string; note: string | null };
export const waBot = (text: string) => `https://wa.me/${WHATSAPP_BOT_NUMBER}?text=${encodeURIComponent(text)}`;
export const applyLink = (code: string) => (/^JB-\d{1,6}$/.test(code) ? waBot(`APPLY ${code}`) : null);
export const RESUME_LINK = waBot("HEALTH JOBS");
export const POST_LINK = waBot("POST JOB");
/** Keep only well-formed rows, trimmed; a job with a phone-like number in any field is dropped (the bot refuses them too). */
export function cleanJobs(rows: unknown): OpenJob[] {
  if (!Array.isArray(rows)) return [];
  const out: OpenJob[] = [];
  for (const r of rows as Record<string, unknown>[]) {
    const s = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
    const j = { code: s(r["code"], 12), title: s(r["title"], 60), place: s(r["place"], 40), pay: s(r["pay"], 30), note: s(r["note"], 300) || null };
    if (!applyLink(j.code) || !j.title) continue;
    if (/\d[\d\s-]{8,}\d/.test(`${j.title} ${j.place} ${j.pay} ${j.note ?? ""}`)) continue;
    out.push(j);
  }
  return out;
}

/** A job matches when any of the words appears in its title, place or note (no words: every job). */
export function jobMatches(j: OpenJob, words: string[]): boolean {
  if (!words.length) return true;
  const hay = `${j.title} ${j.place} ${j.note ?? ""}`.toLowerCase();
  return words.some((w) => hay.includes(w.toLowerCase()));
}
