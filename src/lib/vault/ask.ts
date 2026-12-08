// Ask my Vault (owner approved AI, 14 Nov 2026). The phone picks the person's own saved items that match the
// question (plain word match, no AI), and only those short snippets + the question go to free Gemma, after the
// person switched on consent. The answer must name its sources from the ids sent; anything else is dropped, and
// with no matching items the AI is not called at all. Pure logic here; the server route is api/vault-ask.ts.
type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export const ASK_MAX_QUESTION = 300;
export const ASK_MAX_ITEMS = 25;
export const ASK_MAX_TEXT = 400;

export type AskItem = { id: string; text: string };
export type AskAnswer = { answer: string; sources: string[] };

const words = (s: string) =>
  (s.toLowerCase().normalize("NFKC").match(/[\p{L}\p{N}]+/gu) ?? []).filter((w) => w.length > 1);

const STOP = new Set(["the", "and", "for", "what", "when", "where", "which", "how", "my", "is", "are", "was", "of", "to", "in", "on", "a", "an", "did", "do", "i", "me", "show", "tell", "about", "with", "from", "this", "that"]);

/** Items that share words with the question, best first (max ASK_MAX_ITEMS). No match = empty: nothing is sent. */
export function pickContext(question: string, items: AskItem[], max = ASK_MAX_ITEMS): AskItem[] {
  const q = [...new Set(words(question).filter((w) => !STOP.has(w)))];
  if (!q.length) return [];
  return items
    .map((it, i) => {
      const t = it.text.toLowerCase();
      const score = q.reduce((n, w) => n + (t.includes(w) ? 1 : 0), 0);
      return { it, i, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .slice(0, max)
    .map((x) => ({ id: x.it.id, text: x.it.text.slice(0, ASK_MAX_TEXT) }));
}

/** Server check of the request body. Throws "bad_input" on anything unexpected. */
export function validateAsk(body: unknown): { question: string; items: AskItem[] } {
  const b = body as { question?: unknown; items?: unknown; consent?: unknown } | null;
  if (!b || b.consent !== true || typeof b.question !== "string" || !Array.isArray(b.items)) throw new Error("bad_input");
  const question = b.question.trim();
  if (!question || question.length > ASK_MAX_QUESTION || b.items.length < 1 || b.items.length > ASK_MAX_ITEMS) throw new Error("bad_input");
  const items = b.items.map((x) => {
    const it = x as { id?: unknown; text?: unknown };
    if (typeof it.id !== "string" || !/^[\w:-]{1,80}$/.test(it.id) || typeof it.text !== "string" || !it.text.trim() || it.text.length > ASK_MAX_TEXT) throw new Error("bad_input");
    return { id: it.id, text: it.text };
  });
  return { question, items };
}

export function askPrompt(question: string, items: AskItem[], lang: "en" | "te"): string {
  const list = items.map((it, i) => `[${i + 1}] id=${it.id}\n${it.text.replace(/\s+/g, " ")}`).join("\n\n");
  return [
    "You answer a person's question using ONLY their own saved items listed below.",
    "Rules: do not use outside knowledge; do not guess; if the items do not answer it, say so plainly.",
    "Do not give medical dosing or diagnosis; for health questions only point to the saved item.",
    "Keep the answer short (max 4 sentences), in simple words" + (lang === "te" ? ", in Telugu." : ", in English."),
    'Reply as JSON only: {"answer": "...", "sources": ["<id of each item you used>"]}',
    "",
    "Question: " + question,
    "",
    "Saved items:",
    list,
  ].join("\n");
}

/** Keeps only sources that were actually sent; a missing answer becomes "not found". */
export function toAnswer(raw: Record<string, unknown>, sent: AskItem[]): AskAnswer {
  const ids = new Set(sent.map((s) => s.id));
  const answer = typeof raw['answer'] === "string" ? raw['answer'].trim().slice(0, 1200) : "";
  const sources = Array.isArray(raw['sources']) ? [...new Set(raw['sources'].filter((s): s is string => typeof s === "string" && ids.has(s)))] : [];
  return { answer, sources };
}

export const askUi = {
  title: p("Ask my Bharose Store", "నా భరోసే స్టోర్‌ను అడగండి"),
  question: p("Type your question", "మీ ప్రశ్న టైప్ చేయండి"),
  ask: p("Ask", "అడగండి"),
  consent: p("Allow free Google AI (Gemma) to read the matching saved items to answer", "సమాధానం కోసం సరిపోయే సేవ్ చేసిన అంశాలను ఉచిత Google AI (Gemma) చదవడానికి అనుమతించండి"),
  consentOff: p("AI is off. Showing matching items only.", "AI ఆఫ్‌లో ఉంది. సరిపోయే అంశాలు మాత్రమే చూపిస్తున్నాం."),
  noMatch: p("Nothing saved matches this question.", "ఈ ప్రశ్నకు సరిపోయేది ఏదీ సేవ్ కాలేదు."),
  aiFailed: p("AI could not answer now. Matching items are below.", "AI ఇప్పుడు సమాధానం ఇవ్వలేదు. సరిపోయే అంశాలు కింద ఉన్నాయి."),
  notFound: p("Your saved items do not answer this.", "మీ సేవ్ చేసిన అంశాల్లో దీనికి సమాధానం లేదు."),
  from: p("From", "ఆధారం"),
  matches: p("Matching saved items", "సరిపోయే సేవ్ చేసిన అంశాలు"),
  thinking: p("Reading…", "చదువుతోంది…"),
  check: p("AI answers can be wrong. Open the item to check.", "AI సమాధానాలు తప్పు కావచ్చు. అంశాన్ని తెరిచి సరిచూడండి."),
};
