import { expect, test } from "bun:test";
import { BUSINESS, businessUi } from "./business-identity";

test("business identity matches the GST certificate format", () => {
  expect(BUSINESS.gstin).toMatch(/^36[A-Z]{5}\d{4}[A-Z]\d[A-Z][A-Z0-9]$/); // 36 = Telangana
  expect(BUSINESS.addressLines.join(" ")).toContain("505001");
  expect(businessUi.footer.en).toContain(BUSINESS.tradeName);
  expect(businessUi.footer.en).toContain(BUSINESS.gstin);
  for (const v of Object.values(businessUi)) expect(v.te.length).toBeGreaterThan(0);
});
