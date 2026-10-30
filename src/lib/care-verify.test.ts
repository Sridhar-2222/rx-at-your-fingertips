import { expect, test } from "bun:test";
import { cvNoteOk, cvUi } from "./care-verify";

test("a note of 5-300 characters is required", () => {
  expect(cvNoteOk("ok")).toBe(false);
  expect(cvNoteOk("  called  ")).toBe(true);
  expect(cvNoteOk("x".repeat(301))).toBe(false);
});
test("strings are bilingual", () => {
  for (const v of Object.values(cvUi)) {
    expect(v.en.length).toBeGreaterThan(0);
    expect(v.te.length).toBeGreaterThan(0);
  }
});
