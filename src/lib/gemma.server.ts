// Server-only: Gemini routing with cost control, quota management, and optional paid-tier fallback.
// Integrates with new gemini-router, gemini-free, gemini-paid, gemini-usage, and gemini-mock modules.
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { resolveReaderAuthConfig } from '@/lib/automatic-photo-reading';
import { extractGemmaText, GEMMA_MIN_RETRY_MS, GEMMA_MODEL, GEMMA_RETRY_PAUSE_MS, GEMMA_TIMEOUT_MS, GEMMA_TOTAL_BUDGET_MS, GemmaError, gemmaShouldRetry, gemmaStatus } from "@/lib/gemma-core";
import { routeRequest, isSensitiveFeature } from "@/lib/gemini-router";
import { hasFreeTierQuota, incrementFreeTierUsage } from "@/lib/gemini-free";
import { isPaidTierConfigured, getSpendingLimits, isDailyLimitExceeded, isMonthlyLimitExceeded } from "@/lib/gemini-paid";
import { logApiUsage, estimateGeminiCost } from "@/lib/gemini-usage";
import { isMockModeEnabled, getMockResponse } from "@/lib/gemini-mock";
import { callGcpAi, extractGcpText, getGcpTokenCounts, estimateGcpCost } from "@/lib/gcp-ai.server";

export function gemmaKey(): string | null {
  return process.env["GEMMA_API_KEY"] || process.env["GEMINI_API_KEY"] || null;
}

export type GemmaPart = { text: string } | { inline_data: { mime_type: string; data: string } };

/** Request body for generateContent. Thinking is turned off ("minimal", per ai.google.dev/gemma/docs/core/gemma_on_gemini_api)
 *  so the bounded output budget goes to the answer; any thought parts are still dropped in extractGemmaText. */
export const gemmaTiming = { pauseMs: GEMMA_RETRY_PAUSE_MS };

/** Same Google key and retry rules; `model` lets the shortage-list reader use a faster Gemini Flash model
 *  (owner, 12 Nov 2026: "use the best one and increase the speed"). Gemini 2.x takes thinkingBudget, not thinkingLevel. */
export async function callGemma(parts: GemmaPart[], maxOutputTokens: number, maxChars?: number, model: string = GEMMA_MODEL): Promise<string> {
  const key = gemmaKey();
  if (!key) throw new GemmaError("not_configured");
  // Gemini 2.x takes thinkingBudget; Gemma and Gemini 3.x take thinkingLevel.
  const thinkingConfig = model.startsWith("gemini-2") ? { thinkingBudget: 0 } : { thinkingLevel: "minimal" };
  const json = model.startsWith("gemini") ? { responseMimeType: "application/json" } : {};
  const body = JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: { maxOutputTokens, temperature: 0, thinkingConfig, ...json } });
  const deadline = Date.now() + GEMMA_TOTAL_BUDGET_MS;
  let res: Response | null = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    const waitMs = Math.min(GEMMA_TIMEOUT_MS, deadline - Date.now());
    let outcome: number | "timeout";
    try {
      res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": key },
        body,
        signal: AbortSignal.timeout(waitMs),
      });
      outcome = res.status;
    } catch (e) {
      if (!(e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError"))) throw new GemmaError("provider_error");
      outcome = "timeout";
      res = null;
    }
    if (outcome !== "timeout" && res?.ok) break;
    const canRetry = gemmaShouldRetry(attempt, outcome) && deadline - Date.now() - gemmaTiming.pauseMs >= GEMMA_MIN_RETRY_MS;
    if (outcome === "timeout") {
      if (!canRetry) { console.error("[gemma] timed out"); throw new GemmaError("timeout"); }
    } else if (res && !res.ok) {
      const info = await providerErrorInfo(res);
      console.error("[gemma] provider status", res.status, info.status, info.message, info.reasons.join(","));
      if (!canRetry) {
        if (res.status === 429) throw new GemmaError("quota");
        if (res.status === 401 || res.status === 403 || (res.status === 400 && info.reasons.includes("API_KEY_INVALID"))) throw new GemmaError("not_configured");
        throw new GemmaError("provider_error");
      }
    }
    console.error("[gemma] retrying after", outcome);
    await new Promise((r) => setTimeout(r, gemmaTiming.pauseMs));
  }
  if (!res) throw new GemmaError("provider_error");
  const raw = await res.text();
  if (raw.length > 400_000) { console.error("[gemma] unusable answer: truncated (too large)"); throw new GemmaError("truncated"); }
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { console.error("[gemma] unusable answer: bad_response (not JSON)"); throw new GemmaError("bad_response"); }
  try {
    return extractGemmaText(parsed, maxChars);
  } catch (e) {
    const b = parsed as { candidates?: { finishReason?: string }[]; promptFeedback?: { blockReason?: string } };
    console.error("[gemma] unusable answer:", e instanceof GemmaError ? e.code : "error",
      "finishReason", b?.candidates?.[0]?.finishReason ?? "none", "blockReason", b?.promptFeedback?.blockReason ?? "none");
    throw e;
  }
}

