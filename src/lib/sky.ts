// Sanatani AI · open page "ఖగోళం · జ్యోతిష్యం" (owner, 8 Dec 2026). Astronomy facts only, worked out on the phone:
// sunrise, sunset, the moon's phase and the next full / new moon. Low-precision formulas (a few minutes for the sun,
// about an hour for full/new moon), so the screen says "సుమారు". No tithi, nakshatra or Rahu kalam: those are
// Panchangam rules that a scholar must check first. Tests: sky.test.ts.

const RAD = Math.PI / 180;
const sin = (d: number) => Math.sin(d * RAD);
const cos = (d: number) => Math.cos(d * RAD);
const norm = (d: number) => ((d % 360) + 360) % 360;

export const julian = (t: Date) => t.getTime() / 86400000 + 2440587.5;
const fromJulian = (j: number) => new Date((j - 2440587.5) * 86400000);

export type Town = { id: string; te: string; lat: number; lng: number };
export const TOWNS: Town[] = [
  { id: "karimnagar", te: "కరీంనగర్", lat: 18.4386, lng: 79.1288 },
  { id: "hyderabad", te: "హైదరాబాద్", lat: 17.385, lng: 78.4867 },
  { id: "warangal", te: "వరంగల్", lat: 17.9689, lng: 79.5941 },
  { id: "nizamabad", te: "నిజామాబాద్", lat: 18.6725, lng: 78.094 },
  { id: "khammam", te: "ఖమ్మం", lat: 17.2473, lng: 80.1514 },
  { id: "vijayawada", te: "విజయవాడ", lat: 16.5062, lng: 80.648 },
  { id: "visakhapatnam", te: "విశాఖపట్నం", lat: 17.6868, lng: 83.2185 },
  { id: "tirupati", te: "తిరుపతి", lat: 13.6288, lng: 79.4192 },
];

/** Sunrise and sunset (the sun's upper edge at the horizon) for the India calendar day of `day`. */
export function sunTimes(day: Date, lat: number, lng: number): { rise: Date; set: Date } | null {
  const ist = new Date(day.getTime() + 5.5 * 3600000);
  const noonUtc = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate(), 12);
  const n = Math.round(noonUtc / 86400000 + 2440587.5 - 2451545);
  const jStar = n - lng / 360;
  const m = norm(357.5291 + 0.98560028 * jStar);
  const c = 1.9148 * sin(m) + 0.02 * sin(2 * m) + 0.0003 * sin(3 * m);
  const lambda = norm(m + c + 180 + 102.9372);
  const transit = 2451545 + jStar + 0.0053 * sin(m) - 0.0069 * sin(2 * lambda);
  const sinDec = sin(lambda) * sin(23.44);
  const cosDec = Math.cos(Math.asin(sinDec));
  const cosW = (sin(-0.833) - sin(lat) * sinDec) / (cos(lat) * cosDec);
  if (cosW < -1 || cosW > 1) return null;
  const w = Math.acos(cosW) / RAD;
  return { rise: fromJulian(transit - w / 360), set: fromJulian(transit + w / 360) };
}

/** Angle of the moon ahead of the sun along the sky, 0–360° (0 new moon, 180 full moon). */
export function elongation(t: Date): number {
  const d = julian(t) - 2451545;
  const lp = 218.316 + 13.176396 * d;
  const mp = 134.963 + 13.064993 * d;
  const dd = 297.85 + 12.190749 * d;
  const ms = 357.529 + 0.98560028 * d;
  const f = 93.272 + 13.22935 * d;
  const moon = lp + 6.289 * sin(mp) + 1.274 * sin(2 * dd - mp) + 0.658 * sin(2 * dd) + 0.214 * sin(2 * mp) - 0.186 * sin(ms) - 0.114 * sin(2 * f);
  const sun = 280.46 + 0.9856474 * d + 1.915 * sin(ms) + 0.02 * sin(2 * ms);
  return norm(moon - sun);
}

export type Moon = { waxing: boolean; lit: number; fullAt: Date; newAt: Date };

/** First time after `from` when the elongation reaches `target` degrees (bisection on hourly steps, within 32 days). */
function nextCrossing(from: Date, target: number): Date {
  const off = (t: Date) => norm(elongation(t) - target);
  let a = from.getTime();
  let prev = off(from);
  for (let h = 1; h <= 32 * 24; h++) {
    const b = from.getTime() + h * 3600000;
    const cur = off(new Date(b));
    if (cur < prev && prev > 300) {
      let lo = a, hi = b;
      for (let i = 0; i < 30; i++) {
        const mid = (lo + hi) / 2;
        if (off(new Date(mid)) > 180) lo = mid;
        else hi = mid;
      }
      return new Date((lo + hi) / 2);
    }
    a = b;
    prev = cur;
  }
  return new Date(from.getTime() + 29.53 * 86400000);
}

export function moonNow(t: Date): Moon {
  const e = elongation(t);
  return {
    waxing: e < 180,
    lit: Math.round(((1 - cos(e)) / 2) * 100),
    fullAt: nextCrossing(t, 180),
    newAt: nextCrossing(t, 0),
  };
}

const TE_DAYS = ["ఆదివారం", "సోమవారం", "మంగళవారం", "బుధవారం", "గురువారం", "శుక్రవారం", "శనివారం"];
const TE_MONTHS = ["జనవరి", "ఫిబ్రవరి", "మార్చి", "ఏప్రిల్", "మే", "జూన్", "జూలై", "ఆగస్టు", "సెప్టెంబరు", "అక్టోబరు", "నవంబరు", "డిసెంబరు"];

/** India time as "6:12 ఉ." / "5:48 సా.". */
export function istClock(t: Date): string {
  const i = new Date(t.getTime() + 5.5 * 3600000);
  const h = i.getUTCHours();
  const m = i.getUTCMinutes();
  const part = h < 12 ? "ఉ." : h < 16 ? "మ." : h < 19 ? "సా." : "రా.";
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${part}`;
}
/** India date as "15 డిసెంబరు, సోమవారం". */
export function istDate(t: Date): string {
  const i = new Date(t.getTime() + 5.5 * 3600000);
  return `${i.getUTCDate()} ${TE_MONTHS[i.getUTCMonth()]}, ${TE_DAYS[i.getUTCDay()]}`;
}
/** Day length as "11 గం. 24 ని.". */
export function dayLength(rise: Date, set: Date): string {
  const min = Math.round((set.getTime() - rise.getTime()) / 60000);
  return `${Math.floor(min / 60)} గం. ${min % 60} ని.`;
}
/** Nearest listed town to a phone location (for the label only). */
export function nearestTown(lat: number, lng: number): Town {
  let best = TOWNS[0]!;
  let bd = Infinity;
  for (const t of TOWNS) {
    const d = (t.lat - lat) ** 2 + ((t.lng - lng) * cos(lat)) ** 2;
    if (d < bd) {
      bd = d;
      best = t;
    }
  }
  return best;
}
