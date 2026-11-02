export const patientHomeUi = {
  search: { en: "Find medicine, hospital or emergency service", te: "మందు, ఆసుపత్రి లేదా అత్యవసర సేవ వెతకండి" },
  placeholder: { en: "Medicine, hospital, emergency…", te: "మందు, ఆసుపత్రి, అత్యవసరం…" },
  googleShortcut: { en: "Google Search", te: "Googleలో వెతకండి" },
  chatgptShortcut: { en: "ChatGPT (OpenAI)", te: "ChatGPT (OpenAI)" },
  externalSearchNote: { en: "Opens Google or ChatGPT in a separate tab.", te: "Google లేదా ChatGPT వేరే ట్యాబ్‌లో తెరుచుకుంటుంది." },
  upload: { en: "Upload prescription / report", te: "ప్రిస్క్రిప్షన్ / రిపోర్ట్ అప్‌లోడ్" },
  more: { en: "More / help", te: "మరిన్ని / సహాయం" },
  medicine: { en: "Medicine — Google results", te: "మందు — Google ఫలితాలు" },
  hospital: { en: "Hospitals — app directory", te: "ఆసుపత్రులు — యాప్ జాబితా" },
  emergency: { en: "Emergency — directory & helplines", te: "అత్యవసరం — జాబితా & హెల్ప్‌లైన్లు" },
  source: { en: "Google results are not verified stock or medical advice. Directory listings keep their own verification labels; call to confirm.", te: "Google ఫలితాలు నిర్ధారించిన స్టాక్ లేదా వైద్య సలహా కాదు. జాబితాల్లో నిర్ధారణ గుర్తులు చూడండి; ఫోన్ చేసి నిర్ధారించుకోండి." },
  assistance: { en: "Your chemist can help choose a file on your phone. It stays in your private space with your consent.", te: "మీ ఫోన్‌లో ఫైల్ ఎంచుకోవడానికి కెమిస్ట్ సహాయం చేయవచ్చు. మీ అనుమతితో అది మీ ప్రైవేట్ స్థలంలో ఉంటుంది." },
};

/** Plain external access: never append a patient's query or details. */
export const patientSearchShortcuts = {
  google: "https://www.google.com/",
  chatgpt: "https://chatgpt.com/",
} as const;

/** Keep useful names/towns, but don't filter out all listings for a category-only request. */
export function directoryQuery(query: string): string {
  return query.trim().replace(/\b(?:hospital[s]?|emergency|service[s]?|ambulance|blood bank|find|search|for)\b|ఆసుపత్రులు|ఆసుపత్రి|అత్యవసర సేవ|అత్యవసరం|అంబులెన్స్|వెతకండి/gi, " ").replace(/\s+/g, " ").trim().slice(0, 200);
}

/**
 * Outside medicine web search gets only medicine name / strength words (#61): emails, long digit runs
 * (phone, Aadhaar, record numbers) and personal words are dropped, and the length is capped.
 */
export function medicineOnlyQuery(query: string): string {
  return query
    .replace(/\S+@\S+/g, " ")
    .replace(/\+?\d[\d\s-]{4,}\d/g, " ")
    .replace(/\b(?:my|me|i|am|for|patient|name|age|aged|years?|old|mr|mrs|ms|dr|son|wife|husband|mother|father|phone|mobile|address)\b|నా|నేను|పేరు|వయస్సు|రోగి|ఫోన్/gi, " ")
    .replace(/[^\p{L}\p{N}\s.%/+-]/gu, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 8)
    .join(" ")
    .slice(0, 80);
}

/** Patient accounts have one home; staff workspace entry remains unchanged. */
export function usesPatientHome(accountType: string | null | undefined, memberships: number, skipped: boolean): boolean {
  return accountType === "patient" || (!accountType && memberships === 0 && skipped);
}