/** Google's error fields only (never request data or the key). */
async function providerErrorInfo(res: Response): Promise<{ status: string; message: string; reasons: string[] }> {
  try {
    const d = JSON.parse(await res.text()) as { error?: { status?: string; message?: string; details?: { reason?: string }[] } };
    const e = d.error ?? {};
    return {
      status: String(e.status ?? ""),
      message: String(e.message ?? "").slice(0, 300),
      reasons: (e.details ?? []).map((x) => x?.reason).filter((r): r is string => typeof r === "string"),
    };
  } catch { return { status: "", message: "", reasons: [] }; }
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

export function gemmaFail(e: unknown): Response {
  const code = e instanceof GemmaError ? e.code : "provider_error";
  if (!(e instanceof GemmaError)) console.error("[gemma] unexpected", e instanceof Error ? e.message : "error");
  return Response.json({ ok: false, error: code }, { status: gemmaStatus[code], headers: { "cache-control": "no-store" } });
}

/** Best free Google model first (owner, 20 Nov 2026: "no card or cash; use one of the premium services"):
 *  Gemini Flash on the same free key, then Flash-Lite, then Gemma. Moves on only when a model is not open to this
 *  key (provider_error); quota, key, timeout and bad answers stop as before. FREE_AI_MODEL overrides the first try. */
export const freeModels = (first = process.env["FREE_AI_MODEL"]) =>
  [first, "gemini-3.8-flash", "gemini-3.5-flash-lite", GEMMA_MODEL].filter((m, i, a): m is string => !!m && a.indexOf(m) === i);

export async function callBestFree(parts: GemmaPart[], maxOutputTokens: number, maxChars?: number): Promise<string> {
  let last: unknown;
  for (const model of freeModels()) {
    try { return await callGemma(parts, maxOutputTokens, maxChars, model); }
    catch (e) { last = e; if (!(e instanceof GemmaError && e.code === "provider_error")) throw e; }
  }
  throw last;
}

/** Routing context for callGemmaRouted */
export interface RoutingContext {
  feature: string; // 'product_read', 'bill_read', 'shortage_read', 'explain', 'rx_read', etc.
  vertical: "chemist" | "distributor" | "hospital" | "doctor" | "patient";
  requestId?: string; // draft_id, capture_id, etc. for tracing
  supabase?: ReturnType<typeof createClient<Database>>; // for logging and quota checks
  userId?: string; // for spending limit checks
}

/** Call Gemini with routing, quota management, and usage logging
 *  Respects operational mode (Free Only, Hybrid, Paid Only), spending limits, and mocking. */
export async function callGemmaRouted(
  parts: GemmaPart[],
  maxOutputTokens: number,
  context: RoutingContext,
  maxChars?: number
): Promise<string> {
  const { feature, vertical, requestId, supabase, userId } = context;
  const isSensitive = isSensitiveFeature(feature);

  // Determine which tier to use
  const mockMode = isMockModeEnabled();
  const freeQuotaOk = supabase ? await hasFreeTierQuota(supabase) : false;
  const paidEnabled = isPaidTierConfigured();

  // Get operational mode from database (defaults to "hybrid")
  let mode: "free_only" | "hybrid" | "paid_only" = "hybrid";
  let paidLimitExceeded = false;

  if (supabase && userId) {
    try {
      const limits = await getSpendingLimits(supabase, userId);
      if (limits) {
        mode = (limits.mode as "free_only" | "hybrid" | "paid_only") || "hybrid";
        paidLimitExceeded = isDailyLimitExceeded(limits) || isMonthlyLimitExceeded(limits);
      }
    } catch (e) {
      console.warn("[gemma-routed] failed to get spending limits:", e instanceof Error ? e.message : "unknown");
      // Continue with defaults
    }
  }

  const decision = routeRequest({
    feature,
    sensitiveData: isSensitive,
    mode,
    freeQuotaAvailable: freeQuotaOk,
    paidEnabled,
    paidLimitExceeded,
    mockMode,
  });

  // Handle mock mode
  if (decision.tier === "mock") {
    const mockResp = getMockResponse(feature);
    if (supabase) {
      const log: Parameters<typeof logApiUsage>[1] = {
        vertical,
        feature,
        model: decision.model,
        tier: "mock",
        success: mockResp.success,
        estimatedCostUsd: 0,
        ...(mockResp.error && { errorCode: mockResp.error }),
        ...(requestId && { requestId }),
      };
      await logApiUsage(supabase, log);
    }
    if (!mockResp.success) {
      throw new GemmaError("bad_response");
    }
    return mockResp.text || "";
  }

  // Call the actual API (free or paid)
  let model = decision.model;
  let inputTokens = 0;
  let outputTokens = 0;
  let success = false;
  let errorCode: string | undefined;

  try {
    let result: string;

    if (decision.tier === "paid") {
      // Use Google Cloud AI for paid tier
      const inputText = parts.filter((p) => "text" in p).map((p) => ("text" in p ? p.text : "")).join(" ");
      const prompt = inputText;

      const gcpResponse = await callGcpAi(prompt, model, maxOutputTokens, 0.7);
      result = extractGcpText(gcpResponse);

      const tokens = getGcpTokenCounts(gcpResponse);
      inputTokens = tokens.inputTokens;
      outputTokens = tokens.outputTokens;
    } else {
      // Use free tier (Gemini Developer API)
      result = await callBestFree(parts, maxOutputTokens, maxChars);
      // Estimate tokens (rough: input = parts text length / 4, output = result length / 4)
      const inputText = parts.filter((p) => "text" in p).map((p) => ("text" in p ? p.text : "")).join(" ");
      inputTokens = Math.ceil(inputText.length / 4);
      outputTokens = Math.ceil(result.length / 4);
    }

    success = true;

    // Increment free tier quota if using free tier
    if (decision.tier === "free" && supabase) {
      await incrementFreeTierUsage(supabase, 1);
    }

    // Log usage
    if (supabase) {
      const cost = decision.tier === "paid"
        ? estimateGcpCost(inputTokens, outputTokens, model)
        : estimateGeminiCost(model, inputTokens, outputTokens, "free");

      const log: Parameters<typeof logApiUsage>[1] = {
        vertical,
        feature,
        model,
        tier: decision.tier as "free" | "paid" | "mock",
        inputTokens,
        outputTokens,
        success: true,
        estimatedCostUsd: cost,
        ...(requestId && { requestId }),
      };
      await logApiUsage(supabase, log);
    }

    return result;
  } catch (e) {
    errorCode = e instanceof GemmaError ? e.code : "provider_error";

    // Log failure
    if (supabase) {
      const log: Parameters<typeof logApiUsage>[1] = {
        vertical,
        feature,
        model,
        tier: decision.tier as "free" | "paid" | "mock",
        success: false,
        errorCode,
        estimatedCostUsd: 0,
        ...(inputTokens && { inputTokens }),
        ...(outputTokens && { outputTokens }),
        ...(requestId && { requestId }),
      };
      await logApiUsage(supabase, log);
    }

    throw e;
  }
}
