// Sanatani AI · Consultations (సంప్రదింపులు), Phase 2 (owner, 6 Dec 2026). Pure rules and texts, no network.
// Database: migration 20261206130000_sanatani_consultations (sc_* functions; rules mirrored here and tested in both places).
// Money is only shown: the devotee pays the consultant directly. Phones are swapped only after a booking is confirmed.
// Tests: consultations.test.ts.

export type CategoryId =
  | "vastu" | "jyotisha" | "khagola" | "muhurta" | "panchanga" | "kratuvu" | "puja"
  | "yoga" | "yatra" | "dharma" | "jeevana" | "sangeetha" | "other";

/** The 13 owner-approved categories, in the owner's order. Same ids as sc_cats() in SQL (test). */
export const CATEGORIES: { id: CategoryId; icon: string; te: string; en: string }[] = [
  { id: "vastu", icon: "🏠", te: "వాస్తు", en: "Vastu" },
  { id: "jyotisha", icon: "🪐", te: "జ్యోతిష్యం", en: "Jyotisha" },
  { id: "khagola", icon: "🔭", te: "ఖగోళ శాస్త్రం", en: "Astronomy" },
  { id: "muhurta", icon: "⏳", te: "ముహూర్తాలు", en: "Muhurtam" },
  { id: "panchanga", icon: "📅", te: "పంచాంగం", en: "Panchangam" },
  { id: "kratuvu", icon: "🔥", te: "క్రతువులు", en: "Rituals" },
  { id: "puja", icon: "🪔", te: "పూజా విధానాలు", en: "Puja methods" },
  { id: "yoga", icon: "🧘", te: "యోగం · ధ్యానం", en: "Yoga · Meditation" },
  { id: "yatra", icon: "🛕", te: "తీర్థయాత్రలు", en: "Pilgrimages" },
  { id: "dharma", icon: "⚖️", te: "ధర్మ సందేహాలు", en: "Dharma questions" },
  { id: "jeevana", icon: "🌿", te: "జీవన విధానం", en: "Way of life" },
  { id: "sangeetha", icon: "🎶", te: "భక్తి సంగీతం", en: "Devotional music" },
  { id: "other", icon: "✳", te: "ఇతర సంప్రదింపులు", en: "Other consultations" },
];
export const categoryOf = (id: string) => CATEGORIES.find((c) => c.id === id);

/** Vedas, Sanskrit and Agama Shastra are outside consultations (owner). Mirrors sc_topic_ok: "వేదిక" (stage) stays allowed. */
export function topicAllowed(text: string | null | undefined): boolean {
  const t = (text ?? "").toLowerCase();
  if (/వేద(?!ి)/u.test(t) || /సంస్కృత|ఆగమ/u.test(t)) return false;
  return !/\bvedas?\b|\bvedic\b|sanskrit|samskrit|\bagamas?\b|agama\s*shastra/.test(t);
}

/** No links or phone numbers in free text (mirrors temple_text_ok). */
export function textAllowed(text: string | null | undefined): boolean {
  const t = text ?? "";
  return !(/(https?:\/\/|www\.|wa\.me|\.(com|in|net|org|xyz|me|ly)\b)/i.test(t) || /([0-9][ -]?){8,}/.test(t));
}

export type Mode = "in_person" | "phone" | "video" | "home";
export const MODES: { id: Mode; icon: string; te: string }[] = [
  { id: "in_person", icon: "🤝", te: "నేరుగా కలిసి" },
  { id: "phone", icon: "📞", te: "ఫోన్‌లో" },
  { id: "video", icon: "🎥", te: "వీడియో కాల్" },
  { id: "home", icon: "🏡", te: "ఇంటికి వచ్చి" },
];
export const modeText = (m: string) => MODES.find((x) => x.id === m)?.te ?? m;

/** Charges as shown: null = ask, 0 = free, else rupees (no paise shown when whole). */
export function feeText(paise: number | null | undefined): string {
  if (paise == null) return "రుసుము అడగండి";
  if (paise === 0) return "ఉచితం";
  const r = paise / 100;
  return `₹${Number.isInteger(r) ? r.toLocaleString("en-IN") : r.toFixed(2)}`;
}
/** "1,500" / "1500.50" / "free" / "" → paise; "" = ask (null); anything unclear = undefined (refuse). */
export function feeFrom(text: string): number | null | undefined {
  const t = text.trim().toLowerCase().replace(/[₹,\s]|rs\.?/g, "");
  if (t === "") return null;
  if (t === "0" || t === "free" || t === "ఉచితం") return 0;
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(t)) return undefined;
  const p = Math.round(Number(t) * 100);
  return p <= 10_000_000 ? p : undefined;
}

