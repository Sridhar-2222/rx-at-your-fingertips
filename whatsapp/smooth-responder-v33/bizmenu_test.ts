import { assert, assertEquals, assertStringIncludes } from "jsr:@std/assert@1";
import { BIZ_ITEMS, handleBizMenu, parseLogin, type BizMenuOps, type BizSession } from "./bizmenu.ts";
import type { Inbound } from "./bot.ts";

const msg = (text: string, from = "919000000001"): Inbound => ({ id: "x", from, text, kind: "text", phoneNumberId: null });

function fake(opts: { role?: string | null; code?: string | null; worker?: boolean } = {}) {
  const sessions = new Map<string, BizSession>();
  const made: string[] = [];
  const ops: BizMenuOps = {
    appBase: "https://rx-fingertip.lovable.app",
    async login(name, code) {
      if (name.toLowerCase() !== "mega pharmacy") return null;
      if (code === "1234") return { business_id: "b1", legal_name: "Mega Pharmacy", kind: "owner", worker_n: null };
      if (code === "1234-2" && opts.worker !== false) return { business_id: "b1", legal_name: "Mega Pharmacy", kind: "worker", worker_n: 2 };
      return null;
    },
    async session(n) { return sessions.get(n) ?? null; },
    async setSession(n, s) { sessions.set(n, s); },
    async clearSession(n) { sessions.delete(n); },
    async appRole() { return opts.role === undefined ? "owner" : opts.role; },
    async goCode(_n, path) { made.push(path); return opts.code === undefined ? "abcdefghijklmnopqrstuvwx" : opts.code; },
    async monthMoney() { return null; }, async openEntries() { return []; }, async workers() { return []; },
    async addWorker() { return true; }, async removeWorker() { return true; }, async staffSince() { return []; },
  };
  return { ops, made };
}
const text = (r: Awaited<ReturnType<typeof handleBizMenu>>) => (r ?? []).map((o) => o.text ?? "").join("\n");

Deno.test("bizmenu: login line is read as name + code", () => {
  assertEquals(parseLogin("Mega Pharmacy 1234"), { name: "Mega Pharmacy", code: "1234" });
  assertEquals(parseLogin("Mega Pharmacy, 1234-2"), { name: "Mega Pharmacy", code: "1234-2" });
  assertEquals(parseLogin("hi"), null);
  assertEquals(parseLogin("1234"), null);
});

Deno.test("bizmenu: owner logs in and sees the menu in Telugu first", async () => {
  const { ops } = fake();
  const r = text(await handleBizMenu(msg("Mega Pharmacy 1234"), "te", ops));
  assertStringIncludes(r, "Mega Pharmacy · యజమాని");
  assertStringIncludes(r, "1 – కొనుగోలు బిల్లులు అప్‌లోడ్");
  assertStringIncludes(r, "0 = ఈ మెనూ");
});

Deno.test("bizmenu: wrong code or other words are not ours", async () => {
  const { ops } = fake();
  assertEquals(await handleBizMenu(msg("Mega Pharmacy 9999"), "en", ops), undefined);
  assertEquals(await handleBizMenu(msg("hi"), "en", ops), undefined);
  assertEquals(await handleBizMenu(msg("1"), "en", ops), undefined);
});

Deno.test("bizmenu: owner taps 1 → one signed-in link to purchase bills", async () => {
  const { ops, made } = fake();
  await handleBizMenu(msg("Mega Pharmacy 1234"), "en", ops);
  const r = text(await handleBizMenu(msg("1"), "en", ops));
  assertStringIncludes(r, "https://rx-fingertip.lovable.app/go/abcdefghijklmnopqrstuvwx");
  assertStringIncludes(r, "no sign-in needed");
  assertEquals(made, ["/purchase-invoice"]);
});

Deno.test("bizmenu: items 2 and 8 open sales bills and the business app", async () => {
  const { ops, made } = fake();
  await handleBizMenu(msg("Mega Pharmacy 1234"), "en", ops);
  await handleBizMenu(msg("2"), "en", ops);
  await handleBizMenu(msg("8"), "en", ops);
  assertEquals(made, ["/sales-bill", "/business-app"]);
});

Deno.test("bizmenu: a worker gets no app link yet (owner only for now)", async () => {
  const { ops, made } = fake();
  await handleBizMenu(msg("Mega Pharmacy 1234-2"), "en", ops);
  const r = text(await handleBizMenu(msg("1"), "en", ops));
  assertStringIncludes(r, "coming soon");
  assertEquals(made, []);
});

Deno.test("bizmenu: owner code but WhatsApp not linked to an owner/admin account → how to link, no link made", async () => {
  for (const role of [null, "staff"]) {
    const { ops, made } = fake({ role });
    await handleBizMenu(msg("Mega Pharmacy 1234"), "en", ops);
    const r = text(await handleBizMenu(msg("1"), "en", ops));
    assertStringIncludes(r, "LINK <code>");
    assertEquals(made, []);
  }
});

Deno.test("bizmenu: an admin account also gets the link", async () => {
  const { ops, made } = fake({ role: "admin" });
  await handleBizMenu(msg("Mega Pharmacy 1234"), "en", ops);
  await handleBizMenu(msg("8"), "en", ops);
  assertEquals(made, ["/business-app"]);
});

Deno.test("bizmenu: when no link can be made, says try again", async () => {
  const { ops } = fake({ code: null });
  await handleBizMenu(msg("Mega Pharmacy 1234"), "en", ops);
  assertStringIncludes(text(await handleBizMenu(msg("1"), "en", ops)), "send the number again");
});

Deno.test("bizmenu: 0 shows the menu again; 7 is for everyone; workers cannot open owner items", async () => {
  const { ops } = fake();
  await handleBizMenu(msg("Mega Pharmacy 1234-2"), "en", ops);
  assertStringIncludes(text(await handleBizMenu(msg("0"), "en", ops)), "Worker 2");
  assertStringIncludes(text(await handleBizMenu(msg("3"), "en", ops)), "Only the owner");
  assertStringIncludes(text(await handleBizMenu(msg("7"), "en", ops)), "GSTR-3B");
  assertEquals(await handleBizMenu(msg("9"), "en", ops), undefined);
});

Deno.test("bizmenu: no medicine words in any menu text", () => {
  const all = BIZ_ITEMS.map((i) => `${i.te} ${i.en}`).join(" ").toLowerCase();
  for (const w of ["medicine", "tablet", "prescription", "order", "మందు"]) assert(!all.includes(w), w);
});

Deno.test("bizmenu: every app item opens a screen the link allows", () => {
  const allowed = ["/purchase-invoice", "/sales-bill", "/business-app"];
  for (const i of BIZ_ITEMS.filter((x) => x.mode === "app")) assert(allowed.includes(i.path!), i.path);
});
