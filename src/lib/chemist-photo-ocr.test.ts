import { expect, test } from "bun:test";
import { mapLocalOcrToCapture, mergeProductParses, supportsLocalOcr, type RecognizedPage } from "./chemist-photo-ocr";

test("local OCR accepts JPEG, PNG, and WebP only", () => {
  for (const type of ["image/jpeg", "image/png", "image/webp"])
    expect(supportsLocalOcr(type)).toBe(true);
  for (const type of ["application/pdf", "image/heic", "image/heif"])
    expect(supportsLocalOcr(type)).toBe(false);
});

function page(side: string, text: string, confidence = 90): RecognizedPage {
  return {
    side,
    text,
    confidence,
    name: `${side}.jpg`,
    type: "image/jpeg",
    path: `shop/draft/${side}.jpg`,
    size: 1024,
  };
}

test("product labels map only explicit fields and retain suggestions for review", () => {
  const result = mapLocalOcrToCapture("product", [
    page("front", "BeneTip Plus 250 mg\nTablets"),
    page("back", "Batch No: AB123\nExpiry Date: 04/2028\nMRP Rs. 26.00\nStrip of 10 tablets"),
  ]);

  expect(result.manualOnly).toBe(false);
  expect(result.fields.product_name).toBe("BeneTip Plus");
  expect(result.fields.strength).toBe("250 mg");
  expect(result.fields.batch).toBe("AB123");
  expect(result.fields.expiry_date).toBe("2028-04-30");
  expect(result.fields.mrp).toBe(26);
  expect(result.fields.pack).toMatch(/10 tablets/i);
  expect(result.unclear).toEqual([]);
  expect(result.hasSuggestions).toBe(true);
});

test("short noisy OCR fragments are left blank and marked unclear", () => {
  const result = mapLocalOcrToCapture("product", [
    page("front", "Se ee", 90),
    page("back", "", 90),
  ]);

  expect(result.fields.product_name).toBeNull();
  expect(result.unclear).toContain("product name");
  expect(result.hasSuggestions).toBe(false);
});

test("low-confidence label pages produce no field suggestions and mark values unclear", () => {
  const result = mapLocalOcrToCapture("product", [
    page("front", "BeneTip Plus 250 mg", 20),
    page("back", "Batch No: AB123\nExpiry Date: 04/2028\nMRP Rs. 26.00", 20),
  ]);

  expect(result.hasSuggestions).toBe(false);
  expect(result.fields.product_name).toBeNull();
  expect(result.fields.batch).toBeNull();
  expect(result.unclear).toContain("product name");
  expect(result.unclear).toContain("batch");
  expect(result.unclear).toContain("expiry");
});

test("printed purchase invoice rows map through the existing deterministic invoice parser", () => {
  const result = mapLocalOcrToCapture("purchase", [
    page(
      "page",
      "Supplier: Sai Agencies\nInvoice No: INV-123\nDate: 31/10/2026\n10 2 TEST DOLO 650 TAB 1x15 DL4521 02/28 33.60 24.10",
    ),
  ]);

  expect(result.fields.supplier).toBe("Sai Agencies");
  expect(result.fields.invoice).toBe("INV-123");
  expect(result.fields.date).toBe("2026-10-31");
  expect(result.fields.lines?.[0]).toMatchObject({
    product_name: "TEST DOLO 650 TAB",
    pack: "1x15",
    batch: "DL4521",
    expiry_date: "2028-02-29",
    quantity: 10,
    rate: 24.1,
    mrp: 33.6,
  });
});

test("ambiguous invoice dates stay blank instead of guessing day and month order", () => {
  const result = mapLocalOcrToCapture("purchase", [
    page("page", "Supplier: Sai Agencies\nInvoice No: INV-123\nDate: 04/05/2026"),
  ]);
  expect(result.fields.date).toBeNull();
  expect(result.unclear).toContain("invoice date");
});

test("handwritten sales bills remain manual-only", () => {
  const result = mapLocalOcrToCapture("sale", [page("page", "handwritten sales bill")]);
  expect(result.manualOnly).toBe(true);
  expect(result.hasSuggestions).toBe(false);
  expect(result.fields.lines).toBeUndefined();
});

test("short product names remain OCR suggestions instead of being discarded", () => {
  for (const name of ["Dolo", "PAN", "PAN 40", "Dolo 650", "DOLO 650 mg", "Gly"]) {
    const result = mapLocalOcrToCapture("product", [page("front", name)]);
    expect(result.fields.product_name).toBe(name === "DOLO 650 mg" ? "DOLO" : name);
    expect(result.unclear.includes("product name")).toBe(false);
  }
});

test("short-name support does not accept tiny fragments or status text", () => {
  for (const text of ["Se ee", "A B C", "A-Z", "No clear text", "Unknown", "MRP Rs 50"]) {
    const result = mapLocalOcrToCapture("product", [page("front", text)]);
    expect(result.fields.product_name).toBeNull();
    expect(result.unclear).toContain("product name");
  }
});

test("product photos: cleaned reading wins; the original reading only fills empty fields", () => {
  const cleaned = mapLocalOcrToCapture("product", [
    page("front", "Dolo 650\nParacetamol Tablets IP 650 mg\n15 Tablets"),
    page("back", "B.No. DOBS3975\nExp. Date 02/2028"),
  ]);
  const original = mapLocalOcrToCapture("product", [
    page("front", "Dolo 65O\nParacetamol Tablets IP 650 mg\n15 Tablets"),
    page("back", "B.No. D0BS3975\nExp. Date 02/2028\nM.R.P. Rs. 33.60"),
  ]);
  expect(cleaned.unclear).toEqual(["MRP"]);
  const merged = mergeProductParses(cleaned, original);
  expect(merged.fields.batch).toBe("DOBS3975"); // from the cleaned reading, not the original's "D0BS3975"
  expect(merged.fields.mrp).toBe(33.6); // only the original had it
  expect(merged.unclear).toEqual([]);
});

test("product photos: name and strength are taken together from one reading", () => {
  const noName = { fields: { product_name: null, strength: "40 mg", batch: "PT24117" }, unclear: ["product name"], manualOnly: false, hasSuggestions: true };
  const named = { fields: { product_name: "Pantop", strength: "20 mg", batch: "XX" }, unclear: [], manualOnly: false, hasSuggestions: true };
  const m = mergeProductParses(noName as never, named as never);
  expect([m.fields.product_name, m.fields.strength, m.fields.batch]).toEqual(["Pantop", "20 mg", "PT24117"]);
  const both = mergeProductParses({ ...named, fields: { ...named.fields, strength: null } } as never, { ...named, fields: { ...named.fields, product_name: "PANTOP" } } as never);
  expect(both.fields.strength).toBe("20 mg"); // same name in both readings, so its strength may be used
  const other = mergeProductParses({ ...named, fields: { ...named.fields, strength: null } } as never, { ...named, fields: { ...named.fields, product_name: "Pan-D" } } as never);
  expect(other.fields.strength).toBeNull(); // a different name's strength is never borrowed
});
