// Bharosa AI work home (owner master rebuild, 6 Dec 2026). One list drives the home screen and the bottom tabs.
// Rule from the owner: no dead buttons or placeholders in production. A tile is "live" only when its page exists and
// works; "planned" tiles are hidden from everyone and shown (inert, marked) only in demo mode (/work?demo=1).
// work-nav.test.ts checks that every live tile points at a real route.
export type NavStatus = "live" | "planned";
export type NavItem = { id: string; te: string; en: string; href: string; status: NavStatus; sub?: string };

export const COMMON: NavItem[] = [
  { id: "voice", te: "మాట్లాడండి", en: "Voice", href: "/work/voice", status: "planned" },
  { id: "location", te: "లైవ్ లొకేషన్", en: "Live location", href: "/work/location", status: "planned" },
];

export const DOORS: NavItem[] = [
  { id: "seeker", te: "ఉద్యోగం కావాలి", en: "I need a job", href: "/jobzone/seeker", status: "live" },
  { id: "employer", te: "ఉద్యోగులు కావాలి", en: "I want to hire", href: "/jobzone/employer", status: "live" },
];

export const PILLARS: NavItem[] = [
  { id: "emergency", te: "అత్యవసర ఉపాధి", en: "Emergency employment", href: "/work/emergency", status: "planned" },
  { id: "temporary", te: "టెంపరరీ ఉద్యోగాలు", en: "Temporary jobs", href: "/work/temporary", status: "planned" },
  { id: "business", te: "వ్యాపార సహాయం", en: "Business support", href: "/work/business", status: "planned" },
  { id: "circles", te: "ఆశ్చర్యం & వినోదం", en: "Your circle", href: "/work/circles", status: "planned", sub: "మీ సర్కిల్‌లోనే" },
];

export const TABS: NavItem[] = [
  { id: "home", te: "హోమ్", en: "Home", href: "/work", status: "live" },
  { id: "ai", te: "My AI", en: "My AI", href: "/work/ai", status: "planned" },
  { id: "earnings", te: "సంపాదన", en: "My earnings", href: "/jobzone/earnings", status: "live" },
  { id: "vault", te: "Bharose Store", en: "My Bharose Store", href: "/work/vault", status: "planned" },
  { id: "profile", te: "ప్రొఫైల్", en: "My profile", href: "/work/profile", status: "planned" },
];

export const ALL_ITEMS: NavItem[] = [...COMMON, ...DOORS, ...PILLARS, ...TABS];
/** What a person sees: live items always, planned ones only in demo mode. */
export const visible = (items: NavItem[], demo: boolean): NavItem[] => items.filter((i) => i.status === "live" || demo);
