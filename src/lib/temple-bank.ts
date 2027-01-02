// Temple data bank (owner, 1 Jan 2027: "organize entire data in it with a list, with the menu"; "Menu is right"). Static files
// under public/temple-bank/, built by scripts/temple-bank/build.py, each loaded only when its screen opens; no database.
//   temples.json  155 main temples (site = the same temple in temple_kb_places, ph = one checked free-licence photo)
//   facts.json    their facts by temple id;  dharma.json  festivals 2027 and life lines
//   states/index.json  every state that has a big list, with its districts;  states/<state>/<district>.json  the temples.
// A new state list needs only the build script's "state" command: screens read the index, so no code changes.
// Photo (owner, 1 Jan 2027): one photo inside the temple's own page, never a web search. Wikimedia Commons, with credit.

export type BankPhoto = { file: string; by: string; lic: string };
export type BankTemple = {
  id: string;
  n: string;
  te?: string;
  p?: string;
  s: string;
  sl: string;
  st: string;
  d?: string;
  k?: string;
  t?: string;
  tq?: 1;
  m?: string;
  c?: string[];
  site?: string[];
  ph?: BankPhoto;
};
export type BankTab = "travel" | "pooja" | "fest" | "seva" | "hist" | "know" | "kids" | "life";
export type BankFact = { b: BankTab; t: string; x: string; q?: "check" | "draft"; u?: string };
export type BankFest = { n: string; te: string; d: string; w: string[]; q?: "check" };
export type BankLife = Omit<BankFact, "b">;
export type BankDistrict = { sl: string; en: string; te: string; n: number };
export type BankState = { sl: string; en: string; te: string; n: number; d: BankDistrict[] };
/** [Telugu name, English name, town, mandal or taluk, god in Telugu, check, main temple id when it has its own page, reach, types, place]
 *  check 1 verified, 2 cross-checked, 0 pending, 3 doubtful · reach: known across 1 the nation, 2 state, 3 district, 4 city,
 *  5 village; none: not marked. A place known across India is also known in its own district, city and village.
 *  place "City;other spelling", when the town alone does not say it: Rekurthi is in Karimnagar. */
export type BankRow = [string, string, string, string, string, 0 | 1 | 2 | 3, string?, (0 | 1 | 2 | 3 | 4 | 5)?, number?, string?];
/** A city or town over two or more districts: its name, how many temples, its districts. By state. */
export type Cities = Record<string, [string, number, string[]][]>;
/** Popular in the whole district, not only in its own city or village. */
export const inDistrict = (r: BankRow) => !!r[7] && r[7] <= 3;
/** A popular place with its state and district. */
export type Popular = { st: string; d: string; r: BankRow };
/** Old districts of Telangana and Andhra: d = today's districts, 0 when all of it, else its lines. */
export type OldDistrict = { sl: string; en: string; te: string; d: Record<string, 0 | number[]> };
export type OldDistricts = Record<string, OldDistrict[]>;

/** Types of place, in the order of TYPES in scripts/temple-bank/build.py (one bit each). */
export const TYPES_TE = [
  "దేవుళ్ళు",
  "మహర్షులు",
  "సాధువులు, గురువులు",
  "పురాణ పురుషులు",
  "గ్రామ దేవతలు",
  "నాగ దేవతలు",
  "నదులు, తీర్థాలు",
  "పవిత్ర వృక్షాలు",
  "పవిత్ర జంతువులు",
  "ఆశ్రమాలు, మఠాలు",
  "సమాధులు",
  "కొండలు, గుహలు",
  "ఆలయ సముదాయాలు",
  "చిన్న మందిరాలు",
  "జాతర జరిగే చోట్లు",
];
export const isType = (r: BankRow, type: number) => type < 0 || (((r[8] ?? 0) >> type) & 1) === 1;
/** Only the types that the list has, with how many. */
export const typesOf = (rows: BankRow[]) => TYPES_TE.map((te, i) => ({ i, te, n: rows.filter((r) => isType(r, i)).length })).filter((t) => t.n > 0);
export const CHECK_TE = ["", " ✓", " ◑", ""] as const;
export const CHECK_NOTE = "✓ సరిచూసింది · ◑ రెండు చోట్ల దొరికింది · గుర్తు లేనివి ఇంకా సరిచూడాలి";

const ROOT = "/temple-bank";
async function get<T>(path: string): Promise<T> {
  const r = await fetch(`${ROOT}/${path}.json`);
  if (!r.ok) throw new Error(`temple-bank ${r.status}`);
  return (await r.json()) as T;
}
export const loadTemples = () => get<BankTemple[]>("temples");
export const loadFacts = () => get<Record<string, BankFact[]>>("facts");
export const loadDharma = () => get<{ fest: BankFest[]; life: BankLife[] }>("dharma");
export const loadStates = () => get<BankState[]>("states/index");
export const loadPopular = () => get<Popular[]>("find/popular");
export const loadOld = () => get<OldDistricts>("states/old");
export const loadCities = () => get<Cities>("states/cities");
export const loadDistrict = (state: string, district: string) =>
  get<BankRow[]>(`states/${state}/${district}`);

