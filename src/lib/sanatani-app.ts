// AI for Sanatani app tools (issue #593). Pure rules, no network: in-app sign-in from a pasted WhatsApp link,
// Telugu-first elder voice commands that map to REAL screens/actions of the temple space, consent-based location text,
// and the download hand-off used inside the Android app. Tests: sanatani-app.test.ts.
import type { View } from "./sanatana";

/** The one-time Temple Doorway code inside a pasted WhatsApp link (…/temple/space?c=<24 hex>) or a bare code. */
export function codeFromPaste(text: string): string | null {
  const t = (text ?? "").trim().toLowerCase();
  const m = t.match(/[?&]c=([0-9a-f]{24})(?![0-9a-f])/) ?? t.match(/^([0-9a-f]{24})$/);
  return m ? m[1]! : null;
}

export type VoiceAction =
  | { kind: "view"; view: View }
  | { kind: "location" }
  | { kind: "signin" }
  | { kind: "call108" }
  | { kind: "consult" }
  | { kind: "back" }
  | { kind: "mahadev"; sub: "jyotirlinga" | "panchabhuta" | "festivals" }
  | { kind: "sky" }
  | { kind: "stop" };

// Order matters: the first rule whose word appears wins, so specific words come before general ones.
// Each word list: Telugu (with and without common sandhi forms), then English/transliterated words elders use.
const RULES: { words: string[]; action: VoiceAction }[] = [
  { words: ["108", "అంబులెన్స్", "అత్యవసర", "ఆపద", "ఎమర్జెన్సీ", "ambulance", "emergency"], action: { kind: "call108" } },
  { words: ["ఆపు", "ఆపండి", "చాలు", "stop"], action: { kind: "stop" } },
  // Specific names before general words (reviewer, 9 Dec 2026): these must beat "శంకర", "చంద్ర", "సూర్య".
  { words: ["శంకరాచార్య", "శంకరాభరణం"], action: { kind: "view", view: "knowledge" } },
  { words: ["సూర్య నమస్కార", "surya namaskar"], action: { kind: "view", view: "sadhana" } },
  { words: ["చంద్రశేఖర", "రామలింగేశ్వర", "మల్లికార్జున", "సోమేశ్వర"], action: { kind: "view", view: "mahadev" } },
  // Mahadev sub-pages and astronomy first (9 Dec 2026, reviewer's 42-phrase table): specific Shiva words before generic ones.
  { words: ["జ్యోతిర్లింగ", "jyotirlinga", "jyotirling"], action: { kind: "mahadev", sub: "jyotirlinga" } },
  { words: ["పంచభూత", "panchabhuta", "panchabhoota"], action: { kind: "mahadev", sub: "panchabhuta" } },
  { words: ["శివరాత్రి", "కార్తీక", "shivaratri", "shivratri", "karthika", "karthikam"], action: { kind: "mahadev", sub: "festivals" } },
  { words: ["ఈశ్వర", "శంకర", "పరమేశ్వర", "నటరాజ", "లింగం", "అభిషేక", "abhishekam", "natraj"], action: { kind: "view", view: "mahadev" } },
  { words: ["సూర్యుడు", "చంద్రుడు", "చంద్ర", "సూర్య", "తిథి", "నక్షత్ర", "రాహుకాలం", "ఖగోళ", "అమావాస్య", "పౌర్ణమి", "ఆకాశం", "sunrise", "sunset", "moon", "tithi", "nakshatra", "astronomy", "sky"], action: { kind: "sky" } },
  { words: ["లొకేషన్", "స్థానం", "నేను ఎక్కడ", "location", "where am i"], action: { kind: "location" } },
  { words: ["సైన్ ఇన్", "లాగిన్", "సైనిన్", "sign in", "login", "log in"], action: { kind: "signin" } },
  { words: ["సంప్రదింపు", "సలహాదారు", "వాస్తు", "జ్యోతిష", "జాతకం", "ముహూర్త", "పంచాంగ", "consult", "consultation", "astrology", "vastu", "muhurtham"], action: { kind: "consult" } },
  { words: ["పూజారి", "అర్చక", "అర్చకుడు", "pujari", "priest", "archaka"], action: { kind: "view", view: "pujari" } },
  // owner-listed Knowledge words go before "darshan" because "షడ్దర్శనం" contains it (found 9 Dec 2026)
  { words: ["షడ్దర్శన", "భగవద్గీత", "పురాణ", "ఇతిహాస", "రామాయణ", "మహాభారత"], action: { kind: "view", view: "knowledge" } },
  { words: ["లైవ్", "ప్రత్యక్ష", "దర్శనం", "live", "darshan"], action: { kind: "view", view: "live" } },
  { words: ["యాత్ర", "తీర్థ", "pilgrimage", "yatra"], action: { kind: "view", view: "pilgrimage" } },
  { words: ["ప్రత్యేక", "ఉత్సవ", "పండుగ", "festival", "special"], action: { kind: "view", view: "special" } },
  { words: ["నిత్య", "రోజువారీ", "ఈరోజు", "daily", "today"], action: { kind: "view", view: "daily" } },
  { words: ["సేవ", "వాలంటీర్", "అన్నదానం", "seva", "volunteer"], action: { kind: "view", view: "seva" } },
  { words: ["జ్ఞాన", "శ్లోక", "కథ", "పుస్తక", "గ్రంథ", "knowledge", "library", "sloka", "shloka", "story"], action: { kind: "view", view: "knowledge" } },
  { words: ["కుటుంబ", "family"], action: { kind: "view", view: "family" } },
  { words: ["భక్తులు", "స్నేహ", "విశ్వాసులు", "devotees", "friends", "circle"], action: { kind: "view", view: "devotees" } },
  // Shiva words go before the general prayer words so "శివ పూజ" opens Mahadev
  { words: ["మహాదేవ", "శివ", "mahadev", "shiva"], action: { kind: "view", view: "mahadev" } },
  { words: ["ప్రార్థన", "జపం", "పూజ", "వేదిక", "prayer", "japa", "pooja", "puja"], action: { kind: "view", view: "sadhana" } },
  { words: ["జీవన", "ఆనంద", "jeevana", "ananda"], action: { kind: "view", view: "jeevana" } },
  { words: ["ఆలయాలు", "ఆలయం", "గుడి", "దేవాలయ", "temple", "temples"], action: { kind: "view", view: "temples" } },
  { words: ["సహాయం", "ఫిర్యాదు", "help", "complaint", "support"], action: { kind: "view", view: "support" } },
  { words: ["హోమ్", "మొదటి పేజీ", "ముందు పేజీ", "home"], action: { kind: "view", view: "home" } },
  { words: ["వెనక్కి", "వెనుకకు", "back", "go back"], action: { kind: "back" } },
];

