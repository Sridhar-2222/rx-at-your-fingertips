// Temple Circles (/temple/space). First launched as "Sanatana AI" (issue #537, owner design pack 3 Dec 2026);
// renamed by the owner on 8 Dec 2026 ("Temple Doorway name"): the name carries no "AI" until an AI feature is live and used.
// Pure data and rules: the four doors on Home, one palette per screen, the demo text, support ticket ids and privacy-safe
// error notes. Tests: sanatana.test.ts.
import { ROLES } from "./role-shell";
import { TOPICS } from "./sanatana-topics";

export type View =
  | "home"
  | "temples"
  | "live"
  | "sadhana"
  | "seva"
  | "daily"
  | "special"
  | "pilgrimage"
  | "family"
  | "devotees"
  | "knowledge"
  | "others"
  | "membership"
  | "support"
  | "mahadev"
  | "pujari"
  | "mytemple"
  | "jeevana"
  | "sanatani"
  | "yatra"
  | "gudi"
  | "kshetras"
  | "tgroup"
  | "dgroups"
  | "ygroups"
  | "pgroup"
  | "circles"
  | "dharma"
  | "granthalu"
  | "yoga"
  | "astrology"
  | "palmistry"
  | "vastu"
  | "astronomy"
  | "panchangam"
  | "kbgroups"
  | "magudi"
  | "tbank"
  | "bpooja"
  | "bfest"
  | "bhist"
  | "bkids"
  | "blife"
  | "bgods";

export const VIEWS: View[] = [
  "home",
  "temples",
  "live",
  "sadhana",
  "seva",
  "daily",
  "special",
  "pilgrimage",
  "family",
  "devotees",
  "knowledge",
  "others",
  "membership",
  "support",
  "mahadev",
  "pujari",
  "mytemple",
  "jeevana",
  "sanatani",
  "yatra",
  "gudi",
  "kshetras",
  "tgroup",
  "dgroups",
  "ygroups",
  "pgroup",
  "circles",
  "dharma",
  "granthalu",
  "yoga",
  "astrology",
  "palmistry",
  "vastu",
  "astronomy",
  "panchangam",
  "kbgroups",
  "magudi",
  "tbank",
  "bpooja",
  "bfest",
  "bhist",
  "bkids",
  "blife",
  "bgods",
]; // the last seven: temple data bank (lib/temple-bank.ts, 1 Jan 2027) and the gods list (lib/temple-gods.ts, 2 Jan 2027)
export const viewFrom = (v: string | null): View =>
  (VIEWS as string[]).includes(v ?? "") ? (v as View) : "home";

export type Block = {
  id: View;
  icon: string;
  te: string;
  sub?: string;
  tone: "maroon" | "green" | "brown" | "teal";
};

/** The name on every screen (owner, 8 Dec 2026: "Temple Doorway name", then "Don't keep it గుడి వాకిలి. Remove. name it as temple circles"). */
export const BRAND = { en: "Temple Circles", te: "Temple Circles" } as const;

/** One entry inside a door: another screen of this page (view) or a separate page (href). */
export type DoorItem = { icon: string; te: string; sub?: string; view?: View; href?: string };
export type Door = Block & { items: DoorItem[] };

/** Home = four big doors (owner, 8 Dec 2026: "One Sanatani, one pilgrimage, one our temple, one Pujari zone, Pujari space").
 *  Every earlier Home button lives inside one of them. The Pujari door opens Pujari Space straight away. */
