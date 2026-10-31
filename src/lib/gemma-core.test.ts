import { describe, expect, test } from "bun:test";
import { extractGemmaText, GemmaError, parseJsonObject, toReadFields, unknownNumbers, validateExplainInput } from "./gemma-core";
import { buildDateReport, explainPayload, reportKey, reportSnapshot, ReportError, toPaise, validRange, isIsoDate, type Movement, type RecordedCapture } from "./date-report";
import { istBounds, istDay } from "./iso-date";
import { fetchAllExact, PageError, type PageResult } from "./paginate";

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

const goodInput = {
  lang: "en", from: "2026-10-01", to: "2026-10-31",
  linked_invoices: { count: 1, grand_total_paise: 118000 },
  captures: { purchase_count: 1, purchase_line_value_paise: 100000, sale_count: 0, sale_line_value_paise: 0, priced_lines: 1, zero_rate_lines: 0, lines_without_rate: 0, bad_lines: 0 },
  movements: { movement_count: 2, purchase_value_paise: 1050, sale_value_paise: 0, unknown_rate_count: 1, zero_rate_count: 0 },
  items_total: 1, items_sent: 1,
  items: [{ id: "I1", qty_in: 3, qty_out: 0, value_in_paise: 1050, value_out_paise: 0, unknown_rate: 1 }],
};
describe("explain input", () => {
  test("accepts aggregate-only input", () => { expect(code(() => validateExplainInput(goodInput))).toBe("ok"); });
  test("rejects names, extra fields, bad ids and invalid calendar dates", () => {
    expect(code(() => validateExplainInput({ ...goodInput, items: [{ ...goodInput.items[0], name: "Dolo" }] }))).toBe("bad_input");
    expect(code(() => validateExplainInput({ ...goodInput, items: [{ ...goodInput.items[0], id: "Dolo" }] }))).toBe("bad_input");
    expect(code(() => validateExplainInput({ ...goodInput, note: "x" }))).toBe("bad_input");
    expect(code(() => validateExplainInput({ ...goodInput, from: "2026-02-30" }))).toBe("bad_input");
    expect(code(() => validateExplainInput({ ...goodInput, items_sent: 5 }))).toBe("bad_input");
    expect(code(() => validateExplainInput({ ...goodInput, linked_invoices: { count: 1, grand_total_paise: Number.POSITIVE_INFINITY } }))).toBe("bad_input");
  });
  test("any number not in the report is caught (route then refuses to show the text)", () => {
    const i = validateExplainInput(goodInput);
    expect(unknownNumbers("Linked bills were ₹1,180.00; capture lines ₹1,000.00; movements ₹10.50 over 2 movements.", i)).toEqual([]);
    expect(unknownNumbers("Profit was ₹999.", i)).toEqual(["999"]);
    // A made-up sum of two separate measures is caught.
    expect(unknownNumbers("Total purchases ₹2,180.00.", i)).toEqual(["2180.00"]);
    // Telugu digits are checked too.
    expect(unknownNumbers("మొత్తం ౯౯౯", i)).toEqual(["999"]);
  });
});

describe("calendar dates", () => {
  test("Feb 30 and other impossible days are rejected", () => {
    expect(isIsoDate("2026-02-30")).toBe(false); expect(isIsoDate("2026-13-01")).toBe(false); expect(isIsoDate("2028-02-29")).toBe(true);
    expect(validRange("2026-02-01", "2026-02-30")).toBe(false);
    expect(validRange("2026-10-31", "2026-10-01")).toBe(false); expect(validRange("2026-10-01", "2026-10-01")).toBe(true);
    expect(validRange("2025-01-01", "2026-01-03")).toBe(false);
  });
  test("buildDateReport itself refuses an invalid range", () => {
    expect(() => buildDateReport("2026-02-01", "2026-02-30", [], [], [])).toThrow(ReportError);
  });
  test("IST day boundaries", () => {
    expect(istBounds("2026-10-01", "2026-10-31")).toEqual({ gte: "2026-10-01T00:00:00+05:30", lt: "2026-11-01T00:00:00+05:30" });
    expect(istDay("2026-10-31T19:00:00Z")).toBe("2026-11-01"); // 00:30 IST next day
    expect(istDay("2026-09-30T18:29:00Z")).toBe("2026-09-30");
  });
});

