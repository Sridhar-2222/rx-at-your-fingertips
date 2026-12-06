import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { doorsFor, GST_ITEMS, showGst, VAULT_BRAND, VAULT_DOORS, vaultForwardText, vaultUi } from "./vault-hub";

test("Bharose AI Store has three doors: Customer, Business, Patient; every page exists", () => {
  expect(VAULT_DOORS.map((d) => d.id)).toEqual(["customer", "business", "patient"]);
  const tree = readFileSync("src/routeTree.gen.ts", "utf8");
  for (const d of VAULT_DOORS) {
    expect(tree).toContain(`'${d.to}'`);
    for (const m of d.more ?? []) expect(tree).toContain(`'${m.to}'`);
  }
  for (const g of GST_ITEMS) expect(tree).toContain(`'${g.to}'`);
});
test("the Patient app shows the patient Bharose Store first; other apps start with the customer Bharose Store", () => {
  expect(doorsFor("patient").map((d) => d.id)).toEqual(["patient", "customer", "business"]);
  expect(doorsFor("chemist")[0]!.id).toBe("customer");
  expect(doorsFor(null).map((d) => d.id)).toEqual(["customer", "business", "patient"]);
});
test("GST is optional: offered to businesses, never in the Patient app", () => {
  expect(showGst("patient")).toBe(false);
  expect(showGst("chemist")).toBe(true);
  expect(showGst(null)).toBe(true);
});
test("general wording: no Rx or medicine-shop words on the Bharose Store, in both languages", () => {
  expect(vaultUi.title).toEqual({ en: "Bharose Store", te: "భరోసే స్టోర్" });
  expect(VAULT_BRAND).toEqual({ name: vaultUi.title, to: "/vault" });
  // Visible words only: the web address (rx-fingertip.lovable.app) is not shown as a name.
  const all = JSON.stringify([vaultUi, VAULT_DOORS, vaultForwardText("en"), vaultForwardText("te")]).replace(/https?:\/\/[^\s"\\]+/g, "");
  expect(all).not.toMatch(/\bRx\b|chemist|pharmacy/i);
});
test("forward text carries the Bharose Store link", () => {
  expect(vaultForwardText("en")).toContain("https://rx-fingertip.lovable.app/vault");
  expect(vaultForwardText("en")).toContain("Bharose Store");
  expect(vaultForwardText("te")).toContain("భరోసే స్టోర్");
  expect(vaultForwardText("en")).not.toContain("GST");
});

test("Bharose Store (issue #640): tagline on the page and in the forward text; home-screen name follows", () => {
  expect(vaultUi.tagline.te).toBe("మీ పత్రాలు భద్రపరచుకోండి. అవసరమైనప్పుడు పొందండి.");
  expect(vaultForwardText("te")).toContain(vaultUi.tagline.te);
  const m = JSON.parse(readFileSync(new URL("../../public/apps/vault.webmanifest", import.meta.url), "utf8"));
  expect(m.name).toBe("Bharose Store — భరోసే స్టోర్");
  expect(m.short_name).toBe("Bharose Store");
});
