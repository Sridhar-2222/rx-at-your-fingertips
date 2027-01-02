// Server-only: grounded Google Search on the EXISTING free Google key (GEMMA_API_KEY / GEMINI_API_KEY), Gemini models
// only (Gemma cannot search). Same no-paid-fallback rule as gemma.server.ts. Switched OFF unless the owner sets
// CHEMIST_AI_WEB_SEARCH=on, so no search quota is used before approval. Only the cleaned public query is sent.
import { GemmaError } from "@/lib/gemma-core";
import { freeModels, gemmaKey } from "@/lib/gemma.server";
import { parseGrounded, type GroundedAnswer } from "./web";

export const webSearchOn = () => process.env["CHEMIST_AI_WEB_SEARCH"] === "on" && !!gemmaKey();

export async function groundedSearch(prompt: string): Promise<GroundedAnswer | null> {
  const key = gemmaKey();
  if (!key) throw new GemmaError("not_configured");
  const models = freeModels().filter((m) => m.startsWith("gemini"));
  let last: GemmaError = new GemmaError("provider_error");
  for (const model of models) {
    const thinkingConfig = model.startsWith("gemini-2") ? { thinkingBudget: 0 } : { thinkingLevel: "minimal" };
    let res: Response;
    try {
      res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], tools: [{ google_search: {} }], generationConfig: { maxOutputTokens: 700, temperature: 0, thinkingConfig } }),
        signal: AbortSignal.timeout(25_000),
      });
    } catch { throw new GemmaError("timeout"); }
    if (res.ok) {
      const raw = await res.text();
      if (raw.length > 400_000) throw new GemmaError("truncated");
      try { return parseGrounded(JSON.parse(raw)); } catch { throw new GemmaError("bad_response"); }
    }
    console.error("[chemist-ai] search status", res.status, model);
    if (res.status === 429) throw new GemmaError("quota");
    if (res.status === 401 || res.status === 403) throw new GemmaError("not_configured");
    last = new GemmaError("provider_error"); // model not open to this key (404/400): try the next free model
  }
  throw last;
}
