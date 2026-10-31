// Home-page web search: typed or spoken words open Google results in a new tab. Free, no key, nothing stored.
// A chip narrows the search to one business vertical by adding a context word (e.g. "doctor near me").
type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export type Vertical = "all" | "medicine" | "doctor" | "hospital" | "pharmacy" | "lab" | "distributor";
export const VERTICALS: { id: Vertical; label: T; context: string }[] = [
  { id: "all", label: p("All", "అన్నీ"), context: "" },
  { id: "medicine", label: p("Medicine", "మందు"), context: "medicine" },
  { id: "doctor", label: p("Doctor", "డాక్టర్"), context: "doctor near me" },
  { id: "hospital", label: p("Hospital", "ఆసుపత్రి"), context: "hospital near me" },
  { id: "pharmacy", label: p("Medical shop", "మెడికల్ షాప్"), context: "medical shop near me" },
  { id: "lab", label: p("Lab test", "ల్యాబ్ పరీక్ష"), context: "diagnostic lab near me" },
  { id: "distributor", label: p("Distributor", "డిస్ట్రిబ్యూటర్"), context: "pharma distributor" },
];

/** Google results URL, or null when there is nothing to search. */
export function googleSearchUrl(query: string, vertical: Vertical = "all"): string | null {
  const q = query.replace(/\s+/g, " ").trim().slice(0, 200);
  if (!q) return null;
  const ctx = VERTICALS.find((v) => v.id === vertical)?.context ?? "";
  const full = ctx && !q.toLowerCase().includes(ctx.split(" ")[0]!) ? `${q} ${ctx}` : q;
  return `https://www.google.com/search?q=${encodeURIComponent(full)}`;
}

/** Speech language for the app language (Telugu first). */
export const speechLang = (lang: "te" | "en") => (lang === "te" ? "te-IN" : "en-IN");

/** Languages the mic can listen in. Labels are shown in their own script. */
export const VOICE_LANGS = [
  { code: "te-IN", label: "తెలుగు" },
  { code: "en-IN", label: "English" },
  { code: "hi-IN", label: "हिन्दी" },
  { code: "ur-IN", label: "اردو" },
] as const;
export type VoiceLang = (typeof VOICE_LANGS)[number]["code"];
export function isVoiceLang(v: unknown): v is VoiceLang {
  return VOICE_LANGS.some((l) => l.code === v);
}

export const wsUi = {
  label: p("Search the web", "వెబ్‌లో వెతకండి"),
  placeholder: p("Type or tap the mic: medicine, doctor, hospital…", "టైప్ చేయండి లేదా మైక్ నొక్కండి: మందు, డాక్టర్, ఆసుపత్రి…"),
  search: p("Search", "వెతకండి"),
  mic: p("Speak to search", "మాట్లాడి వెతకండి"),
  voiceLang: p("Voice language", "మాట్లాడే భాష"),
  listening: p("Listening… speak now", "వింటోంది… ఇప్పుడు మాట్లాడండి"),
  noVoice: p("Voice search is not available in this browser. Use the keyboard's mic key instead.", "ఈ బ్రౌజర్‌లో వాయిస్ సెర్చ్ లేదు. కీబోర్డ్‌లోని మైక్ బటన్ వాడండి."),
  voiceFailed: p("Didn't catch that. Tap the mic and try again.", "వినిపించలేదు. మైక్ నొక్కి మళ్ళీ ప్రయత్నించండి."),
  note: p("Opens Google. Use the back button to return. Rx Fingertip does not save what you search.", "Google తెరుచుకుంటుంది. తిరిగి రావడానికి వెనుక బటన్ నొక్కండి. మీరు వెతికింది Rx Fingertip సేవ్ చేయదు."),
};
