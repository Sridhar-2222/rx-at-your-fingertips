import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { doorsFor, GST_ITEMS, showGst, VAULT_BRAND, VAULT_DOORS, vaultForwardText, vaultUi } from "./vault-hub";

test("Fingertip Vault has three doors: Customer, Business, Patient; every page exists", () => {
  expect(VAULT_DOORS.map((d) => d.id)).toEqual(["customer", "business", "patient"]);
  const tree = readFileSync("src/routeTree.gen.ts", "utf8");
  for (const d of VAULT_DOORS) {
    expect(tree).toContain(`'${d.to}'`);
    for (const m of d.more ?? []) expect(tree).toContain(`'${m.to}'`);
  }
  for (const g of GST_ITEMS) expect(tree).toContain(`'${g.to}'`);
});
test("the Patient app shows the patient vault first; other apps start with the customer vault", () => {
  expect(doorsFor("patient").map((d) => d.id)).toEqual(["patient", "customer", "business"]);
  expect(doorsFor("chemist")[0]!.id).toBe("customer");
  expect(doorsFor(null).map((d) => d.id)).toEqual(["customer", "business", "patient"]);
});
test("GST is optional: offered to businesses, never in the Patient app", () => {
  expect(showGst("patient")).toBe(false);
  expect(showGst("chemist")).toBe(true);
  expect(showGst(null)).toBe(true);
});
test("general wording: no Rx or medicine-shop words on the vault, in both languages", () => {
  expect(vaultUi.title).toEqual({ en: "Fingertip Vault", te: "ఫింగర్‌టిప్ వాల్ట్" });
  expect(VAULT_BRAND).toEqual({ name: vaultUi.title, to: "/vault" });
  // Visible words only: the web address (rx-fingertip.lovable.app) is not shown as a name.
  const all = JSON.stringify([vaultUi, VAULT_DOORS, vaultForwardText("en"), vaultForwardText("te")]).replace(/https?:\/\/[^\s"\\]+/g, "");
  expect(all).not.toMatch(/\bRx\b|chemist|pharmacy/i);
});
test("forward text carries the vault link", () => {
  expect(vaultForwardText("en")).toContain("https://rx-fingertip.lovable.app/vault");
  expect(vaultForwardText("en")).toContain("Fingertip Vault");
  expect(vaultForwardText("te")).toContain("ఫింగర్‌టిప్ వాల్ట్");
  expect(vaultForwardText("en")).not.toContain("GST");
});
