import { assert, assertEquals } from "jsr:@std/assert@1";
import { handle, pharmaBounded, pharmaBusy, type Deps } from "./handler.ts";
import type { ShopOps, ShopState } from "./shops.ts";
import { hmacHex, type BotStore } from "./bot.ts";
import { PHARMA_BASE } from "./pharma.ts";

// v133r2 (supervisor review 7688181878): exact CTA for every Bharose Pharma entry, fail-closed waiting checks,
// held / STOP, RX DESK still Rx Desk, MY CHEMIST and Temple untouched. Real send bodies captured from fetch.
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

const LIVE = envOf({ WHATSAPP_APP_SECRET: SECRET, WA_LIVE_SEND: "true", WHATSAPP_ACCESS_TOKEN: "t", WA_TEST_RECIPIENTS: "919000000001" });
const tapList = (id: string, rowId: string, title = "x") => JSON.stringify({ entry: [{ changes: [{ value: { metadata: { phone_number_id: "1" }, messages: [{ id, from: "919000000001", type: "interactive", interactive: { type: "list_reply", list_reply: { id: rowId, title } } }] } }] }] });
const tapButton = (id: string, bid: string) => JSON.stringify({ entry: [{ changes: [{ value: { metadata: { phone_number_id: "1" }, messages: [{ id, from: "919000000001", type: "interactive", interactive: { type: "button_reply", button_reply: { id: bid, title: "x" } } }] } }] }] });

type Busy = "free" | "busy" | "throws" | "throwsNow" | "missing" | "notBoolean";
function chemai(busy: Busy, asked: string[]): Deps["chemai"] {
  const ops: any = {
    appBase: "https://rx-fingertip.lovable.app",
    async linked() { return true; },
    async shops() { return [{ business_id: "b1", name: "Test Medicals", kind: "chemist", role: "owner" }]; },
    async goCode(_n: string, path: string) { asked.push(path); return "abc123"; },
    async remember() {},
  };
  if (busy === "free") ops.busy = async () => false;
  if (busy === "busy") ops.busy = async () => true;
  if (busy === "throws") ops.busy = async () => { throw new Error("state read failed"); };
  if (busy === "throwsNow") ops.busy = () => { throw new Error("thrown before any promise"); };
  if (busy === "notBoolean") ops.busy = async () => undefined;
  return ops;
}
async function run(raw: string, setup: (f: ReturnType<typeof fake>) => void = () => {}) {
  const f = fake();
  // live always has services wired in; one harmless one switches the hook on here (so "missing" means no chemai only)
  f.deps.jobs = { async page() { return null; }, async pages() { return []; } } as Deps["jobs"];
  setup(f);
  f.deps.replyOk = async () => true;
  const sent: any[] = [];
  const orig = globalThis.fetch;
  globalThis.fetch = (async (_u: unknown, init?: RequestInit) => { sent.push(JSON.parse(String(init?.body))); return new Response('{"messages":[{"id":"w"}]}'); }) as typeof fetch;
  try { await post(f, raw, LIVE); } finally { globalThis.fetch = orig; }
  return { f, sent };
}
const urls = (sent: any[]) => sent.map((s) => s.interactive?.action?.parameters?.url ?? null);
const buttons = (sent: any[]) => sent.map((s) => s.interactive?.action?.parameters?.display_text ?? null);