export const DOORS: Door[] = [
  // W4 (entry fix): the Pujari door comes first, so a Pujari arriving from the bot finds his space at once.
  { id: "pujari", icon: "🔱", te: "పూజారి స్పేస్", sub: "మీ గుడి నియంత్రణ", tone: "brown", items: [] },
  {
    id: "sanatani", icon: "🕉", te: "సనాతన ధర్మం", sub: "ధర్మం • జీవన విధానం • గ్రంథాలు", tone: "maroon",
    // Nine independent destinations, each opens its own subject (src/lib/sanatana-topics.ts).
    items: TOPICS.map((t) => ({ icon: "◦", te: t.te, view: t.id })),
  },
  {
    id: "yatra", icon: "🚩", te: "పుణ్యక్షేత్రాలు", tone: "green",
    // Owner spec 7578294937 §4 (10 Dec 2026): details, help from those who went, pilgrimage circles. Only what works is listed:
    // the traveller photo/experience upload ("వెళ్ళిన వారు") is not built, so it is not shown yet.
    items: [
      { icon: "⭐", te: "క్షేత్రాల వివరాలు", view: "kshetras" },
      // Temple Knowledge DB (12 Dec 2026): traditional lists, district circuits, maps, road routes; only checked rows are public.
      { icon: "🗺", te: "క్షేత్ర సముదాయాలు · మార్గాలు", sub: "జ్యోతిర్లింగాలు, శక్తి పీఠాలు, జిల్లాల వారీ", view: "kbgroups" },
      { icon: "🚩", te: "వెళ్ళిన వారి సహాయం", view: "pilgrimage" },
      { icon: "👣", te: "తీర్థయాత్ర సర్కిల్స్", view: "ygroups" },
      { icon: "🧭", te: "యాత్ర ప్రణాళిక", href: "/temple/yatra" }, // existing working page, kept reachable
    ],
  },
  {
    id: "gudi", icon: "🛕", te: "మన గుడి", sub: "దర్శనం · కార్యక్రమాలు · సేవలు", tone: "teal",
    items: [
      { icon: "🛕", te: "నా గుడి పేజీ", sub: "వివరాలు, ఫొటోలు, పూజారి వలయం", view: "temples" },
      { icon: "🙏", te: "ప్రార్థన", sub: "ప్రత్యక్ష దర్శనం", view: "live" },
      { icon: "🗓", te: "కార్యక్రమాలు", sub: "నిత్య సేవలు, ప్రకటనలు", view: "daily" },
      { icon: "🪔", te: "ప్రత్యేక, పవిత్ర ఘట్టాలు", view: "special" },
      { icon: "🧘", te: "యోగా · ధ్యానం · భజన", view: "sadhana" },
      { icon: "🤝", te: "సేవలు · దానం · ఫిర్యాదు", view: "seva" },
      { icon: "📷", te: "భక్తుల చిత్రాలు", view: "devotees" },
      { icon: "💬", te: "గుడి సమూహం", sub: "మీ గుడి భక్తులు, పూజారి — పోస్టులు", view: "tgroup" },
      { icon: "🔭", te: "ఖగోళం · జ్యోతిష్య సలహాదారులు", href: "/temple/jyotisha" }, // moved out of Sanatana (owner: no misrouting); still reachable
      { icon: "🪷", te: "సంప్రదింపులు", sub: "వాస్తు · జ్యోతిష్యం · ముహూర్తాలు", href: "/temple/consult" }, // same
      { icon: "🔱", te: "మహాదేవ్", view: "mahadev" }, // moved out of Sanatana (owner: no ritual box there); still reachable
      { icon: "🪔", te: "భక్తుల సమూహాలు", sub: "భజన, పారాయణం, సత్సంగం — ఎవరైనా చేరవచ్చు", view: "dgroups" },
    ],
  },
];
/** My Temple landing (owner 10 Dec 2026, confirmed in #7596243496): Pujari Vedika first, then details, programmes, darshan and the
 *  devotee–Pujari circle. Each row opens an existing screen with its own backend and permission checks; nothing new is claimed. */
