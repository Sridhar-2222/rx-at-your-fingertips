import { describe, expect, test } from "bun:test";
import { actionText, countAccuracy, parseStrength, productKey, reviewStock, srUi, type ReviewEntry, type ReviewMove } from "./stock-review";

const TODAY = "2026-10-30";
const e = (o: Partial<ReviewEntry> & { id: string }): ReviewEntry => ({
  product_name: "Dolo 650mg Tab", pack: "15 tab", batch: "B1", expiry_date: "2027-12-31", quantity: 100,
  created_at: "2026-07-01T00:00:00Z", front_photo_path: "x/front.jpg", back_photo_path: null, review_status: "verified", ...o,
});
const sale = (entry_id: string, qty: number, moved_on: string): ReviewMove => ({ entry_id, kind: "sale", qty, moved_on, invoice_ref: null });
const counted = (entry_id: string, qty: number, expected = qty, at = "2026-10-29T10:00:00Z") => ({ entry_id, counted_qty: qty, expected_qty: expected, created_at: at });

describe("parse", () => {
  test("strength", () => {
    expect(parseStrength("Dolo 650mg")).toBe("650mg");
    expect(parseStrength("Amoxyclav 625 MG")).toBe("625mg");
    expect(parseStrength("Calpol 120mg/5ml syrup")).toBe("120mg/5ml");
    expect(parseStrength("Vitamin D3 60000 IU")).toBe("60000iu");
    expect(parseStrength("Crocin")).toBeNull();
  });
  test("same medicine written differently groups together; different strength does not", () => {
    expect(productKey("Dolo-650 MG Tab", "15 Tab")).toBe(productKey("dolo 650mg tablets", "15 tab"));
    expect(productKey("Dolo 650mg", "15 tab")).not.toBe(productKey("Dolo 500mg", "15 tab"));
  });
});

