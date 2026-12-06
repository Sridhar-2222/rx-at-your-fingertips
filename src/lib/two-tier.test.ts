import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { ABOUT, HOME_BUTTONS, NOW_BUTTONS, PATIENT_BUTTONS } from "./two-tier";
import { pageStays } from "./bot-only";

const tree = readFileSync(new URL("../routeTree.gen.ts", import.meta.url), "utf8");
const all = [...HOME_BUTTONS, ...NOW_BUTTONS, ...PATIENT_BUTTONS];

describe("chemist home, two tiers", () => {
  test("home has exactly two big buttons", () => expect(HOME_BUTTONS).toHaveLength(2));
  test("every button has a symbol and a short phrase in both languages", () => {
    for (const b of all) {
      expect(b.icon.length).toBeGreaterThan(0);
      for (const l of ["en", "te"] as const) expect(b.label[l].split(/\s+/).length).toBeLessThanOrEqual(3);
    }
  });
  test("every link opens a real, open route", () => {
    for (const b of all) {
      if (!b.to) continue;
      expect(pageStays(b.to)).toBe(true);
      expect(tree.includes(`'${b.to}'`) || tree.includes(`"${b.to}"`) || tree.includes(b.to)).toBe(true);
    }
  });
  test("unbuilt buttons are not linked", () => {
    expect(PATIENT_BUTTONS.filter((b) => !b.to).map((b) => b.id)).toEqual(["offer", "add"]);
  });
  test("the about page says no medicine names go to WhatsApp", () => {
    expect(ABOUT.lines.some((l) => /WhatsApp/.test(l.en) && /No medicine/.test(l.en))).toBe(true);
  });
});
