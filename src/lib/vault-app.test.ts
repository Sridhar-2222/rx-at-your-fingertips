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
  expect(css).toContain("html.fv-theme {");
  expect(css).toContain("--primary: oklch(0.5 0.13 265);"); // softened from navy 0.36 (owner, 29 Nov 2026: no dark colours)
  expect(css).toContain("--background: oklch(0.975 0.012 85);");
});
