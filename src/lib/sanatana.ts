// Sanatana AI first launch (issue #537, owner design pack 3 Dec 2026). Pure data and rules for /temple/space:
// the AI-shaped home (A and I made of real service buttons), one palette per screen, the 100-day demo count,
// the exact footer copy, support ticket ids and privacy-safe error notes. Tests: sanatana.test.ts.
import { ROLES } from "./role-shell";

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
  | "jeevana";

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
  "jeevana",
];
export const viewFrom = (v: string | null): View =>
  (VIEWS as string[]).includes(v ?? "") ? (v as View) : "home";

export type Block = {
  id: View;
  icon: string;
  te: string;
  sub?: string;
  tone: "maroon" | "green" | "brown" | "teal";
};

/** Owner, 5 Dec 2026: the home is the heading "సనాతన AI", then the temple shape at the extreme left with three stacked boxes and,
 *  to its right, two pillars side by side (జీవనం, జ్ఞానం). Top to bottom the temple holds: pilgrimage centres (nationwide search),
 *  pilgrimage help, our temple. */
export const TEMPLE_BLOCKS: Block[] = [
  { id: "temples", icon: "⭐", te: "పుణ్యక్షేత్రాలు", tone: "teal" },
  { id: "pilgrimage", icon: "🪔", te: "తీర్థయాత్రలు సహాయం", tone: "maroon" },
  { id: "sadhana", icon: "🛕", te: "మన గుడి", tone: "maroon" },
];
/** First pillar: way of life. */
export const LEFT_PILLAR: Block = { id: "jeevana", icon: "🌿", te: "జీవనం", tone: "brown" };
/** Second pillar: knowledge. */
export const RIGHT_PILLAR: Block = { id: "knowledge", icon: "📖", te: "జ్ఞానం", tone: "brown" };
/** Tiles under the board: every other service stays one tap away. */
export const ROW_BLOCKS: Block[] = [
  { id: "daily", icon: "🗓", te: "కార్యక్రమాలు", sub: "ప్రత్యక్ష సమాచారం", tone: "green" },
  { id: "live", icon: "🙏", te: "ప్రార్థన", sub: "ప్రత్యక్ష దర్శనం", tone: "maroon" },
  { id: "seva", icon: "🤝", te: "సేవలు / వాలంటీర్లు", tone: "green" },
  { id: "special", icon: "🪔", te: "ప్రత్యేక, పవిత్ర ఘట్టాలు", tone: "maroon" },
];
/** Other services (central role registry): a pill beside Help, not a tile. Owner (SX, 7 Dec 2026): only Bharose Store keeps the Bharose name. */
/** Temple / divine works platform: yoga, meditation and bhajan programmes, live or recorded (owner, 3 Dec 2026). */
export const SADHANA_BLOCK: Block = TEMPLE_BLOCKS[2]!;
/** The one Pujari Control button on Home (bug B3, 8 Dec 2026: "అడ్మిన్" and "మహాదేవ్ · పూజారి" both led there). */
export const ADMIN_BLOCK = { id: "pujari" as View, icon: "🛕", te: "పూజారి నియంత్రణ" };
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
export const PALETTES: Record<
  "home" | "mahadev" | "pujari" | "darshan" | "programs" | "family" | "membership",
  Palette
