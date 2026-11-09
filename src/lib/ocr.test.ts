import { describe, expect, test } from "bun:test";
import {
  assessQuality,
  canConfirmLine,
  canMarkReviewed,
  catalogCandidates,
  getOcrAdapter,
  ocrToCandidates,
  OCR_CONFIG,
  parseLine,
  parseTranscription,
  rxFileOk,
  rxPath,
  rxUi,
} from "./rx-reading";
import {
  invoiceLineReady,
  lrUi,
  ocrToInvoiceLines,
  parseExpiry,
  parseInvoice,
  parseInvoiceLine,
  parseLabel,
} from "./label-reading";
import { FIXTURE_INVOICE, FIXTURE_PRESCRIPTION, fixtureOcr } from "./ocr-fixtures";

describe("OCR adapter is off by default", () => {
  test("no provider is wired and reading refuses", async () => {
    expect(OCR_CONFIG.enabled).toBe(false);
    const a = getOcrAdapter();
    expect(a.enabled).toBe(false);
    expect(a.reason).toContain("approval");
    await expect(a.read([])).rejects.toThrow("ocr_disabled");
  });
});

describe("prescription line parsing", () => {
  test("common lines split into fields", () => {
    expect(parseLine("1. Tab Dolo 650mg 1-0-1 x 5 days")).toMatchObject({
      medicine_name: "Dolo",
      strength: "650mg",
      formulation: "Tab",
      frequency: "1-0-1",
      duration: "x 5 days",
    });
    expect(parseLine("Cap Amoxyclav 625 mg BD 7d")).toMatchObject({
      medicine_name: "Amoxyclav",
      strength: "625 mg",
      formulation: "Cap",
      frequency: "BD",
    });
    expect(parseLine("Syp Ascoril 5ml TDS")).toMatchObject({
      medicine_name: "Ascoril",
      dosage: "5ml",
      frequency: "TDS",
    });
  });
  test("dose is not split by the form word, and timing words stay out of the name", () => {
    expect(parseLine("2) Pan 40 1 tab OD before food x 30 days")).toMatchObject({
      medicine_name: "Pan 40",
      dosage: "1 tab",
      frequency: "OD",
      duration: "x 30 days",
    });
    expect(parseLine("Tab Zolfresh 5mg at bedtime").medicine_name).toBe("Zolfresh");
  });
  test("no name is invented from fragments", () => {
    expect(parseLine("xx 1-0-1").medicine_name).toBeNull();
    expect(parseLine("?? ??").medicine_name).toBeNull();
  });
  test("transcription: one candidate per non-empty line, manual source, max 60", () => {
    const c = parseTranscription("Tab A-one 10mg OD\n\n  \nCap Btwo 20 mg BD");
    expect(c.length).toBe(2);
    expect(c.every((l) => l.source === "manual")).toBe(true);
    expect(parseTranscription(Array(80).fill("Tab Abc 1mg").join("\n")).length).toBe(60);
    expect(parseTranscription("అమ్మ మాత్ర 1-0-1")[0]!.evidence.script).toBe("telugu");
  });
});

describe("OCR suggestions never carry unclear values", () => {
  const c = ocrToCandidates(fixtureOcrResult());
  function fixtureOcrResult() {
    return FIXTURE_PRESCRIPTION;
  }
  test("confident line keeps all fields with confidences", () => {
    expect(c[0]).toMatchObject({
      medicine_name: "Dolo",
      strength: "650mg",
      frequency: "1-0-1",
      duration: "x 5 days",
      source: "ocr",
    });
    expect(c[0]!.field_confidence.strength).toBe(0.95);
  });
  test("smudged strength is emptied and flagged, rest kept", () => {
    expect(c[1]!.strength).toBeNull();
    expect(c[1]!.evidence.unreadable).toContain("strength");
    expect(c[1]!.medicine_name).toBe("Amoxyclav");
    expect(c[1]!.duration).toBe("7d"); // not dragged down by the smudged "625"
  });
  test("low-confidence line keeps only raw text", () => {
    expect(c[2]!.raw_text).toBe("3. Syp ?scor?l 5ml TDS");
    expect([c[2]!.medicine_name, c[2]!.dosage, c[2]!.frequency]).toEqual([null, null, null]);
  });
  test("fixture adapter feeds the same pipeline", async () => {
    const r = await fixtureOcr(FIXTURE_PRESCRIPTION).read([]);
    expect(ocrToCandidates(r).length).toBe(3);
  });
});