const STOCK = PHARMA_BASE + "?open=stock", BILLING = PHARMA_BASE + "?open=billing";
const LABELS: Record<string, string[]> = {
  [STOCK]: ["స్టాక్ తెరవండి", "Open Stock"], [BILLING]: ["బిల్లింగ్ తెరవండి", "Open Billing"], [PHARMA_BASE]: ["భరోసే ఫార్మా", "Open Bharose Pharma"],
};
const ALIASES: [string, string, string][] = [
  ["STOCK", STOCK, "Open Stock"], ["stock", STOCK, "Open Stock"], ["My stock", STOCK, "Open Stock"], ["open stock.", STOCK, "Open Stock"],
  ["stock please", STOCK, "Open Stock"], ["స్టాక్", STOCK, "స్టాక్ తెరవండి"], ["నా స్టాక్", STOCK, "స్టాక్ తెరవండి"],
  ["BILLING", BILLING, "Open Billing"], ["Open billing", BILLING, "Open Billing"], ["బిల్లింగ్", BILLING, "బిల్లింగ్ తెరవండి"],
  ["CHEMIST", PHARMA_BASE, "Open Bharose Pharma"], ["chemist", PHARMA_BASE, "Open Bharose Pharma"],
  ["కెమిస్ట్", PHARMA_BASE, "భరోసే ఫార్మా"], ["Chemist AI", PHARMA_BASE, "Open Bharose Pharma"],
  ["Hi Chemist AI", PHARMA_BASE, "Open Bharose Pharma"], ["హాయ్ మెడికల్ షాప్", PHARMA_BASE, "భరోసే ఫార్మా"],
];

Deno.test("v133r2 every Pharma alias sends exactly ONE message with the exact Bharose Pharma button and URL", async () => {
  for (const [word, url, label] of ALIASES) {
    const asked: string[] = [];
    const { sent } = await run(body("a-" + word, word), (f) => { f.deps.chemai = chemai("free", asked); });
    assertEquals(urls(sent), [url], word);
    assertEquals(buttons(sent), [LABELS[url][0]], word); // a new contact is Telugu first
    const en = await run(body("en-" + word, word), (f) => { f.deps.chemai = chemai("free", []); f.contacts.set("919000000001", { opted_in: true, lang: "en" }); });
    assertEquals(urls(en.sent), [url], "en " + word);
    assertEquals(buttons(en.sent), [LABELS[url][1]], "en " + word);
    assert(LABELS[url].includes(label));
    assertEquals(asked, [], word + ": no Rx Desk link is minted");
    for (const s of sent) assert(!/rx-desk|rx-fingertip/.test(JSON.stringify(s)), word + ": no old destination");
  }
});

Deno.test("v133r2 the 💊 row tap opens Bharose Pharma even when a step is waiting (an explicit choice)", async () => {
  for (const b of ["free", "busy", "throws", "throwsNow", "missing", "notBoolean"] as Busy[]) {
    const asked: string[] = [];
    const { sent } = await run(tapList("row-" + b, "hm.r.chemist", "💊 Chemist"), (f) => { if (b !== "missing") f.deps.chemai = chemai(b, asked); });
    assertEquals(urls(sent), [PHARMA_BASE], b);
    assertEquals(asked, [], b);
  }
});

Deno.test("v133r2 fail closed: a typed word is left to the waiting step when busy, when the read fails, or when it cannot be read", async () => {
  for (const b of ["busy", "throws", "throwsNow", "missing", "notBoolean"] as Busy[]) {
    for (const word of ["STOCK", "BILLING", "CHEMIST", "Chemist AI", "కెమిస్ట్", "స్టాక్"]) {
      const asked: string[] = [];
      const { f, sent } = await run(body(`w-${b}-${word}`, word), (g) => { if (b !== "missing") g.deps.chemai = chemai(b, asked); });
      assert(f.logs.includes("pharma_word_left_to_step"), `${b} ${word}`);
      assert(!f.logs.includes("pharma_link"), `${b} ${word}`);
      assertEquals(asked, [], `${b} ${word}: never the old Rx Desk`);
      for (const u of urls(sent)) assert(u === null || (!u.includes("rx-desk") && !u.startsWith(PHARMA_BASE)), `${b} ${word}: ${u}`);
    }
  }
});

Deno.test("v133r2 a held number gets nothing for any Pharma entry", async () => {
  for (const raw of [body("h1", "STOCK"), body("h2", "CHEMIST"), tapList("h3", "hm.r.chemist")]) {
    const asked: string[] = [];
    const { sent } = await run(raw, (f) => {
      f.deps.chemai = chemai("free", asked);
      f.deps.guard = { check: () => Promise.resolve("ok"), held: () => Promise.resolve(true) } as Deps["guard"];
    });
    assertEquals(urls(sent).filter((u) => u && u.startsWith(PHARMA_BASE)), []);
    assertEquals(asked, []);
  }
});

