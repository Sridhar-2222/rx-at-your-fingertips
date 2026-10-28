import { expect, test } from "bun:test";
import { authUi, errorKey, roleLabel } from "./auth-content";
import { DEFAULT_LANG } from "./i18n";

test("Telugu is the default language", () => expect(DEFAULT_LANG).toBe("te"));
test("every sign-in text has Telugu", () => {
  for (const v of [...Object.values(authUi), ...Object.values(roleLabel)]) expect(v.te.length).toBeGreaterThan(0);
});
test("server refusals map to friendly messages", () => {
  expect(errorKey("not_allowed")).toBe("not_allowed");
  expect(errorKey("user_not_found")).toBe("user_not_found");
  expect(errorKey("weird")).toBe("generic");
});
