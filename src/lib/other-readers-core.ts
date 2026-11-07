// Comparison-test readers besides Gemma and Claude (owner request 7 Nov 2026: "compare OpenAI, Claude, Meta AI,
// and also moderately charged other OCR with AIs"). Pure logic; network calls are in other-readers.server.ts.
// - OpenAI: a small vision model named by the owner in OPENAI_READ_MODEL (no default: model names change, and a
//   wrong guess would fail silently). Same instruction and the same strict answer check as Claude.
// - Google Cloud Vision: plain OCR (TEXT_DETECTION, roughly $1.50 per 1,000 photos after 1,000 free a month); its
//   text goes through the SAME rules the phone's own OCR uses (mapLocalOcrToCapture), so OCR engines compare fairly.
import { GemmaError, type GemmaErrorCode } from "./gemma-core";
import { CLAUDE_PRODUCT_PROMPT, CLAUDE_PRODUCT_SCHEMA, claudeFields } from "./claude-read-core";
import { mapLocalOcrToCapture } from "./chemist-photo-ocr";
import type { ReadFields } from "./chemist-capture";

export const OPENAI_URL = "https://api.openai.com/v1/chat/completions";
export const VISION_URL = "https://vision.googleapis.com/v1/images:annotate";

type Img = { mime: string; data: string; side: string };

/** Chat Completions request: label photos + the shared instruction, answer forced into the shared JSON shape. */
export function openaiBody(model: string, images: Img[]) {
  return {
    model,
    max_completion_tokens: 4000,
    response_format: { type: "json_schema", json_schema: { name: "medicine_label", strict: true, schema: CLAUDE_PRODUCT_SCHEMA } },
    messages: [{
      role: "user",
      content: [
        ...images.map((im) => ({ type: "image_url", image_url: { url: `data:${im.mime};base64,${im.data}` } })),
        { type: "text", text: CLAUDE_PRODUCT_PROMPT },
      ],
    }],
  };
}

/** OpenAI answer → checked suggestions; refusals, cut-off and odd answers fill nothing. */
export function openaiFields(body: unknown): ReadFields {
  const c = (body as { choices?: { finish_reason?: string; message?: { content?: unknown; refusal?: unknown } }[] })?.choices?.[0];
  if (!c?.message) throw new GemmaError("bad_response");
  if (c.message.refusal) throw new GemmaError("blocked");
  if (c.finish_reason === "length") throw new GemmaError("truncated");
  if (typeof c.message.content !== "string") throw new GemmaError("bad_response");
  return claudeFields(c.message.content);
}

/** OpenAI HTTP failure → reader code. No credit / wrong key / unknown model: not set up. Busy: wait and retry. */
export function openaiError(status: number, code: string | undefined): GemmaErrorCode {
  if (status === 401 || status === 403 || status === 400 || status === 404) return "not_configured";
  if (status === 429) return code === "insufficient_quota" ? "not_configured" : "provider_error";
  return "provider_error";
}

export function visionBody(images: Img[]) {
  return { requests: images.map((im) => ({ image: { content: im.data }, features: [{ type: "TEXT_DETECTION" }], imageContext: { languageHints: ["en"] } })) };
}

/** Vision OCR text per photo → fields through the phone OCR's own rules (front/back kept). */
export function visionFields(body: unknown, images: Img[]): ReadFields {
  const rs = (body as { responses?: { fullTextAnnotation?: { text?: unknown }; error?: { message?: string } }[] })?.responses;
  if (!Array.isArray(rs) || rs.length !== images.length) throw new GemmaError("bad_response");
  const pages = rs.map((r, i) => {
    if (r?.error) throw new GemmaError("bad_response");
    const text = typeof r?.fullTextAnnotation?.text === "string" ? r.fullTextAnnotation.text.slice(0, 8000) : "";
    return { side: images[i]!.side, name: images[i]!.side, type: images[i]!.mime, path: "", size: 0, text, confidence: 100 };
  });
  const parsed = mapLocalOcrToCapture("product", pages);
  if (!parsed.hasSuggestions) throw new GemmaError("bad_response");
  return labelOnly(parsed.fields);
}

const LABEL_KEYS = ["product_name", "strength", "pack", "batch", "expiry_date", "mrp"] as const;
/** Only the six label fields travel on; OCR text and internal notes never do. */
export function labelOnly(f: ReadFields): ReadFields {
  const src = f as Record<string, unknown>;
  return Object.fromEntries(LABEL_KEYS.filter((k) => src[k] != null && src[k] !== "").map((k) => [k, src[k]])) as ReadFields;
}

export function visionError(status: number): GemmaErrorCode {
  if (status === 400 || status === 401 || status === 403) return "not_configured";
  if (status === 429) return "provider_error";
  return "provider_error";
}
