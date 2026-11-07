// OPTIONAL server-side AI step for the generic vault: Claude Haiku 5.5 reads the phone's OCR text (not the photo)
// and returns a checked kind, date, title and a one-line summary. Run it ONLY for customers whose link has
// ai_consent_at set (the database refuses to store an ai_summary otherwise). Never call this from the browser:
// ANTHROPIC_API_KEY stays on the server. Health documents: keep this off unless the customer explicitly agreed.
import Anthropic from "@anthropic-ai/sdk";
import { GENERIC_KINDS } from "../src/rules";

export const AI_MODEL = "claude-haiku-5-5";

const SCHEMA = {
  type: "object",
  properties: {
    kind: { type: "string", enum: [...GENERIC_KINDS] },
    doc_date: { type: "string", description: "YYYY-MM-DD as printed, or empty if none" },
    title: { type: "string", description: "Short title, at most 8 words" },
    summary: { type: "string", description: "One plain sentence, at most 30 words, no personal ID numbers" },
  },
  required: ["kind", "doc_date", "title", "summary"],
  additionalProperties: false,
} as const;

export type AiFiling = { kind: string; docDate: string | null; title: string; summary: string };

export async function summarizeWithAi(ocrText: string, client = new Anthropic()): Promise<AiFiling | null> {
  const text = ocrText.trim().slice(0, 8000);
  if (!text) return null;
  const res = await client.messages.create({
    model: AI_MODEL,
    max_tokens: 2000,
    output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA as unknown as Record<string, unknown> } },
    messages: [{
      role: "user",
      content: `This is text read from one photographed document a customer gave a business. Classify it and summarise it in one plain sentence. Copy dates only as printed; leave doc_date empty if unsure. Do not repeat ID numbers, account numbers or phone numbers.\n\n<document_text>\n${text}\n</document_text>`,
    }],
  });
  if (res.stop_reason === "refusal" || res.stop_reason === "max_tokens") return null;
  const out = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
  let j: Record<string, unknown>;
  try { j = JSON.parse(out) as Record<string, unknown>; } catch { return null; }
  const kind = (GENERIC_KINDS as readonly string[]).includes(String(j["kind"])) ? String(j["kind"]) : "other";
  const d = String(j["doc_date"] ?? "");
  return {
    kind,
    docDate: /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : null,
    title: String(j["title"] ?? "").trim().slice(0, 120) || kind,
    summary: String(j["summary"] ?? "").trim().slice(0, 1000),
  };
}
