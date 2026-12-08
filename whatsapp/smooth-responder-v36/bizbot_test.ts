import { assert, assertEquals } from "jsr:@std/assert@1";
import type { Inbound, Out } from "./bot.ts";
import { bizOpen, handleBizBot, parseItem, type BizBotOps, type BizOrder, type BizRow, type BizState } from "./bizbot.ts";

const B = "0b6f9a3e-1111-4222-8333-444455556666";
const O1 = "aaaaaaaa-1111-4222-8333-444455556666";
const O2 = "bbbbbbbb-1111-4222-8333-444455556666";
function fake(rows: BizRow[], opts: { join?: string | null; orders?: BizOrder[] } = {}) {
  const calls: string[] = [];
  let state: BizState | null = null;
  const ops: BizBotOps = {
    appBase: "https://rx-fingertip.lovable.app",
    async mine() { return rows; },
    async summary() { return { name: rows[0]?.name ?? "", orders_today: 3, waiting: 2, new_customers: 1, received_today_paise: 120000, received_today_count: 2, items: 24, join_code: opts.join === undefined ? "ABCDEFGH" : opts.join }; },
    async addItem(_n, b, name, paise, photo) { calls.push(`add ${b} ${name} ${paise} ${photo}`); return "x"; },
    async orders() { return opts.orders ?? []; },
    async ready(_n, _b, o) { calls.push(`ready ${o}`); },
    async storePhoto(b, id) { calls.push(`photo ${id}`); return `${b}/p.jpg`; },
    async link() { return "https://rx-fingertip.lovable.app/go/CODE"; },
    async getState() { return state; },
    async setState(_n, s) { state = s; },
    async clearState() { state = null; },
  };
  return { ops, calls, st: () => state };
}
const msg = (text: string, media?: Inbound["media"]): Inbound => ({ id: "1", from: "919000012001", text, kind: media ? "image" : "text", phoneNumberId: null, media });
const shop: BizRow = { business_id: B, name: "Sri Sai Kirana", role: "owner", health: false };
const all = (o: Out[] | undefined | null) => JSON.stringify(o ?? []);

Deno.test("bizbot: parseItem takes the last number as the price", () => {
  assertEquals(parseItem("కంది పప్పు 1 కిలో 160"), { name: "కంది పప్పు 1 కిలో", paise: 16000 });
  assertEquals(parseItem("Rice 25 kg ₹1,450"), { name: "Rice 25 kg", paise: 145000 });
  assertEquals(parseItem("Oil 180rs"), { name: "Oil", paise: 18000 });
  assertEquals(parseItem("Groundnut oil"), { name: "Groundnut oil", paise: null });
  assertEquals(parseItem("160"), null);
});

Deno.test("bizbot: no business → null (the door's link answers); one business → summary button + menu", async () => {
  assertEquals(await bizOpen("9", "te", fake([]).ops), null);
  const f = fake([shop]);
  const out = (await bizOpen("9", "te", f.ops))!;
  assertEquals(out.length, 2);
  assert(out[0]!.cta?.url.endsWith("/go/CODE"));
  assert(out[0]!.text!.includes("నేడు: 3 ఆర్డర్లు · 2 వేచి ఉన్నాయి · 1 కొత్త కస్టమర్లు"));
  assertEquals(out[1]!.list!.rows.map((r) => r.id), ["biz.cat", "biz.ord", "biz.kh", "biz.sh", "biz.help"]);
  assertEquals(f.st()?.b, B);
});

Deno.test("bizbot: several businesses → pick one", async () => {
  const f = fake([shop, { ...shop, business_id: O1, name: "Second" }]);
  const out = (await bizOpen("9", "en", f.ops))!;
  assertEquals(out[0]!.list!.rows.length, 2);
  const picked = await handleBizBot(msg(`biz.p.${O1}`), "en", f.ops);
  assertEquals(f.st()?.b, O1);
  assert(all(picked).includes("Today:"));
});

