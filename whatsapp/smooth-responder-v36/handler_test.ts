import { assert, assertEquals } from "jsr:@std/assert@1";
import { handle, sha256Hex, type Deps } from "./handler.ts";
import { hmacHex, type BotStore } from "./bot.ts";
import type { ShopOps, ShopState } from "./shops.ts";

function fake() {
  const queue = new Map<number, { key: string; payload: unknown; status: string; attempts: number }>();
  const events = new Map<string, boolean>(); const contacts = new Map<string, { opted_in: boolean; lang: "te" | "en" }>();
  const out: { to: string; status: string; reply_to: string }[] = []; const inbox = new Set<string>(); const logs: string[] = [];
  const bg: Promise<unknown>[] = []; let seq = 0;
  const store: BotStore = {
    async claimEvent(id) { if (events.get(id)) return false; events.set(id, false); return true; },
    async finishEvent(id, _i, e) { events.set(id, !e); },
    async getContact(n) { return contacts.get(n) ?? null; },
    async upsertContact(n, c) { contacts.set(n, { opted_in: true, lang: "te", ...contacts.get(n), ...c }); },
    async recordOutbound(o) { out.push(o); },
    async applyStatus() {},
  };
  const deps: Deps = {
    store, background: (p) => bg.push(p), log: (e) => logs.push(e),
    async enqueue(key, payload) { for (const r of queue.values()) if (r.key === key) return "duplicate"; queue.set(++seq, { key, payload, status: "pending", attempts: 0 }); return { id: seq }; },
    async claim(id) { const r = queue.get(id); if (!r || r.status !== "pending") return null; r.status = "processing"; return { id, payload: r.payload, attempts: r.attempts }; },
    async pending() { return [...queue].filter(([, r]) => r.status === "pending").map(([i]) => i); },
    async finish(id) { queue.get(id)!.status = "done"; },
    async fail(id, a) { const r = queue.get(id)!; r.status = "pending"; r.attempts = a; },
    async archive(p) { for (const e of (p as any).entry) for (const c of e.changes) for (const m of c.value.messages ?? []) inbox.add(m.id); },
  };
  return { deps, queue, out, contacts, inbox, logs, settle: () => Promise.all(bg) };
}
const SECRET = "test-app-secret";
const envOf = (o: Record<string, string>) => (k: string) => o[k];
const ENV = envOf({ WHATSAPP_APP_SECRET: SECRET, WHATSAPP_VERIFY_TOKEN: "vt" });
const body = (id: string, text: string) => JSON.stringify({ entry: [{ changes: [{ value: { metadata: { phone_number_id: "1" }, messages: [{ id, from: "919000000001", type: "text", text: { body: text }, timestamp: "1792234791" }] } }] }] });
async function post(f: ReturnType<typeof fake>, raw: string, env = ENV, sig?: string | null) {
  const h: Record<string, string> = {};
  const s = sig === undefined ? "sha256=" + (await hmacHex(SECRET, raw)) : sig;
  if (s) h["x-hub-signature-256"] = s;
  const r = await handle(new Request("https://x/functions/v1/smooth-responder", { method: "POST", body: raw, headers: h }), f.deps, env);
  await f.settle(); return r.status;
}

Deno.test("GET challenge: right token echoes, wrong or missing token 403", async () => {
  const f = fake();
  const g = (t: string, env = ENV) => handle(new Request(`https://x/?hub.mode=subscribe&hub.verify_token=${t}&hub.challenge=987`), f.deps, env);
  const ok = await g("vt"); assertEquals([ok.status, await ok.text()], [200, "987"]);
  assertEquals((await g("nope")).status, 403);
  assertEquals((await g("vt", envOf({}))).status, 403);
});

Deno.test("missing app secret rejects POST (fail-closed)", async () => {
  const f = fake();
  assertEquals(await post(f, body("m1", "hi"), envOf({ WHATSAPP_VERIFY_TOKEN: "vt" })), 503);
  assertEquals(f.queue.size, 0);
});

Deno.test("unsigned and wrongly signed POSTs rejected, nothing stored", async () => {
  const f = fake();
  assertEquals(await post(f, body("m1", "hi"), ENV, null), 401);
  assertEquals(await post(f, body("m1", "hi"), ENV, "sha256=" + (await hmacHex("other", body("m1", "hi")))), 401);
  assertEquals(await post(f, body("m1", "hi"), ENV, "sha256=" + (await hmacHex(SECRET, body("m1", "hi") + " "))), 401);
  assertEquals(f.queue.size, 0);
});

Deno.test("valid hi: ACK, queued, archived, Telugu menu recorded as dry run (no live send)", async () => {
  const f = fake();
  assertEquals(await post(f, body("m1", "hi")), 200);
  assertEquals(f.queue.get(1)!.status, "done");
  assertEquals(f.inbox.has("m1"), true);
  assertEquals(f.out.length, 1); assertEquals(f.out[0].status, "dry_run");
});

Deno.test("duplicate webhook delivery processed once", async () => {
  const f = fake(); const raw = body("m1", "hi");
  await post(f, raw); assertEquals(await post(f, raw), 200);
  assertEquals(f.queue.size, 1); assertEquals(f.out.length, 1);
  assertEquals(f.logs.includes("duplicate_delivery"), true);
  // same message id in a different envelope still replies once
  await post(f, body("m1", "hi ")); assertEquals(f.out.length, 1);
});

