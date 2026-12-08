import { describe, it, expect } from "bun:test";
import { isSensitiveFeature } from "./gemini-router";
import { estimateGeminiCost } from "./gemini-usage";

describe("Gemini routing integration", () => {
  it("identifies sensitive features correctly", () => {
    expect(isSensitiveFeature("rx_read")).toBe(true);
    expect(isSensitiveFeature("patient_data")).toBe(true);
    expect(isSensitiveFeature("medical_history")).toBe(true);
    expect(isSensitiveFeature("product_read")).toBe(false);
    expect(isSensitiveFeature("bill_read")).toBe(false);
    expect(isSensitiveFeature("shortage_read")).toBe(false);
  });

  it("estimates costs correctly for free tier", () => {
    const cost = estimateGeminiCost("gemini-3.8-flash", 1000, 500, "free");
    expect(cost).toBe(0); // Free tier is always free
  });

  it("estimates costs correctly for paid tier", () => {
    // Pricing: input $0.075 per 1M, output $0.30 per 1M
    const cost = estimateGeminiCost("gemini-3.8-flash", 1_000_000, 500_000, "paid");
    // Input: 1M tokens * $0.075 / 1M = $0.075
    // Output: 500K tokens * $0.30 / 1M = $0.15
    // Total: $0.225
    expect(cost).toBeCloseTo(0.225, 3);
  });

  it("calculates zero cost for mock tier", () => {
    const cost = estimateGeminiCost("mock", 10000, 5000, "mock");
    expect(cost).toBe(0);
  });

  it("handles small token counts", () => {
    const cost = estimateGeminiCost("gemini-3.8-flash", 100, 50, "paid");
    // Input: 100 * $0.075 / 1M = $0.0000075
    // Output: 50 * $0.30 / 1M = $0.000015
    // Total: ~$0.000023 (rounded)
    expect(cost).toBeGreaterThan(0);
    expect(cost).toBeLessThan(0.0001);
  });
});
