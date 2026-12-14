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
  await post(f, body("m1", "parcel"));   // a non-menu word still runs the service steps (v133: "stock" is now a Bharose Pharma word)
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
  // v133: the chemist words open Bharose Pharma (no Rx Desk link is made); RX DESK still makes its one-time Rx Desk link.
  for (const [id, t] of [["c1", "Hi Chemist AI"], ["c2", "హాయ్ మెడికల్ షాప్"], ["c3", "chemist"], ["c5", "RX desk"]] as const) {
    assertEquals(await post(f, body(id, t)), 200);
  }
  assertEquals(asked, ["/rx-desk"]);
  assertEquals(f.out.length >= 4, true);   // every word still got a reply (Bharose Pharma; Rx Desk for RX desk)
  await post(f, body("c4", "hi"));
  assertEquals(asked.length, 1);
});

Deno.test("shop status: MY CHEMIST asks the joined shops' hours once, after the link, and still sends ONE reply", async () => {
  const f = fake(); const asked: string[] = []; const hoursFor: string[] = [];
  f.deps.entry = { async get() { return null; }, async set() {} } as Deps["entry"];
  f.deps.jobLink = async (_n, path) => { asked.push(path); return "https://rx-fingertip.lovable.app/go/abc"; };
  f.deps.shopHours = async (n) => { hoursFor.push(n); return [{ shop_name: "Mega Pharmacy", open_24x7: true, opens: null, closes: null, closed_days: [], now_state: null, now_until: null }]; };
  f.deps.jobs = { async page() { return null; }, async pages() { return []; } } as Deps["jobs"];
  assertEquals(await post(f, body("sh1", "MY CHEMIST")), 200);
  assertEquals(asked, ["/my-shops"]);
  assertEquals(hoursFor.length, 1);
  assertEquals(f.out.length, 1);
  // a failing lookup never blocks the link
  const g = fake();
  g.deps.entry = f.deps.entry; g.deps.jobLink = f.deps.jobLink; g.deps.jobs = f.deps.jobs;
  g.deps.shopHours = async () => { throw new Error("down"); };
  assertEquals(await post(g, body("sh2", "MY CHEMIST")), 200);
  assertEquals(g.out.length, 1);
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

Deno.test("v107 X1: the Business door is ONE link for everyone; v102's chat menu (catalogue, orders, khata) never runs", async () => {
  const tap = (id: string, bid: string) => JSON.stringify({ entry: [{ changes: [{ value: { metadata: { phone_number_id: "1" }, messages: [{ id, from: "919000000001", type: "interactive", interactive: { type: "button_reply", button_reply: { id: bid, title: "x" } } }] } }] }] });
  const img = (id: string) => JSON.stringify({ entry: [{ changes: [{ value: { metadata: { phone_number_id: "1" }, messages: [{ id, from: "919000000001", type: "image", image: { id: "IMG9", mime_type: "image/jpeg", caption: "Dolo 650 30" }, timestamp: "1792234791" }] } }] }] });
  // a linked owner of a business that registered as a kirana (the bypass the owner asked us to close)
  const cases: [string, string, boolean][] = [
    ["card button", tap("b1", "ent.b"), false],
    ["Hi list row", JSON.stringify({ entry: [{ changes: [{ value: { metadata: { phone_number_id: "1" }, messages: [{ id: "b2", from: "919000000001", type: "interactive", interactive: { type: "list_reply", list_reply: { id: "hm.r.business", title: "🏪 Business" } } }] } }] }] }), false],
    ["old menu button: khata", tap("b3", "biz.kh"), false],
    ["old menu button: orders", tap("b4", "biz.ord"), false],
    ["old menu button: catalogue", tap("b5", "biz.cat"), false],
    ["catalogue step left waiting + medicine words in text", body("b6", "Dolo 650 30"), true],
    ["catalogue step left waiting + photo with medicine caption", img("b7"), true],
  ];
  for (const [what, raw, waiting] of cases) {
    const f = fake(); const asked: string[] = []; const touched: string[] = []; let cleared = 0;
    f.deps.entry = { async get() { return null; }, async set() {} } as Deps["entry"];
    f.deps.jobLink = async (_n, path) => { asked.push(path); return "https://rx-fingertip.lovable.app/go/abc"; };
    f.deps.jobs = { async page() { return null; }, async pages() { return []; } } as Deps["jobs"];
    f.deps.bizbot = {
      appBase: "https://rx-fingertip.lovable.app",
      async mine() { touched.push("mine"); return [{ business_id: "11111111-1111-1111-1111-111111111111", name: "Sri Sai Kirana", role: "owner", health: false }]; },
      async summary() { touched.push("summary"); return null as any; },
      async addItem() { touched.push("addItem"); return "x"; },
      async orders() { touched.push("orders"); return []; },
      async ready() { touched.push("ready"); },
      async storePhoto() { touched.push("storePhoto"); return null; },
      async link() { touched.push("link"); return null; },
      async getState() { return waiting ? { b: "11111111-1111-1111-1111-111111111111", step: "item" } as any : null; },
      async setState() { touched.push("setState"); },
      async clearState() { cleared++; },
    } as Deps["bizbot"];
    assertEquals(await post(f, raw), 200, what);
    assertEquals(asked, ["/business-app"], what);
    assertEquals(touched, [], what + ": no chat-menu function may run");
    assertEquals(f.out.length, 2, what + ": the link + the v128 tools buttons (fixed text)");
    assertEquals(cleared, waiting ? 1 : 0, what);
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

Deno.test("owner 10 Dec 2026: a brand-new number sends Hi → one native list with every role (not only the jobs doors)", async () => {
  const live = envOf({ WHATSAPP_APP_SECRET: SECRET, WA_LIVE_SEND: "true", WHATSAPP_ACCESS_TOKEN: "t" });
  const sent: any[] = []; const orig = globalThis.fetch;
  globalThis.fetch = ((_u: string, init?: RequestInit) => { sent.push(JSON.parse(String(init?.body))); return Promise.resolve(new Response('{"messages":[{"id":"x"}]}')); }) as typeof fetch;
  try {
    const f = fake(); const asked: string[] = [];
    f.deps.replyOk = () => Promise.resolve(true);
    f.deps.entry = { get: () => Promise.resolve(null), set: () => Promise.resolve() };
    f.deps.jobLink = (n, path) => { asked.push(`${n} ${path}`); return Promise.resolve("https://rx-fingertip.lovable.app/go/NEWuser123"); };
    await post(f, body("m1", "Hi"), live);
    assertEquals(asked, []); // no link is made just for saying Hi
    assertEquals(sent.length, 1);
    assertEquals(sent[0].interactive.type, "list");
    const ids = sent[0].interactive.action.sections.flatMap((s: any) => s.rows.map((r: any) => r.id));
    for (const id of ["hm.r.worker", "hm.r.job", "hm.r.needworker", "hm.r.employer", "hm.r.business", "hm.sos"]) assert(ids.includes(id), id); // v125 work menu
  } finally { globalThis.fetch = orig; }
});


Deno.test("fast entry: Hi and 0 bypass legacy service state; Temple tap opens public page without registration", async () => {
  const f = fake();
  let oldCalls = 0;
  f.deps.entry = {
    get: async () => { oldCalls++; throw new Error("legacy entry must not run"); },
    set: async () => { oldCalls++; throw new Error("legacy entry must not run"); },
  };
  const sent: any[] = [];
  const orig = globalThis.fetch;
  globalThis.fetch = (async (_url, init) => {
    sent.push(JSON.parse(String(init?.body)));
    return new Response('{"messages":[{"id":"fast"}]}');
  }) as typeof fetch;
  const live = envOf({ WHATSAPP_APP_SECRET: SECRET, WA_LIVE_SEND: "true", WHATSAPP_ACCESS_TOKEN: "t", WA_TEST_RECIPIENTS: "919000000001" });
  try {
    f.deps.replyOk = async () => true;
    await post(f, body("fast-hi", "Hi"), live);
    await post(f, body("fast-menu", "0"), live);
    const tap = JSON.stringify({ entry: [{ changes: [{ value: { metadata: { phone_number_id: "1" }, messages: [{ id: "fast-temple", from: "919000000001", type: "interactive", interactive: { type: "list_reply", list_reply: { id: "hm.r.devotee", title: "Temple" } } }] } }] }] });
    await post(f, tap, live);
    assertEquals(oldCalls, 0);
    assertEquals(sent.length, 3);
    for (const msg of sent.slice(0, 2)) {
      assertEquals(msg.interactive.type, "list");
      assert(msg.interactive.action.sections[0].rows.some((r: { id: string }) => r.id === "hm.r.worker"));
    }
    assertEquals(sent[2].interactive.type, "cta_url");
    assertEquals(sent[2].interactive.action.parameters.url, "https://rx-fingertip.lovable.app/temple/space");
    await post(f, body("fast-stop", "STOP"), live);
    await post(f, body("fast-after-stop", "Hi"), live);
    assertEquals(sent.length, 4);
  } finally { globalThis.fetch = orig; }
});


Deno.test("fast Temple entry: registered member keeps signed link; stale signup opens public screen", async () => {
  const f = fake();
  let registered = true;
  let links = 0;
  let reads = 0;
  f.deps.temple = {
    user: async () => {
      reads++;
      return registered ? { registered_at: "2026-12-01T00:00:00Z", state: "reg_name" } : { registered_at: null, state: "reg_name" };
    },
    webLink: async (_n: string, path: string) => {
      assertEquals(path, "space");
      links++;
      return "https://rx-fingertip.lovable.app/temple/space?c=0123456789abcdef01234567";
    },
  } as unknown as Deps["temple"];
  const sent: any[] = [];
  const orig = globalThis.fetch;
  globalThis.fetch = (async (_url, init) => {
    sent.push(JSON.parse(String(init?.body)));
    return new Response('{"messages":[{"id":"temple"}]}');
  }) as typeof fetch;
  const live = envOf({ WHATSAPP_APP_SECRET: SECRET, WA_LIVE_SEND: "true", WHATSAPP_ACCESS_TOKEN: "t" });
  f.deps.replyOk = async () => true;
  try {
    await post(f, body("temple-signed", "Hi Temple"), live);
    registered = false;
    await post(f, body("temple-stale", "Hi Temple"), live);
    assertEquals(reads, 2);
    assertEquals(links, 1);
    assertEquals(sent.length, 2);
    assertEquals(sent[0].interactive.action.parameters.url, "https://rx-fingertip.lovable.app/temple/space?c=0123456789abcdef01234567");
    assertEquals(sent[1].interactive.action.parameters.url, "https://rx-fingertip.lovable.app/temple/space");
  } finally { globalThis.fetch = orig; }
});


Deno.test("fast entry guard order: Hi still passes the v18 check, skips the legacy steps, and a duplicate id is answered once", async () => {
  const f = fake(); const c = counting(); let checks = 0;
  f.deps.ops = c.ops;
  f.deps.guard = { check: () => { checks++; return Promise.resolve("ok"); }, held: () => Promise.resolve(false) };
  await post(f, body("dup-1", "hi"));
  await post(f, body("dup-1", "hi"));
  assertEquals(checks >= 1, true);      // the guard ran before the early branch
  assertEquals(c.calls(), 0);           // Hi never touched the legacy service steps
  assertEquals(f.out.length, 1);        // the second delivery of the same message id is deduplicated
});


Deno.test("fast Temple entry: a slow or failing role log never stalls it; a failing signed link falls back to the public page only; a held number gets nothing", async () => {
  const f = fake();
  f.deps.roleLog = () => new Promise(() => {}); // never resolves
  f.deps.temple = {
    user: async () => ({ registered_at: "2026-12-01T00:00:00Z", state: "ready" }),
    webLink: async () => { throw new Error("link service down"); },
  } as unknown as Deps["temple"];
  const sent: any[] = [];
  const orig = globalThis.fetch;
  globalThis.fetch = (async (_url, init) => { sent.push(JSON.parse(String(init?.body))); return new Response('{"messages":[{"id":"t"}]}'); }) as typeof fetch;
  const live = envOf({ WHATSAPP_APP_SECRET: SECRET, WA_LIVE_SEND: "true", WHATSAPP_ACCESS_TOKEN: "t" });
  try {
    f.deps.replyOk = async () => true;
    await post(f, body("tl-1", "Hi Temple"), live);
    assertEquals(sent.length, 1);
    assertEquals(sent[0].interactive.action.parameters.url, "https://rx-fingertip.lovable.app/temple/space");
    assertEquals(sent[0].interactive.action.parameters.display_text, "Temple తెరవండి");
  } finally { globalThis.fetch = orig; }
});

Deno.test("fast Temple entry: a synchronous role-log throw and a hanging user lookup still open the public page", async () => {
  const f = fake();
  f.deps.roleLog = () => { throw new Error("sync boom"); };
  f.deps.temple = { user: () => new Promise(() => {}), webLink: async () => "https://x/never" } as unknown as Deps["temple"];
  const sent: any[] = [];
  const orig = globalThis.fetch;
  globalThis.fetch = (async (_u, init) => { sent.push(JSON.parse(String(init?.body))); return new Response('{"messages":[{"id":"t"}]}'); }) as typeof fetch;
  const live = envOf({ WHATSAPP_APP_SECRET: SECRET, WA_LIVE_SEND: "true", WHATSAPP_ACCESS_TOKEN: "t" });
  try {
    f.deps.replyOk = async () => true;
    const t0 = Date.now();
    await post(f, body("sync-1", "Hi Temple"), live);
    for (let i = 0; i < 40 && sent.length === 0; i++) await new Promise((r) => setTimeout(r, 100)); // lookups are bounded at 1.5 s
    assertEquals(sent.length, 1);
    assertEquals(sent[0].interactive.action.parameters.url, "https://rx-fingertip.lovable.app/temple/space");
    assertEquals(Date.now() - t0 < 4000, true); // bounded, not stuck
  } finally { globalThis.fetch = orig; }
});

Deno.test("fast entry: a STOP-held number gets nothing from Hi, 0 or the Temple tap", async () => {
  const sent: any[] = [];
  const orig = globalThis.fetch;
  globalThis.fetch = (async (_u, init) => { sent.push(JSON.parse(String(init?.body))); return new Response('{"messages":[{"id":"h"}]}'); }) as typeof fetch;
  const live = envOf({ WHATSAPP_APP_SECRET: SECRET, WA_LIVE_SEND: "true", WHATSAPP_ACCESS_TOKEN: "t" });
  try {
    for (const [i, w] of ["Hi", "0", "Hi Temple"].entries()) {
      const f = fake(); f.deps.replyOk = async () => true;
      f.deps.guard = { check: () => Promise.resolve("ok"), held: () => Promise.resolve(true) };
      await post(f, body(`held-${i}`, w), live);
    }
    assertEquals(sent.length, 0);
  } finally { globalThis.fetch = orig; }
});

Deno.test("fast entry: 0, Menu and మెనూ open the role list; another role's tap is NOT taken by the early branch", async () => {
  const sent: any[] = [];
  const orig = globalThis.fetch;
  globalThis.fetch = (async (_url, init) => { sent.push(JSON.parse(String(init?.body))); return new Response('{"messages":[{"id":"m"}]}'); }) as typeof fetch;
  const live = envOf({ WHATSAPP_APP_SECRET: SECRET, WA_LIVE_SEND: "true", WHATSAPP_ACCESS_TOKEN: "t" });
  try {
    for (const [i, w] of ["0", "Menu", "మెనూ"].entries()) {
      const f = fake(); f.deps.replyOk = async () => true;
      await post(f, body(`menu-${i}`, w), live);
    }
    assertEquals(sent.length, 3);
    for (const m of sent) assertEquals(m.interactive.type, "list");
    // a chemist tap is not taken by the Temple early branch
    const f = fake(); const c = counting(); f.deps.ops = c.ops; f.deps.replyOk = async () => true;
    const tap = JSON.stringify({ entry: [{ changes: [{ value: { metadata: { phone_number_id: "1" }, messages: [{ id: "chem-tap", from: "919000000001", type: "interactive", interactive: { type: "list_reply", list_reply: { id: "hm.r.chemist", title: "Chemist" } } }] } }] }] });
    await post(f, tap, live);
    const temple = sent.slice(3).filter((m) => String(m.interactive?.action?.parameters?.url ?? "").includes("/temple/space"));
    assertEquals(temple.length, 0); // the chemist tap never gets the Temple button
  } finally { globalThis.fetch = orig; }
});

Deno.test("shop hours page: the page answer reaches the shop-hours module through the handler", async () => {
  const f = fake();
  const sent: string[] = [];
  f.deps.shopHoursBot = {
    flowId: async () => "55",
    async setHours() { sent.push("hours"); return "Mega Pharmacy"; },
    async setNow() { sent.push("now"); return "Mega Pharmacy"; },
  };
  const orig = globalThis.fetch;
  const bodies: any[] = [];
  globalThis.fetch = (async (_u, init) => { bodies.push(JSON.parse(String(init?.body))); return new Response('{"messages":[{"id":"x"}]}'); }) as typeof fetch;
  try {
    f.deps.replyOk = async () => true;
    const live = envOf({ WHATSAPP_APP_SECRET: SECRET, WA_LIVE_SEND: "true", WHATSAPP_ACCESS_TOKEN: "t", WA_TEST_RECIPIENTS: "919000000001" });
    const ans = JSON.stringify({ entry: [{ changes: [{ value: { metadata: { phone_number_id: "1" }, messages: [{ id: "sh2", from: "919000000001", type: "interactive",
      interactive: { type: "nfm_reply", nfm_reply: { response_json: JSON.stringify({ flow_token: "sh:hours", do: "closed", minutes: "60" }) } } }] } }] }] });
    await post(f, ans, live);
    assertEquals(sent, ["now"]);
    assert(JSON.stringify(bodies[0]).includes("Mega Pharmacy: ఇప్పుడు మూసి ఉంది — 1 గం."), JSON.stringify(bodies));
  } finally { globalThis.fetch = orig; }
});

Deno.test("v116: the 👷 నాకు పని కావాలి Hi row opens the tap-only work sign-up in chat (no link)", async () => {
  const listTap = JSON.stringify({ entry: [{ changes: [{ value: { metadata: { phone_number_id: "1" }, messages: [{ id: "pn1", from: "919000000001", type: "interactive", interactive: { type: "list_reply", list_reply: { id: "hm.r.worker", title: "👷 నాకు పని కావాలి" } } }] } }] }] });
  const f = fake(); const saved: unknown[] = []; let linked = 0;
  f.deps.entry = { async get() { return null; }, async set() {} } as Deps["entry"];
  f.deps.jobLink = async () => { linked++; return "https://rx-fingertip.lovable.app/go/abc"; };
  f.deps.pani = { async me() { return { known: false }; }, async save(_n, p) { saved.push(p); return { ok: true }; } };
  assertEquals(await post(f, listTap), 200);
  assertEquals(linked, 0);
  assertEquals(f.out.length, 1);
  assert(saved.some((p) => JSON.stringify(p).includes('"step":"work"')));
});

Deno.test("v117: typed/spoken 'मुझे काम चाहिए', 'I want work', the job-seeker door and an old 💼 job-seeker tap all open only the work flow", async () => {
  const textMsg = (id: string, body: string) => JSON.stringify({ entry: [{ changes: [{ value: { metadata: { phone_number_id: "1" }, messages: [{ id, from: "919000000001", type: "text", text: { body } }] } }] }] });
  const oldTap = JSON.stringify({ entry: [{ changes: [{ value: { metadata: { phone_number_id: "1" }, messages: [{ id: "pj0", from: "919000000001", type: "interactive", interactive: { type: "list_reply", list_reply: { id: "hm.r.jobseeker", title: "💼 Jobs" } } }] } }] }] });
  const bodies = [textMsg("pj1", "मुझे काम चाहिए"), textMsg("pj2", "I want work"), textMsg("pj3", "నాకు పని కావాలి"), textMsg("pj4", "ent.j.s"), oldTap];
  for (const body of bodies) {
    const f = fake(); const saved: unknown[] = []; let linked = 0;
    f.deps.entry = { async get() { return null; }, async set() {} } as Deps["entry"];
    f.deps.jobLink = async () => { linked++; return "https://rx-fingertip.lovable.app/go/abc"; };
    f.deps.pani = { async me() { return { known: false }; }, async save(_n, p) { saved.push(p); return { ok: true }; } };
    assertEquals(await post(f, body), 200);
    assertEquals(linked, 0, body);
    assert(saved.some((p) => JSON.stringify(p).includes('"step":"work"')), body);
  }
});

Deno.test("v125: the 🎓 job row opens the job kinds and 🚨 shows emergency numbers, both inside the chat", async () => {
  const tap = (id: string, mid: string) => JSON.stringify({ entry: [{ changes: [{ value: { metadata: { phone_number_id: "1" }, messages: [{ id: mid, from: "919000000001", type: "interactive", interactive: { type: "list_reply", list_reply: { id, title: "x" } } }] } }] }] });
  const f = fake();
  f.deps.entry = { async get() { return null; }, async set() {} } as Deps["entry"];
  f.deps.pani = { async me() { return { known: false }; }, async save() { return { ok: true }; } };
  f.deps.replyOk = () => Promise.resolve(true);
  const live = envOf({ WHATSAPP_APP_SECRET: SECRET, WA_LIVE_SEND: "true", WHATSAPP_ACCESS_TOKEN: "t" });
  const sent: unknown[] = []; const orig = globalThis.fetch;
  globalThis.fetch = ((_u: string, init?: RequestInit) => { sent.push(JSON.parse(String(init?.body))); return Promise.resolve(new Response('{"messages":[{"id":"x"}]}')); }) as typeof fetch;
  try {
    assertEquals(await post(f, tap("hm.r.job", "j1"), live), 200);
    assertEquals(await post(f, tap("hm.sos", "s1"), live), 200);
  } finally { globalThis.fetch = orig; }
  const all = JSON.stringify(sent);
  assert(all.includes("NK_C:qualified") && all.includes("NK_C:professional"), all);
  assert(all.includes("108") && all.includes("112"), all);
});

Deno.test("v127: the 💡 Business opportunities row opens the trade board menu when it is set up", async () => {
  const tap = JSON.stringify({ entry: [{ changes: [{ value: { metadata: { phone_number_id: "1" }, messages: [{ id: "bo1", from: "919000000001", type: "interactive", interactive: { type: "list_reply", list_reply: { id: "hm.r.bizopp", title: "x" } } }] } }] }] });
  const f = fake();
  f.deps.entry = { async get() { return null; }, async set() {} } as Deps["entry"];
  f.deps.replyOk = () => Promise.resolve(true);
  f.deps.bizopp = { start: async () => ({ ok: true }), draft: async () => ({}), publish: async () => ({ ok: true }), list: async () => [], mine: async () => [],
    view: async () => ({ ok: false }), interest: async () => ({ ok: false }), share: async () => ({ ok: false }), close: async () => ({ ok: false }) };
  const live = envOf({ WHATSAPP_APP_SECRET: SECRET, WA_LIVE_SEND: "true", WHATSAPP_ACCESS_TOKEN: "t" });
  const sent: unknown[] = []; const orig = globalThis.fetch;
  globalThis.fetch = ((_u: string, init?: RequestInit) => { sent.push(JSON.parse(String(init?.body))); return Promise.resolve(new Response('{"messages":[{"id":"x"}]}')); }) as typeof fetch;
  try { assertEquals(await post(f, tap, live), 200); } finally { globalThis.fetch = orig; }
  const all = JSON.stringify(sent);
  assert(all.includes("BO_K:offer") && all.includes("BO_K:need") && all.includes("BO_SEE"), all);
});

Deno.test("v133 STOCK / BILLING reach the Bharose Pharma button; a waiting step keeps the word", async () => {
  const f = fake();
  let busy = false;
  f.deps.chemai = {
    appBase: "https://rx-fingertip.lovable.app",
    async linked() { return true; }, async shops() { return []; }, async goCode() { return null; },
    async busy() { return busy; },
  };
  await post(f, body("s1", "STOCK")); await post(f, body("s2", "బిల్లింగ్"));
  assertEquals(f.logs.filter((l) => l === "pharma_link").length, 2);
  busy = true;
  await post(f, body("s3", "billing"));
  assertEquals(f.logs.filter((l) => l === "pharma_link").length, 2);
});

// v132 (owner, 13 Dec 2026): health jobs → the Bharose Jobs app. Whole webhook path, live send captured.
async function v132Send(text: string | { listId: string }, setup?: (f: ReturnType<typeof fake>) => void) {
  const live = envOf({ WHATSAPP_APP_SECRET: SECRET, WA_LIVE_SEND: "true", WHATSAPP_ACCESS_TOKEN: "t" });
  const sent: any[] = []; const orig = globalThis.fetch;
  globalThis.fetch = ((_u: string, init?: RequestInit) => { sent.push(JSON.parse(String(init?.body))); return Promise.resolve(new Response('{"messages":[{"id":"x"}]}')); }) as typeof fetch;
  try {
    const f = fake(); f.deps.replyOk = () => Promise.resolve(true);
    f.deps.entry = { get: () => Promise.resolve(null), set: () => Promise.resolve() }; // the live bot always has services
    setup?.(f);
    const raw = typeof text === "string" ? body("v132", text)
      : JSON.stringify({ entry: [{ changes: [{ value: { metadata: { phone_number_id: "1" }, messages: [{ id: "v132", from: "919000000001", type: "interactive", interactive: { type: "list_reply", list_reply: { id: text.listId, title: "x" } } }] } }] }] });
    await post(f, raw, live);
    return sent;
  } finally { globalThis.fetch = orig; }
}
const ctaUrls = (sent: any[]) => sent.filter((s) => s.interactive?.type === "cta_url").map((s) => s.interactive.action.parameters.url as string);
const textOf = (s: any) => s.text?.body ?? s.interactive?.body?.text ?? "";

Deno.test("v132: 'nurse' (nothing else takes it) → one Bharose Jobs button filtered to Nursing", async () => {
  const sent = await v132Send("nurse");
  assertEquals(ctaUrls(sent), ["https://karimnagar-health-connect.lovable.app/jobs?group=nursing"]);
});

Deno.test("v132: JOBS LOGIN <code> → the Bharose Jobs login reply, even with a waiting step in another module", async () => {
  let paniAsked = 0;
  const sent = await v132Send("JOBS LOGIN AB12CD34EF", (f) => {
    // A module that would swallow any text while its step waits must never see the login message.
    (f.deps as any).pani = new Proxy({}, { get: () => () => { paniAsked++; return Promise.resolve(null); } });
  });
  assertEquals(sent.length, 1);
  assert(/భరోసే హెల్త్ జాబ్స్|Bharose Health Jobs/.test(textOf(sent[0])), textOf(sent[0]));
  assertEquals(paniAsked, 0);
});

Deno.test("v132: Hi lists 🏥 Hospital jobs; its tap, BHAROSE JOBS and the old HCJOBS word open the app", async () => {
  const hi = await v132Send("Hi");
  const ids = hi[0].interactive.action.sections.flatMap((s: any) => s.rows.map((r: any) => r.id));
  assert(ids.includes("hm.r.health"));
  for (const t of [{ listId: "hm.r.health" }, "Bharose Jobs", "HCJOBS"] as const) {
    assertEquals(ctaUrls(await v132Send(t as any)), ["https://karimnagar-health-connect.lovable.app/jobs"], JSON.stringify(t));
  }
});

Deno.test("v132: 'doctor' and 'hospital' stay patient help (no Bharose Jobs button)", async () => {
  for (const w of ["doctor", "hospital", "ambulance"]) {
    const urls = ctaUrls(await v132Send(w));
    assert(!urls.some((u) => u.includes("karimnagar-health-connect")), w);
  }
});

Deno.test("v132: 'I give jobs' keeps the general employer screen and adds Post a job (Bharose Health Jobs)", async () => {
  const urls = ctaUrls(await v132Send({ listId: "hm.r.employer" }));
  assert(urls.includes("https://rx-fingertip.lovable.app/jobzone"), JSON.stringify(urls));
  assertEquals(urls.at(-1), "https://karimnagar-health-connect.lovable.app/employer");
});

// v132 one-tap sign-in (owner, 13 Dec 2026: from the bot to the app, the app asked to log in with WhatsApp again).
const WL = "ABCDEFGHJKLMNPQRSTUVWXYZ";
function hjWith(calls: string[], answer: string | null | Error) {
  return (f: ReturnType<typeof fake>) => {
    (f.deps as any).hj = {
      appUrl: "https://karimnagar-health-connect.lovable.app",
      state: () => Promise.resolve({ hj: null, other: false }), set: () => Promise.resolve(), clear: () => Promise.resolve(),
      read: () => Promise.resolve(null), finish: () => Promise.reject(new Error("no")),
      loginLink: (n: string, _name: string, role: string) => { calls.push(`${n}:${role}`); return answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer); },
    };
  };
}

// v133: one-tap is OFF (HJ_ONE_TAP = false) until the security rework is approved: no secret is asked for, plain links only.
Deno.test("v133 one-tap off: Health Jobs and Post a job buttons ask for no secret and carry none", async () => {
  const calls: string[] = [];
  assertEquals(ctaUrls(await v132Send("nurse", hjWith(calls, WL))), ["https://karimnagar-health-connect.lovable.app/jobs?group=nursing"]);
  assertEquals(ctaUrls(await v132Send({ listId: "hm.r.health" }, hjWith(calls, WL))), ["https://karimnagar-health-connect.lovable.app/jobs"]);
  const urls = ctaUrls(await v132Send({ listId: "hm.r.employer" }, hjWith(calls, WL)));
  assertEquals(urls.at(-1), "https://karimnagar-health-connect.lovable.app/employer");
  assertEquals(calls, []);
});

Deno.test("v132 one-tap: no secret, a failure or a wrong-looking secret → the plain link (login as before)", async () => {
  for (const a of [null, new Error("db down"), "short", "abcdefghjklmnpqrstuvwxyz"] as const) {
    assertEquals(ctaUrls(await v132Send("nurse", hjWith([], a))), ["https://karimnagar-health-connect.lovable.app/jobs?group=nursing"], String(a));
  }
});

Deno.test("v132 one-tap: the JOBS LOGIN reply asks for no secret", async () => {
  const calls: string[] = [];
  await v132Send("JOBS LOGIN AB12CD34EF", hjWith(calls, WL));
  assertEquals(calls, []);
});

// Supervisor 7677413447: the JOBS LOGIN reply is neutral (the app, not the bot, checks the code), STOP / opt-out come
// first, and the code is never logged.
Deno.test("v132: any JOBS LOGIN code (valid, expired, replayed, wrong role) gets the same neutral reply", async () => {
  const texts = new Set<string>();
  for (const code of ["AB12CD34EF", "ZZZZZZZZZZ", "0000000000"]) {
    const sent = await v132Send(`JOBS LOGIN ${code}`);
    assertEquals(sent.length, 1);
    texts.add(textOf(sent[0]));
  }
  assertEquals(texts.size, 1);
  const t = [...texts][0]!;
  assert(!/Logged in|✅|లాగిన్ అయింది/.test(t) && /Login message received|లాగిన్ మెసేజ్ అందింది/.test(t), t);
});

Deno.test("v132: an opted-out number gets nothing for JOBS LOGIN; STOP still opts out; the code is not logged", async () => {
  const f = fake();
  f.deps.entry = { get: () => Promise.resolve(null), set: () => Promise.resolve() };
  await post(f, body("o1", "STOP"));
  const before = f.out.length;
  await post(f, body("o2", "JOBS LOGIN AB12CD34EF"));
  assertEquals(f.out.length, before);
  assertEquals(f.contacts.get("919000000001")!.opted_in, false);
  assert(!f.logs.some((l) => l.includes("AB12CD34EF")), JSON.stringify(f.logs));
});