Deno.test("STOP opts out; later messages get no reply; START opts back in", async () => {
  const f = fake();
  await post(f, body("m1", "STOP")); assertEquals(f.contacts.get("919000000001")!.opted_in, false); assertEquals(f.out.length, 1);
  await post(f, body("m2", "hi")); assertEquals(f.out.length, 1);
  await post(f, body("m3", "START")); assertEquals(f.contacts.get("919000000001")!.opted_in, true); assertEquals(f.out.length, 2);
});

Deno.test("live send stays off even with WA_LIVE_SEND unless recipient is allow-listed", async () => {
  const f = fake(); let called = 0; const orig = globalThis.fetch;
  globalThis.fetch = (() => { called++; return Promise.resolve(new Response('{"messages":[{"id":"x"}]}')); }) as typeof fetch;
  try {
    await post(f, body("m1", "hi"), envOf({ WHATSAPP_APP_SECRET: SECRET, WA_LIVE_SEND: "true", WHATSAPP_ACCESS_TOKEN: "t" }));
    assertEquals(called, 0); assertEquals(f.out[0].status, "dry_run");
  } finally { globalThis.fetch = orig; }
});

Deno.test("owner's reply list (wa_reply_ok) lets a number get live replies; a failing check stays dry run", async () => {
  const live = envOf({ WHATSAPP_APP_SECRET: SECRET, WA_LIVE_SEND: "true", WHATSAPP_ACCESS_TOKEN: "t" });
  let called = 0; const orig = globalThis.fetch;
  globalThis.fetch = (() => { called++; return Promise.resolve(new Response('{"messages":[{"id":"x"}]}')); }) as typeof fetch;
  try {
    const f = fake(); f.deps.replyOk = (n) => Promise.resolve(n === "919000000001");
    await post(f, body("m1", "hi"), live);
    assertEquals(called, 1); assertEquals(f.out[0].status, "accepted");
    const g = fake(); g.deps.replyOk = () => Promise.reject(new Error("db down"));
    await post(g, body("m1", "hi"), live);
    assertEquals(called, 1); assertEquals(g.out[0].status, "dry_run");
    const h = fake(); h.deps.replyOk = () => Promise.resolve(true);
    await post(h, body("m1", "hi"));   // WA_LIVE_SEND off: the list never turns sending on
    assertEquals(called, 1); assertEquals(h.out[0].status, "dry_run");
  } finally { globalThis.fetch = orig; }
});

Deno.test("v16 voice: a voice note is heard, echoed, then handled like typed words; unheard and LATER get one plain reply", async () => {
  const audio = (id: string) => JSON.stringify({ entry: [{ changes: [{ value: { metadata: { phone_number_id: "1" }, messages: [{ id, from: "919000000001", type: "audio", audio: { id: "AUD1", mime_type: "audio/ogg; codecs=opus" }, timestamp: "1792234791" }] } }] }] });
  const f = fake(); const seen: string[] = [];
  f.deps.voice = (m) => { seen.push(m.kind); return Promise.resolve(m.id === "v1" ? { heard: "నమస్తే", say: "0" } : m.id === "v2" ? { heard: "", say: "" } : { heard: "రేపు ఉదయం ఆటో", say: "LATER" }); };
  await post(f, audio("v1"));
  assertEquals(f.out.map((o) => o.reply_to), ["v1#heard", "v1"]);           // echo, then the menu for "0"
  await post(f, audio("v2"));
  assertEquals(f.out.filter((o) => o.reply_to.startsWith("v2")).length, 1); // only "could not hear"
  await post(f, audio("v3"));
  assertEquals(f.out.filter((o) => o.reply_to.startsWith("v3")).map((o) => o.reply_to), ["v3#heard", "v3"]); // echo + "later is coming soon"
  assertEquals(seen, ["audio", "audio", "audio"]);
  assertEquals(f.out.every((o) => o.status === "dry_run"), true);
});

Deno.test("v16 voice: opted-out numbers are not sent to the voice service", async () => {
  const f = fake(); let calls = 0;
  f.deps.voice = () => { calls++; return Promise.resolve({ heard: "x", say: "0" }); };
  await post(f, body("s1", "STOP"));
  await post(f, JSON.stringify({ entry: [{ changes: [{ value: { metadata: { phone_number_id: "1" }, messages: [{ id: "a1", from: "919000000001", type: "audio", audio: { id: "AUD2", mime_type: "audio/ogg" }, timestamp: "1792234791" }] } }] }] }));
  assertEquals(calls, 0);
});

Deno.test("processing failure keeps row pending for retry; logs contain no phone or text", async () => {
  const f = fake(); f.deps.archive = () => Promise.reject(new Error("db down"));
  assertEquals(await post(f, body("m1", "hi")), 200);
  assertEquals(f.queue.get(1)!.status, "pending"); assertEquals(f.queue.get(1)!.attempts, 1);
  assertEquals(f.logs.join(" ").includes("919000000001"), false);
});

Deno.test("event key is body hash", async () => { assertEquals((await sha256Hex("a")).length, 64); });

