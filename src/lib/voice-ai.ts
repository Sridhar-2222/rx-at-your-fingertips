// Voice AI (owner, 20 Nov 2026: "Start voice AI"; free Gemini Flash, no card). When the fixed-rule parser does not
// understand a spoken/typed question, the free Google model ONLY turns the words into one of the known read-only
// questions (kind + product/party + period). It never sees shop data; answers still come from the same checked
// voice_* RPCs under RLS. Anything outside the list is refused, so the AI cannot invent an action.
import { indiaToday, type Period, type VoiceQuestion } from "./voice-answers";

export const VOICE_AI_MAX = 300;

export function voiceAiPrompt(text: string): string {
  return [
    "A pharmacy owner in India asked this (Telugu, Hindi, English or mixed; it may be a speech-to-text transcript):",
    JSON.stringify(text.slice(0, VOICE_AI_MAX)),
    "Map it to exactly ONE of these questions and reply with JSON only, no other text:",
    '{"kind":"expiry"} — what is expiring / expired stock',
    '{"kind":"stock","product":"<medicine name>"} — how much of a product is in stock / where it is',
    '{"kind":"totals","period":"today"|"yesterday"|"month"} — sales and purchases totals',
    '{"kind":"balance","party":"<person or business name>"} — how much someone owes / dues',
    '{"kind":"last_payment","party":"<name>"} — when someone last paid',
    '{"kind":"last_order","party":"<name>"} — someone\'s last order',
    '{"kind":"none"} — anything else (greetings, actions, medical advice, unclear).',
    "Write product and party names in English letters as spoken, without words like stock, dues, how much.",
  ].join("\n");
}

const KINDS = new Set(["expiry", "stock", "totals", "balance", "last_payment", "last_order"]);
const name = (v: unknown) => (typeof v === "string" ? v.normalize("NFC").replace(/[^\p{L}\p{N} .&'-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 60) : "");

export function periodNamed(p: unknown, now = new Date()): Period | null {
  const today = indiaToday(now);
  if (p === "today") return { from: today, to: today, label: { en: "today", te: "ఈ రోజు" } };
  if (p === "yesterday") {
    const y = new Date(Date.parse(today) - 86_400_000).toISOString().slice(0, 10);
    return { from: y, to: y, label: { en: "yesterday", te: "నిన్న" } };
  }
  if (p === "month") return { from: today.slice(0, 8) + "01", to: today, label: { en: "this month", te: "ఈ నెల" } };
  return null;
}

/** Strictly checks the model's JSON; null for "none" or anything unexpected. */
export function toVoiceQuestion(o: unknown, now = new Date()): VoiceQuestion | null {
  if (!o || typeof o !== "object") return null;
  const r = o as Record<string, unknown>;
  const kind = r["kind"];
  if (typeof kind !== "string" || !KINDS.has(kind)) return null;
  if (kind === "expiry") return { kind };
  if (kind === "totals") { const period = periodNamed(r["period"] ?? "today", now); return period ? { kind, period } : null; }
  if (kind === "stock") { const product = name(r["product"]); return product.length >= 2 ? { kind, product } : null; }
  const party = name(r["party"]);
  if (party.length < 2) return null;
  return { kind: kind as "balance" | "last_payment" | "last_order", party };
}