const cap = (o: Partial<RecordedCapture>): RecordedCapture => ({ id: "c", operation: "purchase", status: "recorded", recorded_at: null, date: null, lines: [], ...o });
const mv = (o: Partial<Movement>): Movement => ({ id: "m", entry_id: "e1", kind: "purchase", qty: 1, rate: null, moved_on: "2026-10-10", ...o });

describe("date-range report", () => {
  test("paise: blank is missing, 0 is a real zero, junk throws", () => {
    expect(toPaise("10.555")).toBe(1056); expect(toPaise("")).toBeNull(); expect(toPaise(null)).toBeNull(); expect(toPaise("0")).toBe(0);
    expect(() => toPaise("-1")).toThrow(ReportError); expect(() => toPaise("abc")).toThrow(ReportError); expect(() => toPaise(Number.NaN)).toThrow(ReportError); expect(() => toPaise("Infinity")).toThrow(ReportError);
  });
  test("linked invoice grand totals stay separate from capture line values and movements", () => {
    const bills = [
      { id: "b1", bill_number: "INV1", grand_total: 1180, issued_at: "2026-10-31T18:00:00Z" }, // 23:30 IST on 31st → in
      { id: "b2", bill_number: "INV2", grand_total: 500, issued_at: "2026-10-31T19:00:00Z" },  // 00:30 IST 1 Nov → out
    ];
    const caps = [cap({ id: "a", date: "2026-10-31", lines: [{ quantity: "10", rate: "100" }] })];
    const moves = [mv({ id: "m1", qty: 10, rate: 100 })];
    const rep = buildDateReport("2026-10-01", "2026-10-31", caps, moves, [], bills);
    expect(rep.linked_invoices).toEqual({ count: 1, grand_total_paise: 118000 });
    expect(rep.captures.purchase_line_value_paise).toBe(100000);
    expect(rep.movements.purchase_value_paise).toBe(100000);
  });
  test("0-rate vs missing rate are counted differently", () => {
    const caps = [cap({ id: "a", date: "2026-10-05", lines: [{ quantity: "2", rate: "0" }, { quantity: "1", rate: "" }, { quantity: "x", rate: "5" }, { quantity: "3", rate: "2.5" }] })];
    const moves = [mv({ id: "m1", rate: 0 }), mv({ id: "m2", rate: null })];
    const rep = buildDateReport("2026-10-01", "2026-10-31", caps, moves, []);
    expect(rep.captures).toMatchObject({ purchase_count: 1, purchase_line_value_paise: 750, priced_lines: 1, zero_rate_lines: 1, lines_without_rate: 1, bad_lines: 1 });
    expect(rep.movements).toMatchObject({ zero_rate_count: 1, unknown_rate_count: 1, movement_count: 2 });
  });
  test("drafts never count; recorded_at fallback uses the India day", () => {
    const caps = [
      cap({ id: "d", status: "draft", date: "2026-10-10", lines: [{ quantity: "9", rate: "9" }] }),
      cap({ id: "s", operation: "sale", recorded_at: "2026-09-30T19:00:00Z", lines: [{ quantity: "1", rate: "5" }] }), // 1 Oct IST
    ];
    const rep = buildDateReport("2026-10-01", "2026-10-31", caps, [], []);
    expect(rep.captures.purchase_count).toBe(0); expect(rep.captures.sale_count).toBe(1); expect(rep.captures.sale_line_value_paise).toBe(500);
  });
  test("backdated movements: only today's balance, never an invented historical balance", () => {
    const moves = [mv({ id: "m1", qty: 3, moved_on: "2026-10-01" }), mv({ id: "m2", kind: "sale", qty: 1, moved_on: "2026-10-31" })];
    const rep = buildDateReport("2026-10-01", "2026-10-31", [], moves, [{ id: "e1", product_name: "Dolo", batch: "B1", quantity: 40 }, { id: "e2", product_name: "Crocin", batch: null, quantity: 5 }]);
    const row = rep.items.find((x) => x.entry_id === "e1")!;
    expect(row).toMatchObject({ qty_in: 3, qty_out: 1, balance_today: 40, moved: true });
    expect("balance_at_end" in row).toBe(false);
    expect(rep.entries_without_movement).toBe(1);
    expect(rep.items.find((x) => x.entry_id === "e2")).toMatchObject({ moved: false, balance_today: 5 });
  });
  test("unsafe totals and non-finite quantities are refused, not rounded", () => {
    expect(() => buildDateReport("2026-10-01", "2026-10-31", [], [mv({ qty: Number.POSITIVE_INFINITY, rate: 1 })], [])).toThrow(ReportError);
    const many = Array.from({ length: 2000 }, (_, i) => mv({ id: `m${i}`, qty: 10_000_000, rate: 100_000_000 }));
    expect(() => buildDateReport("2026-10-01", "2026-10-31", [], many, [])).toThrow(ReportError);
  });
  test("explanation payload: numbers + generic ids, subset is explicit, snapshot changes with figures", () => {
    const moves = Array.from({ length: 120 }, (_, i) => mv({ id: `m${i}`, entry_id: `e${i}`, rate: 1 }));
    const ents = moves.map((m, i) => ({ id: m.entry_id, product_name: `Med${i}`, batch: "B", quantity: 1 }));
    const rep = buildDateReport("2026-10-01", "2026-10-31", [], moves, ents);
    const pay = explainPayload(rep, "en");
    expect(pay.items_total).toBe(120); expect(pay.items_sent).toBe(100); expect(pay.items.length).toBe(100);
    expect(JSON.stringify(pay)).not.toContain("Med"); expect(JSON.stringify(pay)).not.toContain("e1");
    expect(code(() => validateExplainInput(pay))).toBe("ok");
    const rep2 = buildDateReport("2026-10-01", "2026-10-31", [], [...moves, mv({ id: "x", entry_id: "e0", rate: 5 })], ents);
    expect(reportSnapshot(rep2)).not.toBe(reportSnapshot(rep));
    expect(reportKey("b", "2026-10-01", "2026-10-31", "en", "s")).not.toBe(reportKey("b", "2026-10-01", "2026-10-31", "te", "s"));
  });
});

