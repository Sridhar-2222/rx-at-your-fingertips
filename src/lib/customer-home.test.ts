import { expect, test } from "bun:test";
import { CUSTOMER_BUTTONS, customerUi, linkedChemist } from "./customer-home";

test("customer home: 8 buttons, one symbol + one short word, medicine not linked, only built ones have a route", () => {
  expect(CUSTOMER_BUTTONS.length).toBe(8);
  for (const b of CUSTOMER_BUTTONS) { expect(b.icon.length).toBeGreaterThan(0); expect(b.label.en.split(" ").length).toBeLessThanOrEqual(2); expect(b.label.te.length).toBeGreaterThan(0); }
  expect(CUSTOMER_BUTTONS.find((b) => b.id === "medicine")?.to).toBeUndefined();
  expect(customerUi.title.en).toBe("Bharose Customer");
});

test("linkedChemist: first active shop name, else null", () => {
  expect(linkedChemist(undefined)).toBeNull();
  expect(linkedChemist([{ business_name: "A", status: "off" }, { business_name: "Mega", status: "active" }])).toBe("Mega");
  expect(linkedChemist([{ business_name: "A", status: "pending" }])).toBeNull();
});

import { linkTarget } from "./customer-home";
test("linkTarget: 8-char shop code claims, 6+ joins, short is refused", () => {
  expect(linkTarget("abcd 2345")?.to).toBe("/vault/claim/$code");
  expect(linkTarget("ab12cd")?.to).toBe("/vault/join/$code");
  expect(linkTarget("ab12")).toBeNull();
  expect(linkTarget("")).toBeNull();
});
