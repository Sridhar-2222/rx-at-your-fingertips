import { expect, test } from "bun:test";
import { buildAlert, hmacHex, intentOf, nextStatus, processPayload, replyFor, verifyChallenge, verifySignature, type BotStore } from "./wa-bot";

test("GET challenge echoes only with the right token", () => {
  const q = (t: string) => new URLSearchParams({ "hub.mode": "subscribe", "hub.verify_token": t, "hub.challenge": "12345" });
  expect(verifyChallenge(q("secret"), "secret")).toBe("12345");
  expect(verifyChallenge(q("wrong"), "secret")).toBeNull();
  expect(verifyChallenge(q("secret"), undefined)).toBeNull();
});

test("POST signature must match app secret", async () => {
  const body = '{"a":1}';
  const sig = "sha256=" + (await hmacHex("appsec", body));
  expect(await verifySignature(body, sig, "appsec")).toBe(true);
  expect(await verifySignature(body + " ", sig, "appsec")).toBe(false);
  expect(await verifySignature(body, null, "appsec")).toBe(false);
});

test("hi opens menu, STOP opts out, numbers deep-link", () => {
  expect(intentOf("Hi")).toBe("menu");
  expect(intentOf("STOP")).toBe("stop");
  expect(intentOf("1")).toBe("patient");
  expect(intentOf("7")).toBe("search");
  expect(intentOf("6")).toBe("business");
  expect(replyFor("chemist", "en", "https://app.x")).toContain("https://app.x/roles/chemist");
  expect(replyFor("menu", "te", "https://app.x")).toContain("STOP");
});

test("alerts carry only short refs; status never downgrades", () => {
  expect(() => buildAlert("919999999999", "app_notice", ["Paracetamol 650 for Ravi, fever"], "en")).toThrow();
  expect(buildAlert("919999999999", "app_notice", ["B-102"], "te").template.name).toBe("app_notice");
  expect(nextStatus("read", "sent")).toBe("read");
  expect(nextStatus("sent", "delivered")).toBe("delivered");
});

function memStore() {
  const ev = new Map<string, boolean>(); const contacts = new Map<string, { opted_in: boolean; lang: "te" | "en" }>(); const out: unknown[] = [];
  const s: BotStore = {
    async claimEvent(id) { if (ev.get(id)) return false; ev.set(id, false); return true; },
    async finishEvent(id, _i, err) { ev.set(id, !err); },
    async getContact(n) { return contacts.get(n) ?? null; },
    async upsertContact(n, c) { contacts.set(n, { opted_in: true, lang: "te", ...contacts.get(n), ...c }); },
    async recordOutbound(o) { out.push(o); },
    async applyStatus() {},
  };
  return { s, contacts, out };
}
const msg = (id: string, text: string) => ({ entry: [{ changes: [{ value: { metadata: { phone_number_id: "1" }, messages: [{ id, from: "919000000001", type: "text", text: { body: text } }] } }] }] });
const dry = async () => ({ id: null, status: "dry_run", error: null });

test("duplicate deliveries reply once; opted-out users get no menu", async () => {
  const { s, contacts, out } = memStore();
  await processPayload(msg("m1", "hi"), s, dry, "https://a");
  await processPayload(msg("m1", "hi"), s, dry, "https://a");
  expect(out.length).toBe(1);
  await processPayload(msg("m2", "stop"), s, dry, "https://a");
  expect(contacts.get("919000000001")?.opted_in).toBe(false);
  await processPayload(msg("m3", "hi"), s, dry, "https://a");
  expect(out.length).toBe(2);
});

test("bot logic matches the smooth-responder v12 copy", async () => {
  const a = await Bun.file(new URL("./wa-bot.ts", import.meta.url)).text();
  const b = await Bun.file(new URL("../../whatsapp/smooth-responder-v18/bot.ts", import.meta.url)).text();
  expect(a).toBe(b);
});

test("v10 front desk: one question, a number gives the right app page and the group is remembered", async () => {
  const menu = replyFor("menu", "en", "https://app.x")!;
  expect(menu).toContain("Who are you?");
  expect(menu).not.toMatch(/medicine|prescription|order/i);
  expect(replyFor("hospital", "te", "https://app.x")).toContain("https://app.x/roles/hospital");
  expect(replyFor("business", "en", "https://app.x")).toContain("https://app.x/business-app");
  const saved: unknown[] = [];
  const store: BotStore = { async claimEvent() { return true; }, async finishEvent() {}, async getContact() { return { opted_in: true, lang: "en" }; }, async upsertContact(_n, c) { saved.push(c); }, async recordOutbound() {}, async applyStatus() {} };
  const payload = { entry: [{ changes: [{ value: { metadata: { phone_number_id: "p" }, messages: [{ id: "x", from: "919000000001", type: "text", text: { body: "2" } }] } }] }] };
  const sent: string[] = [];
  await processPayload(payload, store, async (b) => { sent.push((b as { text: { body: string } }).text.body); return { id: null, status: "dry_run", error: null }; }, "https://app.x");
  expect(sent[0]).toContain("/roles/chemist");
  expect(saved.some((c) => (c as { segment?: string }).segment === "chemist")).toBe(true);
});

test("DEMO and D1–D4 give the demo shop in both languages", () => {
    expect(intentOf("demo")).toBe("demo");
    expect(intentOf("DEMO")).toBe("demo");
    expect(intentOf("d1")).toBe("demo_1");
    expect(intentOf("D 4")).toBe("demo_4");
    expect(intentOf("d5")).toBe("unknown");
    expect(replyFor("demo", "te", "https://x")).toContain("లక్ష్మి సిల్క్స్");
    expect(replyFor("demo_1", "en", "https://x")).toContain("Pochampally");
    expect(replyFor("demo_4", "en", "https://x")).toContain("owner");
  });
test("demo words skip the linked-number actions", async () => {
    const sent: unknown[] = [];
    const store = { claimEvent: async () => true, finishEvent: async () => {}, getContact: async () => ({ opted_in: true, lang: "en" as const }), upsertContact: async () => {}, recordOutbound: async () => {}, applyStatus: async () => {} };
    const ops = async () => "Bharose Store reply";
    const payload = { entry: [{ changes: [{ value: { metadata: { phone_number_id: "1" }, messages: [{ id: "m1", from: "919000000000", type: "text", text: { body: "DEMO" } }] } }] }] };
    await processPayload(payload, store, async (b) => { sent.push(b); return { id: "w", status: "accepted", error: null }; }, "https://x", ops);
    expect(JSON.stringify(sent[0])).toContain("Lakshmi Silks");
  });

test("v12 hospital demo: HDEMO and H1–H5", () => {
  expect(intentOf("HDEMO")).toBe("hdemo");
  expect(intentOf("h3")).toBe("hdemo_3");
  expect(intentOf("h6")).toBe("unknown");
  expect(replyFor("hdemo", "en", "https://x")).toContain("Sri Sai Hospital");
  expect(replyFor("hdemo_5", "te", "https://x")).toContain("108");
});
