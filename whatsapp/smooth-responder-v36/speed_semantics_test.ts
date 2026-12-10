// Failure-semantics tests for the speed changes (supervisor 7571213532): ordering, dedup, late write failure, STOP, durability.
import { assert, assertEquals } from "jsr:@std/assert@1";
import { processPayload, type BotStore } from "./bot.ts";
import { processRow, type Deps } from "./handler.ts";

const payload = (id: string, from: string, text: string) => ({ entry: [{ changes: [{ value: { metadata: { phone_number_id: "1" }, messages: [{ id, from, type: "text", text: { body: text }, timestamp: "1792234791" }] } }] }] });
function rig(o: { contact?: { opted_in: boolean; lang: "te" | "en" } | null; upsertFails?: number; claim?: boolean } = {}) {
  const log: string[] = []; const intents: string[] = []; let fails = o.upsertFails ?? 0;
  const store: BotStore = {
    async claimEvent() { log.push("claim"); return o.claim ?? true; },
    async finishEvent(_i, n, e) { intents.push(n); log.push(e ? `finish:error:${e}` : "finish:ok"); },
    async getContact() { log.push("getContact"); return o.contact === undefined ? { opted_in: true, lang: "te" } : o.contact; },
    async upsertContact(_n, c) { log.push("upsert:" + JSON.stringify(c)); if (fails > 0) { fails--; throw new Error("db down"); } },
    async recordOutbound() { log.push("outbound"); },
    async applyStatus() {},
  };
  const send = async () => { log.push("send"); return { id: "w1", status: "sent", error: null }; };
  return { log, intents, store, send, sends: () => log.filter((x) => x === "send").length };
}

Deno.test("existing contact: a failing contact write (after one retry) does not fail the event and does not cause a second reply", async () => {
  const r = rig({ upsertFails: 5 });
  await processPayload(payload("m1", "919000000001", "hi"), r.store, r.send, "https://app");
  assertEquals(r.sends(), 1);
  assert(r.log.includes("finish:ok"), r.log.join(","));
  assert(!r.log.some((x) => x.startsWith("finish:error")));
  assert(r.intents.some((i) => i.endsWith("+contact_write_failed")), "the failed write must be visible on the event: " + r.intents.join(","));
});

Deno.test("existing contact: one transient write failure is retried and the write lands", async () => {
  const r = rig({ upsertFails: 1 });
  await processPayload(payload("m1", "919000000001", "hi"), r.store, r.send, "https://app");
  assertEquals(r.log.filter((x) => x.startsWith("upsert:")).length, 2);
  assertEquals(r.sends(), 1);
});

