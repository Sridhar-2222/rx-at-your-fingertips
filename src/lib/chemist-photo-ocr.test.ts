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

// Rules added after the 11 Nov 2026 trial on 20 real shop photos (values below are made up).
import { combineRotatedParses, nameFromKnownProducts, MIN_NAME_CONFIDENCE } from "./chemist-photo-ocr";
import { packFromLabel, parseLabel } from "./label-reading";

const pg = (text: string, confidence: number, side: "front" | "back" = "front") =>
  ({ side, name: "p.jpg", type: "image/jpeg", path: "p-" + side, size: 1, text, confidence }) as RecognizedPage;

test("a name is not guessed from a page read with low confidence; labelled values still are", () => {
  const text = "Baron No\nB.No.: ZT250365A\nMFD.: 11/2025 EXP.: 10/2027\nM.R.P. RS.: 384.38 FOR 10 CAPSULES";
  const low = mapLocalOcrToCapture("product", [pg(text, MIN_NAME_CONFIDENCE - 1), pg(text, MIN_NAME_CONFIDENCE - 1, "back")]);
  expect(low.fields.product_name).toBeNull();
  expect(low.unclear).toContain("product name");
  expect([low.fields.batch, low.fields.expiry_date, low.fields.mrp, low.fields.pack]).toEqual(["ZT250365A", "2027-10-31", 384.38, "10 CAPSULES"]);
  const high = mapLocalOcrToCapture("product", [pg("Zentac 10\n" + text, MIN_NAME_CONFIDENCE + 5)]);
  expect(high.fields.product_name).toBe("Zentac 10");
});

test("stamped formats from real strips are read", () => {
  expect(parseLabel("B.NO. ZVM25001 MFG.DATE JAN.2025\nEXPIRYDATE DEC.2026 M.R.P.Rs.97.50\nFOR 10 TABS. INCLUSIVE OF ALL TAXES")).toMatchObject({ batch: "ZVM25001", expiry_date: "2026-12-31", mrp: 97.5, pack: "10 TABS" });
  expect(parseLabel("RS.146.89 FOR 10 TABS.\nB.NO.6ZN0629 MFD.MAR.26 EXP.FEB.29")).toMatchObject({ batch: "6ZN0629", expiry_date: "2029-02-28", mrp: 146.89, pack: "10 TABS" });
  expect(parseLabel("B.No.:ZTH2592A Mfg.Dt.:08/2026 Exp.Dt.:07/2028 M.R.P.Rs.312.00 (Incl.of all taxes) per 10 Tablets")).toMatchObject({ batch: "ZTH2592A", expiry_date: "2028-07-31", mrp: 312, pack: "10 Tablets" });
});

test("a price that runs into letters is not taken as the MRP", () => {
  expect(parseLabel("B.No ZTH0952A M.R.P.Rs.30CH").mrp).toBeNull();
});

test("pack is never taken from a strength, a dose or a stray 'N x M'", () => {
  for (const t of ["Racecadotril IP 100 mg q.s. 4 g", "Each 5 ml contains Paracetamol 250 mg", "2 x 5", "3 X34 wxy", "Aciclovir 400 mg in a flavoured base 55g"]) expect(packFromLabel(t)).toBeNull();
  expect(packFromLabel("1 x 10 Tablets")).toBe("1 x 10");
  expect(packFromLabel("PER 30 TABS.INCL.OF ALL TAXES")).toBe("30 TABS");
  expect(packFromLabel("Syrup 100 ml")).toBe("100 ml");
  expect(packFromLabel("Net Qty: 15 g")).toBe("Net Qty: 15 g");
});

test("a pack already in the shop's stock list is named from the text that was read", () => {
  const known = ["Zivir", "Zivir 400 DT", "Zentac 10", "AB"];
  expect(nameFromKnownProducts("xx ZIVIR-400 DT zz Dispersible", known)).toBe("Zivir 400 DT");
  expect(nameFromKnownProducts("nothing here", known)).toBeNull();
  expect(nameFromKnownProducts("AB cd", known)).toBeNull(); // too short to trust
});

test("rotations: the name comes from the most confident reading, other fields from whoever found them", () => {
  const upright = mapLocalOcrToCapture("product", [pg("garbled", 30), pg("B.No. ZX1234 Exp. 05/2027 M.R.P. Rs. 50.00 for 10 tabs", 30, "back")]);
  const sideways = mapLocalOcrToCapture("product", [pg("Zentac 10\nTablets IP", 72)]);
  const both = combineRotatedParses([upright, sideways]);
  expect(both.fields.product_name).toBe("Zentac 10");
  expect([both.fields.batch, both.fields.expiry_date, both.fields.mrp]).toEqual(["ZX1234", "2027-05-31", 50]);
  expect(both.unclear).toEqual([]);
});