describe("exact pagination", () => {
  const rows = (n: number, start = 0) => Array.from({ length: n }, (_, i) => ({ id: String(start + i) }));
  const pager = (pages: PageResult<{ id: string }>[]) => { let i = 0; const calls: [number, number][] = []; return { calls, f: async (a: number, z: number) => { calls.push([a, z]); return pages[i++] ?? { data: [], error: null, count: pages[0]?.count ?? 0 }; } }; };
  const pcode = async (p: Promise<unknown>) => { try { await p; return "ok"; } catch (e) { return e instanceof PageError ? e.code : "other"; } };
  test("reads past a silent 1000-row style cap by continuing from the actual length", async () => {
    const p = pager([{ data: rows(300), error: null, count: 1200 }, { data: rows(500, 300), error: null, count: 1200 }, { data: rows(400, 800), error: null, count: 1200 }]);
    const all = await fetchAllExact("x", p.f, { pageSize: 500 });
    expect(all.length).toBe(1200);
    expect(p.calls).toEqual([[0, 499], [300, 799], [800, 1299]]);
  });
  test("page size is capped at 500", async () => {
    const p = pager([{ data: rows(2), error: null, count: 2 }]);
    await fetchAllExact("x", p.f, { pageSize: 5000 });
    expect(p.calls[0]).toEqual([0, 499]);
  });
  test("partial result fails instead of a smaller total", async () => {
    expect(await pcode(fetchAllExact("x", pager([{ data: rows(500), error: null, count: 900 }, { data: [], error: null, count: 900 }]).f))).toBe("short");
  });
  test("count change between pages fails", async () => {
    expect(await pcode(fetchAllExact("x", pager([{ data: rows(500), error: null, count: 900 }, { data: rows(400, 500), error: null, count: 901 }]).f))).toBe("changed");
  });
  test("duplicate ids across pages fail", async () => {
    expect(await pcode(fetchAllExact("x", pager([{ data: rows(500), error: null, count: 900 }, { data: rows(400, 499), error: null, count: 900 }]).f))).toBe("duplicate");
  });
  test("query error, missing count and too many rows fail", async () => {
    expect(await pcode(fetchAllExact("x", pager([{ data: null, error: { message: "x" }, count: null }]).f))).toBe("query");
    expect(await pcode(fetchAllExact("x", pager([{ data: rows(1), error: null, count: null }]).f))).toBe("count_unknown");
    expect(await pcode(fetchAllExact("x", pager([{ data: rows(1), error: null, count: 20_001 }]).f))).toBe("too_many");
  });
  test("empty source returns no rows", async () => {
    expect(await fetchAllExact("x", pager([{ data: [], error: null, count: 0 }]).f)).toEqual([]);
  });
});