describe("review rules", () => {
  test("reviewed only when every line is confirmed or unreadable", () => {
    expect(canMarkReviewed([])).toBe(false);
    expect(canMarkReviewed([{ verify_status: "confirmed" }, { verify_status: "unreadable" }])).toBe(
      true,
    );
    expect(canMarkReviewed([{ verify_status: "confirmed" }, { verify_status: "unverified" }])).toBe(
      false,
    );
    expect(canConfirmLine({ medicine_name: null })).toBe(false);
    expect(canConfirmLine({ medicine_name: "Dolo" })).toBe(true);
  });
  test("catalogue suggestions use verified products only", () => {
    const ps = [
      { product_name: "Dolo 650", catalog_status: "verified" },
      { product_name: "Dolo 650", catalog_status: "unverified" },
      { product_name: "Pan 40", catalog_status: "verified" },
    ];
    const r = catalogCandidates("dolo 650", ps);
    expect(r.length).toBe(1);
    expect(r[0]!.product.catalog_status).toBe("verified");
  });
});

describe("files and photo quality", () => {
  test("type/size limits and private paths", () => {
    expect(rxFileOk({ type: "image/jpeg", size: 1000 })).toBe(true);
    expect(rxFileOk({ type: "image/gif", size: 1000 })).toBe(false);
    expect(rxFileOk({ type: "application/pdf", size: 11 * 1024 * 1024 })).toBe(false);
    expect(rxPath({ businessId: null, userId: "u1" }, "r1", 1, "image/jpeg")).toBe("u/u1/r1/1.jpg");
    expect(rxPath({ businessId: "b1", userId: "u1" }, "r1", 2, "application/pdf")).toBe(
      "b/b1/r1/2.pdf",
    );
  });
  test("dark, flat (blurry) and sideways images are flagged", () => {
    const w = 400,
      h = 600;
    expect(assessQuality(new Array(w * h).fill(20), w, h).issues).toEqual(
      expect.arrayContaining(["dark", "blurry"]),
    );
    const sharp = Array.from({ length: w * h }, (_, i) =>
      ((i % w) + Math.floor(i / w)) % 2 ? 230 : 30,
    );
    expect(assessQuality(sharp, w, h).issues).toEqual([]);
    expect(assessQuality(sharp, h, w).issues).toContain("sideways");
  });
});

describe("labels", () => {
  test("expiry formats -> last day of month", () => {
    expect(parseExpiry("02/2028")).toBe("2028-02-29");
    expect(parseExpiry("11/27")).toBe("2027-11-30");
    expect(parseExpiry("FEB 2028")).toBe("2028-02-29");
    expect(parseExpiry("Sep-26")).toBe("2026-09-30");
    for (const bad of ["13/2028", "2028", "xx/28", ""]) expect(parseExpiry(bad)).toBeNull();
  });
  test("strip label: labelled values only", () => {
    expect(
      parseLabel(
        "TEST DOLO-650 Paracetamol Tablets IP B.No. DL4521 Mfg. 03/2025 Exp. 02/2028 M.R.P. Rs. 33.60 strip of 15 tablets",
      ),
    ).toEqual({
      product_name: "TEST DOLO-650 Paracetamol Tablets IP",
      batch: "DL4521",
      expiry_date: "2028-02-29",
      mrp: 33.6,
      pack: "strip of 15 tablets",
    });
  });
  test("unlabelled numbers are not taken as MRP or expiry", () => {
    const r = parseLabel("TEST Azee 500 Tablets 5 tablets 120");
    expect([r.mrp, r.expiry_date, r.batch]).toEqual([null, null, null]);
  });
});

