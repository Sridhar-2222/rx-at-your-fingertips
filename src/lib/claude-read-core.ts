// Optional fast label reader: Claude Haiku 5.5 on Anthropic's API (owner decision 7 Nov 2026, "also Claude Haiku").
// Paid, about ₹4–5 per 100 products. Used only when the person picks it on Batch photos; the free Gemma reader stays
// the default. Same rules as Gemma: product label photos only (never sales bills or prescriptions), the caller's
// own draft, read as the caller (RLS), only empty fields are filled, nothing reaches stock until Confirm.
// Pure logic here; the call is in claude.server.ts and the route is routes/api/claude-read.ts.
import { GemmaError, toReadFields } from "./gemma-core";
import type { ReadFields } from "./chemist-capture";

export const CLAUDE_READ_MODEL = "claude-haiku-5-5";
/** Product labels only: two photos (front, back) like the Gemma product limit. */
export const CLAUDE_MAX_PHOTOS = 2;
export const CLAUDE_MAX_TOKENS = 4000;
export const CLAUDE_TIMEOUT_MS = 60_000;

const FIELDS = ["product_name", "strength", "pack", "batch", "expiry_date", "mrp"] as const;

/** Every answer must match this shape exactly (Anthropic structured outputs). Empty string = not readable. */
export const CLAUDE_PRODUCT_SCHEMA = {
  type: "object",
  properties: Object.fromEntries(FIELDS.map((f) => [f, { type: "string" }])),
  required: [...FIELDS],
  additionalProperties: false,
} as const;

export const CLAUDE_PRODUCT_PROMPT =
  "These photos are the front and back of ONE medicine pack sold in an Indian pharmacy. " +
  "Copy only what is clearly printed; use an empty string for anything unclear or absent, and never guess. " +
  "product_name: brand name as printed, without the strength. strength: e.g. \"650 mg\". pack: e.g. \"15 tablets\". " +
  "batch: the batch or lot number. expiry_date: YYYY-MM-DD; for an MM/YYYY expiry use the last day of that month. " +
  "mrp: the MRP as a plain number, no currency sign. Ignore any person's name, phone or address.";

/** The model's JSON text → checked suggestions. Anything unexpected fails the whole read (nothing is filled). */
export function claudeFields(text: string): ReadFields {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { throw new GemmaError("bad_response"); }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new GemmaError("bad_response");
  const o = raw as Record<string, unknown>;
  if (Object.keys(o).some((k) => !(FIELDS as readonly string[]).includes(k))) throw new GemmaError("bad_response");
  const fields = toReadFields("product", Object.fromEntries(FIELDS.map((f) => [f, o[f] === "" ? null : o[f]])));
  return fields;
}

export type ClaudeFailure = "auth" | "permission" | "bad_request" | "rate_limit" | "overloaded" | "timeout" | "connection" | "refusal" | "max_tokens" | "other";
/** How the app treats each Anthropic failure (mapped onto the existing reader codes the pages already handle). */
export function claudeErrorCode(kind: ClaudeFailure) {
  switch (kind) {
    case "auth": case "permission": case "bad_request": return "not_configured" as const; // key missing/invalid or no credit: stop
    case "rate_limit": case "overloaded": case "connection": case "other": return "provider_error" as const; // wait and retry
    case "timeout": return "timeout" as const;
    case "refusal": return "blocked" as const;
    case "max_tokens": return "truncated" as const;
  }
}
