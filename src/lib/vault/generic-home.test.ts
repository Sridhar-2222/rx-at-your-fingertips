import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buttonsFor, homeUi, isReady, VAULT_HOME_BUTTONS, VAULT_MODES } from "./generic-home";

test("twelve benefit buttons, numbered 1–12 in order, with unique ids", () => {
  expect(VAULT_HOME_BUTTONS).toHaveLength(12);
  expect(VAULT_HOME_BUTTONS.map((b) => b.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  expect(new Set(VAULT_HOME_BUTTONS.map((b) => b.id)).size).toBe(12);
});

test("every button is bilingual with real Telugu and English text", () => {
  for (const b of VAULT_HOME_BUTTONS) {
    expect(b.label.en.trim().length).toBeGreaterThan(2);
    expect(b.label.te.trim().length).toBeGreaterThan(2);
    expect(b.label.te).not.toBe(b.label.en);
    expect(b.hint.en.trim().length).toBeGreaterThan(2);
    expect(b.hint.te.trim().length).toBeGreaterThan(2);
  }
});

test("a button opens a screen only when that screen exists in the app", () => {
  const tree = readFileSync("src/routeTree.gen.ts", "utf8");
  for (const b of VAULT_HOME_BUTTONS.filter(isReady)) {
    expect(tree).toContain(`'${b.to}'`);
  }
});

test("planned buttons are honest: no link, and the note says nothing is saved yet", () => {
  const planned = VAULT_HOME_BUTTONS.filter((b) => !isReady(b));
  expect(planned.length).toBeGreaterThan(0);
  for (const b of planned) expect(b.to).toBeUndefined();
  expect(homeUi.plannedNote.en).toContain("do not save or send");
});

test("both modes exist; personal sees the shared buttons, business sees all twelve", () => {
  expect(VAULT_MODES.map((m) => m.id)).toEqual(["personal", "business"]);
  const personal = buttonsFor("personal");
  const business = buttonsFor("business");
  expect(business).toHaveLength(12);
  expect(personal.length).toBeGreaterThan(0);
  expect(personal.length).toBeLessThan(12);
  for (const b of personal) expect(b.modes).toContain("personal");
  // Every button belongs to at least one mode, so nothing is unreachable.
  for (const b of VAULT_HOME_BUTTONS) expect(b.modes.length).toBeGreaterThan(0);
});

test("the home is generic: no pharmacy words in visible text", () => {
  const all = JSON.stringify([VAULT_HOME_BUTTONS, VAULT_MODES, homeUi]);
  expect(all).not.toMatch(/\bRx\b|chemist|pharmacy|medicine shop/i);
});

import { safeNext } from "../auth-content";
test("Store home and documents are reachable after sign-in and from visible buttons", () => {
  expect(safeNext("/vault/home")).toBe("/vault/home" as never);
  expect(safeNext("/vault/documents")).toBe("/vault/documents" as never);
  const page = readFileSync("src/routes/vault.tsx", "utf8");
  expect(page).toContain('to="/vault/home"');
  expect(page).toContain('to="/vault/documents"');
});