Deno.test("bizbot: catalogue by text, and by photo then caption", async () => {
  const f = fake([shop]);
  await bizOpen("9", "te", f.ops);
  await handleBizBot(msg("biz.cat"), "te", f.ops);
  assertEquals(f.st()?.step, "item");
  const done = await handleBizBot(msg("కంది పప్పు 1 కిలో 160"), "te", f.ops);
  assertEquals(f.calls.at(-1), `add ${B} కంది పప్పు 1 కిలో 16000 null`);
  assert(all(done).includes("క్యాటలాగ్‌లో చేర్చాం") && all(done).includes("₹160") && all(done).includes("24"));
  assertEquals(f.st()?.step, undefined);
  await handleBizBot(msg("biz.cat"), "te", f.ops);
  const ask = await handleBizBot(msg("", { id: "M1", mime: "image/jpeg", filename: null }), "te", f.ops);
  assert(all(ask).includes("ఫోటో అందింది"));
  await handleBizBot(msg("Sugar 1 kg 52"), "te", f.ops);
  assertEquals(f.calls.at(-1), `add ${B} Sugar 1 kg 5200 ${B}/p.jpg`);
});

Deno.test("bizbot: a photo with a caption is one step; a PDF is refused", async () => {
  const f = fake([shop]);
  await bizOpen("9", "en", f.ops);
  await handleBizBot(msg("biz.cat"), "en", f.ops);
  const pdf = await handleBizBot(msg("", { id: "D", mime: "application/pdf", filename: "a.pdf" }), "en", f.ops);
  assert(all(pdf).includes("Photos only"));
  await handleBizBot(msg("", { id: "M2", mime: "image/png", filename: null, caption: "Tea 250 g 120" }), "en", f.ops);
  assertEquals(f.calls.at(-1), `add ${B} Tea 250 g 12000 ${B}/p.jpg`);
});

Deno.test("bizbot: orders show codes only; accepted ones get a ready button", async () => {
  const orders: BizOrder[] = [
    { id: O1, number: 5, status: "requested", lines: 2, total_paise: null, customer_code: "CU-3011" },
    { id: O2, number: 4, status: "accepted", lines: 3, total_paise: 45000, customer_code: "CU-2987" },
  ];
  const f = fake([shop], { orders });
  await bizOpen("9", "te", f.ops);
  const out = (await handleBizBot(msg("biz.ord"), "te", f.ops))!;
  assert(out[0]!.text!.includes("#5") && out[0]!.text!.includes("CU-3011") && out[0]!.text!.includes("₹450"));
  assert(out[0]!.cta);
  assertEquals(out[1]!.buttons!.map((b) => b.id), [`biz.r.${O2}`]);
  const r = await handleBizBot(msg(`biz.r.${O2}`), "te", f.ops);
  assertEquals(f.calls.at(-1), `ready ${O2}`);
  assert(all(r).includes("#4"));
});

Deno.test("bizbot: a health business never sees order lines in chat (rule 00)", async () => {
  const f = fake([{ ...shop, health: true }], { orders: [{ id: O1, number: 1, status: "accepted", lines: 1, total_paise: 100, customer_code: "CU-1" }] });
  await bizOpen("9", "en", f.ops);
  const out = (await handleBizBot(msg("biz.ord"), "en", f.ops))!;
  assertEquals(out.length, 1);
  assert(!out[0]!.text!.includes("CU-1") && !!out[0]!.cta);
  await handleBizBot(msg(`biz.r.${O1}`), "en", f.ops);
  assert(!f.calls.some((c) => c.startsWith("ready")));
  const sh = await handleBizBot(msg("biz.sh"), "en", f.ops);
  assert(!/order/i.test(all(sh)));
});

Deno.test("bizbot: share link for the owner only; khata shows today's money", async () => {
  const f = fake([shop]);
  await bizOpen("9", "en", f.ops);
  const sh = (await handleBizBot(msg("biz.sh"), "en", f.ops))!;
  assert(sh[1]!.cta!.url.endsWith("/customer-app/join/ABCDEFGH"));
  assert(!/\d{10}/.test(all(sh)));
  const kh = await handleBizBot(msg("biz.kh"), "en", f.ops);
  assert(all(kh).includes("₹1,200"));
  const staff = fake([{ ...shop, role: "staff" }], { join: null });
  await bizOpen("9", "en", staff.ops);
  assert(all(await handleBizBot(msg("biz.sh"), "en", staff.ops)).includes("Only the owner"));
});

Deno.test("bizbot: other messages are not ours", async () => {
  const f = fake([shop]);
  assertEquals(await handleBizBot(msg("hello"), "en", f.ops), undefined);
  assertEquals(await handleBizBot(msg("", { id: "X", mime: "image/jpeg", filename: null }), "en", f.ops), undefined);
  await bizOpen("9", "en", f.ops);
  assertEquals(await handleBizBot(msg("JOBS"), "en", f.ops), undefined);
});
