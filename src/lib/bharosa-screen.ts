// Patient opening screen data (owner, 7 Dec 2026). Pure data so the test can check every link.
// Rule: a tile links only to a screen that exists; anything else shows "Not built yet" with no link.

export const BHAROSA_TILES = [
  { id: "medicines", te: "మందులు", to: "/my-shops" },
  { id: "doctors", te: "డాక్టర్లు", to: "/doctors" },
  { id: "hospitals", te: "హాస్పిటల్స్ & ల్యాబ్స్", to: "/directory" },
  { id: "emergency", te: "అత్యవసర సేవలు", to: "/transport" },
  { id: "surgical", te: "సర్జికల్ వస్తువులు", to: null },
  { id: "home-care", te: "ఇంటి వద్ద సేవలు", to: null },
] as const;

export const BHAROSA_NAV = [
  { label: "Home", to: "/bharosa" },
  { label: "Requests", to: "/patient-orders" },
  { label: "Records", to: "/my-records" },
  { label: "My Space", to: "/my-health" },
] as const;
