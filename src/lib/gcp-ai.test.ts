import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import {
  getGcpAiConfig,
  getGcpAiEndpoint,
  extractGcpText,
  getGcpTokenCounts,
  estimateGcpCost,
  type GcpGenerateResponse,
} from "@/lib/gcp-ai.server";

describe("gcp-ai", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    // Clear env vars before each test
    delete process.env["GCP_PROJECT_ID"];
    delete process.env["GCP_AI_API_KEY"];
    delete process.env["GCP_AI_LOCATION"];
  });

  afterEach(() => {
    // Restore env vars after each test
    process.env = { ...originalEnv };
  });

  describe("getGcpAiConfig", () => {
    it("returns null when credentials missing", () => {
      const config = getGcpAiConfig();
      expect(config).toBeNull();
    });

    it("returns null when only project ID present", () => {
      process.env["GCP_PROJECT_ID"] = "test-project";
      const config = getGcpAiConfig();
      expect(config).toBeNull();
    });

    it("returns config when both credentials present", () => {
      process.env["GCP_PROJECT_ID"] = "test-project";
      process.env["GCP_AI_API_KEY"] = "test-key";

      const config = getGcpAiConfig();
      expect(config).not.toBeNull();
      expect(config?.projectId).toBe("test-project");
      expect(config?.apiKey).toBe("test-key");
      expect(config?.location).toBe("us-central1"); // default
    });

    it("uses custom location from env", () => {
      process.env["GCP_PROJECT_ID"] = "test-project";
      process.env["GCP_AI_API_KEY"] = "test-key";
      process.env["GCP_AI_LOCATION"] = "us-west1";

      const config = getGcpAiConfig();
      expect(config?.location).toBe("us-west1");
    });
  });

  describe("getGcpAiEndpoint", () => {
    it("builds correct endpoint URL", () => {
      const config = {
        projectId: "test-project",
        apiKey: "test-key",
        location: "us-central1",
      };

      const endpoint = getGcpAiEndpoint(config);
      expect(endpoint).toContain("generativelanguage.googleapis.com");
      expect(endpoint).toContain("test-project");
      expect(endpoint).toContain("us-central1");
      expect(endpoint).toContain("gemini-2.0-flash");
      expect(endpoint).toContain("test-key");
    });

    it("uses custom model in endpoint", () => {
      const config = {
        projectId: "test-project",
        apiKey: "test-key",
        location: "us-central1",
      };

      const endpoint = getGcpAiEndpoint(config, "gemini-pro");
      expect(endpoint).toContain("gemini-pro");
    });
  });

  describe("extractGcpText", () => {
    it("extracts text from valid response", () => {
      const response: GcpGenerateResponse = {
        candidates: [
          {
            content: {
              parts: [
                { text: "Hello, world!" },
                { text: " This is a test." },
              ],
            },
          },
        ],
      };

      const text = extractGcpText(response);
      expect(text).toBe("Hello, world! This is a test.");
    });

    it("throws when no candidates", () => {
      const response: GcpGenerateResponse = {
        candidates: [],
      };

      expect(() => extractGcpText(response)).toThrow();
    });

    it("throws when no content", () => {
      const response: GcpGenerateResponse = {
        candidates: [{}],
      };

      expect(() => extractGcpText(response)).toThrow();
    });
  });

  describe("getGcpTokenCounts", () => {
    it("extracts token counts from response", () => {
      const response: GcpGenerateResponse = {
        usageMetadata: {
          promptTokenCount: 100,
          candidatesTokenCount: 50,
          totalTokenCount: 150,
        },
      };

      const counts = getGcpTokenCounts(response);
      expect(counts.inputTokens).toBe(100);
      expect(counts.outputTokens).toBe(50);
      expect(counts.totalTokens).toBe(150);
    });

    it("returns zeros when no usage metadata", () => {
      const response: GcpGenerateResponse = {};

      const counts = getGcpTokenCounts(response);
      expect(counts.inputTokens).toBe(0);
      expect(counts.outputTokens).toBe(0);
      expect(counts.totalTokens).toBe(0);
    });
  });

  describe("estimateGcpCost", () => {
    it("calculates cost for Gemini 2.0 Flash", () => {
      // 1M input tokens at $0.075, 1M output tokens at $0.30
      const cost = estimateGcpCost(1_000_000, 1_000_000);
      expect(cost).toBeCloseTo(0.375, 3);
    });

    it("calculates zero cost for no tokens", () => {
      const cost = estimateGcpCost(0, 0);
      expect(cost).toBe(0);
    });

    it("calculates partial cost for small token counts", () => {
      // 1K input tokens: (1000 / 1M) * 0.075 = $0.000075
      // 1K output tokens: (1000 / 1M) * 0.30 = $0.0003
      const cost = estimateGcpCost(1_000, 1_000);
      expect(cost).toBeCloseTo(0.000375, 6);
    });

    it("scales correctly for large token counts", () => {
      // 10M input + 5M output
      const cost = estimateGcpCost(10_000_000, 5_000_000);
      const expected = (10 * 0.075) + (5 * 0.30); // 0.75 + 1.50 = 2.25
      expect(cost).toBeCloseTo(expected, 3);
    });
  });
});
