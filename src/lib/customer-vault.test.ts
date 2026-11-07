import { describe, expect, test } from "bun:test";
import { asKind, checkFile, fileFromText, joinLink, kindText, KINDS, matchesPatient, MAX_BYTES, readableOnPhone, VAULT_BUSINESS_KINDS, vaultPath, vaultUi } from "./customer-vault";
import { cleanText, findDocDate, guessKind, snippet, suggestTitle, textMatches } from "./vault-core";
import { PRIVATE_PATHS } from "./auth-content";

const today = new Date("2026-11-07T10:00:00Z");
const RX = `Dr. K. Ravi Kumar M.B.B.S., M.D.\nDate: 05/11/2026\nRx\n1. Tab Telma 40 mg  1-0-0  OD x 30 days\n2. Tab Metformin 500 mg BD after food\nNext visit after 1 month`;
const LAB = `SRI LAB DIAGNOSTICS\nReport Date: 4 Nov 2026\nTest Result Reference Range\nHaemoglobin 13.2 g/dL 12-16\nTSH 2.1 uIU/mL 0.4-4.0\nFasting Glucose 98 mg/dl 70-100`;
const BILL = `SAI MEDICALS  GSTIN 36ABCDE1234F1Z5\nBill No: 1043   Date: 03-11-26\nQty  Item  MRP  Amount\n2 Dolo 650  33.60  67.20\nCGST 2.5% SGST 2.5%\nGrand Total 70.56`;

describe("smart filing from text read on the phone", () => {
  test("guesses the kind of paper", () => {
    expect(fileFromText(RX, "en", today).kind).toBe("prescription");
    expect(fileFromText(LAB, "en", today).kind).toBe("report");
    expect(fileFromText(BILL, "en", today).kind).toBe("bill");
    expect(fileFromText("hello world", "en", today).kind).toBe("other");
  });
  test("finds the paper's date (Indian day-first), ignoring future expiry dates", () => {
    expect(fileFromText(RX, "en", today).docDate).toBe("2026-11-05");
    expect(fileFromText(LAB, "en", today).docDate).toBe("2026-11-04");
    expect(fileFromText(BILL, "en", today).docDate).toBe("2026-11-03");
    expect(findDocDate("EXP 08/2027 MFD 01/2026 Date 2.11.2026", today)).toBe("2026-11-02");
    expect(findDocDate("Expiry 31/12/2028", today)).toBeNull();
    expect(findDocDate("Nov 1, 2026", today)).toBe("2026-11-01");
    expect(findDocDate("31/02/2026", today)).toBeNull();
  });
  test("suggests a title in the person's language", () => {
    expect(fileFromText(LAB, "en", today).title).toBe("Test report · 04 Nov 2026");
    expect(fileFromText(RX, "te", today).title).toBe(`${kindText.prescription.te} · 05 Nov 2026`);
    expect(suggestTitle("Bill", null)).toBe("Bill");
  });
  test("search finds files by the words inside them, with a snippet", () => {
    expect(textMatches("tsh", "Thyroid", LAB)).toBe(true);
    expect(textMatches("telma metformin", RX)).toBe(true);
    expect(textMatches("insulin", RX)).toBe(false);
    expect(textMatches("", null)).toBe(true);
    expect(snippet(LAB, "tsh", 10)).toContain("TSH 2.1");
  });
  test("text is tidied and capped at the database limit", () => {
    expect(cleanText("a   b\n\n\n\nc")).toBe("a b\n\nc");
    expect(cleanText("x".repeat(9000)).length).toBe(8000);
    expect(guessKind("", [{ kind: "bill", words: [/bill/i] }])).toBe("other");
  });
});

describe("vault rules and texts", () => {
  test("all four business kinds keep a vault, as in the database", () => {
    expect([...VAULT_BUSINESS_KINDS]).toEqual(["chemist", "distributor", "hospital", "clinic"]);
  });
  test("file checks and paths", () => {
    expect(checkFile({ size: 100, type: "application/pdf" })).toBeNull();
    expect(checkFile({ size: 100, type: "text/plain" })).toBe("badType");
    expect(checkFile({ size: MAX_BYTES + 1, type: "image/jpeg" })).toBe("tooBig");
    expect(vaultPath("b1", "p1", "image/jpeg", "r")).toBe("b1/p1/r.jpg");
    expect(readableOnPhone("image/jpeg")).toBe(true);
    expect(readableOnPhone("image/heic")).toBe(false);
    expect(readableOnPhone("application/pdf")).toBe(false);
    expect(asKind("weird")).toBe("other");
    expect(joinLink("https://x.app", "ABCD2345")).toBe("https://x.app/join/ABCD2345");
  });
  test("search by name or phone digits", () => {
    expect(matchesPatient("rav", "Ravi Kumar", null)).toBe(true);
    expect(matchesPatient("98 765", "X", "9876543210")).toBe(true);
    expect(matchesPatient("zz", "Ravi", null)).toBe(false);
  });
  test("every text has Telugu and the page is private", () => {
    for (const v of [...Object.values(vaultUi), ...KINDS.map((k) => kindText[k])]) expect(v.te.length).toBeGreaterThan(0);
    expect(PRIVATE_PATHS as readonly string[]).toContain("/customer-vault");
  });
});

test("the generic package uses the very same smart-filing core as the app", async () => {
  const { readFileSync } = await import("node:fs");
  const app = readFileSync(new URL("./vault-core.ts", import.meta.url), "utf8");
  const pkg = readFileSync(new URL("../../packages/universal-vault/src/vault-core.ts", import.meta.url), "utf8");
  expect(pkg).toBe(app);
});