/** Share word: lowercase letters, digits and dashes, 3–30 long (mirrors SQL). */
export const WORD_RE = /^[a-z0-9][a-z0-9-]{2,29}$/;
/** A starting suggestion from an English name; Telugu-only names get a short random word the person can change. */
export function suggestWord(name: string, rand: () => number = Math.random): string {
  const w = name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 24);
  if (WORD_RE.test(w)) return w;
  return `guru-${Math.floor(rand() * 900000 + 100000)}`;
}

export const SITE = "https://rx-fingertip.lovable.app";
export const pageUrl = (word: string) => `${SITE}/temple/c/${word}`;

/** Promotion text the consultant sends from their OWN WhatsApp / status. Names no medicine, no price promise. */
export function shareText(c: { name: string; title?: string | null; word: string; categories: string[] }): string {
  const cats = c.categories.map((id) => categoryOf(id)?.te).filter(Boolean).join(", ");
  return [`🙏 ${c.name}${c.title ? ` · ${c.title}` : ""}`, cats ? `సంప్రదింపులు: ${cats}` : "", `సేవలు, సమయం, బుకింగ్ — Temple Circles లో:`, pageUrl(c.word)]
    .filter(Boolean)
    .join("\n");
}

/** Turns youtu.be, /live/, /shorts/ and m.youtube links into the one form the database accepts (watch?v=). */
export function youtubeWatch(url: string): string | null {
  const t = url.trim();
  const m =
    t.match(/^https?:\/\/(?:www\.|m\.)?youtube\.com\/watch\?(?:.*&)?v=([A-Za-z0-9_-]{11})(?:[&#].*)?$/) ??
    t.match(/^https?:\/\/youtu\.be\/([A-Za-z0-9_-]{11})(?:[?#].*)?$/) ??
    t.match(/^https?:\/\/(?:www\.|m\.)?youtube\.com\/(?:live|shorts|embed)\/([A-Za-z0-9_-]{11})(?:[?#/].*)?$/);
  return m ? `https://www.youtube.com/watch?v=${m[1]}` : null;
}

/** A live session counts as "on now" from 15 minutes before to 3 hours after its start (same window as SQL live_now). */
export function liveState(startsAt: string, now: Date = new Date()): "soon" | "now" | "over" {
  const s = new Date(startsAt).getTime(), n = now.getTime();
  if (n < s - 15 * 60_000) return "soon";
  if (n <= s + 3 * 3600_000) return "now";
  return "over";
}

export const BOOKING_TEXT: Record<string, string> = {
  requested: "⏳ వేచి ఉంది",
  confirmed: "✅ ఖరారైంది",
  declined: "✖ కుదరలేదు",
  cancelled: "↩ రద్దు",
  done: "🙏 పూర్తయింది",
};

export function scErr(e: unknown): string {
  const m = String((e as { message?: string })?.message ?? e);
  if (/does not exist|Could not find the function|PGRST202/i.test(m)) return "సంప్రదింపులు ఇంకా ప్రారంభం కాలేదు";
  if (/not_signed_in/.test(m)) return "ముందు WhatsApp నుండి సైన్ ఇన్ అవ్వండి";
  if (/excluded_topic/.test(m)) return "వేదాలు, సంస్కృతం, ఆగమ శాస్త్రం సంప్రదింపుల్లో లేవు";
  if (/word_taken/.test(m)) return "ఈ పేజీ పేరు ఇప్పటికే ఉంది, మరొకటి ఇవ్వండి";
  if (/bad_word/.test(m)) return "పేజీ పేరు: ఇంగ్లీష్ చిన్న అక్షరాలు, అంకెలు, - మాత్రమే (3–30)";
  if (/bad_text/.test(m)) return "అక్షరాలు మాత్రమే — లింకులు, ఫోన్ నంబర్లు వద్దు";
  if (/bad_link/.test(m)) return "YouTube లింక్ సరిగా లేదు";
  if (/bad_image/.test(m)) return "ఫోటో సరిపోలేదు, మరొకటి ప్రయత్నించండి";
  if (/bad_time/.test(m)) return "తేదీ, సమయం సరిగా లేవు";
  if (/bad_choice/.test(m)) return "ఎంపిక సరిగా లేదు";
  if (/no_services/.test(m)) return "ముందు కనీసం ఒక సేవ చేర్చండి";
  if (/not_consultant/.test(m)) return "ముందు మీ సంప్రదింపుల పేజీ తయారు చేయండి";
  if (/too_many/.test(m)) return "పరిమితి దాటింది";
  if (/too_often/.test(m)) return "ఈ రోజుకు చాలు, రేపు మళ్ళీ ప్రయత్నించండి";
  if (/ai_off/.test(m)) return "ఈ సలహాదారు AI సహాయకుడిని ఆన్ చేయలేదు";
  if (/not_allowed/.test(m)) return "ఇది మీకు అనుమతి లేదు";
  if (/not_found/.test(m)) return "కనిపించలేదు";
  return "కాసేపటి తర్వాత మళ్ళీ ప్రయత్నించండి";
}

// ---------- AI assistant (answers only from the consultant's own words) ----------
export const ASSIST_MAX = 300;
export type AssistContext = {
  name: string;
  title: string | null;
  about: string | null;
  town: string | null;
  hours: string | null;
  languages: string[];
  categories: string[];
  notes: string | null;
  services: { title: string; details: string | null; modes: string[]; minutes: number | null; fee_paise: number | null }[];
};

export function contextText(c: AssistContext): string {
  const lines = [
    `Name: ${c.name}`,
    c.title ? `Title: ${c.title}` : "",
    c.town ? `Town: ${c.town}` : "",
    c.hours ? `Hours: ${c.hours}` : "",
    c.languages.length ? `Languages: ${c.languages.join(", ")}` : "",
    c.categories.length ? `Areas: ${c.categories.map((id) => categoryOf(id)?.en ?? id).join(", ")}` : "",
    c.about ? `About: ${c.about}` : "",
    ...c.services.map(
      (s, i) =>
        `Service ${i + 1}: ${s.title}; ways: ${s.modes.map(modeText).join(", ")}; ${s.minutes ? `${s.minutes} minutes; ` : ""}charge: ${feeText(s.fee_paise)}${s.details ? `; ${s.details}` : ""}`,
    ),
    c.notes ? `Consultant's own notes: ${c.notes}` : "",
  ];
  return lines.filter(Boolean).join("\n");
}

/** The fixed instruction: answer only about this consultant's services from the given facts; never readings or advice. */
export function assistPrompt(c: AssistContext, question: string, lang: "te" | "en"): string {
  return [
    "You are a polite front-desk helper for one consultant on Temple Circles. Answer ONLY from the FACTS below:",
    "which services they offer, charges as written, ways to consult, hours, languages, town, and how to book (tap 'Book' on this page).",
    "NEVER give a prediction, horoscope reading, vastu verdict, muhurtam, remedy, ritual instruction, medical, legal or money advice,",
    "never promise results, never invent a fact, price, time or phone number. If the question needs the consultant's own judgement",
    "or the answer is not in the FACTS, set in_scope to false.",
    `Reply in ${lang === "te" ? "simple Telugu" : "simple English"}, at most 3 short sentences.`,
    'Return ONLY JSON: {"in_scope": true|false, "answer": "..."}',
    "FACTS:",
    contextText(c),
    "QUESTION:",
    question.slice(0, ASSIST_MAX),
  ].join("\n");
}

const PROMISE_WORDS = /guarantee|guaranteed|100%|sure to|will surely|definitely will|తప్పకుండా జరుగుతుంది|ఖచ్చితంగా జరుగుతుంది|హామీ/i;
/** Fail closed: every number in the answer must appear in the facts, and no promise words. */
export function assistSafe(answer: string, c: AssistContext): boolean {
  const a = answer.trim();
  if (!a || a.length > 600 || PROMISE_WORDS.test(a) || !textAllowed(a)) return false;
  const facts = contextText(c).replace(/,/g, "");
  const nums = a.replace(/,/g, "").match(/\d+(\.\d+)?/g) ?? [];
  return nums.every((n) => facts.includes(n));
}

export const ASSIST_FALLBACK = {
  te: "దీనికి సలహాదారు స్వయంగా చెప్పాలి. “బుక్ చేయండి” నొక్కి సమయం అడగండి.",
  en: "The consultant needs to answer this personally. Tap “Book” to ask for a time.",
};
