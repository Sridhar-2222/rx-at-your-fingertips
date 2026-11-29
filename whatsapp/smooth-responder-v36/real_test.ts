import { assert, assertEquals, assertStringIncludes } from "jsr:@std/assert@1";
import { handleBizMenu, type BizMenuOps, type BizSession } from "./bizmenu.ts";
import { entriesText, parseAdmin, plText, sha256Hex, staffText, type EntryRow, type MonthMoney, type StaffRow } from "./real.ts";
import { SAMPLE_LINE } from "./sample.ts";
import type { Inbound } from "./bot.ts";

const EVENING = new Date(Date.UTC(2026, 10, 29, 13, 30)); // 29 Nov 2026, 7 PM IST

function shop(o: { role?: string | null; money?: MonthMoney | null; entries?: EntryRow[]; staff?: StaffRow[]; fail?: boolean } = {}) {
  const sessions = new Map<string, BizSession>();
  const logins = new Map<number, string>(); // worker n → code hash
  const ended: number[] = [];
  const asked: string[] = [];
  const boom = async () => { throw new Error("db down"); };
  const ops: BizMenuOps = {
    appBase: "https://rx-fingertip.lovable.app", now: () => EVENING, newCode: () => "482913",
    async login(_name, code) {
      if (code === "1234") return { business_id: "b1", legal_name: "Shop 33", kind: "owner", worker_n: null };
      const h = await sha256Hex(code);
      for (const [n, hash] of logins) if (hash === h) return { business_id: "b1", legal_name: "Shop 33", kind: "worker", worker_n: n };
      return null;
    },
    async session(n) { return sessions.get(n) ?? null; },
    async setSession(n, s) { sessions.set(n, s); },
    async clearSession(n) { sessions.delete(n); },
    async appRole() { return o.role === undefined ? "owner" : o.role; },
    async goCode() { return "abcdefghijklmnopqrstuvwx"; },
    monthMoney: o.fail ? boom : async (_b, from, to) => { asked.push(`${from}..${to}`); return o.money === undefined ? null : o.money; },
    openEntries: o.fail ? boom : async () => o.entries ?? [],
    async workers() { return [...logins.keys()]; },
    async addWorker(_b, n, hash) { if (logins.has(n)) return false; logins.set(n, hash); return true; },
    async removeWorker(_b, n) { ended.push(n); return logins.delete(n); },
    staffSince: o.fail ? boom : async () => o.staff ?? [],
  };
  const say = async (text: string, from = "91a", lang: "en" | "te" = "en") =>
    ((await handleBizMenu({ id: "x", from, text, kind: "text", phoneNumberId: null } as Inbound, lang, ops)) ?? []).map((x) => x.text).join("\n");
  return { ops, say, logins, ended, asked };
}

Deno.test("real 3: posted GST bills give real totals for this India month, no Sample line", async () => {
  const s = shop({ money: { salesPaise: 1234500, salesN: 3, buyPaise: 834500, buyN: 2, notPosted: 1 } });
  await s.say("Shop 33 1234");
  const r = await s.say("3");
  assert(!r.includes("Sample"), r);
  assertStringIncludes(r, "Profit & loss · November 2026");
  assertStringIncludes(r, "Sales: ₹12,345 (3 bills)");
  assertStringIncludes(r, "Purchases: ₹8,345 (2 bills)");
  assertStringIncludes(r, "Sales minus purchases: ₹4,000");
  assertStringIncludes(r, "1 bill(s) not posted yet");
  assertEquals(s.asked, ["2026-11-01..2026-12-01"]);
});

Deno.test("real 3: no GST book or no posted bills → the marked sample, and why", () => {
  const none = plText("en", EVENING, null);
  assert(none.startsWith(SAMPLE_LINE.en));
  assertStringIncludes(none, "no GST books yet");
  const empty = plText("te", EVENING, { salesPaise: 0, salesN: 0, buyPaise: 0, buyN: 0, notPosted: 2 });
  assert(empty.startsWith(SAMPLE_LINE.te));
  assertStringIncludes(empty, "2 బిల్లులు ఇంకా పోస్ట్ కాలేదు");
});

