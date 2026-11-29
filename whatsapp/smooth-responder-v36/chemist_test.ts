import { assert, assertEquals, assertStringIncludes } from "jsr:@std/assert@1";
import { gstText, handleChem, lineOf, nextDue, parseAdd, parseCmd, todayText, type AddResult, type ChemOps, type ChemRaw, type ChemShop, type ChemState } from "./chemist.ts";
import type { Inbound, Out } from "./bot.ts";

const msg = (text: string, from = "919000000001"): Inbound => ({ id: "x", from, text, kind: "text", phoneNumberId: null });
const say = (r: Out[] | undefined) => (r ?? []).map((x) => x.text ?? "").join("\n");

// Hashes stand in for names, exactly as wa_chem_inputs sends them.
const H1 = "a".repeat(32), H2 = "b".repeat(32), H3 = "c".repeat(32), P1 = "d".repeat(32);
export function raw(o: Partial<ChemRaw> = {}): ChemRaw {
  return {
    name: "Sai Medicals", role: "chemist", today: "2026-11-29",
    stock: [
      { id: "s1", k: H1, quantity: 0, mrp: 30, expiry_date: "2027-05-01" },
      { id: "s2", k: H2, quantity: 4, mrp: 50, expiry_date: "2026-11-01" },
      { id: "s3", k: H3, quantity: 10, mrp: 20, expiry_date: "2027-01-15" },
    ],
    sales: [{ entry_id: "s1", qty: 6, moved_on: "2026-11-20" }, { entry_id: "s2", qty: 60, moved_on: "2026-11-25" }],
    orders: [
      { id: "o1", status: "requested", p: P1, created_at: "2026-11-29T03:00:00Z", updated_at: "2026-11-29T03:00:00Z" },
      { id: "o2", status: "requested", p: "", created_at: "2026-11-28T03:00:00Z", updated_at: "2026-11-28T03:00:00Z" },
    ],
    totals: { yesterday: 1200, weekAvg: 1000 },
    balances: [{ name: "Ravi Pharma Dist", outstanding: 18500, i_am: "chemist" }],
    money: { today: 450, month_sale: 32000, month_buy: 21000 },
    last_payment: { amount: 5000, paid_on: "2026-11-20", party: "Ravi Pharma Dist", i_am: "chemist" },
    ...o,
  };
}
const SHOP: ChemShop = { business_id: "b1", name: "Sai Medicals", kind: "chemist", role: "owner" };

function fake(o: { linked?: boolean; shops?: ChemShop[]; raw?: ChemRaw; staff?: { name: string; role: string }[] | "not_allowed"; add?: AddResult; busy?: boolean } = {}) {
  let st: ChemState | null = null;
  const made: string[] = []; const added: string[] = [];
  const ops: ChemOps = {
    appBase: "https://rx-fingertip.lovable.app/",
    async linked() { return o.linked ?? true; },
    async shops() { return o.shops ?? [SHOP]; },
    async data() { return o.raw ?? raw(); },
    async staff() { return o.staff ?? [{ name: "Sridhar", role: "owner" }, { name: "Anil", role: "staff" }]; },
    async addStaff(_n, _b, email, role) { added.push(`${email}:${role}`); return o.add ?? "added"; },
    async goCode(_n, path) { made.push(path); return "abcdefghijklmnopqrstuvwx"; },
    async state() { return st; },
    async setState(_n, s) { if (o.busy) return false; st = s; return true; },
    async clear() { st = null; },
    today() { return "2026-11-29"; },
  };
  return { ops, made, added, get st() { return st; } };
}

