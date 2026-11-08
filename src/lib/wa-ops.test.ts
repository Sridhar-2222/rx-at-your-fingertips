import { expect, test } from "bun:test";
import { commandOf, handleOps, parseItems, type Ops, type Pending } from "./wa-ops";
import { parsePayload, processPayload, type BotStore } from "./wa-bot";

const APP = "https://rx-fingertip.lovable.app";
const ME = "919999999999";

function fakeOps(opts: { linked?: boolean; shops?: { business_id: string; shop_name: string; phone: string | null }[]; save?: "saved" | "not_configured" } = {}) {
  const state = {
    linked: opts.linked ?? true,
    pending: null as Pending | null,
    orders: [] as { biz: string; request: string; items: unknown }[],
    saved: [] as { media: string; kind: string }[],
    code: "123456",
  };
  const shops = opts.shops ?? [{ business_id: "b1", shop_name: "TEST Medicals", phone: "+91 90000 00001" }];
  let rid = 0;
  const ops: Ops = {
    async whoami() { return { linked: state.linked, first_name: state.linked ? "Ravi" : "" }; },
    async claimLink(_n, code) { if (code === state.code) { state.linked = true; return "linked"; } return "bad_code"; },
    async shopByCode(code) { return code === "UETJ9F6X" ? "Shop 33 (Pilot)" : null; },
    async unlink() { state.linked = false; return true; },
    async myShops() { if (!state.linked) throw new Error("not_linked"); return shops; },
    async submitPreorder(_n, biz, request, items) { state.orders.push({ biz, request, items }); },
    async getPending() { return state.pending; },
    async setPending(_n, p) { state.pending = p; },
    async clearPending() { state.pending = null; },
    async saveMedia(_n, media, _mime, kind) { if (opts.save === "not_configured") return "not_configured"; state.saved.push({ media, kind }); return "saved"; },
    newRequestId() { return `req-${++rid}`; },
  };
  return { ops, state };
}
const msg = (text: string, extra: object = {}) => ({ id: "m", from: ME, text, kind: "text", phoneNumberId: "p", ...extra });
const say = (o: Ops, text: string, extra: object = {}) => handleOps(msg(text, extra), "en", APP, o);

test("commands are recognised in English and Telugu", () => {
  expect(commandOf("LINK 123456")).toEqual({ t: "link", code: "123456" });
  expect(commandOf("link: 654321")).toEqual({ t: "link", code: "654321" });
  expect(commandOf("అవును")).toEqual({ t: "yes" });
  expect(commandOf("వద్దు")).toEqual({ t: "no" });
  expect(commandOf("ఆర్డర్ Dolo 650 x2")).toEqual({ t: "order", items: [{ name: "Dolo 650", qty: 2 }] });
  expect(commandOf("2")).toEqual({ t: "pick", n: 2 });
  expect(commandOf("what time do you open")).toEqual({ t: "other" });
});

test("order text: quantities in common shapes, max 20 items, nothing invented", () => {
  expect(parseItems("Dolo 650 x2, Pan 40 - 3\nCrocin\n2 strips Shelcal 500\n- Azee 500 (3)")).toEqual([
    { name: "Dolo 650", qty: 2 }, { name: "Pan 40", qty: 3 }, { name: "Crocin", qty: 1 }, { name: "Shelcal 500", qty: 2 }, { name: "Azee 500", qty: 3 },
  ]);
  expect(parseItems(Array.from({ length: 30 }, (_, i) => `Med ${i}`).join(",")).length).toBe(20);
  expect(parseItems(" , ,")).toEqual([]);
});

test("unlinked number: account actions only get link instructions; photos are not stored", async () => {
  const { ops, state } = fakeOps({ linked: false });
  expect(await say(ops, "ORDER Dolo 650")).toContain("/whatsapp-link");
  expect(await say(ops, "", { media: { id: "M1", mime: "image/jpeg", filename: null } })).toContain("/whatsapp-link");
  expect(state.pending).toBeNull();
  expect(state.saved).toEqual([]);
  expect(await say(ops, "hi")).toBeUndefined(); // base menu answers
});

test("linking: right code links and shows the menu; wrong code refused", async () => {
  const { ops, state } = fakeOps({ linked: false });
  expect(await say(ops, "LINK 000000")).toContain("wrong or expired");
  expect(state.linked).toBe(false);
  const r = await say(ops, "LINK 123456");
  expect(r).toContain("Linked ✅");
  expect(r).toContain("ORDER");
  expect(state.linked).toBe(true);
});

test("order with one shop: confirm first, YES sends once with a stable request id", async () => {
  const { ops, state } = fakeOps();
  const ask = await say(ops, "ORDER Dolo 650 x2, Pan 40");
  expect(ask).toContain("Send to TEST Medicals?");
  expect(ask).toContain("1. Dolo 650 × 2");
  expect(state.orders).toEqual([]);
  expect(await say(ops, "YES")).toContain("Sent to TEST Medicals ✅");
  expect(state.orders).toEqual([{ biz: "b1", request: "req-1", items: [{ name: "Dolo 650", qty: 2 }, { name: "Pan 40", qty: 1 }] }]);
  expect(await say(ops, "YES")).toContain("Nothing waiting");
  expect(state.orders.length).toBe(1);
});

