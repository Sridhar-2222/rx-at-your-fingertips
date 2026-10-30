import { expect, test } from "bun:test";
import { c2, defaultProfileKind, doctorEmptyState, showsProfileEditor } from "./core2";

test("no published profiles at all shows the 'not available yet' message, not a search miss", () => {
  expect(doctorEmptyState(0, 0)).toBe("none_yet");
  expect(doctorEmptyState(5, 0)).toBe("no_match");
  expect(doctorEmptyState(5, 2)).toBeNull();
});

test("patients, chemists and distributors never see the profile editor", () => {
  for (const a of ["patient", "chemist", "distributor", null, undefined])
    expect(showsProfileEditor(a, 0)).toBe(false);
  expect(showsProfileEditor("doctor", 0)).toBe(true);
  expect(showsProfileEditor("hospital", 0)).toBe(true);
  // someone who already wrote a profile can always edit it
  expect(showsProfileEditor("patient", 1)).toBe(true);
});

test("hospital accounts start on the hospital form", () => {
  expect(defaultProfileKind("hospital")).toBe("hospital");
  expect(defaultProfileKind("doctor")).toBe("doctor");
  expect(defaultProfileKind(null)).toBe("doctor");
});

test("empty-state and save messages are bilingual", () => {
  for (const k of [
    "noneYetTitle",
    "noneYetBody",
    "openHospitals",
    "noMatch",
    "clearSearch",
    "profileSaved",
    "profileSaveFailed",
    "kindFilter",
  ] as const) {
    expect(/[ఀ-౿]/.test(c2[k].te)).toBe(true);
    expect(c2[k].en.length).toBeGreaterThan(0);
  }
});