Deno.test("real 4: counts per section, how to open them, nothing waiting = ✅", () => {
  const r = entriesText("en", [
    { section: "product", state: "open" }, { section: "product", state: "open" }, { section: "product", state: "check" },
    { section: "purchase", state: "back" },
  ]);
  assertStringIncludes(r, "Purchase bills: 1 sent back");
  assertStringIncludes(r, "Sales bills: nothing waiting ✅");
  assertStringIncludes(r, "Product photos: 1 waiting for your check · 2 not finished");
  assertStringIncludes(r, "1 = purchase bills");
  assert(!entriesText("en", []).includes("1 = purchase bills"));
});

Deno.test("real 5: ADD makes Worker 1 (code shown once, only its hash kept); that code logs in; REMOVE stops it", async () => {
  const s = shop();
  await s.say("Shop 33 1234");
  assertStringIncludes(await s.say("5"), "none yet");
  const added = await s.say("ADD");
  assertStringIncludes(added, "New login for Worker 1");
  assertStringIncludes(added, "Shop 33 482913");
  assertEquals(s.logins.get(1), await sha256Hex("482913"));
  assertStringIncludes(await s.say("5"), "Worker 1");
  assertStringIncludes(await s.say("Shop 33 482913", "91w"), "Shop 33 · Worker 1");
  assertStringIncludes(await s.say("REMOVE 1"), "Worker 1 can no longer log in");
  assertEquals(s.ended, [1]);
  assertStringIncludes(await s.say("REMOVE 7"), "There is no Worker 7");
});

Deno.test("real 5: Telugu commands work; a worker typing ADD gets nothing", async () => {
  assertEquals(parseAdmin("చేర్చు"), { kind: "add" });
  assertEquals(parseAdmin("తొలగించు 3"), { kind: "remove", n: 3 });
  assertEquals(parseAdmin("REMOVE worker 12"), { kind: "remove", n: 12 });
  assertEquals(parseAdmin("add me"), null);
  const s = shop();
  await s.say("Shop 33 1234");
  await s.say("ADD");
  await s.say("Shop 33 482913", "91w");
  assertEquals(await s.say("ADD", "91w"), "");
  assertEquals(s.logins.size, 1);
});

Deno.test("real: owner code alone is not enough — number not linked to an owner/admin account → LINK help, no data, no ADD", async () => {
  for (const role of [null, "staff"]) {
    const s = shop({ role, money: { salesPaise: 100, salesN: 1, buyPaise: 0, buyN: 0, notPosted: 0 } });
    await s.say("Shop 33 1234");
    for (const n of ["3", "4", "5", "6"]) assertStringIncludes(await s.say(n), "LINK <code>");
    assertStringIncludes(await s.say("ADD"), "LINK <code>");
    assertEquals(s.logins.size, 0);
    assertEquals(s.asked.length, 0);
    assertStringIncludes(await s.say("7"), "GSTR-1"); // dates are not shop data
  }
});

Deno.test("real 6: busiest first, quiet staff left out, WhatsApp work noted as not counted", () => {
  const r = staffText("en", [
    { name: "Latha", role: "staff", purchase: 1, sale: 0, product: 0 },
    { name: "Ramesh", role: "staff", purchase: 2, sale: 3, product: 4 },
    { name: "Kiran", role: "staff", purchase: 0, sale: 0, product: 0 },
  ]);
  assert(r.indexOf("Ramesh") < r.indexOf("Latha"));
  assert(!r.includes("Kiran"));
  assertStringIncludes(r, "Ramesh: 9 — 2 purchase, 3 sales, 4 photo");
  assertStringIncludes(r, "not counted yet");
  assertStringIncludes(staffText("te", []), "ఎంట్రీలు లేవు");
});

Deno.test("real: a database error gives a calm try-again, never a crash", async () => {
  const s = shop({ fail: true });
  await s.say("Shop 33 1234");
  for (const n of ["3", "4", "6"]) assertStringIncludes(await s.say(n), "not available right now");
});

Deno.test("real: no product or medicine words in any real reply", () => {
  const all = [
    plText("en", EVENING, { salesPaise: 1, salesN: 1, buyPaise: 1, buyN: 1, notPosted: 1 }), plText("te", EVENING, null),
    entriesText("en", [{ section: "sale", state: "open" }]), entriesText("te", [{ section: "sale", state: "open" }]),
    staffText("en", [{ name: "A", role: "staff", purchase: 1, sale: 1, product: 1 }]),
  ].join(" ").toLowerCase();
  for (const w of ["medicine", "tablet", "prescription", "drug", "మందు", "మాత్ర"]) assert(!all.includes(w), w);
});