// Issue #9 cases: malformed headers, tampered bodies and exact raw-body handling.
async function postBytes(f: ReturnType<typeof fake>, raw: Uint8Array<ArrayBuffer>, sig: string) {
  const r = await handle(new Request("https://x/functions/v1/smooth-responder", { method: "POST", body: raw, headers: { "x-hub-signature-256": sig } }), f.deps, ENV);
  await f.settle(); return r.status;
}

Deno.test("malformed signature headers rejected, nothing stored", async () => {
  const f = fake(); const raw = body("m1", "hi"); const good = await hmacHex(SECRET, raw);
  for (const s of ["sha256=", "sha256=xyz", "sha1=" + good, good, "sha256=" + good.slice(0, 63), "sha256=" + good + "00", "sha256=" + good.replace(/[0-9a-f]/, "g"), "SHA256=" + good]) {
    assertEquals(await post(f, raw, ENV, s), 401, s);
  }
  assertEquals(f.queue.size, 0); assertEquals(f.out.length, 0);
});

Deno.test("uppercase hex of the correct signature is accepted", async () => {
  const f = fake(); const raw = body("m1", "hi");
  assertEquals(await post(f, raw, ENV, "sha256=" + (await hmacHex(SECRET, raw)).toUpperCase()), 200);
});

Deno.test("tampered body rejected: signature of the original does not cover a changed body", async () => {
  const f = fake(); const raw = body("m1", "hi"); const sig = "sha256=" + (await hmacHex(SECRET, raw));
  assertEquals(await post(f, raw.replace("919000000001", "919000000002"), ENV, sig), 401);
  assertEquals(await post(f, JSON.stringify(JSON.parse(raw), null, 1), ENV, sig), 401); // same JSON, different bytes
  assertEquals(f.queue.size, 0);
});

Deno.test("raw-body exactness: Telugu text signed as UTF-8 bytes is accepted and stored once", async () => {
  const f = fake(); const raw = body("m1", "నమస్కారం");
  const bytes = new TextEncoder().encode(raw);
  assertEquals(await postBytes(f, bytes, "sha256=" + (await hmacHex(SECRET, bytes))), 200);
  assertEquals(f.queue.size, 1);
});

Deno.test("raw-body exactness: invalid UTF-8 bytes rejected even with a valid signature over those bytes", async () => {
  const f = fake(); const bytes = new Uint8Array([...new TextEncoder().encode(body("m1", "hi")), 0xff]);
  assertEquals(await postBytes(f, bytes, "sha256=" + (await hmacHex(SECRET, bytes))), 400);
  assertEquals(f.queue.size, 0);
});

Deno.test("signature check runs before JSON parsing: unsigned junk gets 401, not 400", async () => {
  const f = fake();
  assertEquals(await post(f, "not json", ENV, null), 401);
  assertEquals(await post(f, "not json", ENV, "sha256=" + (await hmacHex(SECRET, "not json"))), 400);
});

Deno.test("logs never contain the app secret, signature or message text", async () => {
  const f = fake(); const raw = body("m1", "secret medicine text");
  await post(f, raw, ENV, "sha256=" + "0".repeat(64)); await post(f, raw);
  const l = f.logs.join(" ");
  for (const bad of [SECRET, "secret medicine text", await hmacHex(SECRET, raw), "919000000001"]) assertEquals(l.includes(bad), false, bad);
});

// ---- v6: account actions through the same webhook path ----
import type { Ops, Pending } from "./ops.ts";
function withOps(linked: boolean) {
  const f = fake();
  const st = { linked, pending: null as Pending | null, orders: 0, links: [] as string[], items: [] as unknown[], category: "" };
  const ops: Ops = {
    async whoami() { return { linked: st.linked, first_name: "Ravi" }; },
    async claimLink(_n, c) { st.links.push(c); if (c === "123456") { st.linked = true; return "linked"; } return "bad_code"; },
    async shopByCode(c) { return c === "UETJ9F6X" ? "Shop 33 (Pilot)" : null; },
    async unlink() { st.linked = false; return true; },
    async myShops() { return [{ business_id: "b1", shop_name: "TEST Medicals", phone: null }]; },
    async submitPreorder() { st.orders++; },
    async getPending() { return st.pending; },
    async setPending(_n, p) { st.pending = p; },
    async clearPending() { st.pending = null; },
    async saveMedia() { return "saved"; },
    newRequestId() { return "r1"; },
    async saveItems(_n, items) { if (!st.linked) throw new Error("not_linked"); st.items.push(...items); return { ids: items.map((_, i) => `i${i}`), duplicates: 0 }; },
    async setItemCategory(_n, ids, c) { st.category = c; return ids.length; },
  };
  f.deps.ops = ops;
  return { f, st };
}

Deno.test("v8: LINK works; ORDER + YES never place a medicine order on WhatsApp; replies stay dry-run", async () => {
  const { f, st } = withOps(false);
  await post(f, body("a1", "LINK 123456"));
  assertEquals(st.linked, true);
  await post(f, body("a2", "ORDER Dolo 650 x2"));
  assertEquals(st.pending, null);
  await post(f, body("a3", "YES"));
  assertEquals(st.orders, 0);
  assertEquals(f.out.length, 3);
  assertEquals(f.out.every((o) => o.status === "dry_run"), true);
});

