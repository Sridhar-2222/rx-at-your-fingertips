import { expect, test } from "bun:test";
import { DOCUMENT, fitWithin, PHOTO, shouldCompress, SMALL_BYTES } from "./image-compress";
import { readLowData } from "./low-data";

test("resizing keeps the aspect ratio and never enlarges", () => {
  expect(fitWithin(4000, 3000, 1600)).toEqual({ width: 1600, height: 1200 });
  expect(fitWithin(3000, 4000, 2200)).toEqual({ width: 1650, height: 2200 });
  expect(fitWithin(800, 600, 1600)).toEqual({ width: 800, height: 600 });
});

test("only big photos are re-encoded; PDFs, HEIC and small images pass through", () => {
  expect(shouldCompress("image/jpeg", 4_000_000, 4000, 3000, PHOTO)).toBe(true);
  expect(shouldCompress("image/png", SMALL_BYTES + 1, 1000, 800, DOCUMENT)).toBe(true);
  expect(shouldCompress("image/jpeg", 200_000, 1200, 900, PHOTO)).toBe(false);
  expect(shouldCompress("application/pdf", 9_000_000, 0, 0, DOCUMENT)).toBe(false);
  expect(shouldCompress("image/heic", 3_000_000, 4000, 3000, PHOTO)).toBe(false);
});

test("documents keep more detail than stock photos (for reading small print)", () => {
  expect(DOCUMENT.maxSide).toBeGreaterThan(PHOTO.maxSide);
  expect(DOCUMENT.quality).toBeGreaterThanOrEqual(PHOTO.quality);
});

test("save-mobile-data is on unless the user turned it off", () => {
  expect(readLowData(null)).toBe(true);
  expect(readLowData("on")).toBe(true);
  expect(readLowData("off")).toBe(false);
});