describe("reviewStock", () => {
  test("clean, counted, selling steadily -> no action; numbers kept apart", () => {
    const moves = Array.from({ length: 10 }, (_, i) => sale("a", 3, `2026-10-${String(10 + i).padStart(2, "0")}`));
    const [r] = reviewStock([e({ id: "a", quantity: 20 })], moves, [counted("a", 20, 20, "2026-10-29T10:00:00Z")], [], TODAY);
    expect(r!.action).toBe("ok");
    expect(r!.verified).toEqual({ qty: 20, countedBatches: 1, lastCounted: "2026-10-29" });
    expect(r!.recorded).toBe(20);
    expect(r!.estimate!.daysLeft).toBeGreaterThan(7);
  });
  test("low stock at recent sales, counted -> replenish with reason and evidence", () => {
    const moves = Array.from({ length: 20 }, (_, i) => sale("a", 5, `2026-10-${String(5 + i).padStart(2, "0")}`));
    const [r] = reviewStock([e({ id: "a", quantity: 6 })], moves, [counted("a", 6, 6, "2026-10-29T10:00:00Z")], [], TODAY);
    expect(r!.action).toBe("replenish");
    expect(r!.reasons.map((x) => x.flag)).toContain("shortage");
    expect(r!.evidence.length).toBeGreaterThan(0);
  });
  test("low on record but never counted -> count shelf first", () => {
    const moves = Array.from({ length: 20 }, (_, i) => sale("a", 5, `2026-10-${String(5 + i).padStart(2, "0")}`));
    expect(reviewStock([e({ id: "a", quantity: 6 })], moves, [], [], TODAY)[0]!.action).toBe("count");
  });
  test("a count is not verified once stock moved after it", () => {
    const [r] = reviewStock([e({ id: "a" })], [sale("a", 2, "2026-10-30")], [counted("a", 100, 100, "2026-10-20T10:00:00Z")], [], TODAY);
    expect(r!.verified).toBeNull();
  });
  test("staff shortage entry -> replenish even before a count", () => {
    const [r] = reviewStock([e({ id: "a", quantity: 40 })], [sale("a", 1, "2026-10-28")], [], [{ product_name: "dolo 650 mg", qty: 50, created_at: "2026-10-29T00:00:00Z" }], TODAY);
    expect(r!.action).toBe("replenish");
  });
  test("duplicate batch -> count shelf", () => {
    const r = reviewStock([e({ id: "a" }), e({ id: "b", product_name: "DOLO 650 MG" })], [], [], [], TODAY)[0]!;
    expect(r.batches).toBe(2);
    expect(r.reasons.map((x) => x.flag)).toContain("duplicate");
    expect(r.action).toBe("count");
  });
  test("unclear label (no photo, not confirmed, no batch) -> retake photo", () => {
    const [r] = reviewStock([e({ id: "a", front_photo_path: null, review_status: "needs_review", batch: null })], [], [], [], TODAY);
    expect(r!.action).toBe("retake");
    expect(r!.reasons.find((x) => x.flag === "unclear")!.text.en).toContain("no photo");
  });
  test("slow, counted -> hold reorder; near expiry flagged", () => {
    const [r] = reviewStock([e({ id: "a", expiry_date: "2026-12-15" })], [sale("a", 1, "2026-07-10")], [counted("a", 100)], [], TODAY);
    expect(r!.reasons.map((x) => x.flag)).toEqual(expect.arrayContaining(["slow", "expiry"]));
    expect(r!.action).toBe("hold");
  });
  test("expired stock -> count shelf", () => {
    const [r] = reviewStock([e({ id: "a", expiry_date: "2026-10-01" })], [], [counted("a", 100)], [], TODAY);
    expect(r!.action).toBe("count");
    expect(r!.reasons.map((x) => x.flag)).toContain("expired");
  });
  test("shelf count differs from app -> flagged with both numbers", () => {
    const [r] = reviewStock([e({ id: "a", quantity: 8 })], [], [counted("a", 8, 12, "2026-09-01T00:00:00Z")], [], TODAY);
    expect(r!.reasons.map((x) => x.flag)).toContain("count_diff");
    expect(r!.evidence.some((x) => x.en.includes("app had 12, shelf 8"))).toBe(true);
  });
  test("most urgent first", () => {
    const rs = reviewStock(
      [e({ id: "a", product_name: "Azee 500mg" }), e({ id: "b", product_name: "Pan 40mg", quantity: 0 }), ],
      [sale("a", 1, "2026-10-29"), sale("b", 2, "2026-10-29")], [counted("a", 100, 100, "2026-10-29T23:00:00Z"), counted("b", 0, 0, "2026-10-29T23:00:00Z")], [], TODAY,
    );
    expect(rs.map((r) => r.action)).toEqual(["replenish", "hold"]);
  });
});

test("countAccuracy", () => {
  expect(countAccuracy([counted("a", 10, 10), counted("b", 10, 11), counted("c", 10, 20)])).toEqual({ counted: 3, matched: 1, within10: 2, totalAbsDiff: 11 });
});

test("every action and label has Telugu", () => {
  for (const v of [...Object.values(actionText), ...Object.values(srUi)]) expect(v.te.length).toBeGreaterThan(0);
});

test("empty stock says there is no data to check", () => {
  expect(srUi.empty.en).toBe("No stock data to check");
  expect(srUi.empty.te).toBe("తనిఖీ చేయడానికి స్టాక్ డేటా లేదు");
});

test("a recent rise in sales is not hidden by a quiet quarter", () => {
  const moves = Array.from({ length: 15 }, (_, i) => sale("a", 4, `2026-10-${String(10 + i).padStart(2, "0")}`));
  const [r] = reviewStock([e({ id: "a", quantity: 6 })], moves, [counted("a", 6, 6, "2026-10-29T10:00:00Z")], [], TODAY);
  expect(r!.estimate!.perDay).toBe(2);
  expect(r!.action).toBe("replenish");
});
