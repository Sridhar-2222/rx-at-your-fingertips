import { expect, test } from "bun:test";
import {
  buildStatement,
  sbUi,
  signed,
  statementCsv,
  type SbEntry,
  type SbMove,
} from "./stock-statement";

const TELUGU = /[ఀ-౿]/;
// created_at in UTC; 2026-11-01T04:00Z is 1 Nov in India.
const e = (
  id: string,
  name: string,
  quantity: number,
  created: string,
  mrp: number | null = 10,
): SbEntry => ({
  id,
  product_name: name,
  batch: "B1",
  quantity,
  mrp,
  created_at: `${created}T04:00:00Z`,
});
let n = 0;
const m = (entry_id: string, kind: string, qty: number, moved_on: string): SbMove => ({
  id: `m${++n}`,
  entry_id,
  kind,
  qty,
  moved_on,
});

// Paracetamol counted 1 Nov with 100; bought 50 on 3 Nov; sold 20 on 3 Nov, 30 on 4 Nov; count corrected -5 on 4 Nov.
// Current quantity in the shop = 100 + 50 - 20 - 30 - 5 = 95.
const entries = [
  e("p", "TEST Paracetamol", 95, "2026-11-01"),
  e("c", "TEST Cetirizine", 12, "2026-11-04"),
];
const moves = [
  m("p", "purchase", 50, "2026-11-03"),
  m("p", "sale", 20, "2026-11-03"),
  m("p", "sale", 30, "2026-11-04"),
  m("p", "adjust", -5, "2026-11-04"),
  m("c", "sale", 3, "2026-11-04"),
];

test("one day: opening + purchases - sales ± corrections = closing", () => {
  const s = buildStatement(entries, moves, "2026-11-04", "2026-11-04");
  const p = s.rows.find((r) => r.entry_id === "p")!;
  expect([p.opening, p.counted, p.purchased, p.sold, p.adjusted, p.closing]).toEqual([
    130, 0, 0, 30, -5, 95,
  ]);
  expect(p.closingValuePaise).toBe(95 * 1000);
});

test("a product counted during the period shows under 'Newly counted', not opening", () => {
  const s = buildStatement(entries, moves, "2026-11-04", "2026-11-04");
  const c = s.rows.find((r) => r.entry_id === "c")!;
  // counted 15 on 4 Nov (12 now + 3 sold), sold 3 the same day
  expect([c.opening, c.counted, c.sold, c.closing]).toEqual([0, 15, 3, 12]);
});

test("a product counted after the period is left out and named", () => {
  const s = buildStatement(entries, moves, "2026-11-03", "2026-11-03");
  expect(s.rows.map((r) => r.entry_id)).toEqual(["p"]);
  expect(s.countedLater).toEqual(["TEST Cetirizine"]);
  const p = s.rows[0]!;
  expect([p.opening, p.purchased, p.sold, p.closing]).toEqual([100, 50, 20, 130]);
});

test("closing up to today always equals the live shop quantity (any period start)", () => {
  for (const from of [
    "2026-10-01",
    "2026-11-01",
    "2026-11-02",
    "2026-11-03",
    "2026-11-04",
    "2026-11-05",
  ]) {
    const s = buildStatement(entries, moves, from, "2026-11-05");
    for (const en of entries) {
      const row = s.rows.find((r) => r.entry_id === en.id);
      expect(row?.closing ?? 0).toBe(en.quantity);
    }
  }
});

test("a backdated bill (typed later, dated earlier) lands on its own date", () => {
  const late = [...moves, m("p", "sale", 7, "2026-11-02")];
  const now = [{ ...entries[0]!, quantity: 88 }];
  const day2 = buildStatement(now, late, "2026-11-02", "2026-11-02").rows[0]!;
  expect([day2.opening, day2.sold, day2.closing]).toEqual([100, 7, 93]);
  const day4 = buildStatement(now, late, "2026-11-04", "2026-11-04").rows[0]!;
  expect([day4.opening, day4.closing]).toEqual([123, 88]);
  // consecutive days chain: yesterday's closing is today's opening
  const day3 = buildStatement(now, late, "2026-11-03", "2026-11-03").rows[0]!;
  expect(day3.opening).toBe(day2.closing);
  expect(day4.opening).toBe(day3.closing);
});

test("range totals and the period chain agree", () => {
  const s = buildStatement(entries, moves, "2026-11-01", "2026-11-04");
  expect(s.totals).toMatchObject({
    opening: 0,
    counted: 115,
    purchased: 50,
    sold: 53,
    adjusted: -5,
    closing: 107,
  });
  expect(s.totals.closing).toBe(
    s.totals.opening + s.totals.counted + s.totals.purchased - s.totals.sold + s.totals.adjusted,
  );
});

test("stock below zero is flagged; idle products hidden; missing MRP counted", () => {
  const ents = [
    e("x", "TEST Zero", 0, "2026-11-01"),
    e("y", "TEST Short", 0, "2026-11-01", null),
    e("z", "TEST NoMrp", 4, "2026-11-01", null),
  ];
  const s = buildStatement(ents, [m("y", "sale", 2, "2026-11-02")], "2026-11-01", "2026-11-03");
  expect(s.idle).toBe(1);
  const y = s.rows.find((r) => r.entry_id === "y")!;
  expect(y.closing).toBe(0);
  expect(y.counted).toBe(2); // counted 2 (0 now + 2 sold)
  // live quantity -1 means more was sold than was counted: flagged for checking
  const short = buildStatement(
    [e("y", "TEST Short", -1, "2026-11-01")],
    [m("y", "sale", 2, "2026-11-02")],
    "2026-11-01",
    "2026-11-03",
  );
  expect(short.rows[0]!.closing).toBe(-1);
  expect(short.rows[0]!.check).toBe(true);
  const neg = buildStatement(
    [e("q", "TEST Neg", 1, "2026-11-01")],
    [m("q", "sale", 5, "2026-10-20")],
    "2026-11-01",
    "2026-11-03",
  );
  expect(neg.rows[0]!.opening).toBe(-5);
  expect(neg.rows[0]!.check).toBe(true);
  expect(s.totals.withoutMrp).toBe(1);
});

test("unknown movement kinds change nothing", () => {
  expect(signed("transfer", 5)).toBe(0);
});

test("CSV has a header, one line per product and a total", () => {
  const csv = statementCsv(buildStatement(entries, moves, "2026-11-04", "2026-11-04"));
  const lines = csv.trim().split("\n");
  expect(lines[0]).toBe("Stock statement 2026-11-04 to 2026-11-04");
  expect(lines[1]).toContain("Opening,Newly counted,Purchases,Sales,Corrections,Closing");
  expect(lines.at(-1)).toMatch(/^TOTAL,/);
  expect(lines.length).toBe(5);
});

test("all stock book text has real Telugu", () => {
  for (const s of Object.values(sbUi)) {
    expect(s.en.trim().length).toBeGreaterThan(0);
    expect(TELUGU.test(s.te)).toBe(true);
  }
});