export const TABS: { id: BankTab; te: string }[] = [
  { id: "travel", te: "ప్రయాణం" },
  { id: "pooja", te: "పూజలు" },
  { id: "fest", te: "పండుగలు" },
  { id: "seva", te: "సేవలు" },
  { id: "hist", te: "చరిత్ర" },
  { id: "know", te: "విశేషం" },
  { id: "kids", te: "పిల్లల కథ" },
  { id: "life", te: "జీవనం" },
];
/** Only tabs that have something to show. */
export function tabsOf(t: BankTemple, facts: BankFact[]) {
  const has = new Set(facts.map((f) => f.b));
  if (t.t) has.add("travel");
  if (t.k) has.add("know");
  return TABS.filter((x) => has.has(x.id));
}

const TOPIC_TE: Record<string, string> = {
  "nearest airport": "దగ్గరి విమానాశ్రయం",
  "nearest railway": "దగ్గరి రైల్వే స్టేషన్",
  "nearest metro": "దగ్గరి మెట్రో",
  road: "రోడ్డు మార్గం",
  "best season": "ఎప్పుడు వెళ్ళాలి",
  "best time": "ఎప్పుడు వెళ్ళాలి",
  crowd: "రద్దీ",
  "crowd peak": "రద్దీ ఎక్కువగా ఉండే రోజులు",
  distance: "దూరం",
  "dress code": "దుస్తుల నియమం",
  directions: "దారి",
  "how to reach": "ఎలా వెళ్ళాలి",
  stay: "వసతి",
  food: "భోజనం",
  climb: "మెట్లు, కొండ",
  trek: "నడక మార్గం",
  "holy dip": "పుణ్య స్నానం",
  access: "ప్రవేశం",
  "entry rules": "ప్రవేశ నియమాలు",
  "entry fee": "ప్రవేశ రుసుము",
  timings: "సమయాలు",
  "darshan timings": "దర్శన సమయాలు",
  "daily pujas": "నిత్య పూజలు",
  "daily puja": "నిత్య పూజ",
  aarti: "హారతి",
  "daily aarti": "నిత్య హారతి",
  "aarti times": "హారతి సమయాలు",
  "special ritual": "ప్రత్యేక పూజ",
  "major festivals": "ముఖ్య పండుగలు",
  dussehra: "దసరా",
  navratri: "నవరాత్రులు",
  shivaratri: "శివరాత్రి",
  sevas: "సేవలు",
  prasadam: "ప్రసాదం",
  "builder period": "కట్టిన కాలం",
  legend: "స్థల పురాణం",
  history: "చరిత్ర",
  architecture: "శిల్పకళ",
  significance: "ప్రాముఖ్యత",
  idol: "విగ్రహం",
  ritual: "ఆచారం",
  custom: "ఆచారం",
  "short story": "చిన్న కథ",
  service: "సేవ",
  health: "ఆరోగ్యం",
  wealth: "సంపద",
  "wealth health": "సంపద, ఆరోగ్యం",
  "wealth charity": "దానం",
  relationships: "బంధాలు",
  "relationships ancestors": "పితృ దేవతలు",
  family: "కుటుంబం",
  devotion: "భక్తి",
  moksha: "మోక్షం",
  education: "చదువు",
  forgiveness: "క్షమ",
  "mind anger": "కోపం",
  "five elements": "పంచభూతాలు",
  "service temple examples": "సేవ: ఆలయ ఉదాహరణలు",
  "health temple beliefs": "ఆరోగ్యం: ఆలయ నమ్మకాలు",
};
export const topicTe = (t: string) => TOPIC_TE[t] ?? t.charAt(0).toUpperCase() + t.slice(1);
export const MARK_TE = { check: "సరిచూడాలి", draft: "ముసాయిదా" } as const;

