import { describe, expect, test } from "bun:test";
import { billPrompt, billUseful, toBillRead, toPaise } from "./bill-read";

describe("reading a supplier GST bill", () => {
  test("a clean answer becomes form values in paise", () => {
    const b = toBillRead({
      supplier: "  Sai Pharma   Distributors ", supplier_gstin: "36aabcs1429b1zb", number: "SPD/24-25/1093", date: "2026-11-07",
      items: [{ description: "Dolo 650 Tab", hsn: "3004", qty: 10, rate: "26.50", gst_rate: 12 }],
      cgst: 15.9, sgst: "15.90", igst: 0, total: "₹ 296.80", unclear: [],
    });
    expect(b).toEqual({
      supplier: "Sai Pharma Distributors", gstin: "36AABCS1429B1ZB", number: "SPD/24-25/1093", date: "2026-11-07",
      items: [{ description: "Dolo 650 Tab", hsn: "3004", qty: 10, ratePaise: 2650, gstRate: 12 }],
      cgstPaise: 1590, sgstPaise: 1590, igstPaise: 0, totalPaise: 29680, unclear: [],
    });
    expect(billUseful(b)).toBe(true);
  });
  test("Indian dates and comma amounts are understood", () => {
    const b = toBillRead({ supplier: "X", number: "1", date: "07/11/2026", total: "1,23,456.5", items: [{ description: "A", qty: "2", rate: "1,000" }] });
    expect(b.date).toBe("2026-11-07");
    expect(b.totalPaise).toBe(12345650);
    expect(b.items[0]!.ratePaise).toBe(100000);
    expect(toPaise("rs. 50")).toBe(5000);
  });
  test("nothing is invented: bad values become empty and are flagged", () => {
    const b = toBillRead({ supplier_gstin: "NOT A GSTIN", date: "31/02/2026", total: -5, items: [{ description: "", rate: 0 }, { description: "B", gst_rate: 7 }] });
    expect(b.gstin).toBe("");
    expect(b.date).toBe("");
    expect(b.totalPaise).toBe(0);
    expect(b.items).toEqual([{ description: "B", hsn: "", qty: 0, ratePaise: 0, gstRate: null }]);
    expect(b.unclear).toEqual(["date", "number", "supplier", "supplier_gstin", "total"]);
  });
  test("an empty answer (not a bill) is not useful; at most 40 lines kept", () => {
    expect(billUseful(toBillRead({}))).toBe(false);
    const many = toBillRead({ items: Array.from({ length: 60 }, (_, i) => ({ description: "L" + i, rate: 1 })) });
    expect(many.items).toHaveLength(40);
  });
  test("reader's own unclear list is kept, unknown keys dropped", () => {
    const b = toBillRead({ supplier: "S", number: "9", date: "2026-11-01", total: 100, items: [{ description: "x", rate: 1 }], unclear: ["cgst", "evil"] });
    expect(b.unclear).toEqual(["cgst"]);
  });
  test("the question asks for the seller's GSTIN and forbids guessing", () => {
    expect(billPrompt()).toContain("SELLER");
    expect(billPrompt()).toContain("Never guess");
  });
});

describe("reading with the phone's own AI app", () => {
  test("the instruction asks for JSON only", async () => {
    const { phoneAppPrompt } = await import("./bill-read");
    expect(phoneAppPrompt()).toContain("ONLY the JSON");
  });
  test("a pasted answer with words and code fences around it is understood", async () => {
    const { readAppReply } = await import("./bill-read");
    const reply = 'Sure! Here is the bill:\n```json\n{"supplier":"Sai Pharma","number":"SPD/1","date":"07-11-2026","total":"1,120.00","items":[{"description":"Pan 40","qty":2,"rate":500,"gst_rate":12}],"cgst":60,"sgst":60}\n```\nHope this helps.';
    const b = readAppReply(reply)!;
    expect(b.supplier).toBe("Sai Pharma");
    expect(b.date).toBe("2026-11-07");
    expect(b.totalPaise).toBe(112000);
    expect(b.items[0]!.ratePaise).toBe(50000);
  });
  test("curly quotes from phone keyboards are fixed; nonsense gives nothing", async () => {
    const { readAppReply } = await import("./bill-read");
    expect(readAppReply('{“supplier”: “X”, “total”: 10}')!.supplier).toBe("X");
    expect(readAppReply("I cannot read this image.")).toBeNull();
    expect(readAppReply("{}")).toBeNull();
    expect(readAppReply("{not json}")).toBeNull();
  });
});