Deno.test("v8: unlinked number ordering gets the app link, nothing pending, nothing ordered", async () => {
  const { f, st } = withOps(false);
  await post(f, body("b1", "ORDER Crocin"));
  assertEquals([st.pending, st.orders], [null, 0]);
  assertEquals(f.out.length, 1);
});

Deno.test("v6: STOP still opts out even for a linked number; later ORDER gets no reply", async () => {
  const { f, st } = withOps(true);
  await post(f, body("c1", "STOP"));
  await post(f, body("c2", "ORDER Crocin"));
  assertEquals(f.out.length, 1);
  assertEquals(st.pending, null);
});

// ---- v7: forward-to-save through the same signed webhook path ----
Deno.test("v7: a forwarded link from a linked number is saved, the category reply is applied, replies stay dry-run", async () => {
  const { f, st } = withOps(true);
  await post(f, body("v1", "Sugar tips https://youtu.be/abc"));
  assertEquals(st.items.length, 1);
  assertEquals(st.pending?.action, "item_category");
  await post(f, body("v2", "1"));
  assertEquals(st.category, "Medicine information");
  assertEquals(st.pending, null);
  assertEquals(f.out.length, 2);
  assertEquals(f.out.every((o) => o.status === "dry_run"), true);
});

Deno.test("v7: an unlinked number forwarding a link stores nothing", async () => {
  const { f, st } = withOps(false);
  await post(f, body("v3", "https://youtu.be/abc"));
  assertEquals([st.items.length, st.pending], [0, null]);
  assertEquals(f.out.length, 1);
});

// ---- v13: BharoSearch shops go first, before the Vault / app-link replies ----
Deno.test("v13: a shop owner's photo becomes a product (not a Store paper); a customer's shop word opens the shop", async () => {
  const { f, st } = withOps(true);
  const s = { state: null as ShopState | null, added: [] as string[], kept: 0 };
  const shops: ShopOps = {
    botNumber: "917842449808",
    async state() { return { shop: s.state, other: false }; },
    async setState(_n, x) { s.state = x; },
    async clearState() { s.state = null; },
    async me(n) { return n === "919000000001" ? { id: "s1", word: "LAKSHMI", name: "Lakshmi Silks", kind: "sarees", area: "Karimnagar", active: true } : null; },
    async create() { return "LAKSHMI"; },
    async keepPhoto() { s.kept++; return { media_id: "M1", expires: new Date(Date.now() + 29 * 86_400_000).toISOString(), check: "ok" }; },
    async addProduct(_n, _sec, name) { s.added.push(name); return "p1"; },
    async myProducts() { return []; },
    async hide() { return true; },
    async myRequests() { return []; },
    async shopByWord(w) { return w.toUpperCase() === "LAKSHMI" ? { id: "s1", word: "LAKSHMI", name: "Lakshmi Silks", kind: "sarees", area: null, owner_wa: "919000000001" } : null; },
    async sections() { return [{ section: "Silk", items: 1 }]; },
    async products() { return [{ id: "p1", name: "Pochampally silk", price_paise: 480000, wa_media_id: "M1", photo_path: null }]; },
    async request() { return { owner_wa: "919000000001", shop_name: "Lakshmi Silks", product: "Pochampally silk" }; },
    photoUrl(p) { return `https://db.x/${p}`; },
  };
  f.deps.shops = shops;
  const img = JSON.stringify({ entry: [{ changes: [{ value: { metadata: { phone_number_id: "1" }, messages: [{ id: "s-img", from: "919000000001", type: "image", image: { id: "IN1", mime_type: "image/jpeg", caption: "Pochampally silk 4800" }, timestamp: "1792234791" }] } }] }] });
  await post(f, img);
  assertEquals([s.kept, s.added], [1, ["Pochampally silk"]]);
  assertEquals(st.pending, null); // the Bharose Store "save as" step was not started
  s.state = null;
  const cust = JSON.stringify({ entry: [{ changes: [{ value: { metadata: { phone_number_id: "1" }, messages: [{ id: "s-word", from: "919000000077", type: "text", text: { body: "lakshmi" }, timestamp: "1792234791" }] } }] }] });
  await post(f, cust);
  // one heading + one photo + one "reply a number" line, all dry-run
  assertEquals(f.out.filter((o) => o.reply_to.startsWith("s-word")).length, 3);
  assertEquals(f.out.every((o) => o.status === "dry_run"), true);
});

Deno.test("v15: ride news route needs the database key; sends each news once, dry-run unless allowed", async () => {
  const f = fake();
  const key = "k".repeat(40);
  let handed = 0;
  f.deps.autoNews = async () => handed++ ? [] : [{ phoneNumberId: "1", news: { ride_id: "r1", phone: "918008365262", event: "CONFIRMED", ride_code: "4821",
    destination_name: "KAMAN", driver_name: "Sai", driver_name_te: null, auto_number: "TS02TEST01", driver_phone: "919885035970" } }];
  f.deps.newsKeyOk = async (k) => k === key;
  const env = envOf({ WHATSAPP_APP_SECRET: SECRET });
  const req = (h: string | null) => new Request("https://x/functions/v1/smooth-responder", { method: "POST", headers: h === null ? {} : { "x-auto-notify": h }, body: "{}" });
  assertEquals((await handle(req("wrong"), f.deps, env)).status, 403);
  assertEquals((await handle(req("short"), f.deps, env)).status, 403);
  assertEquals((await handle(req(null), f.deps, env)).status, 401);   // no news header → normal Meta path → bad signature
  assertEquals((await handle(req(key), f.deps, env)).status, 200);
  await f.settle();
  assertEquals(f.out.length, 1);
  assertEquals(f.out[0]!.status, "dry_run");
  assertEquals(f.out[0]!.reply_to, "auto:r1:CONFIRMED");
});