Deno.test("chem: words and shop numbers parse; other text does not", () => {
  assertEquals(parseCmd("TODAY"), { cmd: "today", shop: null });
  assertEquals(parseCmd("ఈరోజు పనులు"), { cmd: "today", shop: null });
  assertEquals(parseCmd("ఈ రోజు"), null); // also an answer when booking an auto for later
  assertEquals(parseCmd("money 2"), { cmd: "money", shop: 2 });
  assertEquals(parseCmd("బాకీలు"), { cmd: "dues", shop: null });
  assertEquals(parseCmd("gst"), { cmd: "gst", shop: null });
  assertEquals(parseCmd("today I am late"), null);
  assertEquals(parseCmd("2"), null);
  assertEquals(parseAdd("STAFF ADD Anil@Mail.com"), { email: "anil@mail.com", role: "staff" });
  assertEquals(parseAdd("staff add a@b.in ADMIN"), { email: "a@b.in", role: "admin" });
  assertEquals(parseAdd("staff add not-an-email"), null);
});

Deno.test("chem v36: TODAY tells only money, dues, yesterday and GST — no stock, expiry or customer items, no page", async () => {
  const f = fake();
  const r = await handleChem(msg("TODAY"), "en", f.ops);
  const t = say(r);
  assertStringIncludes(t, "Today's list — Sai Medicals");
  assertStringIncludes(t, "Yesterday's sales ₹1,200 (+20%");
  assertStringIncludes(t, "You owe ₹18,500 to 1 party");
  for (const gone of ["customer request", "out of stock", "expired", "expire", "seasonal", "run out", "page", "http"]) assert(!t.includes(gone), `still says ${gone}: ${t}`);
  for (const h of [H1, H2, H3, P1, "Ravi Pharma"]) assert(!t.includes(h), `leaked ${h}`);
  assertEquals(f.st, null); // no numbered step: nothing to open
  assertEquals(await handleChem(msg("1"), "en", f.ops), undefined);
  assertEquals(f.made, []);
});

Deno.test("chem: other text while the dues list waits clears it and is not ours", async () => {
  const f = fake({ raw: raw({ balances: [{ name: "P", outstanding: 10, i_am: "distributor" }] }) });
  await handleChem(msg("DUES"), "en", f.ops);
  assertEquals(await handleChem(msg("AUTO"), "en", f.ops), undefined);
  assertEquals(f.st, null);
  assertEquals(await handleChem(msg("1"), "en", f.ops), undefined);
});

Deno.test("chem: not linked, or linked without a shop → not ours (other steps and the menu go on)", async () => {
  assertEquals(await handleChem(msg("TODAY"), "en", fake({ linked: false }).ops), undefined);
  assertEquals(await handleChem(msg("TODAY"), "en", fake({ shops: [] }).ops), undefined);
  assertEquals(await handleChem(msg("hello"), "en", fake().ops), undefined);
});

Deno.test("chem: two shops → which shop? → the number runs it; MONEY 2 picks at once", async () => {
  const two: ChemShop[] = [SHOP, { business_id: "b2", name: "Sai Distributors", kind: "distributor", role: "owner" }];
  const f = fake({ shops: two });
  const r = await handleChem(msg("MONEY"), "en", f.ops);
  assertStringIncludes(say(r), "Which shop?");
  assertStringIncludes(say(r), "2. Sai Distributors");
  const r2 = await handleChem(msg("1"), "en", f.ops);
  assertStringIncludes(say(r2), "Sales today: ₹450");
  assertStringIncludes(say(r2), "This month's purchases: ₹21,000");
  assertStringIncludes(say(r2), "Last payment: ₹5,000 on 20 Nov 2026 (to Ravi Pharma Dist)");
  const f2 = fake({ shops: two });
  assertStringIncludes(say(await handleChem(msg("money 2"), "en", f2.ops)), "Money — Sai Medicals");
});