export function findRows(list: BankRow[], q: string): BankRow[] {
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return list;
  return list.filter((r) => {
    const hay = r.slice(0, 5).join(" ").toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

/** Every state with something to show: big lists first (index order), then states with main temples only, most first. */
export type StateCard = { sl: string; te: string; en: string; n: number; main: number };
export function stateCards(states: BankState[], temples: BankTemple[]): StateCard[] {
  const main = new Map<string, number>();
  for (const t of temples) main.set(t.sl, (main.get(t.sl) ?? 0) + 1);
  const big = states.map((s) => ({ sl: s.sl, te: s.te || s.en, en: s.en, n: s.n, main: main.get(s.sl) ?? 0 }));
  const have = new Set(big.map((s) => s.sl));
  const rest = temples
    .filter((t, i) => !have.has(t.sl) && temples.findIndex((x) => x.sl === t.sl) === i)
    .map((t) => ({ sl: t.sl, te: t.st, en: t.s, n: 0, main: main.get(t.sl)! }))
    .sort((a, b) => b.main - a.main || a.en.localeCompare(b.en));
  return [...big, ...rest];
}

const enc = encodeURIComponent;
/** The photo itself (Commons sends the phone a small copy) and its own page, which names the author and licence. */
export const photoSrc = (p: BankPhoto) =>
  `https://commons.wikimedia.org/wiki/Special:FilePath/${enc(p.file)}?width=960`;
export const photoPage = (p: BankPhoto) => `https://commons.wikimedia.org/wiki/File:${enc(p.file.replace(/ /g, "_"))}`;
export const rowMapUrl = (r: BankRow, district: string, state: string) =>
  `https://www.google.com/maps/search/?api=1&query=${enc([r[1] || r[0], r[2], r[3], district, state].filter(Boolean).join(", "))}`;

/** The same temple in our bank for a place already on the site, so its page gains the photo and facts (no second page). */
export const bankOfSite = (list: BankTemple[], siteId: string) =>
  list.find((t) => t.site?.includes(siteId));

/** Daily slokas by time of day; traditional verses, with a one-line Telugu meaning. */
export const DAILY: { when: string; sloka: string; mean: string }[] = [
  {
    when: "నిద్ర లేవగానే",
    sloka: "కరాగ్రే వసతే లక్ష్మీః కరమధ్యే సరస్వతీ ।\nకరమూలే తు గోవిందః ప్రభాతే కరదర్శనమ్ ॥",
    mean: "ఉదయం మీ అరచేతులు చూడండి: లక్ష్మి, సరస్వతి, గోవిందుడు అక్కడ ఉంటారు.",
  },
  {
    when: "పని మొదలు పెట్టే ముందు",
    sloka: "వక్రతుండ మహాకాయ సూర్యకోటిసమప్రభ ।\nనిర్విఘ్నం కురు మే దేవ సర్వకార్యేషు సర్వదా ॥",
    mean: "వినాయకా, నా పనులన్నిటిలో ఎప్పుడూ ఆటంకాలు తొలగించు.",
  },
  {
    when: "సంధ్యా దీపం పెట్టేటప్పుడు",
    sloka: "శుభం కరోతి కల్యాణమ్ ఆరోగ్యం ధనసంపదా ।\nశత్రుబుద్ధివినాశాయ దీపజ్యోతిర్నమోఽస్తు తే ॥",
    mean: "దీపపు వెలుగు మంచి, ఆరోగ్యం, సంపద ఇస్తుంది. దానికి నమస్కారం.",
  },
  {
    when: "భోజనం ముందు",
    sloka: "బ్రహ్మార్పణం బ్రహ్మ హవిర్బ్రహ్మాగ్నౌ బ్రహ్మణా హుతమ్ ।\nబ్రహ్మైవ తేన గంతవ్యం బ్రహ్మకర్మసమాధినా ॥",
    mean: "భగవద్గీత 4.24. ఆహారం, అర్పణ, అగ్ని అన్నీ బ్రహ్మమే.",
  },
  {
    when: "నిద్రకు ముందు",
    sloka: "రామస్కందం హనుమంతం వైనతేయం వృకోదరమ్ ।\nశయనే యః స్మరేన్నిత్యం దుఃస్వప్నస్తస్య నశ్యతి ॥",
    mean: "రాముడు, స్కందుడు, హనుమంతుడు, గరుడుడు, భీముడు: వీరిని తలుచుకుని పడుకుంటే చెడ్డ కలలు రావు.",
  },
];

/** Rows added under the సనాతన ధర్మం door, beside the nine subjects already there. */
export const DHARMA_ROWS = [
  { icon: "🙏", te: "దేవతలు · మహర్షులు · గురువులు", view: "bgods" },
  { icon: "🪔", te: "నిత్య పూజ", view: "bpooja" },
  { icon: "🗓", te: "పండుగలు 2027", view: "bfest" },
  { icon: "🏛", te: "ఆలయ చరిత్ర, కథలు", view: "bhist" },
  { icon: "🧒", te: "పిల్లల కథలు", view: "bkids" },
  { icon: "🌿", te: "జీవన మార్గం", view: "blife" },
] as const;

// ---------- where the visitor is, kept in the address so the phone's Back button works ----------
export type BankAt = { st: string | null; d: string | null; tb: string | null; tab: BankTab | null };
const safe = (v: string | null) => (v && /^[a-z0-9-]{1,60}$/.test(v) ? v : null);
export function bankAt(search: string): BankAt {
  const q = new URLSearchParams(search);
  const tb = q.get("tb");
  const tab = q.get("tab");
  return {
    st: safe(q.get("st")),
    d: safe(q.get("d")),
    tb: tb && /^TMP\d{4}$/.test(tb) ? tb : null,
    tab: TABS.some((x) => x.id === tab) ? (tab as BankTab) : null,
  };
}
export function bankSearch(search: string, to: Partial<BankAt>): string {
  const q = new URLSearchParams(search);
  q.set("v", "tbank");
  for (const k of ["st", "d", "tb", "tab"] as const) {
    q.delete(k);
    if (to[k]) q.set(k, to[k]!);
  }
  return `?${q.toString()}`;
}
