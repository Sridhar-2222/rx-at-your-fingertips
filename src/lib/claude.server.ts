// Server-only: Claude Haiku 5.5 on Anthropic's API for product-label reading. Key: ANTHROPIC_API_KEY in the
// app's (Lovable) secrets, never in the browser. Used only for drafts whose owner chose the Claude reader.
import Anthropic from "@anthropic-ai/sdk";
import { GemmaError } from "@/lib/gemma-core";
import { CLAUDE_MAX_TOKENS, CLAUDE_PRODUCT_PROMPT, CLAUDE_PRODUCT_SCHEMA, CLAUDE_READ_MODEL, CLAUDE_TIMEOUT_MS, claudeErrorCode, type ClaudeFailure } from "@/lib/claude-read-core";

export function claudeKey(): string | null {
  return process.env["ANTHROPIC_API_KEY"] || null;
}

type Img = { mime: "image/jpeg" | "image/png" | "image/webp"; data: string };

/** Reads one product's label photos; returns the JSON text of the answer or throws a typed reader error. */
export async function callClaudeRead(images: Img[]): Promise<string> {
  const apiKey = claudeKey();
  if (!apiKey) throw new GemmaError("not_configured");
  const client = new Anthropic({ apiKey, timeout: CLAUDE_TIMEOUT_MS, maxRetries: 2 });
  let res: Anthropic.Message;
  try {
    res = await client.messages.create({
      model: CLAUDE_READ_MODEL,
      max_tokens: CLAUDE_MAX_TOKENS,
      output_config: { effort: "low", format: { type: "json_schema", schema: CLAUDE_PRODUCT_SCHEMA as unknown as Record<string, unknown> } },
      messages: [{
        role: "user",
        content: [
          ...images.map((im) => ({ type: "image" as const, source: { type: "base64" as const, media_type: im.mime, data: im.data } })),
          { type: "text" as const, text: CLAUDE_PRODUCT_PROMPT },
        ],
      }],
    });
  } catch (e) {
    throw new GemmaError(claudeErrorCode(failureOf(e)));
  }
  if (res.stop_reason === "refusal") throw new GemmaError(claudeErrorCode("refusal"));
  if (res.stop_reason === "max_tokens") throw new GemmaError(claudeErrorCode("max_tokens"));
  const text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
  if (!text) throw new GemmaError("bad_response");
  return text;
}

function failureOf(e: unknown): ClaudeFailure {
  // Status and type only; never request data or the key.
  const kind: ClaudeFailure =
    e instanceof Anthropic.AuthenticationError ? "auth"
    : e instanceof Anthropic.PermissionDeniedError ? "permission"
    : e instanceof Anthropic.BadRequestError ? "bad_request"
    : e instanceof Anthropic.RateLimitError ? "rate_limit"
    : e instanceof Anthropic.APIConnectionTimeoutError ? "timeout"
    : e instanceof Anthropic.APIConnectionError ? "connection"
    : e instanceof Anthropic.InternalServerError ? "overloaded"
    : "other";
  console.error("[claude] read failed:", kind, e instanceof Anthropic.APIError ? e.status : "");
  return kind;
}
