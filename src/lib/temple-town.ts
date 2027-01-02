// నా ఊరు (owner, 2 Jan 2027: popularity "city wise, village wise, district wise, not alone nation wise or state wise").
// One place inside a district: a town, a village, or the town that a mandal or taluk is named after. Names come from the town and
// mandal of each line, and from its checked city or village when the sheet has one (Rekurthi is in Karimnagar). They meet in one
// plain spelling, so Choppadandi, చొప్పదండి and Chopadandi are one place.
import type { BankRow, Cities } from "./temple-bank";
import { nameWords, plain } from "./temple-search";

/** n = places of worship there, rest = the others in the mandal or taluk of the same name, also = other spellings. */
export type Town = { k: string; name: string; n: number; rest: number; also?: string[] };

/** One spelling for the whole name: Jubli Nagar = Jublinagar, Kothapally = Kothapalle. */
export const townKey = (s: string) => plain(s).join("").replace(/e$/, "i");
const ROAD =
  /\d|\b(road|rd|marg|street|lane|opp|near|behind|beside|highway|ward|railway|unnamed|line)\b/i;
/** "Krishna Colony, Harihar Ganj, Fatehpur" is in all three. House numbers and roads are not places. */
export const townNames = (s: string) =>
  s
    .replace(/\bh\/o\.?/gi, ",")
    .split(/[,/();]|\s[-–]\s/)
    .map((x) => x.trim())
    .filter((x) => townKey(x).length > 2 && !ROAD.test(x));

/** Districts that are one city: the city's name means all of it. */
export const ONE_CITY = new Set([
  "tamil-nadu/chennai",
  "west-bengal/kolkata",
  "maharashtra/mumbai-city",
  "maharashtra/mumbai-suburban",
]);

/** The checked city or village of a line, its other spellings, and every name that the line is in. */
function placesOf(r: BankRow) {
  const [own = "", ...also] = (r[9] ?? "").split(";").map((x) => x.trim());
  const skip = new Set(also.map(townKey));
  const names = new Map(
    townNames(r[2])
      .map((x) => [townKey(x), x] as const)
      .filter(([k]) => !skip.has(k)),
  );
  if (own) names.set(townKey(own), own);
  return { own, also: [...skip], names };
}

/** 1 in this town or village, 2 elsewhere in its mandal or taluk, 0 not here. */
export function inTown(r: BankRow, k: string, city = ""): 0 | 1 | 2 {
  if (k === city || placesOf(r).names.has(k)) return 1;
  return r[3] && townKey(r[3]) === k ? 2 : 0;
}

/** Every town, village and mandal of a district's list, the ones with most places first. */
export function townsOf(rows: BankRow[], city = ""): Town[] {
  const at = new Map<string, { t: Town; say: Map<string, number> }>();
  const add = (name: string, to: "n" | "rest") => {
    const k = townKey(name);
    if (k.length < 3) return;
    const x = at.get(k) ?? { t: { k, name, n: 0, rest: 0 }, say: new Map<string, number>() };
    at.set(k, x);
    x.t[to]++;
    x.say.set(name, (x.say.get(name) ?? 0) + 1);
  };
  for (const r of rows) {
    const { own, also, names } = placesOf(r);
    for (const x of names.values()) add(x, "n");
    const t = own && at.get(townKey(own));
    if (t) {
      t.say.set(own, 1e6); // the checked spelling is the one to show
      if (also.length) t.t.also = [...new Set([...(t.t.also ?? []), ...also])];
    }
    if (r[3] && !names.has(townKey(r[3]))) add(r[3], "rest");
  }
  const list = [...at.values()].map(({ t, say }) => ({
    ...t,
    name: [...say].sort((a, b) => b[1] - a[1] || a[0].length - b[0].length)[0]![0],
  }));
  if (city) {
    const k = townKey(city);
    return [
      { k, name: city, n: rows.length, rest: 0 },
      ...list.filter((t) => t.k !== k).sort(more),
    ];
  }
  return list.sort(more);
}
const more = (a: Town, b: Town) => b.n + b.rest - a.n - a.rest || a.name.localeCompare(b.name);

const bones = (k: string) => k.replace(/[aeiouy]/g, "").replace(/(.)\1+/g, "$1");
/** What the person may mean: the name itself, then names that start with it, then names that hold it. When there is none, names
 *  with the same consonants: Vemulwada finds Vemulawada, హైదరాబాద్ finds Hyderabad. */
export function findTowns(list: Town[], q: string): Town[] {
  // కరీంనగర్ is Karimnagar: the ం can be m or n in English
  const ks = [...new Set([q, q.replace(/ం/g, "మ్")].map(townKey))];
  if (ks[0]!.length < 2) return list;
  const one = (x: string, k: string) => (x === k ? 0 : x.startsWith(k) ? 1 : x.includes(k) ? 2 : 3);
  const rank = (t: Town) =>
    Math.min(...[t.k, ...(t.also ?? [])].flatMap((x) => ks.map((k) => one(x, k))));
  const found = list.filter((t) => rank(t) < 3).sort((a, b) => rank(a) - rank(b));
  const bs = ks.map(bones).filter((b) => b.length > 2);
  return found.length ? found : list.filter((t) => bs.some((b) => bones(t.k).startsWith(b)));
}

/** Known across India, the state, the district, then marked for the city or village; then checked, the rest, doubtful last. */
const ORDER = [2, 0, 1, 3] as const;
export const townOrder = (a: BankRow, b: BankRow) =>
  Number(!a[6]) - Number(!b[6]) || (a[7] || 9) - (b[7] || 9) || ORDER[a[5]] - ORDER[b[5]];

/** The lines with all the words typed; words like "temple" alone leave the list as it is. */
export function withWords(rows: BankRow[], q: string): BankRow[] {
  const words = nameWords(q);
  return rows.filter((r) => {
    const hay = plain([...r.slice(0, 5), r[9]].join(" "));
    const one = hay.join(""); // రాజ రాజేశ్వర = రాజరాజేశ్వర
    return words.every(
      (w) => hay.some((x) => x.startsWith(w)) || (w.length > 5 && one.includes(w)),
    );
  });
}

/** A city over two or more districts: all its districts, and how many temples it has in them. */
export const wideCity = (
  cities: Cities | undefined,
  st: string | undefined,
  k: string | undefined,
) => {
  const c = cities?.[st ?? ""]?.find((x) => townKey(x[0]) === k);
  return c && { n: c[1], d: c[2] };
};
