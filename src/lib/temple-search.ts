// Search over every temple in the state lists (owner, 2 Jan 2027: a plain search with district and state choices; AI second).
// No database. scripts/temple-bank/search.ts writes public/temple-bank/find/: meta.json (the districts in order, with how many
// lines are main temples and how many are checked) and one small file per first two letters, word → the lines that have it.
// A phone loads only the files for the words typed, then only the district lists of the lines it shows.
// Telugu and English meet in one plain spelling (plain()), so మానసా దేవి, Manasa Devi and Maanasa Devi find the same temples.
import type { BankState, BankTemple, OldDistrict, OldDistricts } from "./temple-bank";

const CONS: Record<string, string> = {
  క: "k",
  ఖ: "k",
  గ: "g",
  ఘ: "g",
  ఙ: "n",
  చ: "c",
  ఛ: "c",
  జ: "j",
  ఝ: "j",
  ఞ: "n",
  ట: "t",
  ఠ: "t",
  డ: "d",
  ఢ: "d",
  ణ: "n",
  త: "t",
  థ: "t",
  ద: "d",
  ధ: "d",
  న: "n",
  ప: "p",
  ఫ: "p",
  బ: "b",
  భ: "b",
  మ: "m",
  య: "y",
  ర: "r",
  ఱ: "r",
  ల: "l",
  ళ: "l",
  వ: "v",
  శ: "s",
  ష: "s",
  స: "s",
  హ: "h",
};
const VOWEL: Record<string, string> = {
  అ: "a",
  ఆ: "a",
  ఇ: "i",
  ఈ: "i",
  ఉ: "u",
  ఊ: "u",
  ఋ: "ri",
  ఎ: "e",
  ఏ: "e",
  ఐ: "ai",
  ఒ: "o",
  ఓ: "o",
  ఔ: "au",
};
const SIGN: Record<string, string> = {
  "ా": "a",
  "ి": "i",
  "ీ": "i",
  "ు": "u",
  "ూ": "u",
  "ృ": "ri",
  "ె": "e",
  "ే": "e",
  "ై": "ai",
  "ొ": "o",
  "ో": "o",
  "ౌ": "au",
  "్": "",
};

/** Telugu letters to plain Latin letters; everything else stays. */
function roman(s: string): string {
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!;
    const next = s[i + 1] ?? "";
    if (CONS[c]) out += CONS[c] + (next in SIGN ? "" : "a");
    else if (c in SIGN) out += SIGN[c];
    else if (VOWEL[c]) out += VOWEL[c];
    else if (c === "ం") out += !CONS[next] || "పఫబభమహ".includes(next) ? "m" : "n";
    else if (c !== "ః" && c !== "\u200c" && c !== "\u200d") out += c;
  }
  return out;
}
const fold = (w: string) =>
  w
    .replace(/zh/g, "l")
    .replace(/x/g, "ks")
    .replace(/w/g, "v")
    .replace(/q|ck/g, "k")
    .replace(/z/g, "j")
    .replace(/([b-df-gj-np-tv-z])h+/g, "$1")
    .replace(/f/g, "p")
    .replace(/ee/g, "i")
    .replace(/oo/g, "u")
    .replace(/(.)\1+/g, "$1")
    .replace(/jn/g, "gn")
    .replace(/^ye/, "e")
    .replace(/y$/, "i");
/** The words of a name in one plain spelling. */
export const plain = (s: string): string[] =>
  (
    roman(s.normalize("NFC"))
      .toLowerCase()
      .match(/[a-z]+/g) ?? []
  )
    .map(fold)
    .filter((w) => w.length > 1);

/** Words that nearly every line has. They are left out of the files, and of a search that has any other word. */
const COMMON = new Set(
  [
    "temple",
    "temples",
    "mandir",
    "sri",
    "swami",
    "swamy",
    "the",
    "of",
    "and",
    "near",
    "road",
    "rd",
    "gudi",
    "alayam",
    "aalayam",
    "devalayam",
    "devasthanam",
    "mandiram",
    "గుడి",
    "ఆలయం",
    "దేవాలయం",
    "మందిరం",
    "మందిర్",
    "టెంపుల్",
  ].flatMap(plain),
);
export const nameWords = (s: string) => [...new Set(plain(s))].filter((w) => !COMMON.has(w));

/** [state, district, lines, how many of each group] in the order the line numbers run. The lines of a district run in the same
 *  groups: main temples, known across India, across the state, across the district, verified, cross-checked, pending; the rest
 *  are doubtful. m = where each main temple is: state, district, line. */
export type FindMeta = {
  k: string[];
  d: [string, string, number, number[]][];
  m: Record<string, [string, string, number]>;
};
/** word → line numbers, each as the step from the one before */
export type FindFile = Record<string, number[]>;
/** d = one of today's districts, old = an old district of Telangana or Andhra. */
export type Scope = { st?: string | undefined; d?: string | undefined; old?: string | undefined };
export type FindHit = { st: string; d: string; row: number };
export type FindResult = {
  total: number;
  hits: FindHit[];
  by: { st: string; d: string; n: number }[];
};

/** Other ways the same word can end: శివుడు → siv, Rama → Ram. They count only when the whole word is the same. */
const endings = (w: string) =>
  [/a$/, /u$/, /udu$/, /mu?$/].map((r) => w.replace(r, "")).filter((x) => x !== w && x.length > 2);
const starts = (meta: FindMeta) => {
  let at = 0;
  return meta.d.map((d) => {
    const s = at;
    at += d[2];
    return s;
  });
};

