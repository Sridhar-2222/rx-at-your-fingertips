import { expect, test } from "bun:test";
import { assessPhotoQuality } from "./photo-quality";

const good = {
  width: 1200,
  height: 900,
  meanLuma: 128,
  clippedRatio: 0.02,
  blurScore: 80,
  edgeInkRatio: 0.04,
};

test("usable product photo has no quality warnings", () => {
  expect(assessPhotoQuality(good)).toEqual({ checked: true, issues: [] });
});

test("quality check warns about low resolution, darkness, blur, and edge cropping", () => {
  expect(
    assessPhotoQuality({
      width: 500,
      height: 400,
      meanLuma: 30,
      clippedRatio: 0.01,
      blurScore: 5,
      edgeInkRatio: 0.35,
    }),
  ).toEqual({ checked: true, issues: ["low_resolution", "dark", "blurry", "cropped"] });
});

test("quality check warns about overexposure from brightness or clipped pixels", () => {
  expect(assessPhotoQuality({ ...good, meanLuma: 128, clippedRatio: 0.25 }).issues).toEqual(["bright"]);
  expect(assessPhotoQuality({ ...good, meanLuma: 240 }).issues).toEqual(["bright"]);
});
