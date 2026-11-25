import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { VAULT_DOORS_FOR_PATIENT } from "./patient-vault-home";

const tree = readFileSync(new URL("../routeTree.gen.ts", import.meta.url), "utf8");

test("Patient Vault doors open existing screens, in Telugu and English (plan step 5)", () => {
  expect(VAULT_DOORS_FOR_PATIENT.map((d) => d.id)).toEqual(["records", "documents", "saved", "shops"]);
  for (const d of VAULT_DOORS_FOR_PATIENT) {
    expect(tree.includes(`'${d.to}'`)).toBe(true);
    expect(d.label.en.length * d.label.te.length).toBeGreaterThan(0);
  }
});
