import { describe, expect, test } from "bun:test";
import {
  checkFile,
  kindText,
  KINDS,
  matchesPatient,
  MAX_BYTES,
  vaultPath,
  vaultUi,
} from "./shop-vault-content";

describe("shop vault helpers", () => {
  test("every text has English and Telugu", () => {
    for (const v of [...Object.values(vaultUi), ...KINDS.map((k) => kindText[k])]) {
      expect(v.en.length).toBeGreaterThan(0);
      expect(v.te.length).toBeGreaterThan(0);
    }
  });
  test("file checks", () => {
    expect(checkFile({ size: 100, type: "application/pdf" })).toBeNull();
    expect(checkFile({ size: 100, type: "image/heic" })).toBeNull();
    expect(checkFile({ size: 100, type: "text/plain" })).toBe("badType");
    expect(checkFile({ size: MAX_BYTES + 1, type: "image/jpeg" })).toBe("tooBig");
  });
  test("path keeps shop then patient folder", () => {
    expect(vaultPath("b1", "p1", "image/jpeg", "r")).toBe("b1/p1/r.jpg");
    expect(vaultPath("b1", "p1", "application/pdf", "r")).toBe("b1/p1/r.pdf");
  });
  test("search by name or phone digits", () => {
    expect(matchesPatient("", "Ravi", null)).toBe(true);
    expect(matchesPatient("rav", "Ravi Kumar", null)).toBe(true);
    expect(matchesPatient("98 765", "X", "9876543210")).toBe(true);
    expect(matchesPatient("1111", "X", "9876543210")).toBe(false);
    expect(matchesPatient("zz", "Ravi", null)).toBe(false);
  });
});