Deno.test("first contact: consent write is awaited BEFORE the reply and is create-only (ifAbsent)", async () => {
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

Deno.test("first contact consent write is create-only (ifAbsent), so an existing row is never overwritten", async () => {
  const r = rig({ contact: null }); let opts: unknown = "unset";
  const inner = r.store.upsertContact; r.store.upsertContact = (n, c, o) => { opts = o; return inner(n, c, o); };
  await processPayload(payload("m1", "919000000002", "hi"), r.store, r.send, "https://app");
  assertEquals(opts, { ifAbsent: true });
});

// A table with the real semantics: ifAbsent inserts only when no row exists; other writes merge into the row.
function table() {
  const rows = new Map<string, { opted_in: boolean; lang: "te" | "en" }>(); const log: string[] = [];
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const store: BotStore = {
    async claimEvent() { return true; }, async finishEvent() {}, async recordOutbound() {}, async applyStatus() {},
    async getContact(n) { await sleep(5); return rows.get(n) ?? null; },
    async upsertContact(n, c, o) { await sleep(o?.ifAbsent ? 20 : 1); if (o?.ifAbsent && rows.has(n)) { log.push("skipped"); return; } rows.set(n, { opted_in: true, lang: "te", ...rows.get(n), ...c } as never); },
  };
  return { rows, log, store };
}
Deno.test("concurrent first-contact Hi and STOP from a new number: the number ends opted out, whichever lands first", async () => {
  for (const hiFirst of [true, false]) {
    const t = table(); const send = async () => ({ id: "w", status: "sent", error: null });
    const hi = processPayload(payload("h1", "919000000003", "hi"), t.store, send, "https://app");
    const stop = () => processPayload(payload("s1", "919000000003", "STOP"), t.store, send, "https://app");
    if (hiFirst) { await Promise.all([hi, stop()]); } else { const s = stop(); await new Promise((r) => setTimeout(r, 0)); await Promise.all([s, hi]); }
    assertEquals(t.rows.get("919000000003")?.opted_in, false, `hiFirst=${hiFirst}`);
  }
});

function rowDeps(o: { archiveFails?: boolean; guardMs?: number } = {}) {
  const log: string[] = []; let release = () => {};
  const row = { id: 1, payload: payload("m1", "919000000004", "hi"), attempts: 0 };
  const store: BotStore = { async claimEvent() { return true; }, async finishEvent() {}, async getContact() { return { opted_in: true, lang: "te" }; }, async upsertContact() {}, async recordOutbound() { log.push("outbound"); }, async applyStatus() {} };
  const deps = {
    store, background: () => {}, log: () => {},
    async enqueue() { return { id: 1 }; }, async claim() { return row; }, async pending() { return []; },
    async finish() { log.push("finish"); }, async fail(_i: number, _a: number, e: string) { log.push("fail:" + e); },
    async archive() { log.push("archive:start"); await new Promise((r) => setTimeout(r, 15)); if (o.archiveFails) throw new Error("archive_down"); log.push("archive:end"); },
    guard: { async check() { log.push("guard:start"); await new Promise((r) => setTimeout(r, o.guardMs ?? 15)); log.push("guard:end"); return "ok"; }, async held() { return false; } },
  } as unknown as Deps;
  return { deps, log, release };
}
const penv = (k: string) => ({ WHATSAPP_ACCESS_TOKEN: "", APP_PUBLIC_URL: "https://app" } as Record<string, string>)[k];

Deno.test("processRow: archive and held-check start together and both finish before any reply", async () => {
  const r = rowDeps();
  await processRow(1, r.deps, penv);
  const L = r.log;
  assert(L.indexOf("guard:start") < L.indexOf("archive:end") && L.indexOf("archive:start") < L.indexOf("guard:end"), "not concurrent: " + L.join(","));
  assert(L.indexOf("archive:end") < L.indexOf("outbound") && L.indexOf("guard:end") < L.indexOf("outbound"), L.join(","));
});

Deno.test("processRow: an archive failure sends no reply and fails the row for retry", async () => {
  const r = rowDeps({ archiveFails: true });
  await processRow(1, r.deps, penv).catch(() => {});
  assert(!r.log.includes("outbound"), r.log.join(","));
  assert(r.log.some((x) => x.startsWith("fail:")), r.log.join(","));
});

// ---- Supervisor 7574571389: races, held-check failure, crash after acceptance, label observability ----

Deno.test("STOP committed between the speculative read and the send: the in-flight reply is NOT suppressed (documented residual); the number stays opted out and the NEXT message sends nothing", async () => {
  const rows = new Map<string, { opted_in: boolean; lang: "te" | "en" }>([["919000000005", { opted_in: true, lang: "te" }]]);
  const sent: string[] = [];
  const store: BotStore = {
    async claimEvent() { return true; }, async finishEvent() {}, async recordOutbound() {}, async applyStatus() {},
    async getContact(n) { return rows.get(n) ?? null; },
    async upsertContact(n, c) { rows.set(n, { opted_in: true, lang: "te", ...rows.get(n), ...c } as never); },
  };
  const send = async () => { sent.push("send"); return { id: "w", status: "sent", error: null }; };
  const hi = processPayload(payload("h1", "919000000005", "hi"), store, send, "https://app");
  rows.set("919000000005", { opted_in: false, lang: "te" }); // STOP lands after the read was started
  await hi;
  // Honest result: the in-flight message was decided on the earlier read. This is the same window the old sequential code had (read -> send).
  assertEquals(rows.get("919000000005")?.opted_in, false);
  const before = sent.length;
  await processPayload(payload("h2", "919000000005", "hi"), store, send, "https://app");
  assertEquals(sent.length, before, "a later message after STOP must send nothing");
});

Deno.test("existing contact: concurrent messages from one number each send once and neither fails", async () => {
  const r = rig();
  await Promise.all([1, 2, 3].map((i) => processPayload(payload("c" + i, "919000000006", "hi"), r.store, r.send, "https://app")));
  assertEquals(r.sends(), 3);
  assertEquals(r.log.filter((x) => x === "finish:ok").length, 3);
});

Deno.test("existing contact: STOP and a lang write racing do not fail either event", async () => {
  const t = table(); t.rows.set("919000000007", { opted_in: true, lang: "te" });
  const send = async () => ({ id: "w", status: "sent", error: null });
  await Promise.all([
    processPayload(payload("a", "919000000007", "hi"), t.store, send, "https://app"),
    processPayload(payload("b", "919000000007", "STOP"), t.store, send, "https://app"),
  ]);
  assert(t.rows.has("919000000007"));
});

Deno.test("held-check: a failing guard.check or held() lookup is logged and does not silence the bot or fail the row", async () => {
  const r = rowDeps();
  (r.deps as unknown as { guard: unknown }).guard = { async check() { throw new Error("guard_down"); }, async held() { throw new Error("guard_down"); } };
  const logs: string[] = []; (r.deps as unknown as { log: (s: string) => void }).log = (s: string) => { logs.push(s); };
  await processRow(1, r.deps, penv);
  assert(logs.includes("guard_check_failed"), logs.join(","));
  assert(r.log.includes("finish") && !r.log.some((x) => x.startsWith("fail:")), r.log.join(","));
});

Deno.test("crash after acceptance, before durable completion: the event fails and a retry re-sends (at-least-once, NOT exactly-once)", async () => {
  const r = rig(); let finishThrows = true; const orig = r.store.finishEvent;
  r.store.finishEvent = async (...a) => { if (finishThrows) { finishThrows = false; throw new Error("crash"); } return orig(...a); };
  let threw = false;
  try { await processPayload(payload("m9", "919000000001", "hi"), r.store, r.send, "https://app"); } catch { threw = true; }
  assert(threw); assertEquals(r.sends(), 1);
  // Retry of the same event (claim released by the failed finish): sends again. Documented residual; safe recovery = idempotent, non-transactional replies only.
  await processPayload(payload("m9", "919000000001", "hi"), r.store, r.send, "https://app");
  assertEquals(r.sends(), 2);
});

Deno.test("label observability: +contact_write_failed is carried to finishEvent's intent argument and absent when the write succeeds", async () => {
  const bad = rig({ upsertFails: 9 }); await processPayload(payload("m1", "919000000001", "hi"), bad.store, bad.send, "https://app");
  const good = rig(); await processPayload(payload("m2", "919000000001", "hi"), good.store, good.send, "https://app");
  assert(bad.intents.every((i) => i.endsWith("+contact_write_failed")), bad.intents.join(","));
  assert(good.intents.every((i) => !i.includes("contact_write_failed")), good.intents.join(","));
});

// ---- Ambiguous acceptance: durable send ledger (quarantine instead of blind resend) ----
function ledgerRig() {
  const rows = new Map<string, string>(); const r = rig();
  r.store.outbound = {
    async begin(k) { const v = rows.get(k); if (v === undefined) { rows.set(k, "sending"); return "new"; } return v === "sending" ? "sending" : "sent"; },
    async done(k, _id, st) { rows.set(k, st === "sent" ? "sent" : "sending"); },
  };
  return { rows, ...r };
}
Deno.test("ledger: normal send is begun, sent once, and marked sent", async () => {
  const r = ledgerRig();
  await processPayload(payload("m1", "919000000001", "hi"), r.store, r.send, "https://app");
  assertEquals(r.sends(), 1); assertEquals(r.rows.get("m1:0"), "sent");
});
Deno.test("ledger: crash after acceptance before finish -> retry sends nothing new (no duplicate)", async () => {
  const r = ledgerRig(); let boom = true; const orig = r.store.finishEvent;
  r.store.finishEvent = async (...a) => { if (boom) { boom = false; throw new Error("crash"); } return orig(...a); };
  try { await processPayload(payload("m2", "919000000001", "hi"), r.store, r.send, "https://app"); } catch { /* crash */ }
  await processPayload(payload("m2", "919000000001", "hi"), r.store, r.send, "https://app");
  assertEquals(r.sends(), 1, r.log.join(","));
});
Deno.test("ledger: attempt that died mid-send (row stays 'sending') is quarantined on retry, not re-sent", async () => {
  const r = ledgerRig(); r.rows.set("m3:0", "sending");
  await processPayload(payload("m3", "919000000001", "hi"), r.store, r.send, "https://app");
  assertEquals(r.sends(), 0);
});
Deno.test("no ledger configured: behaviour unchanged (still sends)", async () => {
  const r = rig();
  await processPayload(payload("m4", "919000000001", "hi"), r.store, r.send, "https://app");
  assertEquals(r.sends(), 1);
});
