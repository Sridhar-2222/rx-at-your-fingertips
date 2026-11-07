import { expect, test } from "bun:test";
import { authUi, normalizeOtp, otpProblem, validEmail, validOtp } from "./auth-content";

test("codes keep digits only, 6 to 10 long", () => {
  expect(normalizeOtp(" 12 34-56 ")).toBe("123456");
  expect(validOtp("123456")).toBe(true);
  expect(validOtp("12345")).toBe(false);
  expect(validOtp("12345678901")).toBe(false);
});
test("email check", () => {
  for (const ok of ["a@b.co", " chemist.shop@gmail.com "]) expect(validEmail(ok)).toBe(true);
  for (const bad of ["", "abc", "a@b", "a b@c.com"]) expect(validEmail(bad)).toBe(false);
});
test("sign-in problems map to calm messages", () => {
  expect(otpProblem({ status: 429 })).toBe("too_many");
  expect(otpProblem({ code: "over_email_send_rate_limit", status: 400 })).toBe("too_many");
  expect(otpProblem({ code: "otp_expired", status: 403 })).toBe("wrong");
  expect(otpProblem({ status: 403, message: "Token has expired or is invalid" })).toBe("wrong");
  expect(otpProblem({ code: "email_address_invalid", status: 400 })).toBe("bad_email");
  expect(otpProblem({ status: 500 })).toBe("failed");
  expect(otpProblem(null)).toBe("failed");
});
test("every sign-in text has Telugu", () => {
  for (const [k, v] of Object.entries(authUi)) if (k.startsWith("otp")) expect((v as { te: string }).te.length).toBeGreaterThan(0);
});
