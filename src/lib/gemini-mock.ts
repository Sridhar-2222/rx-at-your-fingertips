// Mock responses for Gemini API (testing and development only)
// Provides realistic synthetic responses for cost-free testing
// Deterministic: same input produces same output

export interface MockResponse {
  success: boolean;
  text?: string | undefined;
  error?: string | undefined;
}

/** Generate mock response for product label reading */
export function mockProductRead(): MockResponse {
  return {
    success: true,
    text: JSON.stringify({
      product_name: "Aspirin Tablet",
      strength: "500 mg",
      pack: "10 tablets",
      batch: "BATCH2612A",
      expiry_date: "2027-06-30",
      mrp: "24.00",
      manufacturer: "Generic Labs",
    }),
  };
}

/** Generate mock response for bill reading */
export function mockBillRead(): MockResponse {
  return {
    success: true,
    text: JSON.stringify({
      lines: [
        {
          product_name: "Paracetamol Tablet",
          strength: "650 mg",
          quantity: 50,
          rate: 12.5,
          amount: 625.0,
        },
        {
          product_name: "Cough Syrup",
          strength: "100 ml",
          quantity: 10,
          rate: 45.0,
          amount: 450.0,
        },
      ],
      total: 1075.0,
      date: "2026-12-08",
      invoice: "INV-2612-001",
    }),
  };
}

/** Generate mock response for shortage list reading */
export function mockShortageRead(): MockResponse {
  return {
    success: true,
    text: JSON.stringify({
      items: [
        { name: "Amoxicillin 500mg", quantity: 0 },
        { name: "Metformin 500mg", quantity: 5 },
        { name: "Atorvastatin 20mg", quantity: 3 },
      ],
      notes: "Stock verification needed",
    }),
  };
}

/** Generate mock response for data explanation */
export function mockExplain(
  dataType: string = "summary"
): MockResponse {
  const explanations: Record<string, string> = {
    summary:
      "Total sales this month: ₹45,230. Average daily sales: ₹1,507. Top product: Paracetamol (₹8,500). Stock turnover: Good.",
    inventory:
      "Current inventory value: ₹156,780. Fast-moving items (5+ per week): 23. Slow-moving (< 1 per week): 8. Expiring soon (< 30 days): 2 items.",
    finance:
      "Month-to-date profit: ₹12,340. Margin: 27%. Cost of goods: ₹32,890. Operating expenses: ₹5,000.",
  };

  return {
    success: true,
    text: explanations[dataType] || explanations["summary"],
  };
}

/** Generate mock error response */
export function mockError(errorType: string = "timeout"): MockResponse {
  const errors: Record<string, string> = {
    timeout: "Request timed out",
    quota: "Quota exceeded",
    blocked: "Response blocked by safety filter",
    bad_response: "Invalid response format",
  };

  return {
    success: false,
    error: errors[errorType] || errorType,
  };
}

/** Get mock response for a feature */
export function getMockResponse(
  feature: string,
  errorType?: string
): MockResponse {
  if (errorType) {
    return mockError(errorType);
  }

  const responses: Record<string, () => MockResponse> = {
    product_read: mockProductRead,
    bill_read: mockBillRead,
    shortage_read: mockShortageRead,
    explain: () => mockExplain(),
  };

  const handler = responses[feature];
  if (handler) {
    return handler();
  }

  return { success: true, text: JSON.stringify({ data: "mock response" }) };
}

/** Check if mock mode is enabled */
export function isMockModeEnabled(): boolean {
  return (
    process.env["GEMINI_MODE"] === "mock" ||
    process.env["VITE_GEMINI_MOCK"] === "true"
  );
}
