// Small notebooks kept ONLY on this phone (localStorage), for the role screens: a driver's or worker's own earnings,
// trips finished on this phone, a passenger's saved places, a job seeker's skills, an employer's staff, attendance and
// salary records. Nothing is sent anywhere; every page that uses them says "on this phone" and has a delete button.
// Pure rules here; tests: phone-books.test.ts.

export type Money = { id: string; day: string; amount: number; note: string };
export type Trip = { id: string; at: string; place: string };
export type Staff = { id: string; name: string; work: string; daily: number };
export type Attendance = Record<string, Record<string, "P" | "A" | "H">>; // day → staff id → Present / Absent / Half day
export type Salary = { id: string; staffId: string; day: string; amount: number; note: string };

export const BOOK_KEYS = {
  earnings: (who: "driver" | "seeker") => `rxf-earnings-${who}`,
  trips: "rxf-driver-trips",
  places: "rxf-passenger-places",
  skills: "rxf-seeker-skills",
  staff: "rxf-employer-staff",
  attendance: "rxf-employer-attendance",
  salary: "rxf-employer-salary",
} as const;

export function readBook<T>(key: string, empty: T): T {
  try { const v = localStorage.getItem(key); return v ? (JSON.parse(v) as T) : empty; } catch { return empty; }
}
export function writeBook(key: string, value: unknown): boolean {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}
export function wipeBook(key: string): void { try { localStorage.removeItem(key); } catch { /* private mode */ } }

export const newId = () => Math.random().toString(36).slice(2, 10);

/** India date (YYYY-MM-DD) for a moment. */
export function indiaDay(t = Date.now()): string {
  return new Date(t + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
}

/** "350", "₹ 1,200", "1200.50" → whole rupees; anything else (or ≤0, or over 10 lakh) → null. */
export function rupees(s: string): number | null {
  const t = s.replace(/[₹,\s]/g, "").replace(/rs\.?/i, "");
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(t)) return null;
  const n = Math.round(Number(t));
  return n > 0 && n <= 1_000_000 ? n : null;
}

export function totals(items: { day: string; amount: number }[], today = indiaDay()): { today: number; week: number; month: number } {
  const t = Date.parse(today);
  let d = 0, w = 0, m = 0;
  for (const x of items) {
    const age = (t - Date.parse(x.day)) / 86400000;
    if (age < 0) continue;
    if (age === 0) d += x.amount;
    if (age < 7) w += x.amount;
    if (x.day.slice(0, 7) === today.slice(0, 7)) m += x.amount;
  }
  return { today: d, week: w, month: m };
}

/** Add a finished trip to the front of the log (newest first, max 200). */
export function addTrip(log: Trip[], place: string, at = new Date().toISOString()): Trip[] {
  return [{ id: newId(), at, place: place.trim().slice(0, 60) || "—" }, ...log].slice(0, 200);
}

/** Saved places: trimmed, case-insensitive unique, newest first, max 8. */
export function addPlace(places: string[], p: string): string[] {
  const v = p.replace(/\s+/g, " ").trim().slice(0, 40);
  if (!v) return places;
  return [v, ...places.filter((x) => x.toLowerCase() !== v.toLowerCase())].slice(0, 8);
}

/** Days worked in a month for one staff member (half day counts 0.5) and what that comes to at their daily wage. */
export function monthPay(att: Attendance, staff: Staff, month: string): { days: number; due: number } {
  let days = 0;
  for (const [day, marks] of Object.entries(att)) {
    if (day.slice(0, 7) !== month) continue;
    const m = marks[staff.id];
    if (m === "P") days += 1; else if (m === "H") days += 0.5;
  }
  return { days, due: Math.round(days * staff.daily) };
}

export function paidInMonth(salary: Salary[], staffId: string, month: string): number {
  return salary.filter((s) => s.staffId === staffId && s.day.slice(0, 7) === month).reduce((a, s) => a + s.amount, 0);
}
