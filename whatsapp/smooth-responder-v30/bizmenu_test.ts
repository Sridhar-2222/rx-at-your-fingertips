// v30 owner menu tests. Run: npx -y deno@2.5.6 test -A bizmenu_test.ts (needs jsr.io access).
import { assertEquals, assertStringIncludes } from "jsr:@std/assert@1";
import { handleBizMenu, type BizMenuOps, type BizSession } from "./bizmenu.ts";
import type { Inbound } from "./bot.ts";

const LOGINS: Record<string, { business_id: string; legal_name: string; kind: "owner" | "worker"; worker_n: number | null }> = {
  "test pharmacy alpha|1111": { business_id: "a", legal_name: "Test Pharmacy Alpha", kind: "owner", worker_n: null },
  "test pharmacy alpha|1112": { business_id: "a", legal_name: "Test Pharmacy Alpha", kind: "worker", worker_n: 1 },
};

function fakeOps() {
  const sessions = new Map<string, BizSession>();
  const ops: BizMenuOps = {
    appBase: "https://app.example",
    async login(name, code) { return LOGINS[`${name.trim().toLowerCase()}|${code}`] ?? null; },
    async session(n) { return sessions.get(n) ?? null; },
    async setSession(n, s) { sessions.set(n, s); },
    async clearSession(n) { sessions.delete(n); },
  };
  return { ops, sessions };
}

function msg(from: string, text: string): Inbound {
  return { id: "x", from, text, kind: "text", phoneNumberId: null };
}

Deno.test("owner login shows the 8-item menu", async () => {
  const { ops } = fakeOps();
  const out = await handleBizMenu(msg("919", "Test Pharmacy Alpha 1111"), "en", ops);
  assertStringIncludes(out![0].text!, "Owner");
  assertStringIncludes(out![0].text!, "8 Customer vault and live data");
});

Deno.test("a wrong login is not claimed (rest of the bot answers)", async () => {
  const { ops } = fakeOps();
  assertEquals(await handleBizMenu(msg("919", "Test Pharmacy Alpha 9999"), "en", ops), undefined);
});

Deno.test("worker is denied owner-only items", async () => {
  const { ops } = fakeOps();
  await handleBizMenu(msg("919", "Test Pharmacy Alpha 1112"), "en", ops);
  const out = await handleBizMenu(msg("919", "3"), "en", ops);
  assertStringIncludes(out![0].text!, "Only the owner can use this");
});

Deno.test("items 3 to 7 say coming soon; app items give the link", async () => {
  const { ops } = fakeOps();
  await handleBizMenu(msg("919", "Test Pharmacy Alpha 1111"), "en", ops);
  assertStringIncludes((await handleBizMenu(msg("919", "3"), "en", ops))![0].text!, "coming soon");
  assertStringIncludes((await handleBizMenu(msg("919", "7"), "en", ops))![0].text!, "coming soon");
  assertStringIncludes((await handleBizMenu(msg("919", "1"), "en", ops))![0].text!, "https://app.example/purchase-invoice");
});

Deno.test("a non-menu word inside a session is left to the rest of the bot", async () => {
  const { ops } = fakeOps();
  await handleBizMenu(msg("919", "Test Pharmacy Alpha 1111"), "en", ops);
  assertEquals(await handleBizMenu(msg("919", "hello there"), "en", ops), undefined);
});

Deno.test("0 returns to the menu", async () => {
  const { ops } = fakeOps();
  await handleBizMenu(msg("919", "Test Pharmacy Alpha 1111"), "en", ops);
  assertStringIncludes((await handleBizMenu(msg("919", "0"), "en", ops))![0].text!, "Customer vault");
});
