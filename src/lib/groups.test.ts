import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { findLink, linkOk, MAX_MEDIA, mediaExpired, mediaInfo, mediaPath, siteName, textProblem, youtubeEmbed } from "./groups";

test("phone numbers are refused in any spacing; ordinary numbers pass", () => {
  expect(textProblem("call 98480 12345")).toBe("no_phone");
  expect(textProblem("+91-9848012345")).toBe("no_phone");
  expect(textProblem("9 8 4 8 0 1 2 3 4 5")).toBe("no_phone");
  expect(textProblem("Salary 18000, shift 9 to 6")).toBeNull();
  expect(textProblem("")).toBeNull();
});

test("fee-for-job words are refused", () => {
  expect(textProblem("Pay registration fee 500")).toBe("no_fee");
  expect(textProblem("joining charges apply")).toBe("no_fee");
  expect(textProblem("No fees, free training")).toBeNull();
});

test("only known video sites; first allowed link is picked from text", () => {
  expect(linkOk("https://www.instagram.com/reel/abc")).toBe(true);
  expect(linkOk("https://youtu.be/abc123")).toBe(true);
  expect(linkOk("https://m.youtube.com/watch?v=abc123")).toBe(true);
  expect(linkOk("http://youtube.com/x")).toBe(false);
  expect(linkOk("https://evil.example/x")).toBe(false);
  expect(linkOk("https://youtube.com.evil.example/x")).toBe(false);
  expect(findLink("see https://evil.example/a and https://youtu.be/xyz123")).toBe("https://youtu.be/xyz123");
  expect(findLink("no link here")).toBeNull();
});

test("YouTube links play inside; others named by site", () => {
  expect(youtubeEmbed("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
  expect(youtubeEmbed("https://youtube.com/shorts/abcDEF123")).toBe("https://www.youtube-nocookie.com/embed/abcDEF123");
  expect(youtubeEmbed("https://www.instagram.com/reel/x")).toBeNull();
  expect(siteName("https://www.instagram.com/reel/x")).toBe("Instagram");
});

test("media: kind from type, 8 MB limit, voice recordings stay voice", () => {
  expect(mediaInfo({ type: "image/jpeg", size: 1000 })).toEqual({ kind: "photo", ext: "jpg", type: "image/jpeg" });
  expect(mediaInfo({ type: "video/mp4", size: 1000 })).toEqual({ kind: "clip", ext: "mp4", type: "video/mp4" });
  expect(mediaInfo({ type: "audio/webm;codecs=opus", size: 1000 }, true)).toEqual({ kind: "voice", ext: "webm", type: "audio/webm" });
  expect(mediaInfo({ type: "video/mp4", size: MAX_MEDIA + 1 })).toEqual({ error: "too_big" });
  expect(mediaInfo({ type: "application/pdf", size: 10 })).toEqual({ error: "type" });
  expect(mediaInfo({ type: "image/png", size: 0 })).toEqual({ error: "empty" });
});

test("media path matches the database's expected shape; expiry", () => {
  const g = "11111111-2222-3333-4444-555555555555", u = "66666666-7777-8888-9999-000000000000";
  expect(mediaPath(g, u, "mp4", "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee")).toMatch(new RegExp(`^${g}/${u}/[0-9a-f-]{36}\\.mp4$`));
  expect(mediaExpired({ media_until: "2026-11-01T00:00:00Z" }, Date.parse("2026-11-05T00:00:00Z"))).toBe(true);
  expect(mediaExpired({ media_until: null })).toBe(false);
});

test("the migration enforces the same rules and keeps writes behind functions", () => {
  const sql = readFileSync(new URL("../../supabase/migrations/20261130090000_groups.sql", import.meta.url), "utf8");
  expect(sql).toContain("interval '3 days'");
  expect(sql).toContain("n >= 3");
  expect(sql).toContain("GRANT SELECT ON public.gr_groups, public.gr_members, public.gr_posts, public.gr_reactions TO authenticated");
  expect(sql).not.toMatch(/GRANT (INSERT|UPDATE|DELETE)/);
  expect(sql).toContain("8388608");
});
