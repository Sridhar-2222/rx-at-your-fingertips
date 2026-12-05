import { describe, expect, test } from "bun:test";
import { KSHETRAS, filterKshetras } from "./sanatana-kshetras";

const SAMPLE = [
  {
    name: "కాశీ విశ్వనాథ ఆలయం",
    place: "వారణాసి",
    state: "ఉత్తర ప్రదేశ్",
    deity: "శివుడు",
    known: "",
  },
  { name: "తిరుమల", place: "తిరుపతి", state: "ఆంధ్ర ప్రదేశ్", deity: "వేంకటేశ్వరుడు", known: "" },
];
test("built-in list is empty until uploads arrive", () => expect(KSHETRAS).toHaveLength(0));

describe("filterKshetras (#560 searchable directory)", () => {
  test("empty search returns everything; Telugu words narrow by name, state or deity", () => {
    expect(filterKshetras(SAMPLE, "  ")).toHaveLength(SAMPLE.length);
    const kashi = filterKshetras(SAMPLE, "కాశీ");
    expect(kashi.length).toBeGreaterThan(0);
    expect(kashi.length).toBeLessThan(SAMPLE.length);
    expect(filterKshetras(SAMPLE, "ఉత్తర ప్రదేశ్").every((r) => r.state.includes("ఉత్తర"))).toBe(
      true,
    );
  });
  test("several words must all match; nonsense returns nothing", () => {
    expect(filterKshetras(SAMPLE, "కాశీ zzzz")).toEqual([]);
    expect(filterKshetras(SAMPLE, "qqqq")).toEqual([]);
  });
  test("Latin letters match case-insensitively where the data has them", () => {
    const rows = [
      { name: "Tirumala Temple", place: "Tirupati", state: "AP", deity: "Venkateswara", known: "" },
    ];
    expect(filterKshetras(rows, "TIRUPATI")).toHaveLength(1);
    expect(filterKshetras(rows, "kashi")).toHaveLength(0);
  });
});
