import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

test("Fingertip Vault installs as its own home-screen app that opens on the Vault page", () => {
  const m = JSON.parse(readFileSync(new URL("../../public/apps/vault.webmanifest", import.meta.url), "utf8"));
  expect(m.id).toBe("/vault");
  expect(m.name).toBe("Fingertip Vault");
  expect(m.icons.every((i: { src: string }) => i.src.startsWith("/icons/vault-"))).toBe(true);
  expect(m.start_url).toBe("/vault?source=app");
  expect(m.scope).toBe("/");
  expect(m.display).toBe("standalone");
  expect(m.icons.some((i: { sizes: string }) => i.sizes === "512x512")).toBe(true);
  const chemist = JSON.parse(readFileSync(new URL("../../public/apps/chemist.webmanifest", import.meta.url), "utf8"));
  expect(m.id).not.toBe(chemist.id); // a separate app, not the chemist app again
});