// ---- v18 scam guard ----
function counting() {
  let calls = 0;
  const ops = new Proxy({}, { get: () => () => { calls++; return Promise.reject(new Error("stub")); } }) as unknown as Ops;
  return { ops, calls: () => calls };
}

Deno.test("v18 guard: signal words go to the check (never the text); a flagged number gets no action and no message", async () => {
  const f = fake(); const seen: [string, string[]][] = []; const c = counting(); let heard = 0;
  f.deps.ops = c.ops;
  f.deps.voice = () => { heard++; return Promise.resolve(null); };
  f.deps.guard = { check: (n, s) => { seen.push([n, s]); return Promise.resolve("flagged"); }, held: () => Promise.resolve(true) };
  await post(f, body("m1", "share OTP and visit www.x-prize.com"));
  assertEquals(seen, [["919000000001", ["link", "otp", "money"]]]);
  assertEquals(c.calls(), 0);                         // no ride, shop, Seva or Bharose Store step started
  assertEquals(f.out.length, 0);                      // no reply is even attempted
  assertEquals(f.logs.includes("guard_held"), true);
  assertEquals(f.logs.join(" ").includes("OTP"), false);
  const audio = JSON.stringify({ entry: [{ changes: [{ value: { metadata: { phone_number_id: "1" }, messages: [{ id: "a1", from: "919000000001", type: "audio", audio: { id: "MEDIA1", mime_type: "audio/ogg" }, timestamp: "1792234791" }] } }] }] });
  await post(f, audio);
  assertEquals(heard, 0);                             // a held number's voice note is not sent to the voice service
});

Deno.test("v18 guard: an ok number runs as before; a failing check holds nothing; test numbers are not screened", async () => {
  const f = fake(); const c = counting(); let checks = 0;
  f.deps.ops = c.ops;
  f.deps.guard = { check: () => { checks++; return Promise.resolve("ok"); }, held: () => Promise.resolve(false) };
  await post(f, body("m1", "hi"));
  assertEquals(checks, 1); assertEquals(c.calls() > 0, true);   // the steps ran as before (the stub then failed the row)
  const g = fake();
  g.deps.guard = { check: () => Promise.reject(new Error("db down")), held: () => Promise.reject(new Error("db down")) };
  await post(g, body("m1", "hi"));
  assertEquals(g.out[0]!.status, "dry_run");
  assertEquals(g.logs.includes("guard_check_failed") && g.logs.includes("guard_held_failed"), true);
  const h = fake(); let hc = 0;
  h.deps.guard = { check: () => { hc++; return Promise.resolve("flagged"); }, held: () => Promise.resolve(false) };
  await post(h, body("m1", "www.test.com"), envOf({ WHATSAPP_APP_SECRET: SECRET, WA_TEST_RECIPIENTS: "919000000001" }));
  assertEquals(hc, 0); assertEquals(h.out[0]!.status, "dry_run");
});

Deno.test("v18 guard: a held number gets no live message even when allow-listed, and no ride news", async () => {
  let called = 0; const orig = globalThis.fetch;
  globalThis.fetch = (() => { called++; return Promise.resolve(new Response('{"messages":[{"id":"x"}]}')); }) as typeof fetch;
  try {
    const live = envOf({ WHATSAPP_APP_SECRET: SECRET, WA_LIVE_SEND: "true", WHATSAPP_ACCESS_TOKEN: "t", WA_TEST_RECIPIENTS: "919000000001,918008365262" });
    const f = fake();
    f.deps.guard = { check: () => Promise.resolve("ok"), held: (n) => Promise.resolve(n === "919000000001" || n === "918008365262") };
    await post(f, body("m1", "hi"), live);
    assertEquals(called, 0); assertEquals(f.out[0]!.status, "held");
    const key = "k".repeat(40); let handed = 0;
    f.deps.newsKeyOk = async (k) => k === key;
    f.deps.autoNews = async () => handed++ ? [] : [{ phoneNumberId: "1", news: { ride_id: "r9", phone: "918008365262", event: "CONFIRMED", ride_code: "4821",
      destination_name: "KAMAN", driver_name: "Sai", driver_name_te: null, auto_number: "TS02TEST01", driver_phone: "919885035970" } }];
    await handle(new Request("https://x/functions/v1/smooth-responder", { method: "POST", headers: { "x-auto-notify": key }, body: "{}" }), f.deps, live);
    await f.settle();
    assertEquals(called, 0); assertEquals(f.out.at(-1)!.status, "held");
  } finally { globalThis.fetch = orig; }
});