DOORS.push({
  id: "mytemple", icon: "🛕", te: "మన దేవాలయం", tone: "teal",
  items: [
    { icon: "🔱", te: "పూజారి వేదిక", view: "pujari" },
    { icon: "🛕", te: "దేవాలయం వివరాలు", view: "temples" },
    { icon: "🪔", te: "ప్రత్యేక కార్యక్రమాలు", view: "special" },
    { icon: "🙏", te: "దర్శనం", view: "live" },
    { icon: "💬", te: "భక్తులు–పూజారి సర్కిల్స్", view: "tgroup" },
    // Owner, 12 Dec 2026: "complete the మా గుడి – మా దైవం – మా అనుభవాలు section".
    { icon: "🌼", te: "మా గుడి – మా దైవం – మా అనుభవాలు", view: "magudi" },
  ],
});
/** Circles door (owner, 10 Dec 2026): three sections only. నా సర్కిల్స్ opens the devotee groups until a dedicated "my circles" list exists. */
DOORS.push({
  id: "circles", icon: "⭕", te: "సర్కిల్స్", tone: "teal",
  items: [
    { icon: "🛕", te: "గుడి సర్కిల్స్", view: "tgroup" },
    { icon: "🚩", te: "యాత్ర సర్కిల్స్", view: "ygroups" },
    { icon: "🙂", te: "నా సర్కిల్స్", view: "dgroups" },
  ],
});

/** Temple Circles Home, revised design (owner via supervisor 7577631323 / 7577791430, 10 Dec 2026): exactly four boxes.
 *  `main` opens the box's feature directly; `small` are the only extra buttons (none for పుణ్యక్షేత్రాలు, సర్కిల్స్). */
/** Visual system for the revised Temple screens (owner spec via supervisor 7578294937, 10 Dec 2026). Vector icons only, no yellow. */
// Owner chose option C (terracotta + cream), 10 Dec 2026. Name kept so imports stay; values are terracotta/cream.
export const TEAL = { bg: "#C9613F", card: "#FDF1E3", inner: "#F3DFC9", icon: "#3B1A10" } as const;
/** App header name on Home (owner 10 Dec: just "Temple"). The WhatsApp bot text keeps "Temple Circles". */
export const HOME_TITLE = "Temple";
/** Shown small under the Home cards so the owner can read which build a phone is running (10 Dec 2026, stale-screen check). */
export const BUILD_STAMP = "Home build 10-Dec-E";
export type HomeTarget = { view?: View; href?: string };
export type HomeBox = { id: string; te: string; sub: string; main: HomeTarget; small: { te: string; to: HomeTarget }[] };
export const HOME_BOXES: HomeBox[] = [
  { id: "temple", te: "మన దేవాలయం", sub: "", main: { view: "mytemple" },
    small: [{ te: "ప్రత్యేక కార్యక్రమాలు", to: { view: "special" } }, { te: "దర్శనం", to: { view: "live" } }] },
  { id: "pilgrim", te: "పుణ్యక్షేత్రాలు", sub: "", main: { view: "yatra" }, small: [] },
  { id: "dharma", te: "సనాతన ధర్మం", sub: "", main: { view: "sanatani" },
    small: [
      { te: "యోగం & ధ్యానం", to: { view: "yoga" } },
      { te: "జ్యోతిష్య శాస్త్రం", to: { view: "astrology" } },
      { te: "హస్త సాముద్రికం", to: { view: "palmistry" } },
      { te: "వాస్తు శాస్త్రం", to: { view: "vastu" } },
    ] },
  { id: "circles", te: "సర్కిల్స్", sub: "", main: { view: "circles" },
    small: [{ te: "గుడి సర్కిల్స్", to: { view: "tgroup" } }, { te: "యాత్ర సర్కిల్స్", to: { view: "ygroups" } }, { te: "నా సర్కిల్స్", to: { view: "dgroups" } }] },
];

export const doorOf = (v: View): Door | undefined => DOORS.find((d) => d.id === v);
export const OTHERS_BLOCK: Block = { id: "others", icon: "✳", te: "ఇతర సేవలు", tone: "maroon" };

export type Palette = {
  bg: string;
  band: string;
  bandText: string;
  card: string;
  line: string;
  accent: string;
  accentText: string;
  text: string;
};

