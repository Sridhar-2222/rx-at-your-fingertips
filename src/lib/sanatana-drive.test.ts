import { expect, test } from "bun:test";
import { isGoogleAuthUrl } from "./sanatana-drive";

test("only Google's own sign-in address is accepted from the server", () => {
  expect(isGoogleAuthUrl("https://accounts.google.com/o/oauth2/v2/auth?client_id=x")).toBe(true);
  for (const bad of [
    "https://accounts.google.com.evil.example/o/oauth2/v2/auth?x",
    "http://accounts.google.com/o/oauth2/v2/auth?x",
    "javascript:alert(1)",
    "",
    null,
    5,
  ])
    expect(isGoogleAuthUrl(bad)).toBe(false);
});