Deno.test("v133r2 STOP still opts out; after STOP, STOCK sends nothing", async () => {
  const f = fake(); f.deps.replyOk = async () => true; f.deps.chemai = chemai("free", []);
  const sent: any[] = []; const orig = globalThis.fetch;
  globalThis.fetch = (async (_u: unknown, init?: RequestInit) => { sent.push(JSON.parse(String(init?.body))); return new Response('{"messages":[{"id":"w"}]}'); }) as typeof fetch;
  try {
    await post(f, body("s1", "STOCK"), LIVE);
    assertEquals(urls(sent), [STOCK]);
    await post(f, body("s2", "STOP"), LIVE);
    const n = sent.length;
    await post(f, body("s3", "STOCK"), LIVE);
    assertEquals(sent.length, n);
  } finally { globalThis.fetch = orig; }
});

Deno.test("v133r2 RX / RX DESK keep the Rx Desk link (the rollback app), never Bharose Pharma", async () => {
  for (const word of ["RX desk", "RX DESK", "rxdesk"]) {
    const asked: string[] = [];
    const { sent } = await run(body("rx-" + word, word), (f) => { f.deps.chemai = chemai("free", asked); });
    assertEquals(asked, ["/rx-desk"], word);
    for (const u of urls(sent)) assert(!u || !u.startsWith(PHARMA_BASE), word);
  }
});

Deno.test("v133r2 old Rx Desk buttons in old chats do not reach Bharose Pharma or break", async () => {
  for (const bid of ["chem.desk", "rxd.open", "chem.ai"]) {
    const { sent } = await run(tapButton("ob-" + bid, bid), (f) => { f.deps.chemai = chemai("free", []); });
    assert(sent.length <= 1, bid);
    for (const u of urls(sent)) assert(!u || !u.startsWith(PHARMA_BASE), bid);
  }
});

Deno.test("v133r2 patient side unchanged: MY CHEMIST still sends ONE signed-in link to /my-shops", async () => {
  const asked: string[] = [];
  const { sent } = await run(body("mc", "MY CHEMIST"), (f) => {
    f.deps.chemai = chemai("free", []);
    f.deps.entry = { async get() { return null; }, async set() {} } as Deps["entry"];
    f.deps.jobLink = async (_n, path) => { asked.push(path); return "https://rx-fingertip.lovable.app/go/abc"; };
    f.deps.jobs = { async page() { return null; }, async pages() { return []; } } as Deps["jobs"];
  });
  assertEquals(asked, ["/my-shops"]);
  assertEquals(sent.length, 1);
  for (const u of urls(sent)) assert(!u || !u.startsWith(PHARMA_BASE));
});

Deno.test("v133r2 Temple unchanged: the Temple row still opens the Temple screen", async () => {
  const { sent } = await run(tapList("t1", "hm.r.devotee", "Temple"), (f) => { f.deps.chemai = chemai("free", []); });
  assertEquals(urls(sent), ["https://rx-fingertip.lovable.app/temple/space"]);
});

Deno.test("v133r2 words that merely contain stock/billing are not Pharma entries", async () => {
  for (const word of ["stock market news", "billing problem at shop yesterday please help", "parcel"]) {
    const { f } = await run(body("n-" + word, word), (g) => { g.deps.chemai = chemai("free", []); });
    assert(!f.logs.includes("pharma_link"), word);
  }
});