// Issue #537: no yellow theme; distinct palettes per screen; reduced gold glow.
// Owner 10 Dec 2026: one colour family on every Temple page (terracotta + cream, same as Home, option C). No yellow.
const TERRA: Palette = {
  bg: "#FDF1E3",
  band: "#C9613F",
  bandText: "#3B1A10",
  card: "#FFF8EE",
  line: "#E3C3A5",
  accent: "#B5502F",
  accentText: "#ffffff",
  text: "#3B1A10",
};
export const PALETTES: Record<
  "home" | "mahadev" | "pujari" | "darshan" | "programs" | "family" | "membership",
  Palette
> = {
  home: TERRA,
  mahadev: TERRA,
  pujari: TERRA,
  darshan: TERRA,
  programs: TERRA,
  family: TERRA,
  membership: TERRA,
};

export function paletteOf(v: View): Palette {
  if (v === "pujari" || v === "pgroup") return PALETTES.pujari;
  if (v === "mahadev") return PALETTES.mahadev;
  if (v === "live" || v === "temples" || v === "sadhana" || v === "gudi" || v === "kshetras" || v === "tgroup" || v === "dgroups" || v === "circles") return PALETTES.darshan;
  if (v === "daily" || v === "special" || v === "pilgrimage" || v === "yatra" || v === "ygroups" || v === "kbgroups" || v === "tbank") return PALETTES.programs;
  if (v === "magudi") return PALETTES.darshan;
  if (
    v === "family" ||
    v === "seva" ||
    v === "others" ||
    v === "devotees" ||
    v === "knowledge" ||
    v === "jeevana" ||
    v === "sanatani" ||
    v === "dharma" || v === "granthalu" || v === "yoga" || v === "astrology" || v === "palmistry" || v === "vastu" || v === "astronomy" || v === "panchangam" ||
    v === "bpooja" || v === "bfest" || v === "bhist" || v === "bkids" || v === "blife" || v === "bgods"
  )
    return PALETTES.family;
  if (v === "membership" || v === "support") return PALETTES.membership;
  return PALETTES.home;
}

export const TITLES: Record<View, string> = {
  home: BRAND.te,
  circles: "సర్కిల్స్",
  dharma: "ధర్మం",
  granthalu: "గ్రంథాలు",
  yoga: "యోగం & ధ్యానం",
  astrology: "జ్యోతిష్య శాస్త్రం",
  palmistry: "హస్త సాముద్రికం",
  vastu: "వాస్తు శాస్త్రం",
  astronomy: "ఖగోళ శాస్త్రం",
  panchangam: "పంచాంగం",
  temples: "ఆలయాలు",
  live: "ప్రత్యక్ష దర్శనం",
  sadhana: "గుడి / దైవ కార్య వేదిక",
  seva: "సేవలు · దానం · ఫిర్యాదు",
  daily: "నిత్య కార్యక్రమాలు",
  special: "ప్రత్యేక, పవిత్ర ఘట్టాలు",
  pilgrimage: "వెళ్ళిన వారి సహాయం",
  family: "Family Space",
  devotees: "భక్తుల చిత్రాలు",
  knowledge: "జ్ఞానం · శ్లోకాలు · కథలు",
  others: "ఇతర సేవలు",
  membership: "డెమో పేజీ",
  support: "సహాయం",
  mahadev: "మహాదేవ్",
  pujari: "పూజారి స్పేస్",
  jeevana: "జీవన విధానం",
  sanatani: "సనాతని",
  yatra: "పుణ్యక్షేత్రాలు",
  mytemple: "మన దేవాలయం",
  gudi: "మన గుడి",
  kshetras: "ప్రసిద్ధ క్షేత్రాలు",
  tgroup: "గుడి సమూహం",
  dgroups: "భక్తుల సమూహాలు",
  ygroups: "యాత్రా బృందాలు",
  pgroup: "పూజారుల సమూహం",
  kbgroups: "క్షేత్ర సముదాయాలు · మార్గాలు",
  magudi: "మా గుడి – మా దైవం – మా అనుభవాలు",
  tbank: "ఆలయాలు",
  bpooja: "నిత్య పూజ",
  bfest: "పండుగలు 2027",
  bhist: "ఆలయ చరిత్ర, కథలు",
  bkids: "పిల్లల కథలు",
  blife: "జీవన మార్గం",
  bgods: "దేవతలు · మహర్షులు · గురువులు",
};

