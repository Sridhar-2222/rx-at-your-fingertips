import { expect, test } from "bun:test";
import {
  boxBlur,
  enhanceForReading,
  flattenLighting,
  isDarkBackground,
  readingScale,
  stretchContrast,
  toGray,
  type Pixels,
} from "./photo-enhance";

/** A label-like image: background brightness rises left→right (glare), with a dark "ink" bar in two places. */
function glareImage(w = 200, h = 60, inkBelow = 60): Pixels {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const bg = 110 + Math.round((x / (w - 1)) * 140); // 110 (dim) → 250 (glare)
      const ink = y > 25 && y < 35 && ((x > 20 && x < 40) || (x > 160 && x < 180));
      const v = ink ? bg - inkBelow : bg;
      const p = (y * w + x) * 4;
      data[p] = data[p + 1] = data[p + 2] = v;
      data[p + 3] = 255;
    }
  return { width: w, height: h, data };
}

test("glare is flattened: ink in the dim corner and in the bright spot end up equally dark on an even background", () => {
  const img = glareImage();
  const g = toGray(img);
  const flat = flattenLighting(g, img.width, img.height);
  const at = (x: number, y: number) => flat[y * img.width + x]!;
  // before: the bright-side ink (≈190) is lighter than the dim-side background (≈125) — one global cut cannot work
  expect(g[30 * img.width + 170]!).toBeGreaterThan(g[10 * img.width + 30]!);
  // after: both ink spots are dark and both backgrounds are light
  expect(at(30, 30)).toBeLessThan(60);
  expect(at(170, 30)).toBeLessThan(60);
  expect(at(30, 10)).toBeGreaterThan(180);
  expect(Math.abs(at(30, 10) - at(170, 10))).toBeLessThan(10); // even background across the glare
});

test("white text on a dark pack is turned into dark text on light", () => {
  const w = 80,
    h = 40,
    data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const ink = i % w > 30 && i % w < 50 && Math.floor(i / w) > 15 && Math.floor(i / w) < 25;
    const v = ink ? 240 : 25;
    data.set([v, v, v, 255], i * 4);
  }
  expect(isDarkBackground(toGray({ width: w, height: h, data }))).toBe(true);
  const out = enhanceForReading({ width: w, height: h, data });
  expect(out.data[(20 * w + 40) * 4]!).toBeLessThan(out.data[(5 * w + 5) * 4]!);
});

test("box blur averages its neighbourhood; contrast stretch spreads a narrow range", () => {
  const g = new Uint8ClampedArray([0, 0, 0, 0, 90, 0, 0, 0, 0]);
  expect(boxBlur(g, 3, 3, 1)[4]).toBeCloseTo(10, 5);
  const s = stretchContrast(
    new Uint8ClampedArray(Array.from({ length: 100 }, (_, i) => 100 + (i % 41))),
  );
  expect(Math.max(...s)).toBe(255);
  expect(Math.min(...s)).toBe(0);
  expect(stretchContrast(new Uint8ClampedArray(50).fill(77)).every((v) => v === 255)).toBe(true); // blank stays blank
});

test("reading scale enlarges small photos and shrinks huge ones, within limits", () => {
  expect(readingScale(1000, 600)).toBe(2);
  expect(readingScale(640, 380)).toBe(2.5); // capped
  expect(readingScale(8000, 6000)).toBe(0.5);
  expect(readingScale(0, 10)).toBe(1);
});
