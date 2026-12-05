// Bot-only mode: only legal, contact and link pages stay; everything else shows the WhatsApp screen.
import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { BOT_CHAT_URL, BOT_ONLY, KEPT_PATHS, RX_DESK_OPEN, RX_DESK_SECTIONS, botOnlyText, pageStays } from "./bot-only";
import { WHATSAPP_BOT_NUMBER } from "./launch-flags";

const tree = readFileSync(new URL("../routeTree.gen.ts", import.meta.url), "utf8");

test("every kept page exists in the route tree", () => {
  for (const p of KEPT_PATHS) expect([p, tree.includes(`path: '${p}'`) || tree.includes(`'${p}'`)]).toEqual([p, true]);
});

test("bot-only: work pages are hidden, kept pages stay, / shows the WhatsApp screen", () => {
  expect(BOT_ONLY).toBe(true);
  for (const p of ["/", "/pharmacy", "/chemist", "/my-health", "/vault", "/transport", "/go/abc", "/p/THJOBS", "/my-medicines", "/caregiver"]) expect([p, pageStays(p)]).toEqual([p, false]);
  for (const p of ["/privacy", "/delete-account", "/terms", "/whatsapp-link", "/auth", "/privacy/"]) expect([p, pageStays(p)]).toEqual([p, true]);
});

test("Rx Desk (job card 4 Dec 2026): the desk and the chemist screens its goals and All tools open stay reachable", () => {
  expect(RX_DESK_OPEN).toBe(true);
  for (const p of ["/rx-desk", "/rx-desk/tasks", "/rx-desk/goal/sales", "/today", "/patient-orders", "/gst-invoice", "/shortages", "/biz/summary", "/stock-records"]) expect([p, pageStays(p)]).toEqual([p, true]);
  expect(pageStays("/rx-deskx")).toBe(false);
  expect(RX_DESK_SECTIONS.every((s) => s.startsWith("/") && !s.includes("?"))).toBe(true);
});

test("the chat button opens the live bot number with Hi", () => {
  expect(BOT_CHAT_URL).toBe(`https://wa.me/${WHATSAPP_BOT_NUMBER}?text=Hi`);
});

test("the screen names no medicine work and never says app (owner rules)", () => {
  const all = JSON.stringify(botOnlyText);
  expect(all).not.toMatch(/medicin|tablet|prescri|order|dose|మందు|ఆర్డర్|ప్రిస్క్రిప్షన్|\bapps?\b|యాప్/i);
  for (const g of botOnlyText.groups) { expect(g.name.te.length).toBeGreaterThan(0); expect(g.does.te.length).toBeGreaterThan(0); }
});

test("Groups stays open in bot-only mode (and only Groups among Store pages)", async () => {
  const { pageStays } = await import("./bot-only");
  expect(pageStays("/vault/groups")).toBe(true);
  expect(pageStays("/vault/groups/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa")).toBe(true);
  expect(pageStays("/vault/groupsx")).toBe(false);
  expect(pageStays("/vault/saved")).toBe(false);
  expect(pageStays("/vault")).toBe(false);
});

test("Kids' Corner stays open in bot-only mode (it sends nothing about the child anywhere)", () => {
  expect(pageStays("/kids")).toBe(true);
  expect(pageStays("/kidsx")).toBe(false);
  expect(pageStays("/learn-teach")).toBe(true);
  expect(pageStays("/temple")).toBe(true);
});

test("every existing screen linked from the Rx Desk AI pages stays open in bot-only mode", () => {
  for (const p of ["/photo-pilot", "/photo-batch", "/photo-check", "/purchase-invoice", "/shop-stock", "/patient-register", "/orders", "/shortages",
    "/stock-records", "/stock-review", "/rx-desk/shop-ai", "/rx-desk/science", "/rx-desk/i-want", "/rx-desk/products", "/rx-desk/buy-check",
    "/rx-desk/patients", "/rx-desk/rules", "/rx-desk/features"]) expect([p, pageStays(p)]).toEqual([p, true]);
});