> = {
  home: {
    bg: "#efe9dd",
    band: "#5d6b55",
    bandText: "#f7f3ea",
    card: "#faf7f0",
    line: "#cdbfa3",
    accent: "#5d6b55",
    accentText: "#ffffff",
    text: "#2f2a22",
  },
  mahadev: {
    bg: "#0f1a30",
    band: "#16223d",
    bandText: "#e6ebf2",
    card: "#1c2a4a",
    line: "#3c4c6e",
    accent: "#c9d2de",
    accentText: "#0f1a30",
    text: "#e6ebf2",
  },
  // Pujari Control (bug B9, 8 Dec 2026): light, like every other screen; the owner asked for no dark screens (29 Nov).
  pujari: {
    bg: "#f8f1e7",
    band: "#7a3a14",
    bandText: "#fbefe2",
    card: "#fffaf3",
    line: "#dcc3a3",
    accent: "#9a4a1c",
    accentText: "#ffffff",
    text: "#3a2414",
  },
  darshan: {
    bg: "#f6eee8",
    band: "#5a1a22",
    bandText: "#f5e3d6",
    card: "#fffaf6",
    line: "#d9b39a",
    accent: "#a85d35",
    accentText: "#ffffff",
    text: "#3a1a1a",
  },
  programs: {
    bg: "#f4f6ef",
    band: "#14513e",
    bandText: "#f6f4ea",
    card: "#fdfcf7",
    line: "#bcd0c2",
    accent: "#14513e",
    accentText: "#ffffff",
    text: "#1d2e26",
  },
  family: {
    bg: "#f6ece7",
    band: "#7d4a45",
    bandText: "#fbf1ec",
    card: "#fffaf7",
    line: "#dfc2b9",
    accent: "#7d4a45",
    accentText: "#ffffff",
    text: "#3a2420",
  },
  membership: {
    bg: "#f3eee4",
    band: "#6e4b2a",
    bandText: "#fbf4e8",
    card: "#fffcf6",
    line: "#d8c3a2",
    accent: "#6e4b2a",
    accentText: "#ffffff",
    text: "#2f2418",
  },
};

export function paletteOf(v: View): Palette {
  if (v === "pujari") return PALETTES.pujari;
  if (v === "mahadev") return PALETTES.mahadev;
  if (v === "live" || v === "temples" || v === "sadhana") return PALETTES.darshan;
  if (v === "daily" || v === "special" || v === "pilgrimage") return PALETTES.programs;
  if (
    v === "family" ||
    v === "seva" ||
    v === "others" ||
    v === "devotees" ||
    v === "knowledge" ||
    v === "jeevana"
  )
    return PALETTES.family;
  if (v === "membership" || v === "support") return PALETTES.membership;
  return PALETTES.home;
}

export const TITLES: Record<View, string> = {
  home: "సనాతని AI",
  temples: "ఆలయాలు",
  live: "ప్రత్యక్ష దర్శనం",
  sadhana: "గుడి / దైవ కార్య వేదిక",
  seva: "సేవలు / వాలంటీర్లు",
  daily: "నిత్య కార్యక్రమాలు",
  special: "ప్రత్యేక, పవిత్ర ఘట్టాలు",
  pilgrimage: "తీర్థయాత్రల సహాయం",
  family: "Family Space",
  devotees: "విశ్వాసులు · స్నేహ వలయం",
  knowledge: "జ్ఞానం · శ్లోకాలు · కథలు",
  others: "ఇతర సేవలు",
  membership: "డెమో పేజీ",
  support: "సహాయం",
  mahadev: "మహాదేవ్",
  pujari: "పూజారి నియంత్రణ",
  jeevana: "జీవన విధానం",
};

// ---------- demo page text (EDIT HERE — the owner's one place for demo wording) ----------
// No fee, free period or payment is shown anywhere. Change the words below and nothing else needs touching.
export const DEMO_COPY = {
  homeTitle: "ℹ️ డెమో పేజీ",
  homeSub: "సనాతని AI — ప్రయోగ దశ",
  pageTitle: "డెమో పేజీ",
  pageSub: "ఇది సనాతని AI ప్రయోగ (డెమో) వెర్షన్",
  points: ["ప్రత్యక్ష దర్శనం", "ఆలయ సమాచారం", "కార్యక్రమాల సమాచారం", "ప్రాథమిక సేవలు"],
  note: "ఇది డెమో పేజీ. సేవలు, వివరాలు మారవచ్చు.",
  footer: "సనాతని AI — డెమో వెర్షన్.",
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
