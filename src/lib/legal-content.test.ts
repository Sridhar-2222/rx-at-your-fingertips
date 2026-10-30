import { expect, test } from "bun:test";
import { deletionMailto, legalUi, SUPPORT_EMAIL } from "./legal-content";

const TELUGU = /[ఀ-౿]/;

test("every privacy and deletion text has real Telugu", () => {
  const all = Object.values(legalUi).flatMap((v) => (Array.isArray(v) ? v : [v]));
  for (const s of all) {
    expect(s.en.trim().length).toBeGreaterThan(0);
    expect(TELUGU.test(s.te)).toBe(true);
  }
});

test("deletion request email is prefilled and goes to the support address", () => {
  const m = deletionMailto("chemist@example.test");
  expect(m.startsWith(`mailto:${SUPPORT_EMAIL}?`)).toBe(true);
  expect(decodeURIComponent(m)).toContain("Delete my Rx Fingertip account");
  expect(decodeURIComponent(m)).toContain("chemist@example.test");
  expect(decodeURIComponent(deletionMailto(null))).toContain("the email I signed up with");
});

test("policy states the promises the Play Data safety form relies on", () => {
  expect(legalUi.use.en).toContain("do not sell");
  expect(legalUi.security.en).toContain("HTTPS");
  expect(legalUi.deleteWhat.en).toContain("30 days");
});