// ---- review 7690476574 ----
const HI_ALIASES = ["Hi Chemist AI", "Hi Chemist", "hi chemist.", "Hello Medical shop", "హాయ్ కెమిస్ట్", "హాయ్ మెడికల్ షాప్", "నమస్తే కెమిస్ట్ ఏఐ", "Hi Pharmacy"];
Deno.test("v133r2 'Hi <chemist word>' (wa.me link / QR start word) is explicit: it answers under every busy state", async () => {
  for (const b of ["free", "busy", "throws", "throwsNow", "missing", "notBoolean"] as Busy[]) {
    for (const hi of HI_ALIASES) {
      const asked: string[] = [];
      const { f, sent } = await run(body(`hi-${b}-${hi}`, hi), (g) => { if (b !== "missing") g.deps.chemai = chemai(b, asked); });
      assertEquals(urls(sent), [PHARMA_BASE], `${b} ${hi}`);
      assert(f.logs.includes("pharma_link"), `${b} ${hi}`);
      assertEquals(asked, [], `${b} ${hi}`);
    }
  }
  // "Hi RX desk" names Rx Desk itself: still Rx Desk, never Bharose Pharma
  const asked: string[] = [];
  const { sent } = await run(body("hi-rx", "Hi RX desk"), (g) => { g.deps.chemai = chemai("free", asked); });
  assertEquals(asked, ["/rx-desk"]);
  for (const u of urls(sent)) assert(!u || !u.startsWith(PHARMA_BASE));
});

function shopsWaiting(s: { state: ShopState | null; seen: ShopState[] }): ShopOps {
  return {
    botNumber: "917842449808",
    async state() { return { shop: s.state, other: false }; },
    async setState(_n: string, x: ShopState) { s.state = x; s.seen.push(x); },
    async clearState() { s.state = null; },
    async me() { return null; },
    async create() { return "X"; },
    async keepPhoto() { return null; },
    async addProduct() { return "p"; },
    async myProducts() { return []; },
    async hide() { return true; },
    async myRequests() { return []; },
    async shopByWord() { return null; },
    async sections() { return []; },
    async products() { return []; },
    async request() { return null; },
    photoUrl(p: string) { return p; },
  } as unknown as ShopOps;
}
Deno.test("v133r2 real waiting-step preservation: a shop sign-up waiting for the NAME receives 'STOCK' as the name", async () => {
  for (const b of ["busy", "throws", "throwsNow", "missing"] as Busy[]) {
    const s = { state: { step: "name" } as ShopState | null, seen: [] as ShopState[] };
    const { f, sent } = await run(body("keep-" + b, "STOCK"), (g) => { g.deps.shops = shopsWaiting(s); if (b !== "missing") g.deps.chemai = chemai(b, []); });
    assert(f.logs.includes("pharma_word_left_to_step"), b);
    assertEquals(s.seen[0], { step: "area", name: "STOCK" } as ShopState, b + ": the waiting step took the word and moved on");
    for (const u of urls(sent)) assert(!u || !u.startsWith(PHARMA_BASE), b);
  }
  // the 💊 row is explicit: it answers and the waiting step is left exactly as it was
  const s = { state: { step: "name" } as ShopState | null, seen: [] as ShopState[] };
  const { sent } = await run(tapList("keep-row", "hm.r.chemist"), (g) => { g.deps.shops = shopsWaiting(s); g.deps.chemai = chemai("busy", []); });
  assertEquals(urls(sent), [PHARMA_BASE]);
  assertEquals([s.state, s.seen], [{ step: "name" }, []]);
});

Deno.test("v133r2 pharmaBusy: bounded and fail closed", async () => {
  assertEquals(await pharmaBusy(undefined, "n"), true);
  assertEquals(await pharmaBusy(async () => false, "n"), false);
  assertEquals(await pharmaBusy(async () => true, "n"), true);
  assertEquals(await pharmaBusy(async () => { throw new Error("x"); }, "n"), true);
  assertEquals(await pharmaBusy(() => { throw new Error("sync"); }, "n"), true);
  assertEquals(await pharmaBusy(async () => undefined as unknown as boolean, "n"), true);
  const t0 = Date.now();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const slow = (_n: string) => new Promise<boolean>((r) => { timer = setTimeout(() => r(false), 1000); });
  assertEquals(await pharmaBusy(slow, "n", 30), true, "too slow → waiting");
  assert(Date.now() - t0 < 500, "the lookup is bounded");
  clearTimeout(timer);
});

