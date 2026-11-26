import { expect, test } from "bun:test";
import { newPasswordProblem, pwProblem } from "./password-signin";

test("new password rules", () => {
  expect(newPasswordProblem("short", "short")).toBe("short");
  expect(newPasswordProblem("longenough1", "longenough2")).toBe("mismatch");
  expect(newPasswordProblem("longenough1", "longenough1")).toBeNull();
});
test("server errors become plain messages", () => {
  expect(pwProblem({ code: "invalid_credentials", message: "Invalid login credentials" })).toBe(
    "wrong",
  );
  expect(pwProblem({ code: "reauthentication_needed" })).toBe("reauth");
  expect(pwProblem({ code: "same_password" })).toBe("same");
  expect(
    pwProblem({ code: "weak_password", message: "Password should be at least 6 characters" }),
  ).toBe("short");
  expect(pwProblem({ code: "email_not_confirmed", message: "Email not confirmed" })).toBe("unconfirmed");
  expect(pwProblem(null)).toBe("failed");
});

import { afterEmailSignIn } from "./password-signin";
test("after an email sign-in, a phone without a password sets one first", () => {
  expect(afterEmailSignIn("/pharmacy", false)).toEqual({ to: "/set-password", next: "/pharmacy" });
  expect(afterEmailSignIn("/pharmacy", true)).toEqual({ to: "/pharmacy" });
});
