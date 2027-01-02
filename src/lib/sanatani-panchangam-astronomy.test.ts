import { describe, expect, test } from "bun:test";
import {
  PANCHANGAM_ASTRONOMY_DATA,
  categoryFor,
  moduleHasOnlyDeclaredSources,
  recordsFor,
  validateCalculationInput,
} from "./sanatani-panchangam-astronomy";

describe("Sanatani Panchangam + Astronomy seed", () => {
  test("has exactly the two first-module categories", () => {
    expect(PANCHANGAM_ASTRONOMY_DATA.categories.map((x) => x.id)).toEqual(["panchangam", "astronomy"]);
    expect(categoryFor("panchangam").title_te).toBe("పంచాంగం");
    expect(categoryFor("astronomy").title_te).toBe("ఖగోళ శాస్త్రం");
  });

  test("every record has a unique ID, English, Telugu, and declared sources", () => {
    const ids = PANCHANGAM_ASTRONOMY_DATA.records.map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const record of PANCHANGAM_ASTRONOMY_DATA.records) {
      expect(record.title_en.length).toBeGreaterThan(1);
      expect(/[\u0C00-\u0C7F]/.test(record.title_te + record.explanation_te)).toBe(true);
      expect(record.source_ids.length).toBeGreaterThan(0);
      expect(moduleHasOnlyDeclaredSources(record)).toBe(true);
    }
  });

  test("traditional Panchanga records remain visibly unverified", () => {
    for (const record of recordsFor("panchangam")) expect(record.verification_status).toBe("needs verification");
  });

  test("invalid calculation inputs are rejected without estimating a result", () => {
    expect(validateCalculationInput({ dateTime: "not-a-date", latitude: 100, longitude: 200, timeZone: "" }).length).toBe(4);
    expect(validateCalculationInput({ dateTime: "2027-01-02T12:00:00+05:30", latitude: 18.4386, longitude: 79.1288, timeZone: "Asia/Kolkata", ayanamsa: "lahiri" })).toEqual([]);
  });
});