Deno.test("chem: DUES → a party that owes you gets a reminder to forward; one you owe is told in chat", async () => {
  const f = fake({ raw: raw({ role: "distributor", balances: [{ name: "Lakshmi Medicals", outstanding: 7200, i_am: "distributor" }, { name: "Big Supplier", outstanding: 900, i_am: "chemist" }] }) });
  const r = await handleChem(msg("DUES"), "en", f.ops);
  assertStringIncludes(say(r), "1. Lakshmi Medicals — ₹7,200 (to collect)");
  assertStringIncludes(say(r), "2. Big Supplier — ₹900 (you owe)");
  const r1 = await handleChem(msg("1"), "en", f.ops);
  assertEquals(r1!.length, 2);
  assertStringIncludes(r1![0]!.text!, "https://wa.me/?text=");
  assertEquals(r1![1]!.text, "🙏 Payment reminder from Sai Medicals: ₹7,200 is due. Please pay when you can. Thank you.");
  const r2 = say(await handleChem(msg("2"), "en", f.ops));
  assertStringIncludes(r2, "You owe Big Supplier ₹900");
  assert(!r2.includes("http"));
  assertEquals(f.made, []);
});

Deno.test("chem: STAFF only for owner/admin; STAFF ADD maps every answer", async () => {
  assertStringIncludes(say(await handleChem(msg("STAFF"), "en", fake().ops)), "2. Anil — staff");
  assertStringIncludes(say(await handleChem(msg("STAFF"), "te", fake({ staff: "not_allowed" }).ops)), "యజమాని లేదా అడ్మిన్");
  const f = fake();
  assertStringIncludes(say(await handleChem(msg("staff add anil@mail.com"), "en", f.ops)), "✅ Added");
  assertEquals(f.added, ["anil@mail.com:staff"]);
  assertStringIncludes(say(await handleChem(msg("staff add x@y.in"), "en", fake({ add: "user_not_found" }).ops)), "sign in once");
  assertStringIncludes(say(await handleChem(msg("staff add x@y.in admin"), "en", fake({ add: "not_allowed" }).ops)), "only the owner can add an admin");
});

Deno.test("chem: GST due dates roll to next month after the day passes", () => {
  assertEquals(nextDue("2026-11-29", 11), "2026-12-11");
  assertEquals(nextDue("2026-12-05", 11), "2026-12-11");
  assertEquals(nextDue("2026-12-21", 20), "2027-01-20");
  assertEquals(nextDue("2026-12-20", 20), "2026-12-20");
  const t = gstText(raw(), "2026-11-29", "en");
  assertStringIncludes(t, "GSTR-1: 11 Dec 2026 (in 12 days)");
  assertStringIncludes(t, "sales ₹32,000, purchases ₹21,000");
});

Deno.test("chem: an unknown list item is never told by its own words", () => {
  const l = lineOf({ id: "x", kind: "brand_new", area: "customers", level: "must", text: { en: "Dolo 650 for Ramesh", te: "Dolo 650" }, why: { en: "", te: "" } } as never, "en");
  assertEquals(l, null); // v36: anything not money, dues, yesterday or GST is not told at all
});

Deno.test("chem: rule 00 — no medicine, order or prescription word and no 'app' in any reply (te + en)", async () => {
  const bad = /medicin|tablet|prescri|\border|dose|మందు|ఆర్డర్|ప్రిస్క్రిప్షన్|\bapp\b|యాప్/i;
  for (const lang of ["te", "en"] as const) {
    for (const word of ["TODAY", "MONEY", "DUES", "STAFF", "GST", "staff add a@b.in", "1", "2"]) {
      for (const role of ["chemist", "distributor"] as const) {
        const f = fake({ raw: raw({ role, balances: [{ name: "P", outstanding: 10, i_am: "distributor" }, { name: "Q", outstanding: 10, i_am: "chemist" }] }) });
        await handleChem(msg(word === "1" || word === "2" ? "DUES" : "TODAY"), lang, f.ops);
        const said = say(await handleChem(msg(word), lang, f.ops)).replace(/https?:\/\/\S+/g, "");
        assert(!bad.test(said), `${role}/${lang}/${word}: ${said.match(bad)}`);
      }
    }
    assert(!bad.test(todayText(raw(), lang).text));
  }
});
