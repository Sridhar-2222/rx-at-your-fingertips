// Language registry + detection + switching for the Universal Voice Engine (issue #576).
// Telugu, Hindi and English have equal depth. Tamil, Kannada, Marathi and Bengali are registered (script only) so a new language is
// one entry here plus its phrase lists, with no change to the engine. Pure code: no network, no paid service.

export type LangCode = "te" | "hi" | "en" | "ta" | "kn" | "mr" | "bn";
export type LangDef = {
  code: LangCode; name: string; native: string;
  script: RegExp;                    // letters of its script
  roman: RegExp | null;              // common romanized (Latin-typed) words, for speech services that return Latin text
  honorific: string[];               // respect markers that are dropped before matching, kept in replies
  ready: boolean;                    // false = registered only (no phrase lists yet)
};

export const LANGS: Record<LangCode, LangDef> = {
  te: { code: "te", name: "Telugu", native: "తెలుగు", script: /[ఀ-౿]/gu,
    roman: /\b(naaku|naku|kavali|kavale|kavalenu|cheppu|cheppandi|ledu|undi|unnadi|enti|emundi|ela|ekkada|ippudu|meeru|nenu|garu|sare|avunu|vaddu|pani|udyogam|gudi|repu|vastanu|vastha|vastunna|sahayam|cheyali|chesanu|unnaru|unnara|bagunnara|ikkada|akkada|cheppu|ivvu|teesuko)\b/iu,
    honorific: ["గారు", "అండి", "దయచేసి", "garu", "andi"], ready: true },
  hi: { code: "hi", name: "Hindi", native: "हिन्दी", script: /[ऀ-ॿ]/gu,
    roman: /\b(mujhe|mujhko|chahiye|chahie|kya|kaise|kahan|abhi|aap|main|mera|meri|hai|nahin|nahi|haan|karo|kijiye|dijiye|naukri|kaam|mandir|dhanyavad|shukriya|kal|aaunga|jaunga|karna|karunga|bolo|bolna|madad|dikhao|batao|abhi|yahan|wahan|kholo)\b/iu,
    honorific: ["जी", "कृपया", "साहब", "ji", "kripya", "kripaya", "sahab"], ready: true },
  en: { code: "en", name: "English", native: "English", script: /[A-Za-z]/gu, roman: null,
    honorific: ["please", "sir", "madam", "kindly"], ready: true },
  ta: { code: "ta", name: "Tamil", native: "தமிழ்", script: /[஀-௿]/gu, roman: null, honorific: [], ready: false },
  kn: { code: "kn", name: "Kannada", native: "ಕನ್ನಡ", script: /[ಀ-೿]/gu, roman: null, honorific: [], ready: false },
  mr: { code: "mr", name: "Marathi", native: "मराठी", script: /[ऀ-ॿ]/gu, roman: null, honorific: [], ready: false }, // shares Devanagari with Hindi
  bn: { code: "bn", name: "Bengali", native: "বাংলা", script: /[ঀ-৿]/gu, roman: null, honorific: [], ready: false },
};

const count = (s: string, re: RegExp) => (s.match(re) ?? []).length;

export type Detected = { lang: LangCode; mixed: boolean; confidence: number; shares: Partial<Record<LangCode, number>> };

/** Which language is being spoken/typed. Script first; romanized Telugu/Hindi words count for their language. */
export function detectLang(text: string): Detected {
  const raw = String(text ?? "");
  const t = stripPolite(raw) || raw; // respect words and fillers ("please", "ji", "అరే") carry no language signal
  const shares: Partial<Record<LangCode, number>> = {};
  let total = 0;
  for (const code of ["te", "hi", "ta", "kn", "bn"] as LangCode[]) { const n = count(t, LANGS[code].script); if (n) { shares[code] = n; total += n; } }
  const latin = count(t, LANGS.en.script);
  if (latin) {
    const words = t.toLowerCase().split(/[^a-z]+/).filter(Boolean);
    const EN = /^(the|is|are|i|a|an|to|and|of|in|on|it|my|me|we|you|what|where|when|how|need|want|some|help|today|tomorrow|there|nearby|bus|stand|temple|job|jobs|will|come|should|do|find|show|open|thank|thanks|yes|no|go|back|menu|home|hello|hi)$/;
    let te = 0, hi = 0, en = 0;
    for (const w of words) { if (LANGS.te.roman!.test(w)) te++; else if (LANGS.hi.roman!.test(w)) hi++; else if (EN.test(w)) en++; }
    if (te || hi) {
      // romanized Telugu/Hindi: unknown words are neutral; each marker word counts, so a few markers beat a few English words
      const n = Math.max(1, te + hi + en);
      if (te) { const k = Math.round(latin * te / n); shares.te = (shares.te ?? 0) + k; total += k; }
      if (hi) { const k = Math.round(latin * hi / n); shares.hi = (shares.hi ?? 0) + k; total += k; }
      if (en) { const k = Math.round(latin * en / n * 0.5); shares.en = k; total += k; }
    } else { shares.en = latin; total += latin; }
  }
  if (!total) return { lang: "en", mixed: false, confidence: 0, shares };
  const entries = Object.entries(shares) as [LangCode, number][];
  entries.sort((a, b) => b[1] - a[1]);
  const [top, topN] = entries[0]!;
  const second = entries[1]?.[1] ?? 0;
  return { lang: top, mixed: second / total >= 0.2, confidence: topN / total, shares };
}

