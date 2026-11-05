import { expect, test } from "bun:test";
import { buildShareLink, parseInvitation, parseReferral, parseShareRole, pilotRequestSucceeded, PUBLISHED_APP_URL, SHARE_ROLES, shareMessage, validatePilotRequest, whatsappShareUrl } from "./pilot-sharing";

test("sharing supports exactly the five approved recipient roles", () => {
  expect(SHARE_ROLES).toEqual(["chemist", "distributor", "hospital", "doctor", "patient"]);
  for (const role of SHARE_ROLES) expect(buildShareLink(role)).toBe(`${PUBLISHED_APP_URL}/?role=${role}`);
});
test("invalid roles cannot inject query parameters or private data into public links", () => {
  for (const value of ["other", "chemist&ref=12345678", "Alice", "glucose=170", { role: "chemist", name: "Alice", code: "12345678", readings: [170] }, undefined]) {
    expect(buildShareLink(value)).toBe(`${PUBLISHED_APP_URL}/`);
    expect(parseShareRole(value)).toBeUndefined();
  }
});
test("outgoing invitations omit ref and all sender/session data", () => {
  for (const role of SHARE_ROLES) {
    const url = new URL(buildShareLink(role));
    expect([...url.searchParams.keys()]).toEqual(["role"]);
    expect(url.origin).toBe(PUBLISHED_APP_URL);
    expect(url.username).toBe("");
    expect(url.hash).toBe("");
  }
});
test("incoming role parsing allows each role but not unrelated or private fields", () => {
  for (const role of SHARE_ROLES) expect(parseInvitation({ role, ref: "123", name: "secret" })).toEqual({ role, ref: "123" });
  expect(parseInvitation({ role: "invalid", ref: "12345678", readings: "secret" })).toEqual({ role: undefined, ref: undefined });
});
test("referrals accept only three digits or the fixed non-private pilot label", () => {
  expect(parseReferral("012")).toBe("012"); expect(parseReferral("pilot")).toBe("pilot");
  expect(parseInvitation({ role: "doctor", ref: 123 })).toEqual({ role: "doctor", ref: "123" });
  for (const value of ["12345678", "Alice", "patient=secret", "12", "1234", 12345678, 123.4, "pilot-code-12345678", null]) expect(parseReferral(value)).toBeUndefined();
});
test("WhatsApp fallback carries only the current-language invitation and public role link", () => {
  for (const lang of ["en", "te"] as const) {
    const url = new URL(whatsappShareUrl(lang, "hospital"));
    expect(url.origin).toBe("https://wa.me");
    expect(url.searchParams.get("text")).toBe(shareMessage(lang, "hospital"));
    expect(shareMessage(lang, "hospital")).toContain(buildShareLink("hospital"));
  }
});
test("requests require a nonblank name", () => {
  expect(validatePilotRequest({ name: "  ", role: "chemist", phone: "", city: "" })).toBeNull();
  expect(validatePilotRequest({ name: "S", role: "chemist", phone: "", city: "" })).toBeNull();
  expect(validatePilotRequest({ name: "Sr", role: "chemist", phone: "", city: "" })).toEqual({ p_name: "Sr", p_role: "chemist" });
});
test("requests accept all six RPC roles and reject invalid roles", () => {
  for (const role of [...SHARE_ROLES, "other"]) expect(validatePilotRequest({ name: "Test", role, phone: "", city: "" })?.p_role).toBe(role);
  expect(validatePilotRequest({ name: "Test", role: "admin", phone: "", city: "" })).toBeNull();
});
test("phone and city are optional; supplied fields are trimmed and referral validated", () => {
  expect(validatePilotRequest({ name: " Test ", role: "doctor", phone: " +919000000000 ", city: " Hyderabad ", ref: "123" })).toEqual({ p_name: "Test", p_role: "doctor", p_phone: "+919000000000", p_city: "Hyderabad", p_referred_by: "123" });
  expect(validatePilotRequest({ name: "Test", role: "other", phone: " ", city: " ", ref: "private-name" })).toEqual({ p_name: "Test", p_role: "other" });
});
test("form limits reject oversized values rather than silently truncating", () => {
  const values = { name: "Test", role: "chemist", phone: "", city: "" };
  // Limits match the pilot_access_requests table, so the database never refuses an accepted form.
  expect(validatePilotRequest({ ...values, name: "x".repeat(80) })).not.toBeNull();
  expect(validatePilotRequest({ ...values, name: "x".repeat(81) })).toBeNull();
  expect(validatePilotRequest({ ...values, phone: "9".repeat(20) })).not.toBeNull();
  expect(validatePilotRequest({ ...values, phone: "9".repeat(21) })).toBeNull();
  expect(validatePilotRequest({ ...values, phone: "12345" })).toBeNull();
  expect(validatePilotRequest({ ...values, city: "x".repeat(60) })).not.toBeNull();
  expect(validatePilotRequest({ ...values, city: "x".repeat(61) })).toBeNull();
});
test("only a true RPC result without an error is success", () => {
  expect(pilotRequestSucceeded(true, null)).toBe(true);
  for (const result of [false, null, undefined, "true", {}, 1]) expect(pilotRequestSucceeded(result, null)).toBe(false);
  expect(pilotRequestSucceeded(true, { message: "failure" })).toBe(false);
});