test("order with several shops: pick a shop, then confirm; NO cancels", async () => {
  const { ops, state } = fakeOps({ shops: [{ business_id: "b1", shop_name: "TEST A", phone: null }, { business_id: "b2", shop_name: "TEST B", phone: null }] });
  expect(await say(ops, "ORDER Crocin")).toBe("Which shop?\n1 – TEST A\n2 – TEST B");
  expect(await say(ops, "5")).toContain("from 1 to 2");
  expect(await say(ops, "2")).toContain("Send to TEST B?");
  expect(await say(ops, "NO")).toBe("Cancelled.");
  expect(state.orders).toEqual([]);
});

test("order with no joined shop points to joining in the app", async () => {
  const { ops } = fakeOps({ shops: [] });
  expect(await say(ops, "ORDER Crocin")).toContain("/my-shops");
});

test("shop errors from the engine become plain messages", async () => {
  const { ops } = fakeOps();
  ops.submitPreorder = async () => { throw new Error("too_many_open"); };
  await say(ops, "ORDER Crocin");
  expect(await say(ops, "YES")).toContain("5 open requests");
});

test("photo/PDF: asks what it is, saves only after a choice, never to AI", async () => {
  const { ops, state } = fakeOps();
  const ask = await say(ops, "", { media: { id: "M9", mime: "image/jpeg", filename: null } });
  expect(ask).toContain("1 – Prescription");
  expect(ask).toContain("No AI reads it");
  expect(state.saved).toEqual([]);
  expect(await say(ops, "7")).toBe("Reply 1, 2 or 3.");
  expect(await say(ops, "1")).toContain("Saved to your vault");
  expect(state.saved).toEqual([{ media: "M9", kind: "prescription" }]);
  expect(state.pending).toBeNull();
});

test("unsupported files are refused; a failed save says so and points to the app", async () => {
  const { ops, state } = fakeOps({ save: "not_configured" });
  expect(await say(ops, "", { media: { id: "V1", mime: "video/mp4", filename: null } })).toContain("Only photos");
  expect(state.pending).toBeNull();
  await say(ops, "", { media: { id: "D1", mime: "application/pdf", filename: "r.pdf" } });
  expect(await say(ops, "2")).toContain("Could not save right now");
});

test("SHOP gives a WhatsApp link to the patient's own shop; UNLINK removes the link", async () => {
  const { ops, state } = fakeOps();
  expect(await say(ops, "SHOP")).toBe("TEST Medicals: https://wa.me/919000000001");
  expect(await say(ops, "UNLINK")).toContain("no longer linked");
  expect(state.linked).toBe(false);
});

test("bot passes media through and lets account actions answer; STOP still wins", async () => {
  const payload = { entry: [{ changes: [{ value: { metadata: { phone_number_id: "p" }, messages: [
    { id: "a", from: ME, type: "image", image: { id: "IMG1", mime_type: "image/jpeg" } },
    { id: "b", from: ME, type: "text", text: { body: "STOP" } },
  ] } }] }] };
  expect(parsePayload(payload).messages[0]!.media).toEqual({ id: "IMG1", mime: "image/jpeg", filename: null });
  const sent: string[] = [];
  const store: BotStore = { async claimEvent() { return true; }, async finishEvent() {}, async getContact() { return { opted_in: true, lang: "en" }; }, async upsertContact() {}, async recordOutbound() {}, async applyStatus() {} };
  const { ops } = fakeOps();
  await processPayload(payload, store, async (b) => { sent.push((b as { text: { body: string } }).text.body); return { id: null, status: "dry_run", error: null }; }, APP, (m, lang) => handleOps(m, lang, APP, ops));
  expect(sent[0]).toContain("1 – Prescription");
  expect(sent[1]).toContain("You will not get more messages");
});

test("ops logic matches the smooth-responder v6 copy", async () => {
  const a = await Bun.file(new URL("./wa-ops.ts", import.meta.url)).text();
  const b = await Bun.file(new URL("../../whatsapp/smooth-responder-v6/ops.ts", import.meta.url)).text();
  expect(a).toBe(b.replace('from "./bot.ts";', 'from "./wa-bot";'));
});

test("a shop code sent on WhatsApp gets the app join link (linked or not)", async () => {
  expect(commandOf("UETJ-9F6X")).toEqual({ t: "join", code: "UETJ9F6X" });
  expect(commandOf("join uetj9f6x")).toEqual({ t: "join", code: "UETJ9F6X" });
  expect(commandOf("medicine")).toEqual({ t: "other" });
  expect(commandOf("12345678")).toEqual({ t: "other" });
  const { ops } = fakeOps({ linked: false });
  expect(await say(ops, "UETJ-9F6X")).toBe(`To join Shop 33 (Pilot), tap this link and sign in:\n${APP}/join/UETJ9F6X`);
  expect(await say(ops, "ABCD-1234")).toBe("That shop code was not found. Ask the shop for the right code.");
});