Deno.test("v36 role menus: a front-desk role opens its chat list; a row tap runs that chat word (no link)", async () => {
  const f = fake();
  const remembered: string[] = []; const asked: (string | null)[] = [];
  f.deps.rolemenu = {
    async remember(_n, role) { remembered.push(role); },
    async hasDesk() { return "yes"; },
    linkPage: "https://rx-fingertip.lovable.app/whatsapp-link",
  };
  f.deps.care = {
    async districts() { return ["Karimnagar"]; },
    async hospitals(d) { asked.push(d); return []; },
  };
  assertEquals(await post(f, body("r1", "1")), 200);
  assertEquals(remembered, ["patient"]);
  assertEquals(f.out.length, 1);
  const tap = JSON.stringify({ entry: [{ changes: [{ value: { metadata: { phone_number_id: "1" }, messages: [{ id: "r2", from: "919000000001", type: "interactive",
    interactive: { type: "list_reply", list_reply: { id: "rm.patient.1", title: "Hospital & ambulance" } }, timestamp: "1792234791" }] } }] }] });
  assertEquals(await post(f, tap), 200);
  assertEquals(f.out.length, 2); // the HOSPITALS answer (numbers + how to ask), no page
  assertEquals(await post(f, body("r3", "HOSPITALS Karimnagar")), 200);
  assertEquals(asked, ["Karimnagar"]);
  assertEquals(f.out.every((o) => o.status === "dry_run"), true);
  await post(f, body("r4", "hi"));
  assertEquals(remembered, ["patient"]);
});

Deno.test("v87 a wa.me link 'Hi Chemist AI' and the typed word both reach Chemist AI (one-time Rx Desk link); plain Hi does not", async () => {
  const f = fake();
  const asked: string[] = [];
  f.deps.chemai = {
    appBase: "https://rx-fingertip.lovable.app",
    async linked() { return true; },
    async shops() { return [{ business_id: "b1", name: "Test Medicals", kind: "chemist", role: "owner" }] as any; },
    async goCode(_n, path) { asked.push(path); return "abc123"; },
    async busy() { return false; },
  };
  for (const [id, t] of [["c1", "Hi Chemist AI"], ["c2", "హాయ్ మెడికల్ షాప్"], ["c3", "chemist"], ["c5", "RX desk"]] as const) {
    assertEquals(await post(f, body(id, t)), 200);
  }
  assertEquals(asked, ["/rx-desk", "/rx-desk", "/rx-desk", "/rx-desk"]);
  await post(f, body("c4", "hi"));
  assertEquals(asked.length, 4);
});

Deno.test("v104 one loop: the 💊 My chemist row, MY CHEMIST and 'My chemist.' all send ONE signed-in link to /my-shops", async () => {
  const listTap = (id: string) => JSON.stringify({ entry: [{ changes: [{ value: { metadata: { phone_number_id: "1" }, messages: [{ id, from: "919000000001", type: "interactive", interactive: { type: "list_reply", list_reply: { id: "hm.r.mychemist", title: "💊 My chemist" } } }] } }] }] });
  for (const raw of [listTap("c1"), body("c2", "MY CHEMIST"), body("c3", "My chemist."), body("c4", "నా కెమిస్ట్")]) {
    const f = fake(); const asked: string[] = [];
    f.deps.entry = { async get() { return null; }, async set() {} } as Deps["entry"];
    f.deps.jobLink = async (_n, path) => { asked.push(path); return "https://rx-fingertip.lovable.app/go/abc"; };
    // live always has services wired in; one harmless one switches the hook on here
    f.deps.jobs = { async page() { return null; }, async pages() { return []; } } as Deps["jobs"];
    assertEquals(await post(f, raw), 200);
    assertEquals(asked, ["/my-shops"], raw.slice(0, 80));
    assertEquals(f.out.length, 1);
  }
});

Deno.test("v105 VOICE TEST through the handler: text line + one audio, uploaded once", async () => {
  const f = fake(); let asked = 0;
  f.deps.jobs = { async page() { return null; }, async pages() { return []; } } as Deps["jobs"];
  f.deps.voiceClip = async () => { asked++; return "555444"; };
  assertEquals(await post(f, body("vt1", "VOICE TEST")), 200);
  assertEquals(asked, 1);
  assertEquals(f.out.length, 2);
});

Deno.test("universal entry: a brand-new number sends Hi → one native cta_url button to a signed-in /go link for the home", async () => {
  const live = envOf({ WHATSAPP_APP_SECRET: SECRET, WA_LIVE_SEND: "true", WHATSAPP_ACCESS_TOKEN: "t" });
  const sent: any[] = []; const orig = globalThis.fetch;
  globalThis.fetch = ((_u: string, init?: RequestInit) => { sent.push(JSON.parse(String(init?.body))); return Promise.resolve(new Response('{"messages":[{"id":"x"}]}')); }) as typeof fetch;
  try {
    const f = fake(); const asked: string[] = [];
    f.deps.replyOk = () => Promise.resolve(true);
    f.deps.entry = { get: () => Promise.resolve(null), set: () => Promise.resolve() };
    f.deps.jobLink = (n, path) => { asked.push(`${n} ${path}`); return Promise.resolve("https://rx-fingertip.lovable.app/go/NEWuser123"); };
    await post(f, body("m1", "Hi"), live);
    assertEquals(asked, [], "Hi never calls the link maker (no account creation)");
    assertEquals(sent.length, 1);
    assertEquals(sent[0].interactive.type, "cta_url");
    assertEquals(sent[0].interactive.action.parameters, { display_text: "భరోసే AI తెరవండి", url: "https://rx-fingertip.lovable.app/screens" });
    assertEquals(/https?:/.test(sent[0].interactive.body.text), false);
    // Even if the link maker would fail, Hi does not use it: the same public button.
    const g = fake(); g.deps.replyOk = () => Promise.resolve(true);
    g.deps.entry = { get: () => Promise.resolve(null), set: () => Promise.resolve() };
    g.deps.jobLink = () => Promise.reject(new Error("db down"));
    await post(g, body("m2", "hi"), live);
    assertEquals(sent[1].interactive.action.parameters.url, "https://rx-fingertip.lovable.app/screens");
  } finally { globalThis.fetch = orig; }
});

