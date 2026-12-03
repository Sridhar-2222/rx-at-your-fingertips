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
  | "kratuvulu"
  | "pandugalu"
  | "acharalu"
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
  "kratuvulu",
  "pandugalu",
  "acharalu",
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

/** The A-shaped doorway, top to bottom: apex, crossbar pair, leg pair. */
export const A_BLOCKS: Block[] = [
  { id: "temples", icon: "🛕", te: "ఆలయాలు", tone: "maroon" },
  { id: "live", icon: "🙏", te: "ప్రార్థన", sub: "ప్రత్యక్ష దర్శనం", tone: "maroon" },
  { id: "daily", icon: "🗓", te: "నిత్య కార్యక్రమాలు", tone: "green" },
  { id: "temples", icon: "⭐", te: "పుణ్యక్షేత్ర సమాచారం", tone: "teal" },
  { id: "pilgrimage", icon: "🪔", te: "తీర్థయాత్రలు సహాయం", tone: "maroon" },
];
/** Pillar at the right, top to bottom (owner, 3 Dec 2026: volunteers, donations and help are one tile). */
export const I_BLOCKS: Block[] = [
  { id: "seva", icon: "🤝", te: "సేవ · దానం · సహాయం", tone: "green" },
  { id: "knowledge", icon: "📖", te: "జ్ఞానం", tone: "brown" },
  { id: "sadhana", icon: "🛕", te: "గుడి / దైవ కార్య వేదిక", tone: "maroon" },
];
/** Full-width box under the row of three (owner, 3 Dec 2026: way of life moved off the heading). */
export const LIFE_BLOCK: Block = { id: "jeevana", icon: "🌿", te: "జీవన విధానం", tone: "brown" };
/** Row of three tiles under the board. */
export const ROW_BLOCKS: Block[] = [
  { id: "kratuvulu", icon: "🔥", te: "కృతువులు", tone: "maroon" },
  { id: "pandugalu", icon: "🏺", te: "పండుగలు", tone: "maroon" },
  { id: "acharalu", icon: "🐚", te: "ఆచారాలు", tone: "maroon" },
];
/** Other Bharose Services (central role registry): a pill beside Help, not a tile. */
/** Temple / divine works platform: yoga, meditation and bhajan programmes, live or recorded (owner, 3 Dec 2026). */
export const SADHANA_BLOCK: Block = I_BLOCKS[2]!;
/** Admin control panel button beside Mahadev · Pujari. */
export const ADMIN_BLOCK = { id: "pujari" as View, icon: "🛡", te: "అడ్మిన్" };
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
  "home" | "mahadev" | "darshan" | "programs" | "family" | "membership",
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
  if (v === "mahadev" || v === "pujari") return PALETTES.mahadev;
  if (v === "live" || v === "temples" || v === "sadhana") return PALETTES.darshan;
  if (v === "daily" || v === "special" || v === "pilgrimage" || v === "kratuvulu" || v === "pandugalu") return PALETTES.programs;
  if (v === "family" || v === "seva" || v === "others" || v === "devotees" || v === "knowledge" || v === "acharalu" || v === "jeevana")
    return PALETTES.family;
  if (v === "membership" || v === "support") return PALETTES.membership;
  return PALETTES.home;
}

export const TITLES: Record<View, string> = {
  home: "సనాతన AI",
  temples: "ఆలయాలు",
  live: "ప్రత్యక్ష దర్శనం",
  sadhana: "గుడి / దైవ కార్య వేదిక",
  seva: "సేవ · దానం · సహాయం",
  daily: "నిత్య కార్యక్రమాలు",
  special: "ప్రత్యేక కార్యక్రమాలు",
  pilgrimage: "తీర్థయాత్రల సహాయం",
  family: "Family Space",
  devotees: "విశ్వాసులు · స్నేహ వలయం",
  knowledge: "జ్ఞానం · శ్లోకాలు · కథలు",
  others: "ఇతర భరోసే సేవలు",
  membership: "సభ్యత్వ వివరాలు",
  support: "సహాయం",
  mahadev: "మహాదేవ్",
  pujari: "పూజారి నియంత్రణ",
  kratuvulu: "కృతువులు",
  pandugalu: "పండుగలు",
  acharalu: "ఆచారాలు",
  jeevana: "జీవన విధానం",
};

// ---------- membership (100 days free from registration, then ₹100 one time; payment stays off) ----------
export const DEMO_DAYS = 100;
export const LIFETIME_FEE_INR = 100;
/** Payment activation needs the owner's written approval (issue #537, design pack page 10). Keep false. */
export const PAYMENT_ACTIVE = false;

/** Exact footer copy from issue #537 — do not reword. */
export const FOOTER_COPY =
  "100 రోజులు ఉచితం · Demo Period; ఆ తర్వాత ₹100 ఒక్కసారి మాత్రమే — జీవితకాల సభ్యత్వం; సనాతన AI ప్రాథమిక సేవలకు మాత్రమే వర్తిస్తుంది.";

export type Membership = { day: number; daysLeft: number; ended: boolean; endsOn: string };

const DAY = 86_400_000;
const istDay = (ms: number) => Math.floor((ms + 5.5 * 3_600_000) / DAY);

/** Day 1 is the registration day (India time); the demo covers days 1..100. null when the date is unknown or bad. */
export function membershipOf(
  sinceIso: string | null | undefined,
  now: number = Date.now(),
): Membership | null {
  if (!sinceIso) return null;
  const since = Date.parse(sinceIso);
  if (!Number.isFinite(since) || since > now + DAY) return null;
  const day = istDay(now) - istDay(since) + 1;
  const lastDay = istDay(since) + DEMO_DAYS - 1;
  const endsOn = new Date(lastDay * DAY).toISOString().slice(0, 10);
  return {
    day: Math.max(1, day),
    daysLeft: Math.max(0, DEMO_DAYS - day + 1),
    ended: day > DEMO_DAYS,
    endsOn,
  };
}

export function membershipLine(m: Membership | null): string {
  if (!m) return "WhatsApp నుండి సైన్ ఇన్ అయిన రోజు నుండి 100 రోజులు లెక్కిస్తాం";
  if (m.ended)
    return "ఉచిత పరిచయ కాలం ముగిసింది — సభ్యత్వ చెల్లింపు ఇంకా ప్రారంభించలేదు, సేవలు కొనసాగుతాయి";
  return `ఉచిత పరిచయ కాలం: ${m.day}వ రోజు · ఇంకా ${m.daysLeft} రోజులు (చివరి రోజు ${m.endsOn})`;
}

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
