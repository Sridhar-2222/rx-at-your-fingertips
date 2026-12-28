import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { PACK_ASK_HREF, PACK_CARDS, PACK_UI, packCards } from "./pharmacy-pack";
import { pageStays } from "./bot-only";

const tree = readFileSync(new URL("../routeTree.gen.ts", import.meta.url), "utf8");
const inTree = (href: string) => {
  const parts = href.split("/").filter(Boolean);
  // /rx-desk/money -> '/rx-desk/money'; /vault/r/chemist -> '/vault/r/$role'
  return tree.includes(`'${href}'`) || tree.includes(`'/${parts[0]}/${parts[1]}/$role'`) || tree.includes(`'/${parts[0]}'`);
};

test("chemist home: 8 cards, unique ids, Telugu and English names", () => {
  expect(PACK_CARDS).toHaveLength(8);
  expect(new Set(PACK_CARDS.map((c) => c.id)).size).toBe(8);
  for (const c of PACK_CARDS) expect(c.te.length > 0 && c.en.length > 0).toBe(true);
  for (const k of Object.values(PACK_UI)) expect(k.te.length > 0 && k.en.length > 0).toBe(true);
});

test("names: Stock Box is medicine stock, Bharose Store is papers", () => {
  expect(PACK_CARDS.find((c) => c.id === "stock")!.en).toBe("Stock Box");
  expect(PACK_CARDS.find((c) => c.id === "papers")!.href.startsWith("/vault")).toBe(true);
});

test("every card and Ask open a page that exists and stays open in bot-only mode", () => {
  for (const href of [...PACK_CARDS.map((c) => c.href), PACK_ASK_HREF, "/pharmacy-pack"]) {
    expect([href, pageStays(href)]).toEqual([href, true]);
    expect([href, inTree(href)]).toEqual([href, true]);
  }
});

test("no card sends anything through WhatsApp", () => {
  for (const c of PACK_CARDS) expect(/wa\.me|whatsapp/i.test(c.href)).toBe(false);
});

test("stock only hides Accounts and nothing else", () => {
  expect(packCards(true).map((c) => c.id)).toEqual(PACK_CARDS.filter((c) => c.id !== "accounts").map((c) => c.id));
  expect(packCards(false)).toHaveLength(8);
});
