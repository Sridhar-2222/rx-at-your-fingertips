import { describe, expect, test } from "bun:test";
import { KSHETRAS, filterKshetras } from "./sanatana-kshetras";

describe("filterKshetras (#560 searchable directory)", () => {
  test("empty search returns everything; Telugu words narrow by name, state or deity", () => {
    expect(filterKshetras(KSHETRAS, "  ")).toHaveLength(KSHETRAS.length);
    const kashi = filterKshetras(KSHETRAS, "కాశీ");
    expect(kashi.length).toBeGreaterThan(0);
    expect(kashi.length).toBeLessThan(KSHETRAS.length);
    expect(filterKshetras(KSHETRAS, "ఉత్తర ప్రదేశ్").every((r) => r.state.includes("ఉత్తర"))).toBe(true);
  });
  test("several words must all match; nonsense returns nothing", () => {
    expect(filterKshetras(KSHETRAS, "కాశీ zzzz")).toEqual([]);
    expect(filterKshetras(KSHETRAS, "qqqq")).toEqual([]);
  });
  test("Latin letters match case-insensitively where the data has them", () => {
    const rows = [{ name: "Tirumala Temple", place: "Tirupati", state: "AP", deity: "Venkateswara", known: "" }];
    expect(filterKshetras(rows, "TIRUPATI")).toHaveLength(1);
    expect(filterKshetras(rows, "kashi")).toHaveLength(0);
  });
});