/** Is this line in the old district? */
export const inOld = (o: OldDistrict | undefined, d: string, row: number) => {
  const part = o?.d[d];
  return part === 0 || (!!part && part.includes(row));
};

/** Every line whose name, town, district (today's or old) or state has all the words, the best known first. Main temples are
 *  left out: they come from temples.json with their own pages (findMain). */
export async function findAll(
  q: string,
  scope: Scope,
  meta: FindMeta,
  states: BankState[],
  old: OldDistricts,
  load: (key: string) => Promise<FindFile>,
): Promise<FindResult> {
  const words = nameWords(q);
  const from = starts(meta);
  const mineOld = scope.old ? old[scope.st ?? ""]?.find((o) => o.sl === scope.old) : undefined;
  const inside = meta.d.map(
    (d) =>
      (!scope.st || d[0] === scope.st) &&
      (!scope.d || d[1] === scope.d) &&
      (!scope.old || d[1] in (mineOld?.d ?? {})),
  );
  const names = new Map(
    states.flatMap((s) =>
      s.d.map(
        (d) =>
          [`${s.sl}/${d.sl}`, [...plain(`${d.en} ${d.te}`), ...plain(`${s.en} ${s.te}`)]] as const,
      ),
    ),
  );
  let left = null as Set<number> | null;
  for (const w of words) {
    const alt = endings(w);
    const mine = new Set<number>();
    const keys = [...new Set([w, ...alt].map((x) => x.slice(0, 2)))].filter((k) =>
      meta.k.includes(k),
    );
    for (const file of await Promise.all(keys.map(load)))
      for (const [name, steps] of Object.entries(file)) {
        if (!name.startsWith(w) && !alt.includes(name)) continue;
        let id = 0;
        for (const s of steps) mine.add((id += s));
      }
    meta.d.forEach((d, i) => {
      if (!inside[i]) return;
      const was = (old[d[0]] ?? []).filter(
        (o) => d[1] in o.d && plain(`${o.en} ${o.te}`).some((n) => n.startsWith(w)),
      );
      const whole =
        names.get(`${d[0]}/${d[1]}`)?.some((n) => n.startsWith(w)) ||
        was.some((o) => o.d[d[1]] === 0);
      if (whole) for (let r = 0; r < d[2]; r++) mine.add(from[i]! + r);
      else for (const o of was) for (const r of o.d[d[1]] as number[]) mine.add(from[i]! + r);
    });
    left = left ? new Set([...left].filter((x) => mine.has(x))) : mine;
  }
  const ids = [...(left ?? [])].sort((a, b) => a - b);
  const groups: FindHit[][] = [];
  const by: FindResult["by"] = [];
  let i = 0;
  for (const id of ids) {
    while (i + 1 < from.length && id >= from[i + 1]!) i++;
    const [st, d, , count] = meta.d[i]!;
    const row = id - from[i]!;
    if (!inside[i] || (scope.old && !inOld(mineOld, d, row))) continue;
    let g = 0;
    for (let end = count[0]!; row >= end && g < count.length; end += count[g] ?? 0) g++;
    if (g === 0) continue;
    (groups[g] ??= []).push({ st, d, row });
    const last = by.at(-1);
    if (last?.st === st && last.d === d) last.n++;
    else by.push({ st, d, n: 1 });
  }
  const hits = groups.flat();
  return { total: hits.length, hits, by };
}

/** The main temples that have all the words, in today's or an old district (Kondagattu, old Karimnagar). */
export function findMain(
  list: BankTemple[],
  q: string,
  scope: Scope,
  at: FindMeta["m"] = {},
  old: OldDistricts = {},
): BankTemple[] {
  const words = nameWords(q);
  if (!words.length) return [];
  const first = (t: BankTemple) =>
    words.every((w) => plain([t.te, t.n, t.p].join(" ")).some((x) => x.startsWith(w)));
  const found = list.filter((t) => {
    if (scope.st && t.sl !== scope.st) return false;
    const [, d = "", row = 0] = at[t.id] ?? [];
    const was = (old[t.sl] ?? []).filter((o) => inOld(o, d, row));
    if (scope.d && d !== scope.d) return false;
    if (scope.old && !was.some((o) => o.sl === scope.old)) return false;
    const hay = plain(
      [t.te, t.n, t.p, t.s, t.st, t.d, ...was.map((o) => `${o.en} ${o.te}`)].join(" "),
    ).join(" ");
    return words.every(
      (w) => hay.includes(w) || endings(w).some((e) => ` ${hay} `.includes(` ${e} `)),
    );
  });
  return [...found.filter(first), ...found.filter((t) => !first(t))]; // the name or town itself before a longer word
}

const ROOT = "/temple-bank/find";
async function get<T>(name: string): Promise<T> {
  const r = await fetch(`${ROOT}/${name}.json`);
  if (!r.ok) throw new Error(`temple-find ${r.status}`);
  return (await r.json()) as T;
}
export const loadFindMeta = () => get<FindMeta>("meta");
export const loadFindFile = (key: string) => get<FindFile>(key);

/** The person's own district, kept only on this phone. An old district is kept as "old:karimnagar". */
const KEY = "rxf-temple-place";
export type Place = { st: string; d: string; v?: string; vn?: string }; // v, vn = my town or village: its key and name
export const scopeOf = (p: Place): Scope =>
  p.d.startsWith("old:") ? { st: p.st, old: p.d.slice(4) } : { st: p.st, d: p.d };
export function readPlace(): Place | null {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? "null") as Place | null;
    return p?.st && p.d ? p : null;
  } catch {
    return null;
  }
}
export function keepPlace(p: Place) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* private mode */
  }
}
