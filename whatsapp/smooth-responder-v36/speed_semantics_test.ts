// Failure-semantics tests for the speed changes (supervisor 7571213532): ordering, dedup, late write failure, STOP, durability.
import { assert, assertEquals } from "jsr:@std/assert@1";
import { processPayload, type BotStore } from "./bot.ts";

const payload = (id: string, from: string, text: string) => ({ entry: [{ changes: [{ value: { metadata: { phone_number_id: "1" }, messages: [{ id, from, type: "text", text: { body: text }, timestamp: "1792234791" }] } }] }] });
function rig(o: { contact?: { opted_in: boolean; lang: "te" | "en" } | null; upsertFails?: number; claim?: boolean } = {}) {
  const log: string[] = []; let fails = o.upsertFails ?? 0;
  const store: BotStore = {
    async claimEvent() { log.push("claim"); return o.claim ?? true; },
    async finishEvent(_i, _n, e) { log.push(e ? `finish:error:${e}` : "finish:ok"); },
    async getContact() { log.push("getContact"); return o.contact === undefined ? { opted_in: true, lang: "te" } : o.contact; },
    async upsertContact(_n, c) { log.push("upsert:" + JSON.stringify(c)); if (fails > 0) { fails--; throw new Error("db down"); } },
    async recordOutbound() { log.push("outbound"); },
    async applyStatus() {},
  };
  const send = async () => { log.push("send"); return { id: "w1", status: "sent", error: null }; };
  return { log, store, send, sends: () => log.filter((x) => x === "send").length };
}

Deno.test("existing contact: a failing contact write (after one retry) does not fail the event and does not cause a second reply", async () => {
  const r = rig({ upsertFails: 5 });
  await processPayload(payload("m1", "919000000001", "hi"), r.store, r.send, "https://app");
  assertEquals(r.sends(), 1);
  assert(r.log.includes("finish:ok"), r.log.join(","));
  assert(!r.log.some((x) => x.startsWith("finish:error")));
});

Deno.test("existing contact: one transient write failure is retried and the write lands", async () => {
  const r = rig({ upsertFails: 1 });
  await processPayload(payload("m1", "919000000001", "hi"), r.store, r.send, "https://app");
  assertEquals(r.log.filter((x) => x.startsWith("upsert:")).length, 2);
  assertEquals(r.sends(), 1);
});

Deno.test("first contact: consent write is awaited BEFORE the reply (a quick STOP afterwards cannot be overwritten)", async () => {
  const r = rig({ contact: null });
  await processPayload(payload("m1", "919000000002", "hi"), r.store, r.send, "https://app");
  assert(r.log.indexOf("upsert:" + JSON.stringify({ opted_in: true, lang: "te" })) < r.log.indexOf("send"), r.log.join(","));
});

Deno.test("first contact: a failing consent write fails the event before any reply (retryable, nothing sent)", async () => {
  const r = rig({ contact: null, upsertFails: 1 });
  let threw = false;
  try { await processPayload(payload("m1", "919000000002", "hi"), r.store, r.send, "https://app"); } catch { threw = true; }
  assert(threw); assertEquals(r.sends(), 0);
  assert(r.log.some((x) => x.startsWith("finish:error")));
});

Deno.test("STOP: opt-out is written before the confirmation, and the written value is opted_in=false", async () => {
  const r = rig();
  await processPayload(payload("m1", "919000000001", "STOP"), r.store, r.send, "https://app");
  const up = r.log.findIndex((x) => x.startsWith("upsert:") && x.includes('"opted_in":false'));
  assert(up >= 0 && up < r.log.indexOf("send"), r.log.join(","));
});

Deno.test("duplicate delivery: nothing is sent, and the speculative contact read is ignored", async () => {
  const r = rig({ claim: false });
  await processPayload(payload("m1", "919000000001", "hi"), r.store, r.send, "https://app");
  assertEquals(r.sends(), 0);
  assert(!r.log.some((x) => x.startsWith("upsert:")));
});

Deno.test("duplicate delivery: a failing speculative contact read does not surface", async () => {
  const r = rig({ claim: false });
  r.store.getContact = () => Promise.reject(new Error("boom"));
  await processPayload(payload("m1", "919000000001", "hi"), r.store, r.send, "https://app");
  assertEquals(r.sends(), 0);
});

Deno.test("opted-out contact is not messaged, and the event still finishes after the write settles", async () => {
  const r = rig({ contact: { opted_in: false, lang: "te" } });
  await processPayload(payload("m1", "919000000001", "hi"), r.store, r.send, "https://app");
  assertEquals(r.sends(), 0); assert(r.log.includes("finish:ok"));
});
