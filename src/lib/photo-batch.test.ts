import { describe, expect, test } from "bun:test";
import { batchUi, canAddPhoto, consentFromText, MAX_PHOTOS_PER_PRODUCT, MAX_PRODUCTS, photoCount, readyGroups, sidesFor, type BatchGroup } from "./photo-batch";
import { PRIVATE_PATHS } from "./auth-content";

const g = (id: string, n: number): BatchGroup => ({ id, photoIds: Array.from({ length: n }, (_, i) => `${id}-${i}`) });

describe("consent from a typed or spoken reply", () => {
  test("clear yes words in English and Telugu upload", () => {
    for (const s of ["yes", "Yes!", "upload", "Upload all", "ok", "అవును", "సరే", "అప్లోడ్", "అప్‌లోడ్ చేయండి", "పంపండి"]) expect(consentFromText(s)).toBe("yes");
  });
  test("any no word wins, even mixed with yes", () => {
    for (const s of ["no", "No upload", "cancel", "yes no", "వద్దు", "ఆగు", "don't upload no"]) expect(consentFromText(s)).toBe("no");
  });
  test("anything else is unclear, never yes", () => {
    for (const s of ["", "   ", "maybe", "upload later please", "yesterday", "hello"]) expect(consentFromText(s)).toBe("unclear");
  });
});

describe("grouping photos into products", () => {
  test("sides are front, back, then extra", () => {
    expect(sidesFor(1)).toEqual(["front"]);
    expect(sidesFor(4)).toEqual(["front", "back", "extra", "extra"]);
  });
  test("empty products are skipped and photos counted", () => {
    const groups = [g("a", 2), g("b", 0), g("c", 1)];
    expect(readyGroups(groups).map((x) => x.id)).toEqual(["a", "c"]);
    expect(photoCount(groups)).toBe(3);
  });
  test("limits: 10 photos per product, 60 products per batch", () => {
    expect(canAddPhoto([g("a", MAX_PHOTOS_PER_PRODUCT)])).toBe("product_full");
    const full = Array.from({ length: MAX_PRODUCTS }, (_, i) => g(`p${i}`, 1));
    expect(canAddPhoto(full)).toBe("ok"); // adding to the last, non-empty product is still fine
    expect(canAddPhoto([...full, g("new", 0)])).toBe("batch_full");
    expect(canAddPhoto([])).toBe("ok");
  });
});

test("every batch text has Telugu and the page is a private sign-in destination", () => {
  for (const v of Object.values(batchUi)) expect(v.te.length).toBeGreaterThan(0);
  expect(PRIVATE_PATHS as readonly string[]).toContain("/photo-batch");
});
