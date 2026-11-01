// Server-only: Gemma on the Google Gemini Developer API (free tier). Only GEMMA_API_KEY / GEMINI_API_KEY.
// Never routes through any other provider or gateway; no paid fallback.
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { resolveReaderAuthConfig } from '@/lib/automatic-photo-reading';
import { extractGemmaText, GEMMA_MODEL, GEMMA_TIMEOUT_MS, GemmaError, gemmaStatus } from "@/lib/gemma-core";

export function gemmaKey(): string | null {
  return process.env["GEMMA_API_KEY"] || process.env["GEMINI_API_KEY"] || null;
}

export type GemmaPart = { text: string } | { inline_data: { mime_type: string; data: string } };

/** Request body for generateContent. Thinking is turned off ("minimal", per ai.google.dev/gemma/docs/core/gemma_on_gemini_api)
 *  so the bounded output budget goes to the answer; any thought parts are still dropped in extractGemmaText. */
export async function callGemma(parts: GemmaPart[], maxOutputTokens: number, maxChars?: number): Promise<string> {
  const key = gemmaKey();
  if (!key) throw new GemmaError("not_configured");
  let res: Response;
  try {
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMMA_MODEL}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: { maxOutputTokens, temperature: 0, thinkingConfig: { thinkingLevel: "minimal" } } }),
      signal: AbortSignal.timeout(GEMMA_TIMEOUT_MS),
    });
  } catch (e) {
    throw new GemmaError(e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError") ? "timeout" : "provider_error");
  }
  if (res.status === 429) throw new GemmaError("quota");
  if (res.status === 401 || res.status === 403) { console.error("[gemma] provider refused key", res.status); throw new GemmaError("not_configured"); }
  if (!res.ok) { console.error("[gemma] provider status", res.status); throw new GemmaError("provider_error"); }
  const raw = await res.text();
  if (raw.length > 400_000) throw new GemmaError("truncated");
  let body: unknown;
  try { body = JSON.parse(raw); } catch { throw new GemmaError("bad_response"); }
  return extractGemmaText(body, maxChars);
}

/** Supabase client acting AS the caller (RLS applies). Verifies the user with auth.getUser. */
export async function userClient(request: Request) {
  const { url, key: pk } = resolveReaderAuthConfig(
    { url: process.env["SUPABASE_URL"], key: process.env["SUPABASE_PUBLISHABLE_KEY"] },
    { url: import.meta.env['VITE_SUPABASE_URL'], key: import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY'] },
  );
  const auth = request.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!url || !pk || !token || token.split(".").length !== 3) throw new GemmaError("unauthorized");
  const supabase = createClient<Database>(url, pk, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      headers: { Authorization: `Bearer ${token}` },
      fetch: (input, init) => { const h = new Headers(init?.headers); h.set("apikey", pk); return fetch(input, { ...init, headers: h }); },
    },
  });
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) throw new GemmaError("unauthorized");
  return { supabase, userId: data.user.id };
}

/** Fallback when this app has no Google key: use the Supabase `ocr-read` function, which reads
 *  GEMINI_API_KEY from Supabase secrets. Same caller token, so the same photo-access rules apply there. */
export async function readViaSupabase(request: Request, kind: "product" | "purchase", paths: string[]): Promise<Record<string, unknown>> {
  const { url, key: pk } = resolveReaderAuthConfig(
    { url: process.env["SUPABASE_URL"], key: process.env["SUPABASE_PUBLISHABLE_KEY"] },
    { url: import.meta.env['VITE_SUPABASE_URL'], key: import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY'] },
  );
  const auth = request.headers.get("authorization") ?? "";
  if (!url || !pk || !auth.startsWith("Bearer ")) throw new GemmaError("unauthorized");
  let res: Response;
  try {
    res = await fetch(`${url}/functions/v1/ocr-read`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: auth, apikey: pk },
      body: JSON.stringify({ kind, paths }),
      signal: AbortSignal.timeout(GEMMA_TIMEOUT_MS),
    });
  } catch (e) {
    throw new GemmaError(e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError") ? "timeout" : "provider_error");
  }
  if (res.status === 503) throw new GemmaError("not_configured");
  if (res.status === 429) throw new GemmaError("quota");
  if (res.status === 401) throw new GemmaError("unauthorized");
  if (res.status === 403 || res.status === 404) throw new GemmaError("forbidden");
  if (!res.ok) { console.error("[gemma] supabase reader status", res.status); throw new GemmaError("provider_error"); }
  let body: unknown;
  try { body = await res.json(); } catch { throw new GemmaError("bad_response"); }
  const fields = (body as { fields?: unknown })?.fields;
  if (!fields || typeof fields !== "object") throw new GemmaError("bad_response");
  return fields as Record<string, unknown>;
}

export function gemmaFail(e: unknown): Response {
  const code = e instanceof GemmaError ? e.code : "provider_error";
  if (!(e instanceof GemmaError)) console.error("[gemma] unexpected", e instanceof Error ? e.message : "error");
  return Response.json({ ok: false, error: code }, { status: gemmaStatus[code], headers: { "cache-control": "no-store" } });
}
