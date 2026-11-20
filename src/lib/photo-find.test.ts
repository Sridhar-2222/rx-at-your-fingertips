import { describe, expect, test } from "bun:test";
import { findPhotos, type FoundDraft } from "./photo-find";
import { toVoiceIntent } from "./voice-ai";

const d = (id: string, operation: string, details: Record<string, unknown>, at: string): FoundDraft =>
  ({ id, operation, created_at: at, photos: [{ path: `s/${id}.jpg`, side: "front" }], details });
const list = [
  d("1", "product", { product_name: "Dolo 650", strength: "650 mg", batch: "DB123", expiry_date: "2027-05", mrp: "30" }, "2026-11-01"),
  d("2", "product", { product_name: "Pan 40", batch: "P9" }, "2026-11-05"),
  d("3", "purchase", { supplier: "Ramesh Agencies", invoice: "771", date: "2026-11-10", lines: [{ product_name: "Dolo 650" }] }, "2026-11-10"),
  d("4", "sale", { product_name: "Dolo 650" }, "2026-11-11"),
];
describe("find photos", () => {
  test("product by name", () => {
    const r = findPhotos(list, "product", "dolo");
    expect(r.map((h) => h.id)).toEqual(["1"]);
    expect(r[0]?.lines).toContain("Batch DB123");
  });
  test("bill by supplier", () => expect(findPhotos(list, "bill", "Ramesh agencies").map((h) => h.id)).toEqual(["3"]));
  test("any: newest first, never sale slips", () => expect(findPhotos(list, "any", "Dolo").map((h) => h.id)).toEqual(["3", "1"]));
  test("all words must match", () => expect(findPhotos(list, "any", "dolo pan")).toEqual([]));
  test("intent", () => {
    expect(toVoiceIntent({ kind: "find_photo", what: "bill", words: "Ramesh" })).toEqual({ type: "find", find: { what: "bill", words: "Ramesh" } });
    expect(toVoiceIntent({ kind: "find_photo", what: "x", words: "Dolo" })).toEqual({ type: "find", find: { what: "any", words: "Dolo" } });
    expect(toVoiceIntent({ kind: "find_photo", words: "" })).toBeNull();
  });
});
