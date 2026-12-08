// API usage logging for Gemini and other AI providers
// Records all calls for cost analysis, quota tracking, and monitoring
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export interface ApiUsageLog {
  vertical: "chemist" | "distributor" | "hospital" | "doctor" | "patient";
  feature: string; // 'product_read', 'bill_read', 'shortage_read', etc.
  model: string; // 'gemini-3.8-flash', 'claude', 'openai', 'mock', etc.
  tier: "free" | "paid" | "mock";
  inputTokens?: number;
  outputTokens?: number;
  success: boolean;
  errorCode?: string; // null if success
  estimatedCostUsd: number;
  requestId?: string; // trace to draft/capture
  metadata?: Record<string, unknown>;
}

/** Estimate cost for Gemini call (based on Nov 2026 pricing) */
export function estimateGeminiCost(
  model: string,
  inputTokens: number,
  outputTokens: number,
  tier: "free" | "paid" | "mock"
): number {
  if (tier === "free" || tier === "mock") return 0; // Free and mock tiers are free

  // Paid tier pricing (Google Cloud AI, Nov 2026 estimated)
  const pricing: Record<string, { input: number; output: number }> = {
    "gemini-3.8-flash": { input: 0.075, output: 0.3 }, // per 1M tokens
    "gemini-3.5-flash": { input: 0.075, output: 0.3 },
    "gemini-3.5-flash-lite": { input: 0.075, output: 0.3 },
    "gemini-2-flash": { input: 0.1, output: 0.4 },
    "gemma-4": { input: 0.15, output: 0.6 },
  };

  const rate = pricing[model] || { input: 0.1, output: 0.4 };
  const costUsd =
    (inputTokens * (rate.input / 1_000_000)) +
    (outputTokens * (rate.output / 1_000_000));
  return Math.round(costUsd * 1_000_000) / 1_000_000; // 6 decimal places
}

/** Log API usage to database (server-side only) */
export async function logApiUsage(
  supabase: ReturnType<typeof createClient<Database>>,
  log: ApiUsageLog
): Promise<void> {
  try {
    const { error } = await (supabase.from("ai_api_usage" as any) as any).insert({
      vertical: log.vertical,
      feature: log.feature,
      model: log.model,
      tier: log.tier,
      input_tokens: log.inputTokens ?? null,
      output_tokens: log.outputTokens ?? null,
      success: log.success,
      error_code: log.errorCode ?? null,
      estimated_cost_usd: log.estimatedCostUsd,
      request_id: log.requestId ?? null,
      metadata: log.metadata ?? null,
    });

    if (error) {
      console.error("[gemini-usage] failed to log:", error.message);
    }
  } catch (e) {
    // Non-fatal: don't block requests if logging fails
    console.error("[gemini-usage] exception:", e);
  }
}

/** Get current spending for owner */
export async function getCurrentSpending(
  supabase: ReturnType<typeof createClient<Database>>,
  ownerId: string
): Promise<{
  mode: string;
  dailyLimit: number | null;
  monthlyLimit: number | null;
  currentMonthSpent: number;
  currentDaySpent: number;
} | null> {
  const { data, error } = await (supabase.rpc as any)(
    "get_spending_controls",
    { owner_id: ownerId }
  ).single();

  if (error) {
    console.error("[gemini-usage] failed to get spending:", error.message);
    return null;
  }

  return {
    mode: data?.mode || "hybrid",
    dailyLimit: data?.daily_limit_usd,
    monthlyLimit: data?.monthly_limit_usd,
    currentMonthSpent: data?.current_month_spent || 0,
    currentDaySpent: data?.current_day_spent || 0,
  };
}
