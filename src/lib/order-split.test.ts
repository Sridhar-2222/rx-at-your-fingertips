import { describe, expect, test } from "bun:test";
import { matchScore, moveItem, planSplit, searchTerm, type StockHit } from "./order-split";

const hit = (d: string, name: string, has = true, at = "2026-11-20T00:00:00Z"): StockHit => ({ distributor_id: d, product_name: name, has_stock: has, reported_at: at });

describe("order split", () => {
  test("search word and match score", () => {
    expect(searchTerm("Olyox M 50 — 1 (qty?)")).toBe("olyox");
    expect(searchTerm("Syp Ionoferon")).toBe("ionoferon");
    expect(searchTerm("10 mg")).toBe(null);
    expect(matchScore("Olyox M 50", "OLYOX-M 50MG TAB")).toBeGreaterThanOrEqual(0.6);
    expect(matchScore("Olyox M 50", "OLYOX M 25 TAB")).toBe(0); // strength disagrees
    expect(matchScore("Naprosyn 500", "NAPROSYN 500MG")).toBe(1);
    expect(matchScore("Pan 40", "PANTOP 40")).toBe(0); // short first word must match exactly
    expect(matchScore("Shelcal 500", "Calcium 500")).toBe(0);
  });

  test("each item goes to a distributor that has it; ties consolidate; unknown stays not found", () => {
    const items = [
      { id: "a", product_name: "Olyox M 50", qty: 1 },
      { id: "b", product_name: "Naprosyn 500", qty: 2 },
      { id: "c", product_name: "Tenglyn 20", qty: 1 },
      { id: "d", product_name: "Myoril 8", qty: 1 },
    ];
    const plan = planSplit(items, {
      a: [hit("D1", "OLYOX M 50 TAB")],
      b: [hit("D1", "NAPROSYN 500"), hit("D2", "NAPROSYN 500")],
      c: [hit("D2", "TENGLYN 20"), hit("D1", "TENGLYN 20", false)],
      d: [hit("D3", "MYORIL 8", true)],
    }, ["D1", "D2"]);
    expect(plan.byDist).toEqual({ D1: ["a", "b"], D2: ["c"] });
    expect(plan.none).toEqual(["d"]); // D3 not linked
    expect(plan.match["c"]).toEqual({ dist: "D2", product: "TENGLYN 20" });
    const moved = moveItem(moveItem(plan, "c", "D1"), "a", "");
    expect(moved.byDist).toEqual({ D1: ["b", "c"] });
    expect(moved.none).toEqual(["d", "a"]);
  });

  test("tie goes to the distributor that already gets more items", () => {
    const items = [{ id: "a", product_name: "Dolo 650", qty: 1 }, { id: "b", product_name: "Pan 40", qty: 1 }];
    const plan = planSplit(items, { a: [hit("D2", "DOLO 650")], b: [hit("D1", "PAN 40"), hit("D2", "PAN 40")] }, ["D1", "D2"]);
    expect(plan.byDist).toEqual({ D2: ["a", "b"] });
  });
});