/** "Speak English / హిందీలో చెప్పండి / हिंदी में बोलो": an explicit request to change language. */
const SWITCH: { lang: LangCode; re: RegExp }[] = [
  { lang: "en", re: /(ఇంగ్లీష్|ఇంగ్లీషు|अंग्रेज[ीि]|अंग्रेज़ी|english|angrezi)/iu },
  { lang: "hi", re: /(హిందీ|హిందీలో|हिंदी|हिन्दी|hindi)/iu },
  { lang: "te", re: /(తెలుగు|तेलुगु|तेलुगू|telugu)/iu },
  { lang: "ta", re: /(తమిళం|தமிழ|तमिल|tamil)/iu },
  { lang: "kn", re: /(కన్నడ|ಕನ್ನಡ|कन्नड़|कन्नड|kannada)/iu },
  { lang: "mr", re: /(మరాఠీ|मराठी|marathi)/iu },
  { lang: "bn", re: /(బెంగాలీ|বাংলা|बंगाली|bengali|bangla)/iu },
];
const ASK = /(பேசு|ಮಾತನಾಡಿ|ಹೇಳಿ|बोला|বলুন|లో|లొ|में|मे|\blo\b|\bmein\b|in |speak|మాట్లాడు|చెప్పు|बोलो|बोलिए|बात|reply|answer|మార్చు|बदल|change|switch)/iu;
export function explicitSwitch(text: string): LangCode | null {
  const t = String(text ?? "").normalize("NFC");
  if (t.split(/\s+/).length > 8) return null;
  for (const s of SWITCH) if (s.re.test(t) && ASK.test(t)) return s.lang;
  return null;
}

/** The language replies should use next. Explicit request wins; otherwise follow a clear change of language; stay put on mixed or weak signals. */
export function nextReplyLang(current: LangCode, heard: string): LangCode {
  const ex = explicitSwitch(heard);
  if (ex && LANGS[ex].ready) return ex;
  const d = detectLang(heard);
  if (!LANGS[d.lang].ready) return current;
  const letters = Object.values(d.shares).reduce((a, b) => a + (b ?? 0), 0);
  if (letters < 3 || d.confidence < 0.7 || d.mixed) return current;
  return d.lang;
}

/** Respectful forms for the bot's own lines (the engine never uses informal "నువ్వు / तू / tum" with a customer). */
export const POLITE: Record<"te" | "hi" | "en", { you: string; thanks: string; sorry: string; again: string }> = {
  te: { you: "మీరు", thanks: "ధన్యవాదాలు", sorry: "క్షమించండి", again: "దయచేసి ఇంకొకసారి చెప్పండి." },
  hi: { you: "आप", thanks: "धन्यवाद", sorry: "क्षमा करें", again: "कृपया एक बार फिर बोलिए।" },
  en: { you: "you", thanks: "Thank you", sorry: "Sorry", again: "Could you please say that once more?" },
};
export const politeLang = (l: LangCode): "te" | "hi" | "en" => (l === "te" || l === "hi" ? l : "en");

/** Drops respect words and fillers before command matching, so "దయచేసి ఉద్యోగం కావాలి గారు" and "कृपया नौकरी चाहिए जी" match. */
export function stripPolite(text: string): string {
  let t = ` ${String(text ?? "").normalize("NFC").toLowerCase()} `;
  const fill = ["దయచేసి", "గారు", "అండి", "ఒకసారి", "కృపయా", "कृपया", "जी", "साहब", "ज़रा", "जरा", "please", "kindly", "sir", "madam", "ji", "garu", "andi", "kripya", "zara", "ek baar", "once", "అరే", "మరి", "ఏమో", "అవునా", "ఇంక", "అయ్యా", "अरे", "भाई", "देखो", "अच्छा", "हाँ", "हां", "hey", "ok", "okay", "so", "umm", "hmm", "arre", "bhai", "plz", "అవును"];
  for (const f of fill) t = t.split(` ${f} `).join(" ").replace(new RegExp(` ${f}(?= )`, "gu"), " ");
  return t.replace(/\s+/g, " ").trim();
}
