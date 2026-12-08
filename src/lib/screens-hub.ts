export const SCREENS = [
  { icon: "🧒", te: "పిల్లల ఆటలు", href: "/kids" },
  { icon: "🛕", te: "Temple Circles", href: "/temple/space" },
  { icon: "💼", te: "ఉద్యోగాలు", href: "/jobzone" },
  { icon: "📚", te: "నేర్చుకోండి, నేర్పండి", href: "/learn-teach" },
  { icon: "🛡️", te: "కుటుంబ భద్రత", href: "/family" },
  { icon: "🌸", te: "నా స్థలం", href: "/personal" },
] as const;

/** Older temple screens, kept working (bot links, Pujari and event pages use them) but out of the main menus. */
export const LIBRARY = [
  { icon: "🛕", te: "Temple Circles (పాత స్క్రీన్)", href: "/temple" },
  { icon: "🪔", te: "నిత్య భక్తి — ఇష్టదైవ ఫోటోలు, మంత్రం", href: "/temple?tab=nitya" },
] as const;
