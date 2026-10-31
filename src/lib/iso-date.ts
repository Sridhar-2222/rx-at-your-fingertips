// Calendar-date helpers shared by the date-range report and the explanation API. India time (IST, UTC+05:30, no DST).
const IST_MS = 5.5 * 3_600_000;

/** True only for a real calendar day written YYYY-MM-DD (2026-02-30 is rejected: it must round-trip unchanged). */
export function isIsoDate(v: unknown): v is string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const t = Date.parse(`${v}T00:00:00Z`);
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === v;
}
export const MAX_RANGE_DAYS = 366;
/** From on or before To, both real days, at most MAX_RANGE_DAYS apart. */
export function validRange(from: unknown, to: unknown): boolean {
  if (!isIsoDate(from) || !isIsoDate(to) || from > to) return false;
  return (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000 <= MAX_RANGE_DAYS;
}
/** The India calendar day of a timestamp, or null if it is not a valid time. */
export function istDay(ts: string | null | undefined): string | null {
  if (!ts) return null;
  const t = Date.parse(ts);
  return Number.isFinite(t) ? new Date(t + IST_MS).toISOString().slice(0, 10) : null;
}
export const todayIst = (now = Date.now()) => new Date(now + IST_MS).toISOString().slice(0, 10);
export function nextDay(day: string): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
}
/** Inclusive India-time day range as timestamp bounds: >= from 00:00 IST and < (to + 1 day) 00:00 IST. */
export function istBounds(from: string, to: string): { gte: string; lt: string } {
  return { gte: `${from}T00:00:00+05:30`, lt: `${nextDay(to)}T00:00:00+05:30` };
}
