import { assert, assertEquals, assertStringIncludes } from "jsr:@std/assert@1";
import { bizBotReply, gstUpdates, nextDue, rupees, SAMPLE_LINE, sampleProfit, sampleStaff } from "./sample.ts";
import { handleBizMenu, type BizMenuOps, type BizSession } from "./bizmenu.ts";
import type { Inbound } from "./bot.ts";

// 29 Nov 2026, 7:00 PM India time = 13:30 UTC.
const EVENING = new Date(Date.UTC(2026, 10, 29, 13, 30));
const MORNING_8 = new Date(Date.UTC(2026, 10, 29, 2, 30)); // 8:00 AM IST, shop not open yet

Deno.test("sample: rupees use Indian grouping", () => {
  assertEquals(rupees(310000), "₹3,10,000");
  assertEquals(rupees(48200), "₹48,200");
  assertEquals(rupees(950), "₹950");
  assertEquals(rupees(12345678), "₹1,23,45,678");
});

Deno.test("sample: items 3–6 always start with the SAMPLE line, in both languages", () => {
  for (const n of [3, 4, 5, 6]) {
    assert(bizBotReply(n, "en", EVENING)!.startsWith(SAMPLE_LINE.en), `item ${n} en`);
    assert(bizBotReply(n, "te", EVENING)!.startsWith(SAMPLE_LINE.te), `item ${n} te`);
  }
});

Deno.test("sample: GST dates are real and not marked sample", () => {
  const g = gstUpdates("en", EVENING);
  assert(!g.includes("Sample"));
  assertStringIncludes(g, "GSTR-1: 11 Dec (12 days)");
  assertStringIncludes(g, "GSTR-3B: 20 Dec (21 days)");
});

Deno.test("sample: due date rolls to next month after the day passes, and says today on the day", () => {
  assertEquals(nextDue(11, new Date(Date.UTC(2026, 11, 5, 6))).daysLeft, 6); // 5 Dec → 11 Dec
  assertEquals(nextDue(20, new Date(Date.UTC(2026, 11, 31, 6))), { y: 2027, m: 0, d: 20, daysLeft: 20 }); // year change
  assertStringIncludes(gstUpdates("en", new Date(Date.UTC(2026, 11, 11, 6))), "GSTR-1: 11 Dec — today!");
});

Deno.test("sample: today's figures grow through the day (live feel) and start at zero before opening", () => {
  assertStringIncludes(sampleProfit("en", MORNING_8), "Today: Sales ₹0");
  assertStringIncludes(sampleProfit("en", EVENING), "as of 7:00 PM");
  assertStringIncludes(sampleStaff("en", EVENING), "as of 7:00 PM");
});

Deno.test("sample: no product or medicine words anywhere", () => {
  const all = [3, 4, 5, 6, 7].flatMap((n) => [bizBotReply(n, "en", EVENING)!, bizBotReply(n, "te", EVENING)!]).join(" ").toLowerCase();
  for (const w of ["medicine", "tablet", "syrup", "capsule", "prescription", "mg", "మందు", "మాత్ర"]) assert(!all.includes(w), w);
});

Deno.test("sample: through the menu — owner sees 3 sample while no GST bills are posted; worker sees 7 real, but not 3", async () => {
  const sessions = new Map<string, BizSession>();
  const ops: BizMenuOps = {
    appBase: "https://rx-fingertip.lovable.app", now: () => EVENING,
    async login(_n, code) { return code === "1234" ? { business_id: "b", legal_name: "Shop 33", kind: "owner", worker_n: null } : code === "1234-2" ? { business_id: "b", legal_name: "Shop 33", kind: "worker", worker_n: 2 } : null; },
    async session(n) { return sessions.get(n) ?? null; }, async setSession(n, s) { sessions.set(n, s); }, async clearSession(n) { sessions.delete(n); },
    async appRole() { return "owner"; }, async goCode() { return null; },
    async monthMoney() { return null; }, async openEntries() { return []; }, async workers() { return []; },
    async addWorker() { return true; }, async removeWorker() { return true; }, async staffSince() { return []; },
  };
  const m = (text: string, from: string): Inbound => ({ id: "x", from, text, kind: "text", phoneNumberId: null });
  const say = async (text: string, from: string) => ((await handleBizMenu(m(text, from), "en", ops)) ?? []).map((o) => o.text).join("\n");
  await say("Shop 33 1234", "91a");
  assertStringIncludes(await say("3", "91a"), "Sample");
  await say("Shop 33 1234-2", "91b");
  assertStringIncludes(await say("3", "91b"), "Only the owner");
  assertStringIncludes(await say("7", "91b"), "GSTR-1");
});