describe("invoice rows", () => {
  test("standard row: qty free name pack batch expiry mrp rate", () => {
    expect(parseInvoiceLine("10 2 TEST DOLO 650 TAB 1x15 DL4521 02/28 33.60 24.10")).toMatchObject({
      qty: 10,
      free: 2,
      product_name: "TEST DOLO 650 TAB",
      pack: "1x15",
      batch: "DL4521",
      expiry_date: "2028-02-29",
      mrp: 33.6,
      rate: 24.1,
      unreadable: [],
    });
  });
  test("rate is the smaller amount even if columns are swapped; pipes and commas allowed", () => {
    expect(parseInvoiceLine("5 | TEST AZEE 500 | AZ77B | 11/2027 | 88.50 | 120.00")).toMatchObject({
      qty: 5,
      batch: "AZ77B",
      mrp: 120,
      rate: 88.5,
    });
  });
  test("missing parts are flagged, never invented", () => {
    const r = parseInvoiceLine("TEST PAN 40 TAB");
    expect([r.qty, r.rate, r.batch, r.expiry_date]).toEqual([null, null, null, null]);
    expect(r.unreadable).toEqual(expect.arrayContaining(["qty", "rate", "batch", "expiry_date"]));
  });
  test("paste of a whole invoice skips headers and blank lines", () => {
    expect(
      parseInvoice(
        "Qty Free Product Pack Batch Exp MRP Rate\n\n10 2 TEST DOLO 650 TAB 1x15 DL4521 02/28 33.60 24.10\nSub Total 241.00\nCGST 6% 14.46\nRound off 0.08",
      ).map((l) => l.product_name),
    ).toEqual(["TEST DOLO 650 TAB"]);
  });
  test("distributor table rows parse quantity, MRP, rate and amount after expiry", () => {
    const rows = parseInvoice(
      "PRODUCT NAME PACK BATCH EXP QTY FREE M.R.P RATE AMOUNT GST% HSN\n" +
        "STE KMB6 200ML 1S 26003 11/27 10.0 0.0 187.97 63.00 630.00 5 185\n" +
        "CAM MAGRUT D3 TAB 10 GT26452 10/27 10.0 0.0 299.00 65.00 650.00 5 0",
    );
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      product_name: "KMB6 200ML",
      batch: "26003",
      expiry_date: "2027-11-30",
      qty: 10,
      free: 0,
      mrp: 187.97,
      rate: 63,
      amount: 630,
    });
    expect(rows[1]).toMatchObject({
      product_name: "MAGRUT D3 TAB",
      batch: "GT26452",
      expiry_date: "2027-10-31",
      qty: 10,
      rate: 65,
      amount: 650,
    });
  });
  test("chemist table rows without expiry keep rate separate from amount", () => {
    const rows = parseInvoice(
      "QTY FREE PRODUCT NAME BATCH RATE AMOUNT\n" +
        "4 0.0 SOMPRAZ-40 STHI445A 139.43 557.72\n" +
        "6 0.0 DYTOR-10MG 6GK0435 88.77 532.62",
    );
    expect(rows[0]).toMatchObject({ product_name: "SOMPRAZ-40", batch: "STHI445A", qty: 4, rate: 139.43, amount: 557.72, mrp: null });
    expect(rows[1]).toMatchObject({ product_name: "DYTOR-10MG", batch: "6GK0435", qty: 6, rate: 88.77, amount: 532.62, mrp: null });
  });
  test("OCR invoice: unclear line keeps only raw text", async () => {
    const lines = ocrToInvoiceLines(await fixtureOcr(FIXTURE_INVOICE).read([]));
    expect(lines[0]).toMatchObject({ qty: 10, rate: 24.1, batch: "DL4521" });
    expect(lines[1]).toMatchObject({ qty: 5, rate: 88.5, expiry_date: "2027-11-30" });
    expect([lines[2]!.qty, lines[2]!.product_name, lines[2]!.rate]).toEqual([null, null, null]);
  });
  test("a row is ready only with name, whole qty > 0 and a valid rate", () => {
    expect(invoiceLineReady({ product_name: "Dolo", qty: "10", rate: "24.10" })).toBe(true);
    expect(invoiceLineReady({ product_name: "Dolo", qty: "0", rate: "24.10" })).toBe(false);
    expect(invoiceLineReady({ product_name: "Dolo", qty: "1.5", rate: "24.10" })).toBe(false);
    expect(invoiceLineReady({ product_name: "", qty: "10", rate: "24.10" })).toBe(false);
    expect(invoiceLineReady({ product_name: "Dolo", qty: "10", rate: "x" })).toBe(false);
  });
});

test("every OCR/label string has English and Telugu", () => {
  for (const v of [...Object.values(rxUi), ...Object.values(lrUi)]) {
    expect(v.en.length).toBeGreaterThan(0);
    expect(v.te.length).toBeGreaterThan(0);
  }
});
