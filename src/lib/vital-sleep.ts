import type { Lang } from './content';

export const SLEEP_MAX_AGE = 2 * 86_400_000;
export function sleepMinutes(bed: Date, wake: Date, now = new Date()): number {
  const start = bed.getTime(), end = wake.getTime(), current = now.getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end) || !Number.isFinite(current) || end <= start) throw Error('wake_before_bed');
  if (end > current + 60_000) throw Error('wake_in_future');
  if (end < current - SLEEP_MAX_AGE) throw Error('too_old');
  const minutes = (end - start) / 60_000;
  if (minutes < 30) throw Error('too_short');
  if (minutes > 1080) throw Error('too_long');
  return Math.round(minutes);
}
export function formatSleep(minutes: number, lang: Lang): string {
  const hours = Math.floor(minutes / 60), rest = minutes % 60;
  return lang === 'te' ? `${hours} గం ${rest} నిమి` : `${hours} h ${rest} min`;
}
export const sleepStartKey = (userId: string) => `rxf-vital-sleep-start:${encodeURIComponent(userId)}`;
export function pendingSleepStart(value: string | null, now = new Date()): string | null {
  if (!value) return null;
  const time = Date.parse(value);
  return Number.isFinite(time) && time <= now.getTime() && time >= now.getTime() - SLEEP_MAX_AGE ? new Date(time).toISOString() : null;
}