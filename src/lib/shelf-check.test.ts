import { describe, expect, test } from "bun:test";
import { duplicateGroups, notePhoto, parseCount, photoNote, shelfOutcome, shelfPhotoPath, shelfSummary, weeklySample } from "./shelf-check";

const ids = Array.from({ length: 300 }, (_, i) => `id${i}`);
describe("25-product shelf check", () => {
  test("picks 25 distinct products, the same all week whatever the order", () => {
    const a = weeklySample(ids, "shop", "2026-11-09");
    expect(a).toHaveLength(25);
    expect(new Set(a).size).toBe(25);
    expect(weeklySample([...ids].reverse(), "shop", "2026-11-09")).toEqual(a);
  });
  test("a new week or another shop gets a different set", () => {
    const a = weeklySample(ids, "shop", "2026-11-09");
    expect(weeklySample(ids, "shop", "2026-11-16")).not.toEqual(a);
    expect(weeklySample(ids, "other", "2026-11-09")).not.toEqual(a);
  });
  test("small shops get all their products", () => {
    expect(weeklySample(["a", "b", "a"], "s", "w").sort()).toEqual(["a", "b"]);
  });
  test("products recorded twice (same name and batch) are found", () => {
    const e = (id: string, n: string, b: string | null) => ({ id, product_name: n, batch: b, quantity: 1, bin: null, expiry_date: null });
    const g = duplicateGroups([e("1", "Dolo 650", "B1"), e("2", "dolo  650", "b1"), e("3", "Dolo 650", "B2"), e("4", "Pan D", null)]);
    expect(g.map((x) => x.map((y) => y.id))).toEqual([["1", "2"]]);
  });
  test("0 on the shelf is 'missing'; otherwise the stock result", () => {
    expect(shelfOutcome(10, 0, null, "2026-11-13").outcome).toBe("missing");
    expect(shelfOutcome(10, 0, null, "2026-11-13").result).toBe("short");
    expect(shelfOutcome(10, 4, null, "2026-11-13").outcome).toBe("short");
    expect(shelfOutcome(10, 12, null, "2026-11-13").outcome).toBe("extra");
    expect(shelfOutcome(10, 10, null, "2026-11-13").outcome).toBe("matched");
  });
  test("only whole non-negative counts are accepted", () => {
    expect(parseCount(" 12 ")).toBe(12);
    expect(parseCount("0")).toBe(0);
    for (const bad of ["", "-1", "1.5", "abc", "1234567"]) expect(parseCount(bad)).toBeNull();
  });
  test("photo path stays in the shop's folder and round-trips through the note", () => {
    const path = shelfPhotoPath("shop", "2026-11-09", "c1");
    expect(path.split("/")[0]).toBe("shop");
    expect(notePhoto(photoNote(path))).toBe(path);
    expect(photoNote(null)).toBeNull();
    expect(notePhoto("hand note")).toBeNull();
  });
  test("summary counts open items and folds expiring into matched", () => {
    expect(shelfSummary(["matched", "expiring_soon", "short", "missing", "extra", undefined])).toEqual({ matched: 2, short: 1, missing: 1, extra: 1, open: 1 });
  });
});
