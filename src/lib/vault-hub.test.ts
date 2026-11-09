import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { vaultForwardText, vaultItemsFor } from "./vault-hub";

test("vault shows business books only in business apps; every page exists", () => {
  expect(vaultItemsFor(true).map((i) => i.to)).toEqual(["/my-records", "/vault/saved"]);
  expect(vaultItemsFor(false).map((i) => i.to)).toEqual([
    "/gst-invoice",
    "/gst-purchase",
    "/gst-books",
    "/my-records",
    "/vault/saved",
  ]);
  const tree = readFileSync("src/routeTree.gen.ts", "utf8");
  for (const i of vaultItemsFor(false)) expect(tree).toContain(`'${i.to}'`);
});
test("forward text carries the vault link", () => {
  expect(vaultForwardText("en")).toContain("https://rx-fingertip.lovable.app/vault");
  expect(vaultForwardText("te")).toContain("Rx వాల్ట్");
});
test("patients get a records-only forward text", () => {
  expect(vaultForwardText("en", undefined, true)).not.toContain("GST");
});
