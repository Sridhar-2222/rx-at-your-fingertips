// AI temple search (owner, 16 Dec 2026): "భారతదేశంలో ఏ ఆలయమైనా". Pure, browser-safe helpers; the server route is
// src/routes/api/temple-find.ts. Google's free AI with Google Search writes 5 short parts; we show the web sources,
// remove phone numbers (an AI can invent them) and always give the Google Maps route button for directions.

export const FIND_SECTIONS = [
  { key: "address", te: "చిరునామా", icon: "📍" },
  { key: "details", te: "ఆలయ వివరాలు", icon: "🛕" },
  { key: "history", te: "చరిత్ర", icon: "📜" },
  { key: "stay", te: "వసతి", icon: "🏨" },
  { key: "travel", te: "స్థానిక ప్రయాణం", icon: "🚌" },
] as const;
export type FindKey = (typeof FIND_SECTIONS)[number]["key"];
export type FindSection = { key: FindKey; te: string; icon: string; text: string };
export type FindAnswer = {
  name: string;
  mapQuery: string;
  sections: FindSection[];
  sources: { title: string; url: string }[];
  model: "first" | "second";
};

export const FIND_MAX_Q = 80;
/** A temple or place name: 2-80 characters, no phone numbers, no links, no medicine words. */
export function findQueryOk(q: string): boolean {
  const t = q.trim();
  return (
    t.length >= 2 &&
    t.length <= FIND_MAX_Q &&
    !/\d{6,}/.test(t) &&
    !/https?:|www\./i.test(t) &&
    !/tablet|capsule|syrup|medicine|మందు|మాత్ర/i.test(t)
  );
}

export function findPrompt(q: string): string {
  return [
    `A devotee asks about this Hindu temple in India: "${q.trim()}".`,
    "Use Google Search. Answer in simple, everyday Telugu (తెలుగు) for village people. Short sentences.",
    "Write exactly these lines and headings, nothing else:",
    "NAME: <temple name in Telugu> | <temple name, town, district, state in English>",
    "### చిరునామా",
    "<full address: village or town, district, state, PIN if known; 1-2 sentences>",
    "### ఆలయ వివరాలు",
    "<main deity, important festivals, darshan timings if an official source gives them; 2-4 sentences>",
    "### చరిత్ర",
    "<history and legend, who built it and when if known; 2-4 sentences>",
    "### వసతి",
    "<where pilgrims can stay: temple choultries / guest houses, nearby town with hotels; 2-3 sentences>",
    "### స్థానిక ప్రయాణం",
    "<nearest railway station, bus stand and airport with names, local autos/buses; 2-3 sentences. No turn-by-turn directions.>",
    "Rules: Only facts found in search results. If a part is not found, write: సమాచారం దొరకలేదు.",
    "No phone numbers. No prices unless an official source gives them. If the temple cannot be identified, write only: NOT_FOUND",
  ].join("\n");
}

/** Phone numbers can be wrong when an AI writes them: replaced by a pointer to the Google Maps listing. */
export const cleanFindText = (t: string) =>
  t
    .replace(/(\+91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b/g, "(ఫోన్ నంబర్ Google Maps లో చూడండి)")
    .replace(/\b0\d{2,4}[\s-]\d{6,8}\b/g, "(ఫోన్ నంబర్ Google Maps లో చూడండి)")
    .replace(/\*\*/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .trim();

/** Reads the model's text into the 5 parts. Returns null when the temple was not found or the shape is wrong. */
export function parseFind(
  text: string,
  fallbackQ: string,
): Omit<FindAnswer, "sources" | "model"> | null {
  if (/^\s*NOT_FOUND\s*$/m.test(text) && !/###/.test(text)) return null;
  const nameLine = text.match(/^\s*NAME:\s*(.+)$/m)?.[1] ?? "";
  const [te, en] = nameLine.split("|").map((s) => s.trim());
  const sections: FindSection[] = [];
  for (const s of FIND_SECTIONS) {
    const m = text.match(new RegExp(`###\\s*${s.te}\\s*\\n([\\s\\S]*?)(?=\\n###|$)`));
    const body = m?.[1] ? cleanFindText(m[1]) : "";
    sections.push({ ...s, text: body || "సమాచారం దొరకలేదు." });
  }
  if (sections.filter((s) => s.text !== "సమాచారం దొరకలేదు.").length < 2) return null;
  return { name: te || fallbackQ.trim(), mapQuery: en || te || fallbackQ.trim(), sections };
}

/** Directions always come from Google Maps (owner: compulsory), from where the phone is now. */
export const directionsUrl = (mapQuery: string) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(mapQuery)}`;
export const placeMapUrl = (mapQuery: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`;

export const FIND_ERR_TE: Record<string, string> = {
  quota:
    "ఈరోజు AI వెతుకుల పరిమితి అయిపోయింది. రేపు మళ్ళీ ప్రయత్నించండి, లేదా కింద Google బటన్ వాడండి.",
  not_configured: "AI వెతుకు ఇంకా ఆన్ కాలేదు. కింద Google బటన్ వాడండి.",
  not_found:
    'ఈ పేరుతో ఆలయం దొరకలేదు. ఊరి పేరుతో కలిపి మళ్ళీ చెప్పండి (ఉదా: "కొండగట్టు ఆంజనేయ స్వామి").',
  bad_input: "గుడి పేరు మాత్రమే రాయండి లేదా చెప్పండి.",
};
export const findErr = (code: string) =>
  FIND_ERR_TE[code] ??
  "ఇప్పుడు AI జవాబు రాలేదు. కాసేపాగి మళ్ళీ ప్రయత్నించండి, లేదా Google బటన్ వాడండి.";
