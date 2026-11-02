import { expect, test } from "bun:test";
import { selectPublishedVideo, validateLocalVideo } from "./local-video";

test("phone video selection accepts non-empty video files and known extensions when MIME is absent", () => {
  expect(validateLocalVideo({ name: "clip.mp4", type: "video/mp4", size: 1024 })).toBeNull();
  expect(validateLocalVideo({ name: "clip.webm", type: "video/webm", size: 1024 })).toBeNull();
  expect(validateLocalVideo({ name: "clip.MP4", type: "", size: 1024 })).toBeNull();
  expect(validateLocalVideo({ name: "clip.mov", type: "video/quicktime", size: 1024 })).toBeNull();
  // No upload is involved, so the publisher's 50 MB limit must not prevent local playback.
  expect(validateLocalVideo({ name: "clip.mp4", type: "video/mp4", size: 100 * 1024 * 1024 })).toBeNull();
});

test("empty files and non-video documents never create a local player source", () => {
  expect(validateLocalVideo({ name: "clip.mp4", type: "video/mp4", size: 0 })).toBe("empty");
  expect(validateLocalVideo({ name: "clip.mp4", type: "video/mp4", size: NaN })).toBe("empty");
  expect(validateLocalVideo({ name: "report.pdf", type: "application/pdf", size: 100 })).toBe("type");
  expect(validateLocalVideo({ name: "pretend.mp4", type: "text/plain", size: 100 })).toBe("type");
  expect(validateLocalVideo({ name: "unknown", type: "", size: 100 })).toBe("type");
});

test("published player starts with the first available filtered clip and retains a deliberate selection", () => {
  const rows = [{ id: "first", title: "First" }, { id: "selected", title: "Selected" }];
  expect(selectPublishedVideo(rows, null)).toBe(rows[0]);
  expect(selectPublishedVideo(rows, "selected")).toBe(rows[1]);
  expect(selectPublishedVideo(rows, "removed")).toBe(rows[0]);
  expect(selectPublishedVideo([], "selected")).toBeNull();
});

test("published player uses fresh row data after a refetch and falls back when the category changes", () => {
  const rows = [{ id: "selected", title: "Updated" }];
  expect(selectPublishedVideo(rows, "selected")).toBe(rows[0]);
  const otherCategory = [{ id: "other", title: "Other" }];
  expect(selectPublishedVideo(otherCategory, "selected")).toBe(otherCategory[0]);
});

