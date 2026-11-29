// v31 owner menu tests. Run: npx -y deno@2.5.6 test -A bizmenu_test.ts (needs jsr.io access).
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

Deno.test("without a data store, items 3 to 6 still say coming soon; app items give the link", async () => {
  const { ops } = fakeOps();
  await handleBizMenu(msg("919", "Test Pharmacy Alpha 1111"), "en", ops);
  assertStringIncludes((await handleBizMenu(msg("919", "3"), "en", ops))![0].text!, "coming soon");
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

// ---------- v31: items 3–7 ----------
import { gstText, monthRange, plText, rupees, entriesText, parseAdmin, staffText, firstFree, sha256Hex, type EntryRow } from "./bizmenu.ts";

// 29 Nov 2026, 10:00 India time
const NOV29 = new Date("2026-11-29T04:30:00Z");

function richOps() {
  const base = fakeOps();
  const logins: { n: number; hash: string }[] = [];
  const ended: number[] = [];
  const entries: EntryRow[] = [
    { section: "purchase", state: "check" }, { section: "purchase", state: "open" },
    { section: "sale", state: "back" },
  ];
  const ops: BizMenuOps = {
    ...base.ops,
    now: () => NOV29,
    newCode: () => "482913",
    async monthMoney(_b, from, to) {
      assertEquals([from, to], ["2026-11-01", "2026-12-01"]);
      return { salesPaise: 1_25_000_00, salesN: 3, buyPaise: 90_000_00, buyN: 2, notPosted: 1 };
    },
    async openEntries() { return entries; },
    async workers() { return logins.map((l) => l.n); },
    async addWorker(_b, n, hash) { if (logins.some((l) => l.hash === hash)) return false; logins.push({ n, hash }); return true; },
    async removeWorker(_b, n) { const i = logins.findIndex((l) => l.n === n); if (i < 0) return false; logins.splice(i, 1); ended.push(n); return true; },
    async staffSince() { return [{ name: "Ravi", role: "staff", purchase: 4, sale: 1, product: 0 }, { name: "Staff 2", role: "admin", purchase: 0, sale: 0, product: 0 }]; },
  };
  return { ops, logins, ended };
}

async function owner() {
  const r = richOps();
  await handleBizMenu(msg("919", "Test Pharmacy Alpha 1111"), "en", r.ops);
  const send = async (t: string) => (await handleBizMenu(msg("919", t), "en", r.ops))![0].text!;
  return { ...r, send };
}

Deno.test("3 profit & loss: this month's posted totals, before GST, rough", async () => {
  const { send } = await owner();
  const t = await send("3");
  assertStringIncludes(t, "November 2026");
  assertStringIncludes(t, "Sales: ₹1,25,000 (3 bills)");
  assertStringIncludes(t, "Purchases: ₹90,000 (2 bills)");
  assertStringIncludes(t, "Sales minus purchases: ₹35,000");
  assertStringIncludes(t, "1 bill is not posted yet");
});

Deno.test("3 profit & loss without GST books or bills", () => {
  assertStringIncludes(plText("November 2026", null), "no GST books yet");
  assertStringIncludes(plText("November 2026", { salesPaise: 0, salesN: 0, buyPaise: 0, buyN: 0, notPosted: 0 }), "No posted bills this month yet.");
});

Deno.test("rupees uses Indian grouping", () => {
  assertEquals(rupees(123456789), "₹12,34,568");
  assertEquals(rupees(-5000), "-₹50");
  assertEquals(rupees(0), "₹0");
});

Deno.test("4 clerk entries: counts by section and a review link, nothing else", async () => {
  const { send } = await owner();
  const t = await send("4");
  assertStringIncludes(t, "Purchase bills: 1 to check, 1 not finished");
  assertStringIncludes(t, "Sales bills: 1 sent back");
  assertStringIncludes(t, "Product photos: nothing waiting");
  assertStringIncludes(t, "https://app.example/photo-review");
  assertEquals(entriesText([], "https://x").includes("photo-review"), false);
});

Deno.test("5 control admin: ADD makes a worker code once, REMOVE stops it", async () => {
  const { send, logins, ended } = await owner();
  assertStringIncludes(await send("5"), "Workers with a login code: none yet");
  const added = await send("ADD");
  assertStringIncludes(added, "New login for Worker 1:");
  assertStringIncludes(added, "Test Pharmacy Alpha 482913");
  assertEquals(logins[0].hash, await sha256Hex("482913")); // only the hash is stored
  assertStringIncludes(await send("5"), "Worker 1");
  assertStringIncludes(await send("remove 1"), "Worker 1 can no longer log in");
  assertEquals(ended, [1]);
  assertStringIncludes(await send("REMOVE 7"), "There is no Worker 7");
});

Deno.test("5 a repeated code is never saved twice", async () => {
  const { send, logins } = await owner();
  await send("ADD");
  const again = await send("ADD"); // the fixed test code is taken, every retry fails
  assertStringIncludes(again, "not available right now");
  assertEquals(logins.length, 1);
});

Deno.test("workers cannot use ADD or REMOVE", async () => {
  const r = richOps();
  await handleBizMenu(msg("918", "Test Pharmacy Alpha 1112"), "en", r.ops);
  assertEquals(await handleBizMenu(msg("918", "ADD"), "en", r.ops), undefined);
  assertEquals(r.logins.length, 0);
});

Deno.test("parseAdmin and firstFree", () => {
  assertEquals(parseAdmin("add"), { kind: "add" });
  assertEquals(parseAdmin("Remove worker 12"), { kind: "remove", n: 12 });
  assertEquals(parseAdmin("remove"), null);
  assertEquals(parseAdmin("address"), null);
  assertEquals(firstFree([1, 2, 4]), 3);
});

Deno.test("6 staff activity: last 7 days, busiest first, idle hidden", async () => {
  const { send } = await owner();
  const t = await send("6");
  assertStringIncludes(t, "Ravi (staff): 5 — 4 purchase, 1 sales");
  assertEquals(t.includes("Staff 2"), false);
  assertStringIncludes(staffText([]), "No entries in the last 7 days.");
});

Deno.test("7 GST dates: before the 11th, between, after the 20th", () => {
  const nov5 = gstText(new Date("2026-11-05T04:30:00Z"));
  assertStringIncludes(nov5, "GSTR-1 (sales of October): due 11 Nov, in 6 days.");
  assertStringIncludes(nov5, "GSTR-3B (tax for October): due 20 Nov, in 15 days.");
  const nov15 = gstText(new Date("2026-11-15T04:30:00Z"));
  assertStringIncludes(nov15, "GSTR-1 (sales of November): due 11 Dec");
  assertStringIncludes(nov15, "GSTR-3B (tax for October): due 20 Nov, in 5 days.");
  const dec25 = gstText(new Date("2026-12-25T04:30:00Z"));
  assertStringIncludes(dec25, "GSTR-1 (sales of December): due 11 Jan");
  assertStringIncludes(dec25, "GSTR-3B (tax for December): due 20 Jan");
  assertStringIncludes(gstText(new Date("2026-11-11T04:30:00Z")), "due 11 Nov, today.");
});

Deno.test("7 GST updates are open to workers too", async () => {
  const r = richOps();
  await handleBizMenu(msg("918", "Test Pharmacy Alpha 1112"), "en", r.ops);
  assertStringIncludes((await handleBizMenu(msg("918", "7"), "en", r.ops))![0].text!, "GSTR-3B");
});

Deno.test("India month boundary: 30 Nov 20:00 UTC is already 1 December", () => {
  assertEquals(monthRange(new Date("2026-11-30T20:00:00Z")).from, "2026-12-01");
});

Deno.test("a failing data store gives a calm message, not a crash", async () => {
  const r = richOps();
  r.ops.openEntries = () => Promise.reject(new Error("db down"));
  await handleBizMenu(msg("919", "Test Pharmacy Alpha 1111"), "en", r.ops);
  assertStringIncludes((await handleBizMenu(msg("919", "4"), "en", r.ops))![0].text!, "not available right now");
});

Deno.test("no reply from items 3–7 ever names a medicine field", async () => {
  const { send } = await owner();
  for (const n of ["3", "4", "5", "6", "7"]) {
    const t = (await send(n)).toLowerCase();
    for (const w of ["batch", "expiry", "mrp", "tablet", "strength", "supplier"]) assertEquals(t.includes(w), false, `${n}: ${w}`);
  }
});
