import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { shouldRegisterSw } from "./pwa";

const pub = (f: string) => readFileSync(new URL(`../../public/${f}`, import.meta.url), "utf8");

test("service worker registers only on the published site", () => {
  expect(shouldRegisterSw("rx-fingertip.lovable.app", true, false)).toBe(true);
  expect(shouldRegisterSw("rxfingertip.in", true, false)).toBe(true);
  expect(shouldRegisterSw("rx-fingertip.lovable.app", false, false)).toBe(false); // dev build
  expect(shouldRegisterSw("rx-fingertip.lovable.app", true, true)).toBe(false); // inside an iframe
  expect(shouldRegisterSw("id-preview--f3e49536.lovable.app", true, false)).toBe(false); // Lovable editor preview
  expect(shouldRegisterSw("localhost", true, false)).toBe(false);
});

test("manifest meets Android install and Play (Trusted Web Activity) needs", () => {
  const m = JSON.parse(pub("manifest.webmanifest"));
  expect(m.name).toBe("Rx Fingertip");
  expect(m.display).toBe("standalone");
  expect(m.start_url.startsWith("/")).toBe(true);
  expect(m.scope).toBe("/");
  expect(m.theme_color).toMatch(/^#[0-9a-f]{6}$/);
  const sizes = m.icons.map((i: { sizes: string; purpose: string }) => `${i.sizes}:${i.purpose}`);
  expect(sizes).toContain("192x192:any");
  expect(sizes).toContain("512x512:any");
  expect(sizes).toContain("512x512:maskable");
  for (const i of m.icons) readFileSync(new URL(`../../public${i.src}`, import.meta.url));
});

test("service worker never caches API or other-site traffic, and has an offline page", () => {
  const sw = pub("sw.js");
  expect(sw).toContain("if (url.origin !== self.location.origin) return;");
  expect(sw).toContain('if (req.method !== "GET") return;');
  expect(sw).toContain('const OFFLINE = "/offline"');
  const off = pub("offline.html");
  expect(off).toContain("ఇంటర్నెట్ లేదు");
  expect(off).toContain("No internet");
});
