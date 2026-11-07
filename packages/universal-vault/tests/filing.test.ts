import { expect, test } from "bun:test";
import { fileFromText, GENERIC_KINDS, GENERIC_RULES, textMatches, findDocDate } from "../src/index";

const today = new Date("2026-11-07T10:00:00Z");
test("business-neutral kinds from phone-read text", () => {
  expect(fileFromText("TAX INVOICE  GSTIN 36ABCDE1234F1Z5  Invoice No 42  Date 05/11/2026  Grand Total 1,200", { today }).kind).toBe("invoice");
  expect(fileFromText("RENTAL AGREEMENT This agreement is made on 1 Nov 2026 between the parties hereinafter called", { today }).kind).toBe("contract");
  expect(fileFromText("Payment received with thanks. UPI Ref 1234. Paid on 03-11-26", { today }).kind).toBe("receipt");
  expect(fileFromText("nothing useful", { today }).kind).toBe("other");
  for (const r of GENERIC_RULES) expect(GENERIC_KINDS as readonly string[]).toContain(r.kind);
});
test("date, title and search", () => {
  const f = fileFromText("Invoice No 42 Date 05/11/2026 GST total", { today });
  expect(f.docDate).toBe("2026-11-05");
  expect(f.title).toBe("Invoice · 05 Nov 2026");
  expect(fileFromText("Invoice 05/11/2026", { today, kindLabel: () => "Factura" }).title).toBe("Factura · 05 Nov 2026");
  expect(findDocDate("valid till 31/12/2030", today)).toBeNull();
  expect(textMatches("agreement 2026", "Lease", "Rental agreement 2026")).toBe(true);
});
