import { describe, expect, test } from "bun:test";
import { answerDocumentQuestion, suggestTotalFromOcr, validateBusinessDocument, type BusinessDocument } from "./business-document-vault";

function row(patch: Partial<BusinessDocument> = {}): BusinessDocument {
  return {
    id: "id", ownerId: "user", fileName: "bill.pdf", mimeType: "application/pdf", size: 2,
    uploadedAt: "2026-11-07T08:00:00.000Z", documentDate: "2026-11-07", kind: "purchase",
    party: "Sri Lakshmi Traders", category: "construction materials", amount: 1250,
    amountConfirmed: true, extractedText: "cement steel", file: new Blob(["x"], { type: "application/pdf" }), ...patch,
  };
}

describe("business document vault retrieval", () => {
  test("sums only confirmed purchase amounts for the requested party", () => {
    const result = answerDocumentQuestion([
      row({ id: "1", amount: 1250 }), row({ id: "2", amount: 500 }),
      row({ id: "3", party: "Other supplier", amount: 700 }),
      row({ id: "4", kind: "sale", amount: 900 }),
      row({ id: "5", amount: 99, amountConfirmed: false }),
    ], "total purchases from Sri Lakshmi Traders");
    expect(result.records.map(x => x.id)).toEqual(["1", "2", "5"]);
    expect(result.total).toBe(1750);
    expect(result.unconfirmedAmounts).toBe(1);
  });

  test("filters bank documents to this IST month", () => {
    const result = answerDocumentQuestion([
      row({ id: "new", kind: "bank", documentDate: "2026-11-01", amount: 500 }),
      row({ id: "old", kind: "bank", documentDate: "2026-10-31", amount: 900 }),
      row({ id: "unknown-date", kind: "bank", documentDate: "", amount: 200 }),
    ], "bank transactions this month", Date.parse("2026-11-07T12:00:00+05:30"));
    expect(result.records.map(x => x.id)).toEqual(["new"]);
  });

  test("matches categories and extracted words without inventing totals", () => {
    const result = answerDocumentQuestion([row({ amountConfirmed: false })], "construction materials");
    expect(result.records).toHaveLength(1);
    expect(result.total).toBeNull();
  });

  test("OCR amount is only a suggestion and requires user confirmation", () => {
    expect(suggestTotalFromOcr("Subtotal 120\nGrand Total ₹1,234.50")).toBe(1234.5);
    expect(suggestTotalFromOcr("Item 120\nNo total shown")).toBeNull();
    expect(row({ amountConfirmed: false }).amountConfirmed).toBe(false);
  });

  test("accepts photo and PDF files within the per-file limit", () => {
    expect(validateBusinessDocument({ type: "image/jpeg", size: 100 })).toBe(true);
    expect(validateBusinessDocument({ type: "application/pdf", size: 100 })).toBe(true);
    expect(validateBusinessDocument({ type: "text/plain", size: 100 })).toBe(false);
    expect(validateBusinessDocument({ type: "application/pdf", size: 21 * 1024 * 1024 })).toBe(false);
  });
});
