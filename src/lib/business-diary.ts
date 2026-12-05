// Private business development diary (Chemist AI master structure, 5 Dec 2026). Each chosen solution becomes an entry:
// the problem, the chosen way out, the starting number (optional), the review date and, later, the result. Kept ONLY on
// this phone, per account and shop (localStorage), so nothing about the shop's problems leaves the phone; the person can
// delete any entry. Pure helpers here; the screens are /rx-desk/consult and /rx-desk/diary.

export type DiaryEntry = {
  id: string;
  problemId: string;
  solution: string; // the chosen solution's English title (stable)
  startedOn: string; // YYYY-MM-DD
  reviewOn: string; // YYYY-MM-DD
  baseline: number | null; // the chemist's own starting number for the problem's measure (optional)
  result: number | null;
  lowerIsBetter: boolean;
  note: string;
  status: "active" | "done" | "dropped";
};

export const diaryKey = (user: string, shop: string) => `rxd-diary:${user}:${shop}`;
const DAY = 86_400_000;
export const isoDay = (d: Date) => new Date(d.getTime() + 5.5 * 3_600_000).toISOString().slice(0, 10); // India date
export const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);

/** A number the chemist typed or said: "40", "₹12,500", "12.5" → number; anything else → null (never a guess). */
export function numberIn(raw: string): number | null {
  const t = raw.replace(/[₹,\s]|rs\.?/gi, "");
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : null;
}

export function newEntry(a: { problemId: string; solution: string; lowerIsBetter?: boolean; baseline?: number | null; days?: number; note?: string }, now = new Date(), id: string = crypto.randomUUID()): DiaryEntry {
  const startedOn = isoDay(now);
  return { id, problemId: a.problemId, solution: a.solution, startedOn, reviewOn: addDays(startedOn, a.days ?? 14), baseline: a.baseline ?? null, result: null, lowerIsBetter: !!a.lowerIsBetter, note: (a.note ?? "").slice(0, 300), status: "active" };
}

/** Measured improvement: only when both numbers were given. Positive = better (direction-aware). */
export function improvement(e: Pick<DiaryEntry, "baseline" | "result" | "lowerIsBetter">): { diff: number; pct: number | null; better: boolean } | null {
  if (e.baseline === null || e.result === null) return null;
  const raw = e.result - e.baseline;
  const diff = e.lowerIsBetter ? -raw : raw;
  return { diff, pct: e.baseline === 0 ? null : (diff / Math.abs(e.baseline)) * 100, better: diff > 0 };
}

export const dueForReview = (e: DiaryEntry, today: string) => e.status === "active" && e.reviewOn <= today;

export function readDiary(raw: string | null): DiaryEntry[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x) => x && typeof x.id === "string" && typeof x.problemId === "string").slice(0, 200) : [];
  } catch { return []; }
}
export const upsert = (list: DiaryEntry[], e: DiaryEntry) => [e, ...list.filter((x) => x.id !== e.id)].slice(0, 200);