/** One clear action for the spoken words, else null (the screen then shows "not understood", never guesses). */
export function voiceAction(heard: string): VoiceAction | null {
  const t = ` ${(heard ?? "").toLowerCase().replace(/[.,!?।]/g, " ").replace(/\s+/g, " ").trim()} `;
  if (t.trim().length === 0) return null;
  for (const r of RULES) {
    if (r.words.some((w) => (/^[a-z0-9 ]+$/.test(w) ? t.includes(` ${w} `) || t.includes(` ${w}s `) : t.includes(w)))) return r.action;
  }
  return null;
}

/** What the voice button says back before doing it (Telugu, short, for elders). */
export function voiceSayBack(a: VoiceAction, titles: Record<View, string>): string {
  switch (a.kind) {
    case "view": return `${titles[a.view]} తెరుస్తున్నాను`;
    case "location": return "మీ స్థానం పంచుకోవాలా? బటన్ నొక్కండి";
    case "signin": return "సైన్ ఇన్ తెరుస్తున్నాను";
    case "call108": return "108 కి కాల్ చేయడానికి బటన్ నొక్కండి";
    case "consult": return "సంప్రదింపులు తెరుస్తున్నాను";
    case "back": return "వెనక్కి వెళ్తున్నాను";
    case "mahadev": return "మహాదేవ్ పేజీ తెరుస్తున్నాను";
    case "sky": return "ఖగోళ పేజీ తెరుస్తున్నాను";
    case "stop": return "సరే, ఆపాను";
  }
}

/** Location text the devotee chooses to send (rounded to ~10 m; nothing is stored by the app). */
export function locationText(lat: number, lng: number): string {
  const r = (n: number) => Math.round(n * 1e4) / 1e4;
  return `నా స్థానం / My location: https://www.google.com/maps?q=${r(lat)},${r(lng)}`;
}

/** Live location ends by itself; the devotee picks how long. */
export const LIVE_SHARE_MINUTES = [15, 60, 240] as const;

type CapacitorBridge = { isNativePlatform?: () => boolean };
/** True inside the Android/iPhone app shell (Capacitor), false in a browser. */
export function inApp(): boolean {
  const cap = (globalThis as { Capacitor?: CapacitorBridge }).Capacitor;
  return !!cap?.isNativePlatform?.();
}

/** Save a permitted file: a normal browser downloads it; inside the app (whose web view cannot download)
 *  the phone's Share sheet offers Save to Files / Drive / WhatsApp. Returns how it was handed over. */
export async function saveFile(blob: Blob, name: string): Promise<"download" | "share" | "failed"> {
  const safe = name.replace(/[^\p{L}\p{N}._ -]/gu, "_").slice(0, 80) || "file";
  if (inApp()) {
    try {
      const file = new File([blob], safe, { type: blob.type || "application/octet-stream" });
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
      if (nav.share && (!nav.canShare || nav.canShare({ files: [file] }))) { await nav.share({ files: [file], title: safe }); return "share"; }
    } catch { /* fall through to download */ }
  }
  try {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = safe; a.rel = "noopener";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
    return "download";
  } catch {
    return "failed";
  }
}
