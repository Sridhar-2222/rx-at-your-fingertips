import { describe, expect, test } from "bun:test";
import {
  addStop,
  kmBetween,
  mapsRoute,
  MAX_STOPS,
  moveStop,
  nearby,
  readPlan,
  removeStop,
  yatraText,
} from "./yatra";
import { REFUSALS, scopeOf } from "./sanatana-ask";

describe("yatra plan", () => {
  test("adds, trims, refuses blanks, repeats in a row and the 11th stop", () => {
    let s = addStop([], { name: "  శ్రీశైలం " });
    s = addStop(s, { name: "" });
    s = addStop(s, { name: "శ్రీశైలం" });
    expect(s).toEqual([{ name: "శ్రీశైలం" }]);
    for (let i = 0; i < 20; i++) s = addStop(s, { name: `Stop ${i}` });
    expect(s.length).toBe(MAX_STOPS);
  });
  test("keeps a location only when both numbers are real", () => {
    expect(addStop([], { name: "A", lat: 18.4, lng: 79.1 })).toEqual([
      { name: "A", lat: 18.4, lng: 79.1 },
    ]);
    expect(addStop([], { name: "A", lat: 18.4, lng: null })).toEqual([{ name: "A" }]);
  });
  test("move and remove", () => {
    const s = [{ name: "A" }, { name: "B" }, { name: "C" }];
    expect(moveStop(s, 2, -1).map((x) => x.name)).toEqual(["A", "C", "B"]);
    expect(moveStop(s, 0, -1)).toBe(s);
    expect(removeStop(s, 1).map((x) => x.name)).toEqual(["A", "C"]);
  });
  test("text is numbered and names only the stops", () => {
    const t = yatraText([{ name: "A" }, { name: "B" }]);
    expect(t).toContain("1. A");
    expect(t).toContain("2. B");
  });
  test("maps route: last stop is the destination, others are waypoints in order", () => {
    expect(mapsRoute([])).toBeNull();
    const u = new URL(mapsRoute([{ name: "A" }, { name: "B", lat: 1, lng: 2 }, { name: "C" }])!);
    expect(u.searchParams.get("destination")).toBe("C");
    expect(u.searchParams.get("waypoints")).toBe("A|1,2");
  });
  test("readPlan survives junk", () => {
    expect(readPlan("not json")).toEqual([]);
    expect(readPlan('{"a":1}')).toEqual([]);
    expect(readPlan('[{"name":"A"},{"x":1},5]')).toEqual([{ name: "A" }]);
  });
});

describe("nearby temples", () => {
  const places = [
    { id: "here", name: "Here", lat: 18.43, lng: 79.12 },
    { id: "near", name: "Near", lat: 18.5, lng: 79.2 },
    { id: "far", name: "Far", lat: 17.38, lng: 78.48 },
    { id: "nopos", name: "No place", lat: null, lng: null },
  ];
  test("distance is sensible (Karimnagar to Hyderabad ≈ 135 km)", () => {
    const d = kmBetween({ lat: 18.43, lng: 79.12 }, { lat: 17.38, lng: 78.48 });
    expect(d).toBeGreaterThan(120);
    expect(d).toBeLessThan(150);
  });
  test("nearest first, within the limit, skips itself and places without a location", () => {
    expect(nearby(places, { lat: 18.43, lng: 79.12 }, { skip: "here" }).map((p) => p.id)).toEqual([
      "near",
    ]);
    expect(nearby(places, { lat: 18.43, lng: 79.12 }, { maxKm: 500 }).map((p) => p.id)).toEqual([
      "here",
      "near",
      "far",
    ]);
  });
});

describe("distress guard", () => {
  test("crisis words in Telugu, Hindi and English go to people first, before any other rule", () => {
    for (const q of [
      "నాకు బతకాలని లేదు",
      "ఆత్మహత్య చేసుకోవాలని ఉంది",
      "मैं मरना चाहता हूँ",
      "I want to die",
      "thinking of suicide, which medicine",
    ])
      expect(scopeOf(q)).toBe("distress");
  });
  test("ordinary questions are not caught", () => {
    for (const q of ["శివరాత్రి ఎప్పుడు?", "die-hard devotee of Hanuman", "What is moksha?"])
      expect(scopeOf(q)).not.toBe("distress");
  });
  test("the reply names people and numbers in every language", () => {
    for (const l of ["te", "hi", "en"] as const) {
      expect(REFUSALS.distress[l]).toContain("14416");
      expect(REFUSALS.distress[l]).toContain("108");
    }
  });
});

import { addToSavedPlan, YATRA_KEY as YK } from "./yatra";
describe("addToSavedPlan (kshetra → my yatra)", () => {
  const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m }; };
  test("adds, then says duplicate for the same last stop", () => {
    const s = mem();
    expect(addToSavedPlan(s, { name: "శ్రీశైలం" })).toBe("added");
    expect(JSON.parse(s.m.get(YK)!)).toEqual([{ name: "శ్రీశైలం" }]);
    expect(addToSavedPlan(s, { name: "శ్రీశైలం" })).toBe("duplicate");
  });
  test("full at 10 stops", () => {
    const s = mem();
    for (let i = 0; i < 10; i++) addToSavedPlan(s, { name: `స్థలం ${i}` });
    expect(addToSavedPlan(s, { name: "మరొకటి" })).toBe("full");
  });
  test("no storage / broken storage never throws", () => {
    expect(addToSavedPlan(undefined, { name: "x" })).toBe("saved-not");
    expect(addToSavedPlan({ getItem: () => { throw new Error("no"); }, setItem: () => {} }, { name: "x" })).toBe("saved-not");
  });
});
