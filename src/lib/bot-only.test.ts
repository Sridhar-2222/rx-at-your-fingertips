// Bot-only mode: only legal, contact and link pages stay; everything else shows the WhatsApp screen.
import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { BOT_CHAT_URL, BOT_ONLY, CHEM_AI_CHAT_URL, KEPT_PATHS, RX_DESK_OPEN, RX_DESK_SECTIONS, TESTER_SECTIONS, botOnlyText, pageStays, testerMayOpen } from "./bot-only";
import { WHATSAPP_BOT_NUMBER } from "./launch-flags";

const tree = readFileSync(new URL("../routeTree.gen.ts", import.meta.url), "utf8");

test("every kept page exists in the route tree", () => {
  for (const p of KEPT_PATHS) expect([p, tree.includes(`path: '${p}'`) || tree.includes(`'${p}'`)]).toEqual([p, true]);
});

test("bot-only: work pages are hidden, kept pages stay, / shows the WhatsApp screen", () => {
  expect(BOT_ONLY).toBe(true);
  for (const p of ["/", "/pharmacy", "/chemist", "/my-health", "/transport", "/p/THJOBS", "/my-medicines", "/caregiver"]) expect([p, pageStays(p)]).toEqual([p, false]);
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
  // Visible words only: page paths ("to", e.g. /business-app) are never shown on the screen.
  const all = JSON.stringify(botOnlyText, (k, v) => (k === "to" ? undefined : v));
  expect(all).not.toMatch(/medicin|tablet|prescri|order|dose|మందు|ఆర్డర్|ప్రిస్క్రిప్షన్|\bapps?\b|యాప్/i);
  for (const g of botOnlyText.groups) { expect(g.name.te.length).toBeGreaterThan(0); expect(g.does.te.length).toBeGreaterThan(0); }
});

test("Bharose Store, Groups and one-time /go links stay open in bot-only mode (Android app links, 5 Dec 2026)", () => {
  for (const p of ["/vault", "/vault/saved", "/vault/r/patient", "/vault/groups", "/vault/groups/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", "/go/abc"]) expect([p, pageStays(p)]).toEqual([p, true]);
  for (const p of ["/vaultx", "/gox", "/my-records"]) expect([p, pageStays(p)]).toEqual([p, false]);
});

test("the Android apps open only WhatsApp links whose pages stay open here", () => {
  const fs = require("node:fs") as typeof import("node:fs");
  const py = fs.readFileSync("android-shell/native/patch_manifest.py", "utf8");
  const java = fs.readFileSync("android-shell/native/MainActivity.java.tmpl", "utf8");
  expect(py).toContain('HOST = "rx-fingertip.lovable.app"');
  for (const s of ["__PACKAGE__", "__HOST__", "__EXACT__", "__PREFIXES__"]) expect(java).toContain(s);
  const list = (name: string) => JSON.parse(new RegExp(`${name} = (\\[[^\\]]*\\])`).exec(py)![1]!.replace(/'/g, '"')) as string[];
  const fingertip = list("RX_FINGERTIP_LINKS");
  const desk = list("RX_DESK_LINKS");
  expect(fingertip).toEqual(["/vault", "/vault/", "/go/", "/rx-desk", "/rx-desk/"]);
  expect(desk).toEqual(["/rx-desk", "/rx-desk/", "/go/"]);
  for (const x of [...fingertip, ...desk]) expect([x, pageStays(x.endsWith("/") ? `${x}abc` : x)]).toEqual([x, true]);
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

test("Chemist AI chat link carries Hi + the name, which bot v86 opens like the Hi-list row", () => {
  expect(CHEM_AI_CHAT_URL).toBe("https://wa.me/917842449808?text=Hi%20Chemist%20AI");
  const bot = readFileSync("whatsapp/smooth-responder-v36/chemai.ts", "utf8");
  expect(bot).toContain('"chemist ai"');
  expect(readFileSync("whatsapp/smooth-responder-v36/homemenu.ts", "utf8")).toContain("export function roleFromWords");
});

test("tester switch (issue #682 Stage 0.1): hidden screens open only for approved test accounts", () => {
  const tested = ["/my-health", "/my-records", "/caregivers", "/distributor", "/patient", "/chemist", "/directory", "/doctors", "/pharmacy"];
  for (const p of tested) {
    expect([p, pageStays(p)]).toEqual([p, false]);
    expect([p, pageStays(p, true)]).toEqual([p, true]);
    expect([p, testerMayOpen(p)]).toEqual([p, true]);
  }
  // the WhatsApp landing and other hidden work stay hidden even for testers
  for (const p of ["/", "/transport", "/p/THJOBS", "/my-healthx", "/joinx"]) expect([p, pageStays(p, true)]).toEqual([p, false]);
  // already-open pages need no tester check
  for (const p of ["/rx-desk", "/vault", "/privacy", "/patient-orders"]) expect([p, testerMayOpen(p)]).toEqual([p, false]);
  // every tester section is a real page
  for (const s of TESTER_SECTIONS) expect([s, tree.includes(`'${s}`)]).toEqual([s, true]);
});

test("one loop (owner, Approve G): a patient's join page and My shops open for everyone signed in", () => {
  for (const p of ["/join/ABCD2345", "/my-shops", "/patient-orders"]) {
    expect([p, pageStays(p)]).toEqual([p, true]);
    expect([p, testerMayOpen(p)]).toEqual([p, false]);
  }
  expect(pageStays("/joinx")).toBe(false);
});

test("front screen has a Business card that opens the kept Business page", () => {
  const b = botOnlyText.groups.find((g) => g.to === "/business-app");
  expect(b?.word).toBe("Hi Business");
  expect(pageStays("/business-app")).toBe(true);
  for (const g of botOnlyText.groups) expect([g.to, pageStays(g.to)]).toEqual([g.to, true]);
});
