import { expect, test } from "bun:test";
import { NEW_ROW, receiveTarget } from "./fulfilment";
import { consentKey, shareRequest } from "./vault-share";
import { medicineOnlyQuery } from "./patient-home";
import { tasksFor } from "./role-home";

test("receiving never guesses a batch when the name matches stock", () => {
  const m = [{ id: "a" }, { id: "b" }];
  expect(receiveTarget(undefined, m)).toBeUndefined();
  expect(receiveTarget("b", m)).toBe("b");
  expect(receiveTarget(NEW_ROW, m)).toBeNull();
  expect(receiveTarget("zzz", m)).toBeUndefined();
  expect(receiveTarget(undefined, [])).toBeNull();
});
test("vault share needs chosen active shop and consent for that recipient and duration", () => {
  const shops = [{ business_id: "s1", status: "active" }, { business_id: "s2", status: "pending" }];
  expect(shareRequest({ recipient: "", shops, days: 1, consentFor: null })).toBeNull();
  expect(shareRequest({ recipient: "s1", shops, days: 1, consentFor: consentKey("s1", 3) })).toBeNull();
  expect(shareRequest({ recipient: "s2", shops, days: 1, consentFor: consentKey("s2", 1) })).toBeNull();
  expect(shareRequest({ recipient: "s1", shops, days: 1, consentFor: consentKey("s1", 1) })).toEqual({ business: "s1", days: 1 });
});
test("outside medicine search drops phone numbers, emails and personal words", () => {
  expect(medicineOnlyQuery("my mother paracetamol 650 mg 9876543210 a@b.in")).toBe("paracetamol 650 mg");
});
test("all five homes reach the personal vault", () => {
  for (const k of ["chemist", "distributor", "hospital", "clinic", "patient"])
    expect(tasksFor(k).some((x) => x.to === "/my-health")).toBe(true);
});
