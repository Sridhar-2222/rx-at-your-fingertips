// Paid-tier manager for Google Cloud Generative AI
// Handles credentials, spending limits, and cost estimation

import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export interface SpendingLimits {
  mode: string;
  dailyLimitUsd: number | null;
  monthlyLimitUsd: number | null;
  currentMonthSpent: number;
  currentDaySpent: number;
}

/** Check if paid tier is configured (Google Cloud credentials available) */
export function isPaidTierConfigured(): boolean {
  const hasGcpKey = !!process.env["GCP_AI_CREDENTIALS"];
  const hasGcpProject = !!process.env["GCP_PROJECT_ID"];
  return hasGcpKey && hasGcpProject;
}

/** Get Google Cloud AI endpoint */
export function getGcpAiEndpoint(): string {
  const projectId = process.env["GCP_PROJECT_ID"] || "default";
  return `https://generativelanguage.googleapis.com/v1beta/projects/${projectId}/locations/us-central1`;
}

/** Get current spending for owner (from database) */
export async function getSpendingLimits(
  supabase: ReturnType<typeof createClient<Database>>,
  ownerId: string
): Promise<SpendingLimits | null> {
  try {
    const { data, error } = await (supabase.rpc as any)(
      "get_spending_controls",
      { owner_id: ownerId }
    ).single();

    if (error) {
      console.error("[gemini-paid] failed to get limits:", error.message);
      return null;
    }

    return {
      mode: data?.mode || "hybrid",
      dailyLimitUsd: data?.daily_limit_usd,
      monthlyLimitUsd: data?.monthly_limit_usd,
      currentMonthSpent: data?.current_month_spent || 0,
      currentDaySpent: data?.current_day_spent || 0,
    };
  } catch (e) {
    console.error("[gemini-paid] exception:", e);
    return null;
  }
}

/** Check if daily spending limit exceeded */
export function isDailyLimitExceeded(limits: SpendingLimits): boolean {
  if (!limits.dailyLimitUsd) return false;
  return limits.currentDaySpent >= limits.dailyLimitUsd;
}

/** Check if monthly spending limit exceeded (hard limit) */
export function isMonthlyLimitExceeded(limits: SpendingLimits): boolean {
  if (!limits.monthlyLimitUsd) return false;
  return limits.currentMonthSpent >= limits.monthlyLimitUsd;
}

/** Get warning message if approaching limits */
export function getSpendingWarning(limits: SpendingLimits): string | null {
  // Daily warning at 80%
  if (limits.dailyLimitUsd) {
    const dailyPercent = limits.currentDaySpent / limits.dailyLimitUsd;
    if (dailyPercent >= 0.8) {
      return `Daily AI spending at ${Math.round(dailyPercent * 100)}%: $${limits.currentDaySpent.toFixed(2)} of $${limits.dailyLimitUsd.toFixed(2)}`;
    }
  }

  // Monthly warning at 80%
  if (limits.monthlyLimitUsd) {
    const monthlyPercent = limits.currentMonthSpent / limits.monthlyLimitUsd;
    if (monthlyPercent >= 0.8) {
      return `Monthly AI spending at ${Math.round(monthlyPercent * 100)}%: $${limits.currentMonthSpent.toFixed(2)} of $${limits.monthlyLimitUsd.toFixed(2)}`;
    }
  }

  return null;
}

/** Human-readable spending status */
export function formatSpendingStatus(limits: SpendingLimits): string {
  let status = `Mode: ${limits.mode}`;

  if (limits.dailyLimitUsd) {
    status += ` | Daily: $${limits.currentDaySpent.toFixed(2)}/$${limits.dailyLimitUsd.toFixed(2)}`;
  }

  if (limits.monthlyLimitUsd) {
    status += ` | Monthly: $${limits.currentMonthSpent.toFixed(2)}/$${limits.monthlyLimitUsd.toFixed(2)}`;
  }

  return status;
}
