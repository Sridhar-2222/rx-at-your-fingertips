// ఆధ్యాత్మిక సాధన — japa counter, silence (మౌనం) and meditation (ధ్యానం) timers for the Sanatana way-of-life screen.
// Everything stays in this phone's browser only (localStorage), like నిత్య చింతన; nothing is sent anywhere.
// No mantra or sloka text lives here: the person types the name they chant. Sacred text comes only from the reviewed library.
export const SADHANA_KEY = "rxf-sadhana";
export const MALAS = [108, 54, 27] as const;
export type Mala = (typeof MALAS)[number];
export type Kind = "mauna" | "dhyana";
export const MINUTES: Record<Kind, number[]> = { mauna: [5, 15, 30, 60], dhyana: [5, 10, 20] };
export const KIND_TE: Record<Kind, string> = { mauna: "మౌనం", dhyana: "ధ్యానం" };

export type Session = { day: number; kind: Kind | "japa"; n: number }; // n = minutes, or malas for japa
export type State = {
  nama: string;
  mala: Mala;
  count: number;
  malas: number;
  day: number;
  log: Session[];
};

const DAY = 86_400_000;
/** Day number in India time, so "today" changes at midnight IST on every phone. */
export const istDay = (ms: number = Date.now()) => Math.floor((ms + 5.5 * 3_600_000) / DAY);
export const fresh = (now: number = Date.now()): State => ({
  nama: "",
  mala: 108,
  count: 0,
  malas: 0,
  day: istDay(now),
  log: [],
});

const int = (v: unknown, lo: number, hi: number) =>
  Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi ? (v as number) : null;

/** Reads saved state defensively; anything odd falls back to a fresh start. Keeps the last 60 days of sessions. */
export function readState(raw: string | null, now: number = Date.now()): State {
  try {
    const p = JSON.parse(raw ?? "null") as Partial<State> | null;
    if (!p || typeof p !== "object") return fresh(now);
    const today = istDay(now);
    const mala = (MALAS as readonly number[]).includes(p.mala as number) ? (p.mala as Mala) : 108;
    const log = (Array.isArray(p.log) ? p.log : [])
      .filter(
        (s): s is Session =>
          !!s &&
          int(s.day, today - 60, today) !== null &&
          int(s.n, 1, 1000) !== null &&
          ["mauna", "dhyana", "japa"].includes(s.kind),
      )
      .slice(-400);
    const same = int(p.day, 0, today) === today;
    return {
      nama: typeof p.nama === "string" ? p.nama.slice(0, 60) : "",
      mala,
      count: same ? (int(p.count, 0, mala - 1) ?? 0) : 0,
      malas: same ? (int(p.malas, 0, 1000) ?? 0) : 0,
      day: today,
      log,
    };
  } catch {
    return fresh(now);
  }
}

/** One bead. A full mala rolls the count to 0, adds a round and writes it to the log. */
export function tap(s: State, now: number = Date.now()): State {
  const today = istDay(now);
  const b = s.day === today ? s : { ...s, day: today, count: 0, malas: 0 };
  if (b.count + 1 < b.mala) return { ...b, count: b.count + 1 };
  return {
    ...b,
    count: 0,
    malas: b.malas + 1,
    log: [...b.log, { day: today, kind: "japa", n: 1 }],
  };
}
export const setMala = (s: State, mala: Mala): State => ({ ...s, mala, count: 0 });
export const resetCount = (s: State): State => ({ ...s, count: 0 });

/** Seconds left of a timer started at `startMs` for `minutes`; never below 0. */
export const secondsLeft = (startMs: number, minutes: number, now: number = Date.now()) =>
  Math.max(0, Math.ceil((startMs + minutes * 60_000 - now) / 1000));
export const clock = (sec: number) =>
  `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
/** A sitting counts only when it ran to the end. */
export const finish = (s: State, kind: Kind, minutes: number, now: number = Date.now()): State => ({
  ...s,
  log: [...s.log, { day: istDay(now), kind, n: minutes }],
});

export type Summary = { todayMalas: number; todayMinutes: number; streak: number };
/** Streak = days in a row, ending today or yesterday, with at least one finished practice. */
export function summary(s: State, now: number = Date.now()): Summary {
  const today = istDay(now);
  const days = new Set(s.log.map((x) => x.day));
  let d = days.has(today) ? today : today - 1;
  let streak = 0;
  while (days.has(d)) {
    streak++;
    d--;
  }
  const t = s.log.filter((x) => x.day === today);
  return {
    todayMalas: t.filter((x) => x.kind === "japa").reduce((a, x) => a + x.n, 0),
    todayMinutes: t.filter((x) => x.kind !== "japa").reduce((a, x) => a + x.n, 0),
    streak,
  };
}
