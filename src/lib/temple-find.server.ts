// Server only. Google's free AI with the Google Search tool (grounding), same key as the other free AI features
// (GEMMA_API_KEY / GEMINI_API_KEY). Returns the text and the web pages Google used. No paid fallback.
import { GemmaError } from "@/lib/gemma-core";
import { gemmaKey } from "@/lib/gemma.server";

/** First AI, then the second (owner: "keep an alternative"). Gemma cannot use Google Search, so it is not in this list. */
export const findModels = (alt: boolean, first = process.env["FREE_AI_MODEL"]) => {
  const list = [first, "gemini-3.8-flash", "gemini-3.5-flash-lite", "gemini-2.5-flash"].filter(
    (m, i, a): m is string => !!m && m.startsWith("gemini") && a.indexOf(m) === i,
  );
  return alt ? [...list.slice(1), list[0]] : list;
};

type Grounded = { text: string; sources: { title: string; url: string }[] };

export async function callGrounded(prompt: string, alt: boolean): Promise<Grounded> {
  const key = gemmaKey();
  if (!key) throw new GemmaError("not_configured");
  let last: GemmaError = new GemmaError("provider_error");
  for (const model of findModels(alt)) {
    let res: Response;
    try {
      res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: { "content-type": "application/json", "x-goog-api-key": key },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            tools: [{ google_search: {} }],
            generationConfig: { maxOutputTokens: 2048, temperature: 0.2 },
          }),
          signal: AbortSignal.timeout(60_000),
        },
      );
    } catch {
      last = new GemmaError("timeout");
      continue;
    }
    if (res.status === 429) throw new GemmaError("quota");
    if (res.status === 401 || res.status === 403) throw new GemmaError("not_configured");
    if (!res.ok) {
      console.error("[temple-find] provider status", res.status, model);
      last = new GemmaError("provider_error");
      continue;
    }
    const body = (await res.json().catch(() => null)) as {
      candidates?: {
        finishReason?: string;
        content?: { parts?: { text?: string; thought?: boolean }[] };
        groundingMetadata?: { groundingChunks?: { web?: { uri?: string; title?: string } }[] };
      }[];
    } | null;
    const c = body?.candidates?.[0];
    const text = (c?.content?.parts ?? [])
      .filter((p) => p.thought !== true && typeof p.text === "string")
      .map((p) => p.text)
      .join("")
      .trim();
    if (!text) {
      last = new GemmaError("bad_response");
      continue;
    }
    const seen = new Set<string>();
    const sources = (c?.groundingMetadata?.groundingChunks ?? [])
      .map((g) => ({ title: (g.web?.title ?? "").slice(0, 80), url: g.web?.uri ?? "" }))
      .filter(
        (s) => /^https:\/\//.test(s.url) && s.title && !seen.has(s.title) && !!seen.add(s.title),
      )
      .slice(0, 6);
    return { text, sources };
  }
  throw last;
}
