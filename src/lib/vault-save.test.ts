import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { CATEGORIES, extractUrl, matches, sourceOf, titleFrom } from "./vault-save";

describe("Save to Store", () => {
  test("finds the link inside shared WhatsApp text", () => {
    expect(extractUrl("Watch this https://www.instagram.com/reel/Cx12ab/?igsh=xyz, very useful!")).toBe("https://www.instagram.com/reel/Cx12ab/?igsh=xyz");
    expect(extractUrl("no link here")).toBeNull();
    expect(extractUrl("javascript:alert(1)")).toBeNull();
  });
  test("names where a link came from", () => {
    expect(sourceOf("https://www.instagram.com/reel/abc")).toBe("Instagram");
    expect(sourceOf("https://youtu.be/xyz")).toBe("YouTube");
    expect(sourceOf("https://m.youtube.com/watch?v=1")).toBe("YouTube");
    expect(sourceOf("https://wa.me/919876543210")).toBe("WhatsApp");
    expect(sourceOf("https://maps.app.goo.gl/abc")).toBe("Google Maps");
    expect(sourceOf("https://www.apollopharmacy.in/x")).toBe("apollopharmacy.in");
    expect(sourceOf("not a url")).toBeNull();
  });
  test("a short title from what was shared", () => {
    expect(titleFrom({ title: "", text: "Sugar control tips https://youtu.be/x", url: "" })).toBe("Sugar control tips");
    expect(titleFrom({ text: "https://www.instagram.com/reel/abc" })).toBe("Instagram");
    expect(titleFrom({ title: "Warranty card" })).toBe("Warranty card");
  });
  test("search: every word, any order, any case, across title, note, link, category, source", () => {
    const item = { title: "Sugar control tips", note: "Ask Ravi at the pharmacy", url: "https://youtu.be/x", category: "Medicine information", source: "YouTube" };
    expect(matches(item, "sugar ravi")).toBe(true);
    expect(matches(item, "YOUTUBE medicine")).toBe(true);
    expect(matches(item, "sugar cement")).toBe(false);
    expect(matches(item, "  ")).toBe(true);
  });
  test("categories are fixed, short and include Other", () => {
    expect(CATEGORIES).toContain("Other");
    for (const c of CATEGORIES) expect(c.length).toBeLessThanOrEqual(40);
  });
  test("Bharose AI Store (not Fingertip Customer) appears in the phone's Share menu and the worker receives it", () => {
    const customer = JSON.parse(readFileSync(new URL("../../public/apps/customer.webmanifest", import.meta.url), "utf8"));
    expect(customer.share_target).toBeUndefined();
    const m = JSON.parse(readFileSync(new URL("../../public/apps/vault.webmanifest", import.meta.url), "utf8"));
    expect(m.share_target.action).toBe("/vault-save");
    expect(m.share_target.method).toBe("POST");
    expect(m.share_target.params.url).toBe("url");
    expect(m.share_target.params.files[0].accept).toContain("*/*");
    const sw = readFileSync(new URL("../../public/sw.js", import.meta.url), "utf8");
    expect(sw).toContain('shareUrl.pathname === "/vault-save"');
    expect(sw).toContain("/vault/save?status=ok");
    expect(sw).not.toContain("/customer-app/save");
    const tree = readFileSync(new URL("../routeTree.gen.ts", import.meta.url), "utf8");
    for (const r of ["'/vault/save'", "'/vault/saved'", "'/customer-app/save'"]) expect(tree).toContain(r);
  });
});

test("a share that reached the server keeps its words; files are counted, not lost silently", async () => {
  const { shareQueryFrom, shareFromQuery } = await import("./vault-save");
  const q = shareQueryFrom({ title: "Video", text: "see https://youtu.be/x", url: "", files: 2 });
  expect(q).toEqual({ t: "Video", x: "see https://youtu.be/x", f: 2 });
  const s = shareFromQuery(q, 5)!;
  expect(s.text).toBe("see https://youtu.be/x");
  expect(s.files.length).toBe(0);
  expect(s.dropped).toBe(2);
  expect(shareFromQuery({})).toBeNull();
  expect(shareQueryFrom({ text: "x".repeat(5000) }).x!.length).toBe(2000);
  expect(shareFromQuery({ f: 99999 })!.dropped).toBe(100);
});
