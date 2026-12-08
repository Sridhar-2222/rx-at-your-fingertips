// Google Cloud Generative AI integration (paid tier)
// Handles API calls to Cloud AI with authentication and cost tracking

export interface GcpAiConfig {
  projectId: string;
  apiKey: string;
  location?: string;
}

export interface GcpGenerateRequest {
  contents: Array<{
    parts: Array<{
      text: string;
    }>;
  }>;
  safetySettings?: Array<{
    category: string;
    threshold: string;
  }>;
  generationConfig?: {
    maxOutputTokens?: number;
    temperature?: number;
    topP?: number;
    topK?: number;
  };
}

export interface GcpGenerateResponse {
  candidates?: Array<{
    content?: {
      parts: Array<{
        text: string;
      }>;
    };
    finishReason?: string;
    safetyRatings?: Array<{
      category: string;
      probability: string;
    }>;
  }>;
  usageMetadata?: {
    promptTokenCount: number;
    candidatesTokenCount: number;
    totalTokenCount: number;
  };
  error?: {
    code: number;
    message: string;
    status: string;
  };
}

/** Get GCP AI configuration from environment */
export function getGcpAiConfig(): GcpAiConfig | null {
  const projectId = process.env["GCP_PROJECT_ID"];
  const apiKey = process.env["GCP_AI_API_KEY"];

  if (!projectId || !apiKey) {
    return null;
  }

  return {
    projectId,
    apiKey,
    location: process.env["GCP_AI_LOCATION"] || "us-central1",
  };
}

/** Build endpoint URL for GCP Generative AI */
export function getGcpAiEndpoint(
  config: GcpAiConfig,
  model: string = "gemini-2.0-flash"
): string {
  return `https://generativelanguage.googleapis.com/v1beta/projects/${config.projectId}/locations/${config.location}/models/${model}:generateContent?key=${config.apiKey}`;
}

/** Call Google Cloud Generative AI endpoint */
export async function callGcpAi(
  prompt: string,
  model: string = "gemini-2.0-flash",
  maxOutputTokens: number = 1024,
  temperature: number = 0.7
): Promise<GcpGenerateResponse> {
  const config = getGcpAiConfig();

  if (!config) {
    throw new Error(
      "[gcp-ai] GCP credentials not configured (GCP_PROJECT_ID, GCP_AI_API_KEY)"
    );
  }

  const endpoint = getGcpAiEndpoint(config, model);

  const request: GcpGenerateRequest = {
    contents: [
      {
        parts: [
          {
            text: prompt,
          },
        ],
      },
    ],
    generationConfig: {
      maxOutputTokens,
      temperature,
      topP: 0.95,
      topK: 40,
    },
    safetySettings: [
      {
        category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
        threshold: "BLOCK_NONE",
      },
      {
        category: "HARM_CATEGORY_HATE_SPEECH",
        threshold: "BLOCK_NONE",
      },
      {
        category: "HARM_CATEGORY_HARASSMENT",
        threshold: "BLOCK_NONE",
      },
      {
        category: "HARM_CATEGORY_DANGEROUS_CONTENT",
        threshold: "BLOCK_NONE",
      },
    ],
  };

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `[gcp-ai] HTTP ${response.status}: ${errorText.slice(0, 200)}`
      );
    }

    const data: GcpGenerateResponse = await response.json();

    if (data.error) {
      throw new Error(
        `[gcp-ai] API error (${data.error.code}): ${data.error.message}`
      );
    }

    return data;
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`[gcp-ai] request failed: ${error.message}`);
    }
    throw error;
  }
}

/** Extract text response from GCP API response */
export function extractGcpText(response: GcpGenerateResponse): string {
  if (!response.candidates || response.candidates.length === 0) {
    throw new Error("[gcp-ai] No candidates in response");
  }

  const candidate = response.candidates[0];
  if (!candidate || !candidate.content || !candidate.content.parts || candidate.content.parts.length === 0) {
    throw new Error("[gcp-ai] No content in candidate");
  }

  return candidate.content.parts.map((part) => part.text).join("");
}

/** Get token counts from response */
export function getGcpTokenCounts(response: GcpGenerateResponse): {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
} {
  const usage = response.usageMetadata || {
    promptTokenCount: 0,
    candidatesTokenCount: 0,
    totalTokenCount: 0,
  };

  return {
    inputTokens: usage.promptTokenCount,
    outputTokens: usage.candidatesTokenCount,
    totalTokens: usage.totalTokenCount,
  };
}

/** Estimate cost for GCP model (Gemini 2.0 Flash pricing) */
export function estimateGcpCost(
  inputTokens: number,
  outputTokens: number,
  model: string = "gemini-2.0-flash"
): number {
  // Gemini 2.0 Flash pricing (as of Dec 2026)
  // Input: $0.075 per 1M tokens
  // Output: $0.30 per 1M tokens
  const inputCost = (inputTokens / 1_000_000) * 0.075;
  const outputCost = (outputTokens / 1_000_000) * 0.3;

  return inputCost + outputCost;
}
