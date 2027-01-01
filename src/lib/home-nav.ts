// Independent Chemist AI and Hospital AI home screens (owner job card, 6 Dec 2026, Phase 2).
// Same rule as work-nav.ts: a tile is "live" only when its page exists AND stays open in bot-only mode;
// "planned" tiles are inert, marked "త్వరలో", and shown only with ?demo=1. Nothing existing is changed or removed.
// home-nav.test.ts checks every live tile against the route tree and pageStays().
export type HomeStatus = "live" | "planned";
export type HomeTile = { id: string; te: string; en: string; href: string; status: HomeStatus; sub?: string };

export const CHEMIST_TILES: HomeTile[] = [
  // 31 Dec 2026 (owner): Tech Book, the companion and exception layer beside eVitalRx billing.
  { id: "techbook", te: "టెక్ బుక్", en: "Tech Book", href: "/tech-book", status: "live", sub: "Papers · Shortage · Expiry" },
  // 21 Dec 2026 (owner "Join them"): the Fingertip AI Store Pharmacy Pack chemist home.
  { id: "pack", te: "ఫార్మసీ ప్యాక్", en: "Pharmacy Pack", href: "/pharmacy-pack", status: "live", sub: "Stock · Expiry · Shortage · Bills" },
  { id: "customers", te: "కస్టమర్లు", en: "Customers", href: "/rx-desk/patients", status: "live" },
  { id: "sales", te: "అమ్మకాలు", en: "Sales", href: "/rx-desk/goal/sales", status: "live" },
  { id: "inventory", te: "స్టాక్ & షార్టేజ్ బుక్", en: "Inventory and shortage book", href: "/shortages", status: "live" },
  { id: "accounts", te: "లెక్కలు", en: "Accounts", href: "/rx-desk/money", status: "live" },
  { id: "tools", te: "నా టూల్స్", en: "My tools", href: "/rx-desk/tools", status: "live" },
  { id: "pharmacy", te: "నా ఫార్మసీ", en: "My pharmacy", href: "/rx-desk/shop-ai", status: "live" },
  { id: "vault", te: "భరోసే స్టోర్", en: "Bharose Store", href: "/vault/r/chemist", status: "live" },
  { id: "connect", te: "ఫార్మా కనెక్టివిటీ", en: "Pharma connectivity", href: "/pharma-connect", status: "planned", sub: "Distributor · Chemist · Patient" },
];

export const HOSPITAL_TILES: HomeTile[] = [
  { id: "vault", te: "భరోసే స్టోర్", en: "Bharose Store", href: "/vault/r/hospital", status: "live" },
  { id: "emergency", te: "అత్యవసర సిబ్బంది & నియామకం", en: "Emergency staff and recruitment", href: "/jobzone/employer", status: "planned", sub: "Emergency roster · recruitment" },
  { id: "circles", te: "డిపార్ట్‌మెంట్ సర్కిల్స్", en: "Department circles", href: "/circle", status: "live" },
  { id: "hvault", te: "హాస్పిటల్ భరోసే స్టోర్", en: "Hospital Bharose Store", href: "/hospital-vault", status: "planned", sub: "Employee codes · revisions" },
  { id: "register", te: "వాయిస్ రిజిస్ట్రేషన్", en: "Voice registration", href: "/hospital-register", status: "planned" },
];

export const visibleTiles = (items: HomeTile[], demo: boolean) => items.filter((i) => i.status === "live" || demo);
