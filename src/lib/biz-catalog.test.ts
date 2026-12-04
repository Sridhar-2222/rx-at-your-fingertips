import { describe, expect, test } from "bun:test";
import { basketLines, catalogError, catalogText, cleanLink, itemText, linkSource, MAX_VIDEO_BYTES, photoExt, priceText, videoExt, videoProblem, withCatalogPrices, type CatalogItem } from "./biz-catalog";

const item = (o: Partial<CatalogItem>): CatalogItem => ({
  id: "i", business_id: "b", name: "Idli plate", price_paise: 4000, unit: "plate", description: null, photo_path: null, video_path: null,
  video_url: null, in_stock: true, updated_at: "2026-11-09T00:00:00Z", ...o,
});

describe("files", () => {
  test("photo types", () => {
    expect(photoExt({ name: "a.JPG", type: "" })).toBe("jpg");
    expect(photoExt({ name: "x", type: "image/png" })).toBe("png");
    expect(photoExt({ name: "x.heic", type: "image/heic" })).toBeNull();
  });
  test("video types: mp4, webm, mov, 3gp; nothing else", () => {
    expect(videoExt({ name: "clip.mp4", type: "" })).toBe("mp4");
    expect(videoExt({ name: "x", type: "video/quicktime" })).toBe("mov");
    expect(videoExt({ name: "VID.3gp", type: "" })).toBe("3gp");
    expect(videoExt({ name: "a.avi", type: "video/x-msvideo" })).toBeNull();
  });
  test("videos up to 20 MB (the bucket's limit); bigger ones should be a link", () => {
    expect(videoProblem({ name: "a.mp4", type: "video/mp4", size: MAX_VIDEO_BYTES })).toBeNull();
    expect(videoProblem({ name: "a.mp4", type: "video/mp4", size: MAX_VIDEO_BYTES + 1 })).toBe("video_too_big");
    expect(videoProblem({ name: "a.exe", type: "application/x-msdownload", size: 10 })).toBe("bad_video");
    expect(catalogError("video_too_big").en).toContain("YouTube / Instagram link");
    expect(MAX_VIDEO_BYTES).toBe(20971520);
  });
});

describe("links and prices", () => {
  test("video links must be https", () => {
    expect(cleanLink("  https://youtu.be/abc ")).toBe("https://youtu.be/abc");
    expect(cleanLink("")).toBe("");
    expect(cleanLink("http://x.com")).toBeNull();
    expect(cleanLink("javascript:alert(1)")).toBeNull();
    expect(linkSource("https://www.youtube.com/watch?v=1")).toBe("YouTube");
    expect(linkSource("https://www.instagram.com/reel/x/")).toBe("Instagram");
    expect(linkSource("https://drive.google.com/x")).toBe("Link");
  });
  test("price text", () => {
    expect(priceText(item({}))).toBe("₹40 / plate");
    expect(priceText(item({ price_paise: 12550, unit: null }))).toBe("₹125.5");
    expect(priceText(item({ price_paise: null }))).toBeNull();
  });
});

describe("ordering from the catalog", () => {
  const items = [item({ id: "a", name: "Idli plate", unit: "plate" }), item({ id: "b", name: "Dosa", unit: null, price_paise: 5000 }), item({ id: "c", name: "Vada", price_paise: null })];
  test("basket → order lines (no prices sent; the shop confirms them)", () => {
    expect(basketLines(items, { a: 2, b: 1, c: 0 })).toEqual([{ name: "Idli plate", qty: 2, unit: "plate" }, { name: "Dosa", qty: 1 }]);
    expect(basketLines(items, {})).toEqual([]);
  });
  test("catalog prices fill unpriced lines by name (any case); typed prices stay", () => {
    expect(withCatalogPrices([{ name: "idli PLATE", qty: 2 }, { name: "Dosa", qty: 1, price_paise: 4500 }, { name: "Vada", qty: 3 }, { name: "Tea", qty: 1 }], items))
      .toEqual([{ name: "idli PLATE", qty: 2, price_paise: 4000 }, { name: "Dosa", qty: 1, price_paise: 4500 }, { name: "Vada", qty: 3 }, { name: "Tea", qty: 1 }]);
  });
});

describe("sharing on WhatsApp / Instagram", () => {
  test("catalog text lists items in stock with prices and the join link", () => {
    const m = catalogText("Lakshmi Tiffins", [item({}), item({ id: "x", name: "Pongal", in_stock: false })], "https://x.app/customer-app/join/ABCD2345", "en");
    expect(m).toContain("Lakshmi Tiffins — our items");
    expect(m).toContain("• Idli plate — ₹40 / plate");
    expect(m).not.toContain("Pongal");
    expect(m).toContain("See photos and videos and order: https://x.app/customer-app/join/ABCD2345");
    expect(catalogText("L", [item({})], null, "te")).toContain("మా వస్తువులు");
  });
  test("one item with its video link", () => {
    expect(itemText("Lakshmi Tiffins", item({ video_url: "https://youtu.be/v", description: "Soft idlis" }), "https://x.app/j", "en"))
      .toBe("Idli plate — ₹40 / plate\nSoft idlis\nLakshmi Tiffins\nhttps://youtu.be/v\nOrder: https://x.app/j");
  });
});
