import { describe, expect, test } from "bun:test";
import { ACHARALU, JEEVANA, KRATUVULU, PANDUGALU, upcomingFestivals } from "./sanatana-content";

describe("Sanatana reference content", () => {
  test("festival dates are valid, sorted and alt days follow the main day", () => {
    const isos = PANDUGALU.map((f) => f.iso);
    for (const f of PANDUGALU) {
      expect(Number.isNaN(Date.parse(f.iso))).toBe(false);
      if (f.alt) expect(f.alt > f.iso).toBe(true);
    }
    expect([...isos].sort()).toEqual(isos);
  });
  test("only upcoming festivals are listed, in India time", () => {
    const list = upcomingFestivals(new Date("2026-12-03T10:00:00Z"));
    expect(list[0]!.iso).toBe("2026-12-04");
    expect(upcomingFestivals(new Date("2027-04-15T10:00:00Z"))[0]!.te).toContain("శ్రీరామనవమి");
    expect(upcomingFestivals(new Date("2028-01-01T00:00:00Z"))).toEqual([]);
  });
  test("every section has text for every item", () => {
    for (const s of [...KRATUVULU, ...ACHARALU, ...JEEVANA]) {
      expect(s.items.length).toBeGreaterThan(0);
      for (const i of s.items) {
        expect(i.te.length).toBeGreaterThan(1);
        expect(i.note.length).toBeGreaterThan(1);
      }
    }
  });
});
