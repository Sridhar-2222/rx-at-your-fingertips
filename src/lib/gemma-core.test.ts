import { describe, expect, test } from "bun:test";
import { extractGemmaText, GemmaError, parseJsonObject, toReadFields, unknownNumbers, validateExplainInput } from "./gemma-core";
import { buildDateReport, explainPayload, toPaise, validRange } from "./date-report";

const code = (f: () => unknown) => { try { f(); return "ok"; } catch (e) { return e instanceof GemmaError ? e.code : "other"; } };

describe("gemma response handling", () => {
  test("drops thought parts", () => {
    expect(extractGemmaText({ candidates: [{ finishReason: "STOP", content: { parts: [{ text: "secret thinking", thought: true }, { text: "{\"a\":1}" }] } }] })).toBe('{"a":1}');
  });
  test("truncated answer is rejected", () => {
    expect(code(() => extractGemmaText({ candidates: [{ finishReason: "MAX_TOKENS", content: { parts: [{ text: "{" }] } }] }))).toBe("truncated");
  });
  test("blocked answer is rejected", () => {
    expect(code(() => extractGemmaText({ promptFeedback: { blockReason: "SAFETY" } }))).toBe("blocked");
    expect(code(() => extractGemmaText({ candidates: [{ finishReason: "SAFETY" }] }))).toBe("blocked");
  });
  test("over-long answer is rejected, not cut", () => {
    expect(code(() => extractGemmaText({ candidates: [{ finishReason: "STOP", content: { parts: [{ text: "x".repeat(50) }] } }] }, 10))).toBe("truncated");
  });
  test("parses fenced json and validates product fields", () => {
    const f = toReadFields("product", parseJsonObject("```json\n{\"product_name\":\"Dolo\",\"mrp\":\"30.5\",\"expiry_date\":\"2027-05-31\"}\n```"));
    expect(f.product_name).toBe("Dolo"); expect(f.mrp).toBe(30.5); expect(f.expiry_date).toBe("2027-05-31");
  });
  test("too many invoice lines fails the whole read", () => {
    expect(code(() => toReadFields("purchase", { lines: Array.from({ length: 61 }, () => ({})) }))).toBe("bad_response");
  });
});

const goodInput = { lang: "en", from: "2026-10-01", to: "2026-10-31", invoices: { purchase_count: 1, purchase_total_paise: 1050, sale_count: 0, sale_total_paise: 0, lines_without_rate: 0 }, movements: { purchase_value_paise: 1050, sale_value_paise: 0, unknown_rate_count: 1, movement_count: 2 }, items: [{ id: "I1", qty_in: 3, qty_out: 0, value_in_paise: 1050, value_out_paise: 0, unknown_rate: 1 }] };
describe("explain input", () => {
  test("accepts aggregate-only input", () => { expect(code(() => validateExplainInput(goodInput))).toBe("ok"); });
  test("rejects names or extra fields", () => {
    expect(code(() => validateExplainInput({ ...goodInput, items: [{ ...goodInput.items[0], name: "Dolo" }] }))).toBe("bad_input");
    expect(code(() => validateExplainInput({ ...goodInput, items: [{ ...goodInput.items[0], id: "Dolo" }] }))).toBe("bad_input");
    expect(code(() => validateExplainInput({ ...goodInput, note: "x" }))).toBe("bad_input");
  });
  test("flags numbers not in the report", () => {
    const i = validateExplainInput(goodInput);
    expect(unknownNumbers("Purchases were ₹10.50 over 2 movements.", i)).toEqual([]);
    expect(unknownNumbers("Profit was ₹999.", i)).toEqual(["999"]);
  });
});

describe("date-range report", () => {
  test("paise and range rules", () => {
    expect(toPaise("10.555")).toBe(1056); expect(toPaise("")).toBeNull(); expect(toPaise("-1")).toBeNull();
    expect(validRange("2026-10-31", "2026-10-01")).toBe(false); expect(validRange("2026-10-01", "2026-10-01")).toBe(true);
  });
  test("inclusive dates, confirmed only, invoice and movement totals separate", () => {
    const caps = [
      { id: "a", operation: "purchase", status: "recorded", recorded_at: "2026-11-02T10:00:00Z", details: { date: "2026-10-31", lines: [{ quantity: "2", rate: "10.25" }, { quantity: "1", rate: "" }] } },
      { id: "b", operation: "purchase", status: "draft", recorded_at: null, details: { date: "2026-10-10", lines: [{ quantity: "9", rate: "9" }] } },
      { id: "c", operation: "sale", status: "recorded", recorded_at: "2026-09-30T10:00:00Z", details: { lines: [{ quantity: "1", rate: "5" }] } },
    ];
    const moves = [
      { entry_id: "e1", kind: "purchase", qty: 3, rate: 3.5, moved_on: "2026-10-01", created_at: "1", qty_after: 3 },
      { entry_id: "e1", kind: "sale", qty: 1, rate: null, moved_on: "2026-10-31", created_at: "2", qty_after: 2 },
      { entry_id: "e1", kind: "purchase", qty: 5, rate: 1, moved_on: "2026-11-01", created_at: "3", qty_after: 7 },
    ];
    const rep = buildDateReport("2026-10-01", "2026-10-31", caps, moves, [{ id: "e1", product_name: "Dolo", batch: "B1", quantity: 7 }], moves);
    expect(rep.invoices).toEqual({ purchase_count: 1, purchase_total_paise: 2050, sale_count: 0, sale_total_paise: 0, lines_without_rate: 1 });
    expect(rep.movements).toEqual({ purchase_value_paise: 1050, sale_value_paise: 0, unknown_rate_count: 1, movement_count: 2 });
    expect(rep.items[0]).toMatchObject({ qty_in: 3, qty_out: 1, balance_at_end: 2, balance_today: 7 });
    const pay = explainPayload(rep, "en");
    expect(JSON.stringify(pay)).not.toContain("Dolo"); expect(JSON.stringify(pay)).not.toContain("e1");
    expect(code(() => validateExplainInput(pay))).toBe("ok");
  });
});
