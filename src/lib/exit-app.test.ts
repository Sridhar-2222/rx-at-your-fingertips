import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { exitTarget, exitText, exitWay, showsExit } from "./exit-app";

describe("Exit button", () => {
  test("a visit that started from the bot leaves to the WhatsApp chat, any other to the front page", () => {
    expect(exitWay(true)).toBe("whatsapp");
    expect(exitWay(false)).toBe("home");
    expect(exitTarget("whatsapp")).toMatch(/^https:\/\/wa\.me\/\d+$/);
    expect(exitTarget("home")).toBe("/");
  });

  test("shown only to people who are inside, never on entry pages", () => {
    const inside = { fromWhatsApp: true, native: false };
    expect(showsExit({ ...inside, pathname: "/rx-desk" })).toBe(true);
    expect(showsExit({ fromWhatsApp: false, native: true, pathname: "/my-shops" })).toBe(true);
    expect(showsExit({ fromWhatsApp: false, native: false, pathname: "/rx-desk" })).toBe(false);
    for (const pathname of ["/", "/auth", "/go/abc"]) expect(showsExit({ ...inside, pathname })).toBe(false);
  });

  test("both languages, and no 'app' word", () => {
    expect(exitText.en).toBe("Exit");
    expect(exitText.te.length).toBeGreaterThan(0);
    expect(exitText.en.toLowerCase()).not.toContain("app");
  });

  test("Exit never signs anyone out and the old strip is gone from the shell", () => {
    const btn = readFileSync(new URL("../components/exit-button.tsx", import.meta.url), "utf8");
    expect(btn).not.toMatch(/signOut|removeItem|localStorage/);
    const shell = readFileSync(new URL("../components/site-shell.tsx", import.meta.url), "utf8");
    expect(shell).toContain("<ExitButton pathname={pathname} />");
    expect(shell).not.toContain("<BackToWhatsApp");
  });
});
