// Free-tier quota management for Gemini Developer API
// Tracks daily quota (1,500 requests/day per Google's limit)
// Auto-resets at UTC midnight

import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

const FREE_QUOTA_DAILY = 1500; // Google's limit

export interface QuotaStatus {
  date: string;
  requestsAllowed: number;
  requestsUsed: number;
  requestsRemaining: number;
}

/** Get current free-tier quota status */
export async function getFreeTierQuota(
  supabase: ReturnType<typeof createClient<Database>>
): Promise<QuotaStatus | null> {
  try {
    const { data, error } = await (supabase.rpc as any)(
      "get_free_quota_status"
    ).single();

    if (error) {
      console.error("[gemini-free] failed to get quota:", error.message);
      return null;
    }

    return {
      date: data?.date || new Date().toISOString().split("T")[0],
      requestsAllowed: data?.requests_allowed || FREE_QUOTA_DAILY,
      requestsUsed: data?.requests_used || 0,
      requestsRemaining: data?.requests_remaining || FREE_QUOTA_DAILY,
    };
  } catch (e) {
    console.error("[gemini-free] exception:", e);
    return null;
  }
}

/** Check if free tier has quota available */
export async function hasFreeTierQuota(
  supabase: ReturnType<typeof createClient<Database>>
): Promise<boolean> {
  const quota = await getFreeTierQuota(supabase);
  if (!quota) return false; // Assume no quota if we can't check
  return quota.requestsRemaining > 0;
}

/** Increment free tier quota usage */
export async function incrementFreeTierUsage(
  supabase: ReturnType<typeof createClient<Database>>,
  requests: number = 1
): Promise<void> {
  try {
    const { error } = await (supabase.rpc as any)(
      "increment_free_quota_usage",
      { requests }
    );

    if (error) {
      console.error("[gemini-free] failed to increment quota:", error.message);
    }
  } catch (e) {
    console.error("[gemini-free] exception:", e);
  }
}

/** Human-readable quota status message */
export function formatQuotaStatus(quota: QuotaStatus): string {
  const percent = Math.round(
    (quota.requestsUsed / quota.requestsAllowed) * 100
  );
  return `Free tier: ${quota.requestsUsed}/${quota.requestsAllowed} (${percent}%) - ${quota.requestsRemaining} remaining today`;
}
