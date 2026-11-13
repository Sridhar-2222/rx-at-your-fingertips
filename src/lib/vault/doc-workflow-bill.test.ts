import { expect, test } from "bun:test";
import { billToDoc, manualDoc, statusOf, reviewFields, verifiedTotals } from "./doc-workflow";

const meta = { id: "d1", key: "k1", name: "bill.jpg", savedAt: 1 };

test("a bill the reader flagged as unclear is never verified on its own", () => {
  const d = billToDoc({ supplier: "Ravi", date: "2026-10-12", totalPaise: 100000, unclear: ["total"] }, meta);
  expect(statusOf(d)).toBe("needs_review");
  expect(reviewFields(d)).toContain("amountPaise");
  expect(verifiedTotals([d]).totalPaise).toBe(0);
});

test("a clean bill still waits for a person to accept it", () => {
  const d = billToDoc({ supplier: "Ravi", date: "2026-10-12", totalPaise: 100000, unclear: [] }, meta);
  expect(statusOf(d)).toBe("needs_review");
});

test("an unread total (0) is not trusted", () => {
  const d = billToDoc({ supplier: "Ravi", date: "2026-10-12", totalPaise: 0 }, meta);
  expect(d.extracted.amountPaise?.confidence).toBeLessThan(0.8);
});

test("a typed entry is verified immediately and counts once", () => {
  const a = manualDoc({ ...meta, amountPaise: 250000 });
  const b = manualDoc({ ...meta, id: "d2", amountPaise: 250000 });
  expect(statusOf(a)).toBe("verified");
  const t = verifiedTotals([a, b]);
  expect(t.totalPaise).toBe(250000);
  expect(t.skippedDuplicate).toEqual(["d2"]);
});
