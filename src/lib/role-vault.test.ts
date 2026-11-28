import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { BOOK_URL } from "./auto-live";
import { botLink, BOT_NUMBER, isRole, PAIRS, ROLE_IDS, ROLES } from "./role-vault";

test("five pairs of two roles, every role in at least one pair", () => {
  expect(PAIRS.length).toBe(5);
  for (const [a, b] of PAIRS) expect(a).not.toBe(b);
  for (const r of ROLE_IDS) expect(PAIRS.some((pr) => pr.includes(r))).toBe(true);
  expect(PAIRS.filter((pr) => pr.includes("patient")).length).toBe(3);
});

test("each role is very simple: 3 or 4 buttons, both languages", () => {
  for (const r of ROLE_IDS) {
    const role = ROLES[r];
    expect(role.id).toBe(r);
    expect(role.buttons.length).toBeGreaterThanOrEqual(3);
    expect(role.buttons.length).toBeLessThanOrEqual(4);
    for (const b of role.buttons) { expect(b.label.en.length).toBeGreaterThan(0); expect(b.label.te.length).toBeGreaterThan(0); }
    expect(new Set(role.buttons.map((b) => b.to)).size).toBe(role.buttons.length);
  }
});

test("every button opens a screen that exists", () => {
  const tree = readFileSync(new URL("../routeTree.gen.ts", import.meta.url), "utf8");
  for (const r of ROLE_IDS) for (const b of ROLES[r].buttons) expect(tree).toContain(`fullPath: '${b.to}'`);
  expect(tree).toContain("fullPath: '/vault/r/$role'");
});

test("WhatsApp link goes to the live bot; passenger word books an auto", () => {
  expect(botLink(ROLES.passenger.botWord)).toBe(BOOK_URL);
  expect(botLink("JOIN DRIVER")).toBe(`https://wa.me/${BOT_NUMBER}?text=JOIN%20DRIVER`);
});

test("no medicine words on the WhatsApp side", () => {
  for (const r of ROLE_IDS) expect(`${ROLES[r].botWord} ${ROLES[r].botNote.en}`).not.toMatch(/medicine|tablet|order|prescription|pharma/i);
});

test("isRole guards unknown roles", () => {
  expect(isRole("driver")).toBe(true);
  expect(isRole("admin")).toBe(false);
  expect(isRole(undefined)).toBe(false);
});
