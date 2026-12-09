// Nitya Bhakti (daily devotion) helpers. Everything here is pure and device-local: no server, no account, no cost.
// Personal photos and audio stay in this phone's browser storage (IndexedDB); only settings use localStorage.

export type Pref = { deity: string; time: string; youtube: string; notes: string };
export const DEFAULT_PREF: Pref = { deity: "శ్రీ వేంకటేశ్వర స్వామి", time: "05:00", youtube: "", notes: "" };
export const MAX_PHOTOS = 7;
export const MAX_FILE_BYTES = 30 * 1024 * 1024;

/** Only https YouTube video links become a button; anything else is refused. */
export function youtubeLink(raw: string): string | null {
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== "https:") return null;
    const id =
      u.hostname === "youtu.be"
        ? u.pathname.slice(1)
        : ["youtube.com", "www.youtube.com", "m.youtube.com"].includes(u.hostname)
          ? (u.searchParams.get("v") ?? u.pathname.match(/^\/(?:live|shorts)\/([\w-]+)$/)?.[1])
          : null;
    return id && /^[\w-]{11}$/.test(id) ? `https://www.youtube.com/watch?v=${id}` : null;
  } catch {
    return null;
  }
}

/** Whole days since 1970 for the phone's own calendar date (so the photo changes at local midnight). */
export function localDayNumber(d: Date): number {
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
}
/** Which of n saved photos shows today (0 when there are none). */
export function photoIndexFor(d: Date, n: number): number {
  return n > 0 ? ((localDayNumber(d) % n) + n) % n : 0;
}

/** Traditional deity of the weekday (0 = Sunday), Telugu and English. */
export const WEEKDAY_DEITY: [string, string][] = [
  ["సూర్య భగవానుడు", "Surya"], ["శివుడు", "Shiva"], ["ఆంజనేయుడు", "Hanuman"], ["విష్ణువు / గణపతి", "Vishnu / Ganesha"],
  ["గురు / సాయి", "Guru / Sai"], ["లక్ష్మీదేవి / దుర్గ", "Lakshmi / Durga"], ["వేంకటేశ్వరుడు", "Venkateswara"],
];
export const weekdayDeity = (d: Date) => WEEKDAY_DEITY[d.getDay()]!;

/** "HH:MM" (24 h) → [hour, minute], or null. */
export function parseTime(t: string): [number, number] | null {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(t);
  return m ? [Number(m[1]), Number(m[2])] : null;
}

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/[;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, "\\n");
/**
 * A daily-repeating calendar event with an alarm at the chosen time (.ics). A web page cannot ring a phone alarm by
 * itself; opening this file adds the event to the phone's own calendar, which then alerts every day. Free, offline.
 */
export function dailyAlarmIcs(time: string, deity: string, now: Date = new Date()): string | null {
  const hm = parseTime(time);
  if (!hm) return null;
  const p = (n: number) => String(n).padStart(2, "0");
  const day = `${now.getFullYear()}${p(now.getMonth() + 1)}${p(now.getDate())}`;
  const start = `${day}T${p(hm[0])}${p(hm[1])}00`;
  const stamp = `${now.getUTCFullYear()}${p(now.getUTCMonth() + 1)}${p(now.getUTCDate())}T${p(now.getUTCHours())}${p(now.getUTCMinutes())}${p(now.getUTCSeconds())}Z`;
  const title = esc(`నిత్య భక్తి · ${deity.slice(0, 80)}`);
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Bharose AI//Nitya Bhakti//TE", "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT", `UID:nitya-bhakti-${start}@bharose-ai`, `DTSTAMP:${stamp}`, `DTSTART:${start}`, "DURATION:PT15M",
    "RRULE:FREQ=DAILY", `SUMMARY:${title}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${title}`, "TRIGGER:PT0S", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR", "",
  ].join("\r\n");
}

/** Reads saved settings defensively (a broken or foreign value falls back to defaults). */
export function readPref(raw: string | null): Pref {
  if (!raw) return { ...DEFAULT_PREF };
  try {
    const j = JSON.parse(raw) as Partial<Pref>;
    const s = (v: unknown, max: number, d: string) => (typeof v === "string" ? v.slice(0, max) : d);
    return {
      deity: s(j.deity, 80, DEFAULT_PREF.deity),
      time: typeof j.time === "string" && parseTime(j.time) ? j.time : DEFAULT_PREF.time,
      youtube: s(j.youtube, 200, ""),
      notes: s(j.notes, 5000, ""),
    };
  } catch {
    return { ...DEFAULT_PREF };
  }
}
