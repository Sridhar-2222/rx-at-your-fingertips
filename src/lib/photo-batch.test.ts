import { describe, expect, test } from "bun:test";
import { arrangeSelection, batchUi, canAddPhoto, inParallel, inTakenOrder, UPLOAD_AT_ONCE, consentFromText, MAX_PHOTOS_PER_PRODUCT, MAX_PRODUCTS, photoCount, readyGroups, sidesFor, type BatchGroup } from "./photo-batch";
import { PRIVATE_PATHS } from "./auth-content";
import { productFiles } from "./photo-batch";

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
  test("both sides must be present before an upload can begin", () => {
    const group = { id: "product-1", photoIds: ["front", "back"] };
    const files = new Map([["front", "front bytes"]]);
    expect(() => productFiles(group, files)).toThrow("missing_photo");
    files.set("back", "back bytes");
    expect(productFiles(group, files)).toEqual(["front bytes", "back bytes"]);
  });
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

describe("many photos picked at once", () => {
  let n = 0; const newId = () => `n${++n}`;
  const ids = (k: number) => Array.from({ length: k }, (_, i) => `x${i}`);
  test("90 photos, one per product, fill the empty current product first", () => {
    const out = arrangeSelection([{ id: "cur", photoIds: [] }], ids(90), "one", newId)!;
    expect(out.length).toBe(90);
    expect(out[0]).toEqual({ id: "cur", photoIds: ["x0"] });
  });
  test("90 photos in pairs make 45 front/back products after a started product", () => {
    const out = arrangeSelection([g("a", 2)], ids(90), "two", newId)!;
    expect(out.length).toBe(46);
    expect(out[1]!.photoIds).toEqual(["x0", "x1"]);
    expect(out.every((x) => x.photoIds.length <= 2 || x.id === "a")).toBe(true);
  });
  test("an odd last photo becomes its own product", () => {
    const out = arrangeSelection([], ids(5), "two", newId)!;
    expect(out.map((x) => x.photoIds.length)).toEqual([2, 2, 1]);
  });
  test("refuses what does not fit", () => {
    expect(arrangeSelection([], ids(MAX_PRODUCTS + 1), "one", newId)).toBeNull();
    expect(arrangeSelection([g("a", 8)], ids(3), "current", newId)).toBeNull();
    expect(arrangeSelection([g("a", 8)], ids(2), "current", newId)![0]!.photoIds.length).toBe(10);
  });
  test("gallery picks are put in the order they were taken", () => {
    const f = [{ name: "IMG_3.jpg", lastModified: 30 }, { name: "IMG_10.jpg", lastModified: 10 }, { name: "IMG_2.jpg", lastModified: 10 }];
    expect(inTakenOrder(f).map((x) => x.name)).toEqual(["IMG_2.jpg", "IMG_10.jpg", "IMG_3.jpg"]);
  });
});

describe("uploading a few products at the same time", () => {
  const tick = () => new Promise((ok) => setTimeout(ok, 1));
  test("never runs more than the limit at once and finishes everything", async () => {
    let now = 0, most = 0; const seen: number[] = [];
    await inParallel([1, 2, 3, 4, 5, 6, 7], UPLOAD_AT_ONCE, async (x) => { now++; most = Math.max(most, now); await tick(); seen.push(x); now--; });
    expect(most).toBe(UPLOAD_AT_ONCE);
    expect(seen.sort()).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });
  test("after a failure nothing new starts, running ones finish, and the error comes back", async () => {
    const seen: number[] = [];
    const run = inParallel([1, 2, 3, 4, 5, 6], 2, async (x) => { await tick(); if (x === 2) throw new Error("net"); seen.push(x); });
    await expect(run).rejects.toThrow("net");
    expect(seen).toEqual([1, 3]);
  });
});

describe("the selected reader is always one that works", () => {
  test("paid readers without a key cannot be selected; free Gemma is used until a key is added", async () => {
    const { pickReader } = await import("./photo-batch");
    const today = { openai: false, claude: false, gemma: true };
    expect(pickReader("openai", today)).toBe("gemma");
    expect(pickReader("claude", today)).toBe("gemma");
    expect(pickReader("openai", { ...today, openai: true })).toBe("openai"); // switches on by itself once the key is added
    expect(pickReader("openai", { ...today, claude: true })).toBe("claude");
    expect(pickReader("gemma", { openai: true, claude: true, gemma: true })).toBe("gemma"); // an explicit choice is kept
    expect(pickReader("off", today)).toBe("off");
    expect(pickReader("compare", today)).toBe("compare");
    expect(pickReader("openai", null)).toBe("openai"); // offline: shown as saved
    expect(pickReader("openai", { openai: false, claude: false, gemma: false })).toBe("off");
  });
});

test("WhatsApp bill help has Telugu", async () => {
  const { documentUploadUi } = await import("./document-upload-content");
  expect(documentUploadUi.whatsappBills.te.length).toBeGreaterThan(0);
  expect(documentUploadUi.whatsappBills.en).toContain("Share");
});
