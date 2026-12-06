// Role screens (owner job card, 2 Dec 2026: "ALL ROLE SCREEN REDESIGN"). One colour theme per role, the same four
// navigation buttons everywhere (Back, Home, Switch role, WhatsApp), Telugu + English labels, and a voice button that
// reads the page aloud and opens a button by its spoken name. Pure data and rules only (tests: role-shell.test.ts).
import { WHATSAPP_BOT_NUMBER } from "./launch-flags";

export type RoleId = "driver" | "passenger" | "seeker" | "employer" | "kids" | "youth" | "devotee" | "parents" | "parentkids" | "life";

export type Theme = {
  /** page background */ bg: string;
  /** header band background */ band: string;
  /** text on the band */ bandText: string;
  /** main action colour */ accent: string;
  /** text on the main action */ accentText: string;
  /** second colour for tiles */ second: string;
  /** text on light surfaces */ text: string;
};

// Owner's colour list (job card section 1). Dark colours are only for the header band; buttons stay large and bright.
export const THEMES: Record<RoleId, Theme> = {
  driver: { bg: "#f4f4f1", band: "#23262b", bandText: "#ffffff", accent: "#ffc812", accentText: "#1c1d20", second: "#22a06b", text: "#1c1d20" },
  passenger: { bg: "#eef7f8", band: "#10294a", bandText: "#ffffff", accent: "#19c3b8", accentText: "#062b33", second: "#ffcf26", text: "#0f2340" },
  seeker: { bg: "#f2f8ec", band: "#0f4d32", bandText: "#ffffff", accent: "#a3e635", accentText: "#123b10", second: "#22a06b", text: "#12301f" },
  employer: { bg: "#f6f1fb", band: "#4b1f78", bandText: "#ffffff", accent: "#ff8a1f", accentText: "#2a1200", second: "#8b5cf6", text: "#2a1440" },
  kids: { bg: "#e3f4ff", band: "#ff6b57", bandText: "#ffffff", accent: "#7c3aed", accentText: "#ffffff", second: "#5ec2f2", text: "#1f2a37" },
  youth: { bg: "#f5f0ff", band: "#3b1a78", bandText: "#ffffff", accent: "#10b981", accentText: "#06281d", second: "#ff6b57", text: "#1c1233" },
  devotee: { bg: "#fff7ea", band: "#6b1420", bandText: "#ffe7a8", accent: "#ff9933", accentText: "#3b1205", second: "#d4a017", text: "#3b1205" },
  parents: { bg: "#f3f1fb", band: "#1b2a4a", bandText: "#ffffff", accent: "#c8b8ff", accentText: "#1b2a4a", second: "#e2554b", text: "#1b2a4a" },
  life: { bg: "#fbf4ee", band: "#7a3b52", bandText: "#ffffff", accent: "#f4a261", accentText: "#2f1420", second: "#7cc6b8", text: "#2f1420" },
  parentkids: { bg: "#fbf3ea", band: "#f4c7a1", bandText: "#3e2f22", accent: "#6a9f7a", accentText: "#ffffff", second: "#f2c6cf", text: "#3e2f22" },
};

export type Role = { id: RoleId; te: string; en: string; home: string; chat: string };

/** Every role and its own home screen. `chat` is the WhatsApp word that opens the same role in the bot. */
export const ROLES: Role[] = [
  { id: "driver", te: "ఆటో డ్రైవర్", en: "Auto driver", home: "/driver", chat: "DRIVER" },
  { id: "passenger", te: "ప్రయాణికుడు", en: "Passenger", home: "/passenger", chat: "AUTO" },
  { id: "seeker", te: "భరోసే జాబ్స్", en: "Bharose Jobs", home: "/jobzone/seeker", chat: "JOBS" },
  { id: "employer", te: "భరోసే ఎంప్లాయర్స్", en: "Bharose Employers", home: "/jobzone/employer", chat: "POST JOB" },
  { id: "kids", te: "పిల్లలు", en: "Children", home: "/kids", chat: "KIDS" },
  { id: "youth", te: "భరోసే సర్కిల్స్", en: "Bharose Circles", home: "/circles", chat: "CIRCLES" },
  { id: "devotee", te: "సనాతని AI — ఆలయం", en: "Sanatani AI — Temple", home: "/temple/space", chat: "TEMPLE" },
  { id: "parents", te: "కుటుంబం", en: "Parents & family", home: "/family", chat: "Hi" },
  { id: "life", te: "జీవితం — కుటుంబ హాళ్లు", en: "Life — Family Halls", home: "/life", chat: "Hi" },
  { id: "parentkids", te: "పిల్లల తల్లిదండ్రులు", en: "Parents with children", home: "/kids?s=parent", chat: "KIDS" },
];

/** Auto service is paused (needs RTA permission). Pages and data stay; only menus hide these roles. */
export const PAUSED_ROLES: RoleId[] = ["driver", "passenger"];

export const roleOf = (id: RoleId): Role => ROLES.find((r) => r.id === id)!;
export const SWITCH_ROLE = "/screens";
export const chatLink = (word: string) => `https://wa.me/${WHATSAPP_BOT_NUMBER}?text=${encodeURIComponent(word)}`;

/** A spoken phrase → the one tile it names, or null. Matches Telugu or English labels; a tie is no match. */
export function matchTile<T extends { te: string; en: string }>(heard: string, tiles: T[]): T | null {
  const norm = (s: string) => s.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{M}\p{N} ]+/gu, " ").replace(/\s+/g, " ").trim();
  const h = norm(heard);
  if (!h) return null;
  const score = (t: T) => {
    let best = 0;
    for (const label of [t.te, t.en]) {
      const l = norm(label);
      if (!l) continue;
      if (h === l) best = Math.max(best, 3);
      else if (h.includes(l) || l.includes(h)) best = Math.max(best, 2);
      else if (l.split(" ").some((w) => w.length > 2 && h.split(" ").includes(w))) best = Math.max(best, 1);
    }
    return best;
  };
  const ranked = tiles.map((t) => ({ t, s: score(t) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s);
  if (!ranked.length) return null;
  if (ranked.length > 1 && ranked[0]!.s === ranked[1]!.s) return null;
  return ranked[0]!.t;
}