// v108 (owner approval 9 Dec 2026): full pipeline through handle() for the Temple row id and devotee words.
Deno.test("v108 entry: hm.r.devotee and temple words answer ONE page button first (new, stale-state and registered numbers); Pujari/STOP/invites untouched", async () => {
  const live = envOf({ WHATSAPP_APP_SECRET: SECRET, WA_LIVE_SEND: "true", WHATSAPP_ACCESS_TOKEN: "t" });
  const sent: any[] = []; const orig = globalThis.fetch;
  globalThis.fetch = ((_u: string, init?: RequestInit) => { sent.push(JSON.parse(String(init?.body))); return Promise.resolve(new Response('{"messages":[{"id":"x"}]}')); }) as typeof fetch;
  const SIGNED = "https://rx-fingertip.lovable.app/temple/go/abc";
  const PUB = "https://rx-fingertip.lovable.app/temple/space";
  const run = async (u: any, text: string, webLink: () => Promise<string | null> = async () => SIGNED) => {
    const f = fake(); f.deps.replyOk = () => Promise.resolve(true);
    const saved: any[] = [];
    f.deps.temple = { user: async () => u, saveUser: async (_n: string, p: any) => { saved.push(p); }, webLink } as any;
    const before = sent.length;
    await post(f, body("t" + sent.length + text.length, text), live);
    return { msgs: sent.slice(before), saved };
  };
  const reg = (extra: any = {}) => ({ phone_e164: "919000000001", display_name: "A", role: "devotee", language: "te", state: null, state_data: {}, registered_at: "2026-12-01T00:00:00Z", last_at: null, ...extra });
  try {
    // new number: tapping the row or typing the plural -> one public button, no registration question
    for (const t of ["hm.r.devotee", "దేవాలయాలు", "temple"]) {
      const r = await run(null, t);
      assertEquals(r.msgs.length, 1, t);
      assertEquals(r.msgs[0].interactive.type, "cta_url", t);
      assertEquals(r.msgs[0].interactive.action.parameters.url, PUB, t);
    }
    // stale registration step: only that step is cleared
    const st = await run({ ...reg({ registered_at: null, state: "reg_name", display_name: "Asha" }) }, "hm.r.devotee");
    assertEquals(st.msgs.length, 1); assertEquals(st.msgs[0].interactive.action.parameters.url, PUB);
    assertEquals(st.saved, [{ state: null }]);
    // registered number: existing signed-in button, still one message
    for (const t of ["hm.r.devotee", "దేవాలయాలు", "SANATANA"]) {
      const r = await run(reg(), t);
      assertEquals(r.msgs.length, 1, t);
      assertEquals(r.msgs[0].interactive.type, "cta_url", t);
      assertEquals(r.msgs[0].interactive.action.parameters.url, SIGNED, t);
    }
    // signed-in link cannot be made: public button, never an error or list
    const fb = await run(reg(), "hm.r.devotee", async () => null);
    assertEquals(fb.msgs.length, 1); assertEquals(fb.msgs[0].interactive.action.parameters.url, PUB);
    // a registered number in the middle of a temple step keeps it when it TYPES a word, but the row tap still wins
    const mid = await run(reg({ state: "w_bless" }), "hm.r.devotee");
    assertEquals(mid.msgs[0].interactive.action.parameters.url, SIGNED);
    // Pujari word and invite codes are not answered by the devotee button
    for (const t of ["TEMPLE SCREEN", "PUJARI", "TD-ABC123"]) {
      const r = await run(null, t);
      assertEquals(r.msgs.some((m) => m.interactive?.action?.parameters?.url === PUB), false, t);
    }
  } finally { globalThis.fetch = orig; }
});