Deno.test("v133r2 a role log that throws (at once or later) never blocks the Pharma button", async () => {
  for (const kind of ["now", "later"]) {
    const { f, sent } = await run(body("rl-" + kind, "CHEMIST"), (g) => {
      g.deps.chemai = chemai("free", []);
      g.deps.roleLog = kind === "now" ? (() => { throw new Error("sync"); }) as any : async () => { throw new Error("async"); };
    });
    assertEquals(urls(sent), [PHARMA_BASE], kind);
    assert(f.logs.includes("role_log_failed"), kind);
  }
});

Deno.test("v133r4 a slow role log cannot delay the Pharma button (bounded)", async () => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const t0 = Date.now();
  const { f, sent } = await run(body("rl-slow", "CHEMIST"), (g) => {
    g.deps.chemai = chemai("free", []);
    g.deps.roleLog = () => new Promise<void>((r) => { timer = setTimeout(r, 10_000); });
  });
  clearTimeout(timer);
  assertEquals(urls(sent), [PHARMA_BASE]);
  assert(f.logs.includes("role_log_slow"));
  assert(Date.now() - t0 < 4000, "answered within the bound");
  assertEquals(await pharmaBounded(Promise.resolve(), 20), "ok");
  assertEquals(await pharmaBounded(Promise.reject(new Error("x")), 20), "failed");
  let t2: ReturnType<typeof setTimeout> | undefined;
  assertEquals(await pharmaBounded(new Promise((r) => { t2 = setTimeout(r, 500); }), 20), "slow");
  clearTimeout(t2);
});

// v134: PIN reply and signed-in Stock/Billing links through the Pharma gateway
function gate(pin: string | null | "throw", link: "ok" | "throw" = "ok", calls: string[] = []) {
  return {
    async pin(n: string) { calls.push("pin:" + n); if (pin === "throw") throw new Error("down"); return pin; },
    async link(n: string, open: string) { calls.push("link:" + n + ":" + open); if (link === "throw") throw new Error("down"); return { url: PHARMA_BASE + "?open=" + open + "#bh=zz", signed_in: true }; },
  };
}
const texts = (sent: any[]) => sent.map((s) => s.text?.body ?? s.interactive?.body?.text ?? "").join("\n");
Deno.test("v134: PIN replies with the gateway PIN for the sender's number", async () => {
  const calls: string[] = [];
  const { sent } = await run(body("p1", "PIN"), (f) => { f.deps.chemai = chemai("free", []); f.deps.pharma = gate("482913", "ok", calls); });
  assertEquals(calls, ["pin:919000000001"]);
  assert(texts(sent).includes("482913"));
});
Deno.test("v134: PIN with no single account says to use the Email tab", async () => {
  const { sent } = await run(body("p2", "pin"), (f) => { f.deps.chemai = chemai("free", []); f.deps.pharma = gate(null); f.contacts.set("919000000001", { opted_in: true, lang: "en" }); });
  assert(texts(sent).includes("No single account on this number. Use the Email tab in Bharose Pharma."));
});
Deno.test("v134: PIN when the gateway fails or is not set up gives a calm retry line", async () => {
  for (const g of [gate("throw"), undefined]) {
    const { sent } = await run(body("p3" + (g ? "a" : "b"), "PIN"), (f) => { f.deps.chemai = chemai("free", []); f.deps.pharma = g; });
    assert(texts(sent).includes("PIN ఇవ్వలేకపోయాం"));
  }
});
Deno.test("v134: STOCK uses the signed-in link, and falls back to the plain link on error", async () => {
  const a = await run(body("s1", "STOCK"), (f) => { f.deps.chemai = chemai("free", []); f.deps.pharma = gate("1", "ok"); });
  assertEquals(urls(a.sent).filter(Boolean), [PHARMA_BASE + "?open=stock#bh=zz"]);
  const b = await run(body("s2", "BILLING"), (f) => { f.deps.chemai = chemai("free", []); f.deps.pharma = gate("1", "throw"); });
  assertEquals(urls(b.sent).filter(Boolean), [BILLING]);
});
