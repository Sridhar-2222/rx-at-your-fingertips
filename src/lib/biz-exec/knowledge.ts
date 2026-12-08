// Business Executive — AI Training Centre core: five knowledge layers, gap finder, next question, owner verification.
// Rule (job card §13): nothing is learned from customer conversations without the owner's verification.
import { type Industry, type KbTopic, type Lang3, type Question, questionsFor } from "./industries";

/** The five knowledge layers of the job card, lowest first. Answers are always looked up from layer 3 down. */
export const LAYERS = [
  "universal", //   1. how to talk: politeness, languages, interruptions (engine code, same for all)
  "industry", //    2. industry questions and guards (industries.ts)
  "institution", // 3. this business's verified facts (bz_kb)
  "rules", //       4. permissions: discounts, approvals, escalation (private, never in bz_kb)
  "improvement", // 5. suggestions waiting for owner verification
] as const;
export type Layer = (typeof LAYERS)[number];

export type Source = "owner" | "staff" | "document" | "website" | "customer";
export type Draft = { questionId: string; text: string; source: Source; verified: boolean };

/** Only the owner's own words, or a draft the owner has verified, may become knowledge. */
export function canLearn(d: Draft): boolean {
  if (!d.text.trim()) return false;
  if (d.source === "owner") return true;
  return d.verified;
}

export type Gap = { question: Question; required: boolean };

/** Questions not yet answered by verified knowledge, required ones first, in the order they should be asked. */
export function gaps(industry: Industry, answered: Iterable<string>): Gap[] {
  const have = new Set(answered);
  const open = questionsFor(industry).filter((x) => !have.has(x.id));
  return [...open.filter((x) => x.required), ...open.filter((x) => !x.required)].map((x) => ({ question: x, required: x.required }));
}

export function nextQuestion(industry: Industry, answered: Iterable<string>, lang: Lang3): { id: string; text: string } | null {
  const g = gaps(industry, answered)[0];
  return g ? { id: g.question.id, text: g.question.ask[lang] } : null;
}

/** Percent of required questions answered, and whether the business may go live (all required answered). */
export function progress(industry: Industry, answered: Iterable<string>): { percent: number; ready: boolean; missingRequired: number } {
  const have = new Set(answered);
  const req = questionsFor(industry).filter((x) => x.required);
  const done = req.filter((x) => have.has(x.id)).length;
  return { percent: req.length ? Math.round((done * 100) / req.length) : 100, ready: done === req.length, missingRequired: req.length - done };
}

export type KbRowOut = { kind: "public"; topic: KbTopic; title: string; body: string } | { kind: "private"; key: string; body: string };

/** Where a verified answer is stored: public bz_kb row, or the private rules store (layer 4). */
export function placeAnswer(industry: Industry, d: Draft): KbRowOut | null {
  if (!canLearn(d)) return null;
  const qn = questionsFor(industry).find((x) => x.id === d.questionId);
  if (!qn) return null;
  const body = d.text.trim().replace(/\s+/g, " ").slice(0, 2000);
  if (qn.topic === null) return { kind: "private", key: qn.id, body };
  return { kind: "public", topic: qn.topic, title: qn.id, body };
}

/** Customer questions the AI could not answer, grouped, so the owner is asked about the most common ones first. */
export function missedTopics(misses: string[], limit = 5): { text: string; count: number }[] {
  const by = new Map<string, { text: string; count: number }>();
  for (const m of misses) {
    const key = m.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, "").replace(/\s+/g, " ").trim();
    if (key.length < 3) continue;
    const cur = by.get(key);
    if (cur) cur.count++;
    else by.set(key, { text: m.trim(), count: 1 });
  }
  return [...by.values()].sort((a, b) => b.count - a.count).slice(0, limit);
}