// v108 regression (supervisor 7555761200): Hi must give exactly ONE cta_url "Open Bharose AI" to /screens, never the Work card,
// on fresh, returning (saved role), Work-role (waiting jobs step) and stale-registration numbers; explicit WORK still shows the card.
Deno.test("v108 Hi regression: fresh / returning / Work-role / stale registration -> one cta_url to /screens, no Work card; WORK unchanged", async () => {
  const live = envOf({ WHATSAPP_APP_SECRET: SECRET, WA_LIVE_SEND: "true", WHATSAPP_ACCESS_TOKEN: "t" });
  const sent: any[] = []; const orig = globalThis.fetch;
  globalThis.fetch = ((_u: string, init?: RequestInit) => { sent.push(JSON.parse(String(init?.body))); return Promise.resolve(new Response('{"messages":[{"id":"x"}]}')); }) as typeof fetch;
  const LINK = "https://rx-fingertip.lovable.app/go/ABC";
  const cases: Record<string, (f: ReturnType<typeof fake>) => void> = {
    fresh: () => {},
    returning: (f) => { f.deps.entry = { get: async () => ({ service: "jobs", role: "jobseeker" }), set: async () => {} } as any; },
    workRole: (f) => { f.deps.drivers = {} as any; f.deps.waJobs = { state: async () => ({ st: "waiting_name" }) } as any; f.deps.hj = { state: async () => ({ hj: "x" }) } as any; },
    staleReg: (f) => { f.deps.temple = { user: async () => ({ phone_e164: "919000000001", state: "reg_name", state_data: {}, registered_at: null, display_name: null, role: "watcher", language: "te", last_at: null }), saveUser: async () => {} } as any; },
  };
  try {
    let i = 0;
    for (const [name, setup] of Object.entries(cases)) {
      for (const txt of ["Hi", "hello", "హాయ్"]) {
        const f = fake(); f.deps.replyOk = () => Promise.resolve(true);
        if (!f.deps.entry) f.deps.entry = { get: async () => null, set: async () => {} };
        let made = 0; f.deps.jobLink = async (_n, path) => { made++; return `${LINK}?p=${path}`; };
        setup(f);
        const before = sent.length;
        await post(f, body(`h${++i}`, txt), live);
        const got = sent.slice(before);
        assertEquals(got.length, name === "x" ? 0 : 1, `${name}/${txt}: exactly one message`);
        assertEquals(got[0].interactive.type, "cta_url", `${name}/${txt}`);
        assertEquals(got[0].interactive.action.parameters.url, "https://rx-fingertip.lovable.app/screens", `${name}/${txt}`);
        assertEquals(made, 0, `${name}/${txt}: link maker not called`);
        assertEquals(got[0].interactive.action.parameters.display_text.length <= 20, true);
        assertEquals(JSON.stringify(got[0]).includes("button\":{\"buttons"), false);
      }
    }
    // public URL regardless of the link maker
    const g = fake(); g.deps.replyOk = () => Promise.resolve(true);
    g.deps.entry = { get: async () => null, set: async () => {} }; g.deps.jobLink = async () => null;
    const b = sent.length; await post(g, body("hf", "Hi"), live);
    assertEquals(sent.slice(b).length, 1); assertEquals(sent[b].interactive.action.parameters.url, "https://rx-fingertip.lovable.app/screens");
    // explicit WORK still shows the Work card (reply buttons)
    const w = fake(); w.deps.replyOk = () => Promise.resolve(true); w.deps.entry = { get: async () => null, set: async () => {} };
    const c = sent.length; await post(w, body("hw", "WORK"), live);
    assertEquals(sent[c].interactive.type, "button");
  } finally { globalThis.fetch = orig; }
});

// v108 sequential checks (supervisor 7556205902): Hi is a fresh navigation entry; the stale jobs step is neither deleted nor able to hijack a later role tap.
Deno.test("v108 sequence: Hi → home → different role is not hijacked by a stale jobs step; Hi → JOBS still resumes; nothing deleted", async () => {
  const live = envOf({ WHATSAPP_APP_SECRET: SECRET, WA_LIVE_SEND: "true", WHATSAPP_ACCESS_TOKEN: "t" });
  const sent: any[] = []; const orig = globalThis.fetch;
  globalThis.fetch = ((_u: string, init?: RequestInit) => { sent.push(JSON.parse(String(init?.body))); return Promise.resolve(new Response('{"messages":[{"id":"x"}]}')); }) as typeof fetch;
  const calls: string[] = [];
  const stub = (name: string, st: any) => new Proxy({ state: async () => st } as any, { get: (t, k: string) => k in t ? t[k] : async (...a: any[]) => { calls.push(`${name}.${k}`); return null; } });
  const mk = () => {
    const f = fake(); f.deps.replyOk = () => Promise.resolve(true);
    f.deps.entry = { get: async () => null, set: async () => {} };
    f.deps.jobLink = async (_n, path) => `https://rx-fingertip.lovable.app/go/Z?p=${path}`;
    f.deps.drivers = {} as any; f.deps.waJobs = stub("waJobs", { st: "waiting_name" }); f.deps.hj = stub("hj", null);
    return f;
  };
  const urlOf = (m: any) => m?.interactive?.action?.parameters?.url as string | undefined;
  try {
    const f = mk(); let n = 0; const step = async (t: string) => { const b = sent.length; await post(f, body(`q${++n}`, t), live); return sent.slice(b); };
    const hi = await step("Hi");
    assertEquals(hi.length, 1); assertEquals(urlOf(hi[0]), "https://rx-fingertip.lovable.app/screens");
    assertEquals(calls.filter((c) => /clear|reset|delete|end/i.test(c)), [], "Hi deletes no step");
    // different role after Hi: employer door answers with its own page, not the stale step
    const emp = await step("ent.j.e");
    assertEquals(emp.length, 1); assert(/p=\/work|go\/Z/.test(urlOf(emp[0]) ?? ""), "employer link");
    // explicit JOBS with the stale step waiting keeps resuming that step (never the home button)
    const jobs = await step("JOBS");
    assertEquals(jobs.some((m) => urlOf(m)?.endsWith("p=/screens")), false, "JOBS does not become the home button");
  } finally { globalThis.fetch = orig; }
});
