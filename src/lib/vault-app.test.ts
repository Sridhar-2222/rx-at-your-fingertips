import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { isVaultHost, MAIN_SUPABASE } from "./vault-app";

test("only the Store's own address is the standalone Store", () => {
  expect(isVaultHost("fingertip-vault.lovable.app")).toBe(true);
  expect(isVaultHost("FINGERTIP-VAULT.lovable.app")).toBe(true);
  expect(isVaultHost("rx-fingertip.lovable.app")).toBe(false);
  expect(isVaultHost("my-fingertip-vaultx.example")).toBe(false);
  expect(isVaultHost("localhost")).toBe(false);
  expect(isVaultHost(undefined)).toBe(false);
});

test("the Store app shares Rx Fingertip's database (public address + publishable key only)", () => {
  expect(MAIN_SUPABASE.url).toBe("https://fsftbvchnifshndssowe.supabase.co");
  expect(MAIN_SUPABASE.key.startsWith("sb_publishable_")).toBe(true);
});

test("Bharose tokens exist for the Store theme", () => {
  const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  // 7 Dec 2026 (owner: black background across all pages): the Store uses the same black tokens as :root.
  expect(css).toContain("html.fv-theme {");
  expect(css).toContain("--background: oklch(0.14 0 0);");
  expect(css).toContain("--primary: oklch(0.72 0.14 255);");
});
