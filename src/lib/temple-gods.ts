// Gods, maharshis, devotees and gurus (owner, 2 Jan 2027, for సనాతన ధర్మం). Static files made by
// scripts/temple-bank/gods.py; the list is fetched when its screen opens, a group's details when a name opens.
export type GodGroupId =
  | "main" | "vishnu" | "shiva" | "devi" | "vedic" | "village" | "rishis" | "women"
  | "heroes" | "serpents" | "animals" | "rivers" | "trees" | "gurus";
/** [id, Telugu name, English name, other names and spellings for the search, 1 = still to be checked] */
export type GodRow = [string, string, string, string, 0 | 1];
export type GodGroup = { sl: GodGroupId; ic: string; te: string; l: GodRow[] };
/** o other names, w who, b book as the source page gives it, p place of worship, k place of the story, c carved at, f festival,
 *  u source page, s what that page is: w Wikipedia, t one of the temples in our lists, b a translated old book, o another page */
export type GodFacts = { o?: string; w?: string; b?: string; p?: string; k?: string; c?: string; f?: string; u: string; s: "w" | "t" | "b" | "o" };

async function get<T>(name: string): Promise<T> {
  const r = await fetch(`/temple-bank/gods/${name}.json`);
  if (!r.ok) throw new Error(`temple-gods ${r.status}`);
  return (await r.json()) as T;
}
export const loadGods = () => get<GodGroup[]>("index");
export const loadGodFacts = (group: GodGroupId) => get<Record<string, GodFacts>>(group);

/** Every word must be in the Telugu name, the English name or one of the other names. A name that starts with the words comes first. */
export function findGods(groups: GodGroup[], q: string): GodRow[] {
  const t = q.trim().toLowerCase();
  const words = t.split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const hits = groups.flatMap((g) => g.l).filter((r) => {
    const hay = r.slice(1, 4).join(" ; ").toLowerCase();
    return words.every((w) => hay.includes(w));
  });
  const rank = (r: GodRow) =>
    r[1] === t || r[2].toLowerCase() === t ? 0 : r[1].startsWith(t) || r[2].toLowerCase().startsWith(t) ? 1 : 2;
  return hits.sort((a, b) => rank(a) - rank(b));
}
export const groupOfGod = (groups: GodGroup[], id: string) => groups.find((g) => g.l.some((r) => r[0] === id));

/** What the small line under the page says about where it all comes from. */
export const SOURCE_TE = {
  w: "వివరాలు వికీపీడియా పేజీ నుంచి. గ్రంథం తెరిచి చూడలేదు.",
  t: "ఈ పేరు మా గుడుల జాబితా నుంచి. వివరాలు ఇంకా చూడాలి.",
  b: "వివరాలు పాత గ్రంథం అనువాదం నుంచి.",
  o: "వివరాలు ఒక వెబ్ పేజీ నుంచి. గ్రంథం తెరిచి చూడలేదు.",
} as const;

// Where the visitor is, kept in the address so the phone's Back button works. Only one of the two is set.
export type GodAt = { g: string | null; n: string | null };
export function godAt(search: string): GodAt {
  const q = new URLSearchParams(search);
  const g = q.get("gg");
  const n = q.get("gn");
  return { g: g && /^[a-z]{3,10}$/.test(g) ? g : null, n: n && /^[A-Z]{3}(-[A-Z]{3})?-\d{3}$/.test(n) ? n : null };
}
export function godSearch(search: string, to: Partial<GodAt>): string {
  const q = new URLSearchParams(search);
  q.set("v", "bgods");
  q.delete("gg");
  q.delete("gn");
  if (to.g) q.set("gg", to.g);
  if (to.n) q.set("gn", to.n);
  return `?${q.toString()}`;
}