// ---------- demo page text (EDIT HERE — the owner's one place for demo wording) ----------
// No fee, free period or payment is shown anywhere. Change the words below and nothing else needs touching.
export const DEMO_COPY = {
  homeTitle: "ℹ️ డెమో పేజీ",
  homeSub: "Temple Circles — ప్రయోగ దశ",
  pageTitle: "డెమో పేజీ",
  pageSub: "ఇది Temple Circles ప్రయోగ (డెమో) వెర్షన్",
  points: ["ప్రత్యక్ష దర్శనం", "ఆలయ సమాచారం", "కార్యక్రమాల సమాచారం", "ప్రాథమిక సేవలు"],
  note: "ఇది డెమో పేజీ. సేవలు, వివరాలు మారవచ్చు.",
  footer: "Temple Circles — డెమో వెర్షన్.",
} as const;

// ---------- support ----------
/** Short complaint id shown to the devotee, from the help row's uuid. */
export const ticketId = (uuid: string) => `SA-${uuid.replace(/-/g, "").slice(0, 8).toUpperCase()}`;

/** Privacy-safe error note: page, view and the error's kind only — never names, phones, keys or message text. */
export function errorNote(view: View, err: unknown, at: Date = new Date()): string {
  const kind = err instanceof Error ? err.name || "Error" : typeof err;
  const safeKind =
    String(kind)
      .replace(/[^A-Za-z]/g, "")
      .slice(0, 30) || "Error";
  return `పేజీ /temple/space · ${view} · ${safeKind} · ${at.toISOString().slice(0, 16)}Z`;
}

// ---------- other Bharose services (central role registry in role-shell.ts) ----------
export type Service = { te: string; en: string; href: string };
export const OTHER_SERVICES: Service[] = ROLES.filter((r) => r.id !== "devotee").map((r) => ({
  te: r.te,
  en: r.en,
  href: r.home,
}));

export const FAMILY_LINKS: Service[] = [
  { te: "కుటుంబ సభ్యుల సమాచారం", en: "Family", href: "/family" },
  { te: "పిల్లల కోసం", en: "Children (parent's OK first)", href: "/kids" },
  { te: "యువత కోసం", en: "Youngsters", href: "/circle" },
  { te: "ధార్మిక విద్యా పాఠాలు", en: "Learn & teach", href: "/learn-teach" },
  { te: "కుటుంబ హాళ్లు · కథలు", en: "Family halls", href: "/life" },
];

// ---------- voice-drafted announcements (issue #560: authorised admins dictate, then confirm before publishing) ----------
/** Splits one spoken announcement into a title (first sentence, at most 10 words / 80 letters) and details (the rest).
 *  Nothing is published from speech: the Pujari checks both fields and taps Publish. */
export function draftFromSpeech(heard: string): { title: string; body: string } {
  const s = heard.replace(/\s+/g, " ").trim();
  if (!s) return { title: "", body: "" };
  const cut = s.search(/[.!?।|]/);
  let title = cut > 0 ? s.slice(0, cut) : s;
  let rest = cut > 0 ? s.slice(cut + 1) : "";
  const words = title.split(" ");
  if (words.length > 10) { rest = `${words.slice(10).join(" ")} ${rest}`; title = words.slice(0, 10).join(" "); }
  if (title.length > 80) { rest = `${title.slice(80)} ${rest}`; title = title.slice(0, 80); }
  return { title: title.trim(), body: rest.trim() };
}

/** Reading screens (owner, 2 Jan 2027: what comes between and blocks the reading must go): the list starts at once, the header
 *  is one line, and the voice bar and location button come after the list. */
const READING: View[] = ["yatra", "sanatani", "tbank", "bgods", "bpooja", "bfest", "bhist", "bkids", "blife", "panchangam"];
export const isReading = (v: View) => READING.includes(v);
