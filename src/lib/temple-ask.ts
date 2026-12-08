// Ask the temple (owner, 8 Dec 2026: "Temple Doorway name, then Ask the temple"): the first real AI feature of Temple
// Circles. A devotee asks one temple a question by voice or typing. The server (/api/temple-ask) builds the facts here
// from ONLY that temple's public page (temple_space_public: details, history, the Pujari's notices and programmes) and
// our fixed reading lists (sanatana-content.ts), sends them with the question to the free Google model, and shows the
// reply only if every sentence cites a fact we supplied (sanatana-ask.ts checkReply). Otherwise: "ask the Pujari".
// Health, personal predictions and distress never reach the model (scopeOf). Pure logic; tests: temple-ask.test.ts.
import type { SpacePublic } from "./temple-space";
import type { Fact } from "./sanatana-ask";
import { MAX_FACTS } from "./sanatana-ask";
import { DINACHARYA, FESTIVALS, JEEVANA, KNOWLEDGE, TEMPLE_FACTS, type Section } from "./sanatana-content";

export const ASK_MAX = 300;
/** Questions one signed-in person may ask in a day (kept on the server, best effort). */
export const ASK_PER_DAY = 20;

const LETTERS = /[\p{L}\p{M}\p{N}]+/gu;
/** Words of 2+ letters, lower-cased; Telugu vowel signs stay with their letters. */
export function words(text: string): string[] {
  return [...(text.toLowerCase().match(LETTERS) ?? [])].filter((w) => w.length >= 2);
}
/** How many of the question's words appear in a text (whole words, or a 4+ letter stem at the start of a word). */
export function overlap(question: string, text: string): number {
  const have = words(text);
  let n = 0;
  for (const q of new Set(words(question))) {
    if (have.some((w) => w === q || (q.length >= 4 && (w.startsWith(q) || q.startsWith(w) && w.length >= 4)))) n++;
  }
  return n;
}

const clean = (s: string | null | undefined, max = 600) => (s ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const istDay = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" });

/** The temple's own facts: details first, then history, then the Pujari's upcoming notices and programmes. */
export function templeFacts(pub: SpacePublic | null, now: Date = new Date()): Fact[] {
  const t = pub?.temple;
  if (!t) return [];
  const src = `${t.name} — ఆలయ పేజీ (పూజారి ఇచ్చిన సమాచారం)`;
  const out: Fact[] = [];
  const add = (prefix: string, text: string, source = src) => {
    if (text) out.push({ id: `${prefix}${out.filter((f) => f.id.startsWith(prefix)).length + 1}`, text, source });
  };
  add("T", clean(`${t.name}${t.town ? `, ${t.town}` : ""}${t.deity ? ` · దేవత: ${t.deity}` : ""}`));
  if (t.timings) add("T", `దర్శన / ఆలయ సమయాలు: ${clean(t.timings)}`);
  if (t.festivals) add("T", `పండుగలు: ${clean(t.festivals)}`);
  if (t.about) add("T", clean(t.about));
  for (const s of (pub?.stories ?? []).slice(0, 2))
    add("S", clean(s.body), `${t.name} — ${s.kind === "legend" ? "స్థల పురాణం" : "చరిత్ర"}${s.source ? ` (${clean(s.source, 80)})` : ""}`);
  const soon = (pub?.posts ?? [])
    .filter((p) => !p.starts_at || new Date(p.starts_at).getTime() > now.getTime() - 6 * 3600_000)
    .slice(0, 4);
  for (const p of soon)
    add("P", clean(`${p.title}${p.starts_at ? ` — ${istDay(p.starts_at)}` : ""}${p.place ? ` · ${p.place}` : ""}${p.body ? `. ${p.body}` : ""}`), `${t.name} — పూజారి ప్రకటన`);
  return out;
}

const LISTS: Section[] = [...KNOWLEDGE, ...JEEVANA, ...TEMPLE_FACTS, ...FESTIVALS, ...DINACHARYA];
/** General facts from our reading lists that share words with the question, best match first. */
export function readingFacts(question: string, max: number): Fact[] {
  const scored: { score: number; text: string; source: string }[] = [];
  for (const s of LISTS)
    for (const i of s.items) {
      const text = `${i.te}: ${i.note}`;
      const score = overlap(question, `${s.title} ${text}`);
      if (score > 0) scored.push({ score, text, source: `Temple Circles జ్ఞానం · ${s.title}` });
    }
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.max(0, max))
    .map((f, n) => ({ id: `K${n + 1}`, text: f.text, source: f.source }));
}

/** Everything the model may use for one question: the temple's facts, then matching reading-list facts, at most 12. */
export function askFacts(pub: SpacePublic | null, question: string, now: Date = new Date()): Fact[] {
  const temple = templeFacts(pub, now).slice(0, 8);
  return [...temple, ...readingFacts(question, MAX_FACTS - temple.length)];
}

/** Telugu screen text, in one place. */
export const ASK_TEXT = {
  title: "🙏 గుడిని అడగండి",
  sub: "ఆలయ సమయాలు, పండుగలు, పూజారి ప్రకటనలు, పురాణాల గురించి అడగండి — మాట్లాడి లేదా రాసి.",
  placeholder: "ఉదా: రేపు అభిషేకం ఎన్ని గంటలకు?",
  ask: "అడగండి",
  speak: "🎤 మాట్లాడండి",
  thinking: "ఆలయ సమాచారంలో చూస్తున్నాం…",
  signIn: "అడగడానికి ముందు WhatsApp నుండి సైన్ ఇన్ అవ్వండి (కింద ఉన్న పెట్టె).",
  pickTemple: "ముందు “మన గుడి” లో మీ గుడిని ఎంచుకోండి.",
  note: "సమాధానం ఈ గుడి పూజారి ఇచ్చిన సమాచారం, మా పుస్తకాల జాబితా నుండి మాత్రమే. ఆధారం లేకపోతే చెప్పదు. మీ ప్రశ్న ఎక్కడా దాచము.",
  askPujari: "పూజారి గారిని అడగండి",
  failed: {
    quota: "ఈ రోజుకు ప్రశ్నలు అయిపోయాయి. రేపు మళ్ళీ అడగండి.",
    not_configured: "గుడిని అడిగే సౌకర్యం ఇంకా ప్రారంభం కాలేదు.",
    unauthorized: "మళ్ళీ WhatsApp నుండి సైన్ ఇన్ అవ్వండి.",
    bad_input: "ప్రశ్న 2 నుండి 300 అక్షరాలలో ఉండాలి; ఫోన్ నంబర్లు, లింకులు వద్దు.",
    other: "కాసేపటి తర్వాత మళ్ళీ ప్రయత్నించండి.",
  },
} as const;

/** No phone numbers or links in a question: it goes to a model, and nobody should paste personal details there. */
export function questionOk(q: string): boolean {
  const t = q.trim();
  return t.length >= 2 && t.length <= ASK_MAX && !/https?:|www\.|\d[\d\s-]{8,}\d/i.test(t);
}

/** Best-effort daily count per signed-in person, kept in the server's memory (resets on restart; the free model's own
 *  quota is the hard limit). Returns false once the person has asked ASK_PER_DAY questions today (India day). */
export function makeDailyLimit(cap = ASK_PER_DAY) {
  const seen = new Map<string, { day: string; n: number }>();
  return (who: string, now: Date = new Date()): boolean => {
    const day = now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    const r = seen.get(who);
    const n = r && r.day === day ? r.n : 0;
    if (n >= cap) return false;
    seen.set(who, { day, n: n + 1 });
    if (seen.size > 5000) seen.clear();
    return true;
  };
}
