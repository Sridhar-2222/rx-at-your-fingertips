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
  expect(intentOf("1")).toBe("search");
  expect(replyFor("chemist", "en", "https://app.x")).toContain("https://app.x/roles/chemist");
  expect(replyFor("menu", "te", "https://app.x")).toContain("STOP");
});

test("alerts carry only short refs; status never downgrades", () => {
  expect(() => buildAlert("919999999999", "order_update", ["Paracetamol 650 for Ravi, fever"], "en")).toThrow();
  expect(buildAlert("919999999999", "bill_ready", ["B-102"], "te").template.name).toBe("bill_ready");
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

test("bot logic matches the smooth-responder v5 copy", async () => {
  const a = await Bun.file(new URL("./wa-bot.ts", import.meta.url)).text();
  const b = await Bun.file(new URL("../../whatsapp/smooth-responder-v5/bot.ts", import.meta.url)).text();
  expect(a).toBe(b);
});
