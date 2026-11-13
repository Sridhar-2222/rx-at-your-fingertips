import { expect, test } from "bun:test";
import {
  accept,
  amountOf,
  checkBatch,
  contentKey,
  correct,
  findDuplicates,
  MAX_BATCH,
  reviewFields,
  searchDocs,
  statusOf,
  valueOf,
  verifiedTotals,
  type VaultDoc,
} from "./doc-workflow";

const doc = (over: Partial<VaultDoc> = {}): VaultDoc => ({
  id: "d1",
  key: "k1",
  name: "bill-oct.pdf",
  savedAt: 1,
  extracted: {
    supplier: { value: "Ravi Traders", confidence: 0.95 },
    date: { value: "2026-10-12", confidence: 0.95 },
    amountPaise: { value: 134912, confidence: 0.95 },
    category: { value: "bills", confidence: 0.95 },
  },
  corrected: {},
  accepted: ["supplier", "date", "amountPaise", "category"],
  ...over,
});

test("a batch keeps up to 20 documents and refuses the rest with a reason, not silently", () => {
  const files = Array.from({ length: 23 }, (_, i) => ({ name: `b${i}.pdf`, size: 1000, type: "application/pdf" }));
  const { accepted, refused } = checkBatch(files);
  expect(accepted).toHaveLength(MAX_BATCH);
  expect(refused).toHaveLength(3);
  expect(refused.every((r) => r.reason === "over_limit")).toBe(true);
});

test("bad files are refused with the right reason so they can be retried", () => {
  const { accepted, refused } = checkBatch([
    { name: "ok.jpg", size: 500, type: "image/jpeg" },
    { name: "empty.pdf", size: 0, type: "application/pdf" },
    { name: "huge.pdf", size: 26 * 1024 * 1024, type: "application/pdf" },
    { name: "setup.exe", size: 100, type: "application/pdf" },
    { name: "odd.bin", size: 100, type: "application/octet-stream" },
  ]);
  expect(accepted.map((f) => f.name)).toEqual(["ok.jpg"]);
  expect(refused.map((r) => r.reason)).toEqual(["empty", "too_big", "unsupported", "unsupported"]);
});

test("identical bytes get the same content key even with a different file name", async () => {
  const a = new Blob(["same bill"], { type: "application/pdf" });
  const b = new Blob(["same bill"], { type: "application/pdf" });
  expect(await contentKey(a)).toBe(await contentKey(b));
  expect(await contentKey(a)).not.toBe(await contentKey(new Blob(["other"])));
});

test("a re-uploaded document is detected as a duplicate", () => {
  expect(findDuplicates([{ id: "1", key: "abc" }], ["abc", "def", "abc"])).toEqual(["abc"]);
});

test("an uncertain reading is flagged for correction and is never verified on its own", () => {
  const d = doc({ accepted: [], extracted: { ...doc().extracted, amountPaise: { value: 134912, confidence: 0.4 } } });
  expect(reviewFields(d)).toContain("amountPaise");
  expect(statusOf(d)).toBe("needs_review");
  const fixed = correct(d, "amountPaise", 134900);
  expect(amountOf(fixed)).toBe(134900);
  // The OCR reading is kept for audit even after correction.
  expect(fixed.extracted.amountPaise?.value).toBe(134912);
});

test("accepting the reading verifies the field", () => {
  const d = doc({ accepted: [] });
  expect(statusOf(d)).toBe("needs_review");
  const ok = accept(accept(accept(accept(d, "supplier"), "date"), "amountPaise"), "category");
  expect(statusOf(ok)).toBe("verified");
});

test("THE SAFEGUARD: the same document uploaded twice is counted once", () => {
  const first = doc({ id: "a", key: "same" });
  const again = doc({ id: "b", key: "same" });
  const other = doc({ id: "c", key: "other", extracted: { ...doc().extracted, amountPaise: { value: 5000, confidence: 0.9 } } });
  const t = verifiedTotals([first, again, other]);
  expect(t.totalPaise).toBe(134912 + 5000);
  expect(t.counted).toEqual(["a", "c"]);
  expect(t.skippedDuplicate).toEqual(["b"]);
});

test("unchecked documents never reach a total", () => {
  const unsure = doc({ id: "x", key: "x2", accepted: [] });
  const t = verifiedTotals([unsure]);
  expect(t.totalPaise).toBe(0);
  expect(t.skippedUnverified).toEqual(["x"]);
});

test("search by supplier, category, date range and amount", () => {
  const a = doc({ id: "a", key: "a", savedAt: 3 });
  const b = doc({
    id: "b",
    key: "b",
    savedAt: 2,
    name: "cement.jpg",
    extracted: {
      supplier: { value: "Sri Cement", confidence: 0.95 },
      date: { value: "2026-09-01", confidence: 0.95 },
      amountPaise: { value: 250000, confidence: 0.95 },
      category: { value: "construction", confidence: 0.95 },
    },
    accepted: ["supplier", "date", "amountPaise", "category"],
  });
  const docs = [a, b];
  expect(searchDocs(docs, "supplier ravi").map((h) => h.doc.id)).toEqual(["a"]);
  expect(searchDocs(docs, "category construction").map((h) => h.doc.id)).toEqual(["b"]);
  expect(searchDocs(docs, "from 2026-10-01 to 2026-10-31").map((h) => h.doc.id)).toEqual(["a"]);
  expect(searchDocs(docs, "above 2000").map((h) => h.doc.id)).toEqual(["b"]);
  expect(searchDocs(docs, "cement").map((h) => h.doc.id)).toEqual(["b"]);
  expect(searchDocs(docs, "")).toHaveLength(2);
  expect(searchDocs(docs, "")[0]!.doc.id).toBe("a"); // newest first
});

test("a corrected value is what search and totals use", () => {
  const d = correct(doc(), "supplier", "Ravi Kumar");
  expect(valueOf(d, "supplier")).toBe("Ravi Kumar");
  expect(searchDocs([d], "supplier kumar")).toHaveLength(1);
  expect(searchDocs([d], "supplier traders")).toHaveLength(0);
});
