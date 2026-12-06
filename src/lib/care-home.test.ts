import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { CARE_TILES, careTilesFor, patientVaultText } from "./care-home";
import { textIsClean } from "./biz-vault-core";

const tree = readFileSync(new URL("../routeTree.gen.ts", import.meta.url), "utf8");
const exists = (to: string) => tree.includes(`'${to}'`) || tree.includes(`"${to}"`);

describe("Rx Fingertip Care home (plan step 4)", () => {
  test("every linked tile opens an existing screen", () => {
    for (const x of CARE_TILES) if (x.to) expect(exists(x.to)).toBe(true);
  });
  test("tiles per kind", () => {
    const ids = (k: string) => careTilesFor(k).map((x) => x.id);
    expect(ids("hospital")).toEqual(["register", "desk", "give-vault", "emergency", "specialities", "announce", "business"]);
    expect(ids("clinic")).toContain("desk");
    expect(ids("chemist")).not.toContain("desk");
    expect(ids("chemist")).toContain("give-vault");
    expect(careTilesFor("distributor")).toEqual([]);
    expect(careTilesFor(null)).toEqual([]);
  });
  test("every label has English and Telugu", () => {
    for (const x of CARE_TILES) {
      expect(x.label.en.length).toBeGreaterThan(0);
      expect(x.label.te.length).toBeGreaterThan(0);
    }
  });
  test("patient Bharose Store message: shop name + link only, no medicine words (rule 00)", () => {
    for (const lang of ["en", "te"] as const) {
      const s = patientVaultText("Sai Hospital", lang);
      expect(s).toContain("Sai Hospital");
      expect(s).toContain("https://rx-fingertip.lovable.app/my-health");
      expect(textIsClean(s)).toBe(true);
    }
  });
});
