// పంచాంగం calculator (Job 11, checked 2 Jan 2027). Worked out on the phone with Astronomy Engine 2.1.19 (MIT); no server.
// Ayanamsa: mean Lahiri, 23°15′00.658″ on 21 Mar 1956, carried with IAU 2006 precession; nutation is not applied.
// Formula and Telugu names come from the Sanatani Job 11 file. Never adjust the formula to force a match.
// Tests (panchangam.test.ts) compare it with the Rashtriya Panchang of PAC Kolkata.
import { EclipticGeoMoon, Observer, SearchRiseSet, SunPosition, Body } from "astronomy-engine";

const HOUR = 3600000;
const norm = (x: number) => ((x % 360) + 360) % 360;
const STAR = 360 / 27;

const TITHI = [
  "పాడ్యమి",
  "ద్వితీయ",
  "తృతీయ",
  "చవితి",
  "పంచమి",
  "షష్ఠి",
  "సప్తమి",
  "అష్టమి",
  "నవమి",
  "దశమి",
  "ఏకాదశి",
  "ద్వాదశి",
  "త్రయోదశి",
  "చతుర్దశి",
];
const NAKSHATRA = [
  "అశ్విని",
  "భరణి",
  "కృత్తిక",
  "రోహిణి",
  "మృగశిర",
  "ఆర్ద్ర",
  "పునర్వసు",
  "పుష్యమి",
  "ఆశ్లేష",
  "మఖ",
  "పుబ్బ",
  "ఉత్తర",
  "హస్త",
  "చిత్త",
  "స్వాతి",
  "విశాఖ",
  "అనూరాధ",
  "జ్యేష్ఠ",
  "మూల",
  "పూర్వాషాఢ",
  "ఉత్తరాషాఢ",
  "శ్రవణం",
  "ధనిష్ఠ",
  "శతభిషం",
  "పూర్వాభాద్ర",
  "ఉత్తరాభాద్ర",
  "రేవతి",
];
const YOGA = [
  "విష్కంభం",
  "ప్రీతి",
  "ఆయుష్మాన్",
  "సౌభాగ్యం",
  "శోభనం",
  "అతిగండం",
  "సుకర్మ",
  "ధృతి",
  "శూలం",
  "గండం",
  "వృద్ధి",
  "ధ్రువం",
  "వ్యాఘాతం",
  "హర్షణం",
  "వజ్రం",
  "సిద్ధి",
  "వ్యతీపాతం",
  "వరీయాన్",
  "పరిఘం",
  "శివం",
  "సిద్ధం",
  "సాధ్యం",
  "శుభం",
  "శుక్లం",
  "బ్రహ్మం",
  "ఇంద్రం",
  "వైధృతి",
];
const KARANA = ["బవ", "బాలవ", "కౌలవ", "తైతిల", "గర", "వణిజ", "విష్టి"];
const KARANA_LAST = ["శకుని", "చతుష్పాద", "నాగ"];

const precession = (t: number) =>
  5028.796195 * t +
  1.1054348 * t ** 2 +
  0.00007964 * t ** 3 -
  0.000023857 * t ** 4 -
  0.0000000383 * t ** 5;
export function lahiri(t: Date): number {
  const c = (jd: number) => (jd - 2451545) / 36525;
  const jd = t.getTime() / 86400000 + 2440587.5;
  return 23 + 15 / 60 + 0.658 / 3600 + (precession(c(jd)) - precession(c(2435553.5))) / 3600;
}

const sun = (t: Date) => SunPosition(t).elon;
const moon = (t: Date) => EclipticGeoMoon(t).lon;

export type Limb = "tithi" | "nakshatra" | "yoga" | "karana";
/** Position of each limb, counted from 0. */
export const indexAt: Record<Limb, (t: Date) => number> = {
  tithi: (t) => Math.floor(norm(moon(t) - sun(t)) / 12),
  nakshatra: (t) => Math.floor(norm(moon(t) - lahiri(t)) / STAR),
  yoga: (t) => Math.floor(norm(moon(t) + sun(t) - 2 * lahiri(t)) / STAR),
  karana: (t) => Math.floor(norm(moon(t) - sun(t)) / 6),
};
export function nameOf(limb: Limb, i: number): string {
  if (limb === "nakshatra") return NAKSHATRA[i]!;
  if (limb === "yoga") return YOGA[i]!;
  if (limb === "karana")
    return i === 0 ? "కింస్తుఘ్నం" : i > 56 ? KARANA_LAST[i - 57]! : KARANA[(i - 1) % 7]!;
  if (i === 14) return "పౌర్ణమి";
  if (i === 29) return "అమావాస్య";
  return `${i < 15 ? "శుక్ల" : "కృష్ణ"} ${TITHI[i % 15]!}`;
}

/** When the limb running at `from` ends, to the second. None lasts as long as 30 hours. */
export function endOf(limb: Limb, from: Date): Date {
  const at = indexAt[limb];
  const now = at(from);
  let lo = from.getTime();
  let hi = lo + HOUR;
  while (at(new Date(hi)) === now) {
    lo = hi;
    hi += HOUR;
  }
  while (hi - lo > 500) {
    const mid = (lo + hi) / 2;
    if (at(new Date(mid)) === now) lo = mid;
    else hi = mid;
  }
  return new Date(hi);
}

export type Part = { name: string; end: Date };
export type Panchangam = { rise: Date; set: Date; nextRise: Date } & Record<Limb, Part[]>;

/** The five limbs of one India date, from that day's sunrise to the next. `day` is "2027-01-02". Null for an unusable date. */
export function panchangamOf(day: string, lat: number, lng: number): Panchangam | null {
  const midnight = Date.parse(`${day}T00:00:00+05:30`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(midnight)) return null;
  const place = new Observer(lat, lng, 0);
  const find = (way: 1 | -1, from: number) =>
    SearchRiseSet(Body.Sun, place, way, new Date(from), 1)?.date;
  const rise = find(1, midnight);
  const set = find(-1, midnight);
  const nextRise = find(1, midnight + 24 * HOUR);
  if (!rise || !set || !nextRise) return null;
  const parts = (limb: Limb) => {
    const out: Part[] = [];
    for (let t = rise; t < nextRise;) {
      const end = endOf(limb, t);
      out.push({ name: nameOf(limb, indexAt[limb](t)), end });
      t = new Date(end.getTime() + 1000);
    }
    return out;
  };
  return {
    rise,
    set,
    nextRise,
    tithi: parts("tithi"),
    nakshatra: parts("nakshatra"),
    yoga: parts("yoga"),
    karana: parts("karana"),
  };
}

/** India calendar date of a moment as "2027-01-02". */
export const istDay = (t: Date) => new Date(t.getTime() + 5.5 * HOUR).toISOString().slice(0, 10);
export const shiftDay = (day: string, by: number) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + by * 24 * HOUR).toISOString().slice(0, 10);
