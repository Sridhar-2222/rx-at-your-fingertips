import { expect, test } from "bun:test";
import { filterVideos, fmtTime, validateVideo, videoPath } from "./videos";

const ok = { title_en: "Entering stock", title_te: "స్టాక్ నమోదు", desc_en: "", desc_te: "", category: "chemist", rights: true, file: { type: "video/mp4", size: 1000 } };

test("video upload rules", () => {
  expect(validateVideo(ok)).toBeNull();
  expect(validateVideo({ ...ok, title_te: "" })).toBe("bad_title");
  expect(validateVideo({ ...ok, category: "hospital" })).toBe("bad_category");
  expect(validateVideo({ ...ok, file: { type: "video/quicktime", size: 10 } })).toBe("bad_type");
  expect(validateVideo({ ...ok, file: { type: "video/mp4", size: 51 * 1024 * 1024 } })).toBe("too_big");
  expect(validateVideo({ ...ok, rights: false })).toBe("no_rights");
});

test("only published videos list, filtered by category", () => {
  const rows = [{ category: "chemist", published: true }, { category: "chemist", published: false }, { category: "doctor", published: true }];
  expect(filterVideos(rows, "").length).toBe(2);
  expect(filterVideos(rows, "chemist").length).toBe(1);
});

test("path is in uploader folder; time format", () => {
  expect(videoPath("u1", "v1", "video/webm")).toBe("u1/v1.webm");
  expect(fmtTime(75)).toBe("1:15");
});
