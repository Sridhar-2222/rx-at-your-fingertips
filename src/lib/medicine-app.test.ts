import { expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { MEDICINE_MANIFEST } from "./patient-shops";
import { pageStays } from "./bot-only";

const root = (f: string) => new URL(`../../${f}`, import.meta.url);
const read = (f: string) => readFileSync(root(f), "utf8");
const manifest = JSON.parse(read(`public${MEDICINE_MANIFEST}`));
const twa = JSON.parse(read("docs/launch/medicine-twa-manifest.json"));

/** No yellow: hue of a #rrggbb colour must not sit in the yellow/amber band. */
const isYellow = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  if (max - min < 0.15) return false; // grey/near-black
  let h = max === r ? ((g - b) / (max - min)) % 6 : max === g ? (b - r) / (max - min) + 2 : (r - g) / (max - min) + 4;
  h = (h * 60 + 360) % 360;
  return h >= 35 && h <= 70;
};

test("Bharose Medicine app: Telugu-first name, dark, own icons", () => {
  expect(manifest.name).toBe("భరోసే మెడిసిన్ · Bharose Medicine");
  expect(manifest.short_name).toBe("భరోసే మెడిసిన్");
  expect(manifest.lang).toBe("te");
  expect(manifest.start_url.startsWith("/my-shops")).toBe(true);
  for (const c of [manifest.theme_color, manifest.background_color]) {
    const lum = parseInt(c.slice(1, 3), 16) + parseInt(c.slice(3, 5), 16) + parseInt(c.slice(5, 7), 16);
    expect(lum).toBeLessThan(150); // dark
    expect(isYellow(c)).toBe(false);
  }
  expect(manifest.description).not.toMatch(/Rx Fingertip/);
  for (const i of manifest.icons) expect(existsSync(root(`public${i.src}`))).toBe(true);
  expect(manifest.icons.some((i: { purpose: string }) => i.purpose === "maskable")).toBe(true);
});

test("Play shell: package com.bharose.medicine opens the same app", () => {
  expect(twa.packageId).toBe("com.bharose.medicine");
  expect(twa.host).toBe("rx-fingertip.lovable.app");
  expect(twa.webManifestUrl).toBe(`https://rx-fingertip.lovable.app${MEDICINE_MANIFEST}`);
  expect(twa.startUrl.startsWith("/my-shops")).toBe(true);
  expect(twa.launcherName).toBe(manifest.short_name);
  expect(isYellow(twa.themeColor)).toBe(false);
  expect(twa.fingerprints).toEqual([]); // added only after Play Console gives the SHA-256 numbers
  for (const f of ["docs/launch/medicine-play-icon-512.png", "docs/launch/medicine-feature-graphic-1024x500.png"])
    expect(existsSync(root(f))).toBe(true);
});

test("start page stays open under the bot-only gate, and both customer pages install this app", () => {
  expect(pageStays("/my-shops")).toBe(true);
  expect(pageStays("/join/ABCD1234")).toBe(true);
  expect(read("src/routes/_authenticated/my-shops.tsx")).toContain("useAppManifest(MEDICINE_MANIFEST)");
  expect(read("src/routes/join.$code.tsx")).toContain("useAppManifest(MEDICINE_MANIFEST)");
});
