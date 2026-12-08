// Gemini routing decision engine
// Routes requests to free tier, paid tier, or mock based on:
// - Data sensitivity (never send patient data to free tier)
// - Operational mode (Free Only, Hybrid, Paid Only)
// - Current quota and spending limits

export type GeminiTier = "free" | "paid" | "mock";
export type OperationalMode = "free_only" | "hybrid" | "paid_only";

export interface RoutingDecision {
  tier: GeminiTier;
  model: string;
  reason: string; // why this choice was made
}

export interface RoutingContext {
  feature: string; // 'product_read', 'bill_read', 'rx_read', etc.
  sensitiveData: boolean; // true if contains patient/prescription data
  mode: OperationalMode;
  freeQuotaAvailable: boolean; // is free tier quota remaining?
  paidEnabled: boolean; // is paid tier configured?
  paidLimitExceeded?: boolean; // is daily/monthly spending limit hit?
  mockMode: boolean; // are we in mock/test mode?
}

/** Determine which tier and model to use for this request */
export function routeRequest(context: RoutingContext): RoutingDecision {
  // Rule 1: Sensitive data never goes to free tier
  if (context.sensitiveData) {
    if (context.paidEnabled) {
      return {
        tier: "paid",
        model: "gemini-3.8-flash", // paid model
        reason: "Sensitive data (patient/prescription) requires paid tier",
      };
    } else if (context.mockMode) {
      return {
        tier: "mock",
        model: "mock",
        reason: "Sensitive data would use paid tier, but using mock in test mode",
      };
    } else {
      throw new Error("Sensitive data cannot be processed: paid tier not configured");
    }
  }

  // Rule 2: Operational mode determines routing
  if (context.mode === "free_only") {
    if (context.freeQuotaAvailable) {
      return {
        tier: "free",
        model: "gemini-3.8-flash", // free model
        reason: "Free Only mode: free tier has quota",
      };
    } else if (context.mockMode) {
      return {
        tier: "mock",
        model: "mock",
        reason: "Free Only mode: free tier quota exhausted, using mock in test mode",
      };
    } else {
      throw new Error("Free Only mode: free tier quota exhausted, cannot process");
    }
  }

  if (context.mode === "hybrid") {
    // Try free first, fall back to paid, respect spending limits
    if (context.freeQuotaAvailable) {
      return {
        tier: "free",
        model: "gemini-3.8-flash",
        reason: "Hybrid mode: free tier has quota available",
      };
    } else if (context.paidEnabled && !context.paidLimitExceeded) {
      return {
        tier: "paid",
        model: "gemini-2.0-flash",
        reason: "Hybrid mode: free tier quota exhausted, using paid tier",
      };
    } else if (context.mockMode) {
      return {
        tier: "mock",
        model: "mock",
        reason: "Hybrid mode: would use paid tier, but using mock in test mode",
      };
    } else if (context.paidLimitExceeded) {
      throw new Error("Hybrid mode: paid tier spending limit exceeded");
    } else {
      throw new Error("Hybrid mode: free tier exhausted, paid tier not configured");
    }
  }

  if (context.mode === "paid_only") {
    if (context.paidEnabled && !context.paidLimitExceeded) {
      return {
        tier: "paid",
        model: "gemini-2.0-flash",
        reason: "Paid Only mode: always use paid tier",
      };
    } else if (context.paidLimitExceeded) {
      throw new Error("Paid Only mode: spending limit exceeded");
    } else if (context.mockMode) {
      return {
        tier: "mock",
        model: "mock",
        reason: "Paid Only mode: would use paid tier, but using mock in test mode",
      };
    } else {
      throw new Error("Paid Only mode: paid tier not configured");
    }
  }

  throw new Error("Invalid operational mode");
}

/** Check if a feature should use sensitive data protection */
export function isSensitiveFeature(feature: string): boolean {
  const sensitiveFeatures = new Set([
    "rx_read", // prescription reading
    "patient_data", // any patient-specific data
    "medical_history", // health records
  ]);
  return sensitiveFeatures.has(feature);
}

/** Get model recommendations for a feature */
export function getModelRecommendation(
  feature: string,
  tier: GeminiTier
): string {
  const recommendations: Record<string, Record<GeminiTier, string>> = {
    product_read: {
      free: "gemini-3.8-flash", // fast enough for labels
      paid: "gemini-3.8-flash", // faster than Gemma
      mock: "mock",
    },
    bill_read: {
      free: "gemini-3.8-flash", // handles complex formatting
      paid: "gemini-3.8-flash",
      mock: "mock",
    },
    shortage_read: {
      free: "gemini-3.8-flash", // owner: "use the best one and increase the speed"
      paid: "gemini-2-flash", // faster thinking model
      mock: "mock",
    },
    rx_read: {
      free: "not_available", // never on free tier
      paid: "gemini-3.8-flash",
      mock: "mock",
    },
  };

  return recommendations[feature]?.[tier] || "gemini-3.8-flash";
}
