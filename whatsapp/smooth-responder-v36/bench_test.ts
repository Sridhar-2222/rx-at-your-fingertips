// Speed audit harness (synthetic). Wraps every async dependency call with a simulated round trip (SIM_MS, default 25 ms)
// and counts the calls, so the report shows (a) how many awaited round trips a message needs before the reply,
// (b) the resulting latency p50/p95 for 100+ messages, cold-start excluded. NOT production figures: real DB/Meta times
// need live logs. Run: scripts/bot-test.sh whatsapp/smooth-responder-v36 (prints a table; asserts only that nothing errors).
import { assert } from "jsr:@std/assert@1";
import { handle, type Deps } from "./handler.ts";
import { hmacHex, type BotStore } from "./bot.ts";

const SIM_MS = Number(Deno.env.get("SIM_MS") ?? 25);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let calls = 0; const trace: string[] = [];
function slow<T extends object>(o: T): T {
  const out: any = {};
  for (const k of Object.keys(o)) {
    const v = (o as any)[k];
    if (typeof v === "function" && k !== "background" && k !== "log") out[k] = async (...a: unknown[]) => { calls++; trace.push(k); await sleep(SIM_MS); return v(...a); };
    else out[k] = v;
  }
  return out;
}
function fake() {
  const queue = new Map<number, { key: string; payload: unknown; status: string; attempts: number }>();
  const events = new Map<string, boolean>(); const contacts = new Map<string, { opted_in: boolean; lang: "te" | "en" }>();
  const out: { to: string; status: string }[] = []; const bg: Promise<unknown>[] = []; let seq = 0;
  const store: BotStore = {
    async claimEvent(id) { if (events.get(id)) return false; events.set(id, false); return true; },
    async finishEvent(id, _i, e) { events.set(id, !e); },
    async getContact(n) { return contacts.get(n) ?? null; },
    async upsertContact(n, c) { contacts.set(n, { opted_in: true, lang: "te", ...contacts.get(n), ...c }); },
    async recordOutbound(o) { out.push(o as any); },
    async applyStatus() {},
  };
  const deps: Deps = {
    store: slow(store), background: (p) => bg.push(p), log: () => {},
    ...slow({
      async enqueue(key: string, payload: unknown) { for (const r of queue.values()) if (r.key === key) return "duplicate" as const; queue.set(++seq, { key, payload, status: "pending", attempts: 0 }); return { id: seq }; },
      async claim(id: number) { const r = queue.get(id); if (!r || r.status !== "pending") return null; r.status = "processing"; return { id, payload: r.payload, attempts: r.attempts }; },
      async pending() { return [...queue].filter(([, r]) => r.status === "pending").map(([i]) => i); },
      async finish(id: number) { queue.get(id)!.status = "done"; },
      async fail(id: number, a: number) { const r = queue.get(id)!; r.status = "pending"; r.attempts = a; },
      async archive(_p: unknown) {},
    }),
  } as Deps;
  return { deps, out, contacts, settle: () => Promise.all(bg) };
}
const SECRET = "bench-secret";
const env = (k: string) => ({ WHATSAPP_APP_SECRET: SECRET, WHATSAPP_VERIFY_TOKEN: "vt" } as Record<string, string>)[k];
const msg = (id: string, from: string, text: string, interactive = false) => JSON.stringify({ entry: [{ changes: [{ value: { metadata: { phone_number_id: "1" }, messages: [interactive
  ? { id, from, type: "interactive", interactive: { type: "list_reply", list_reply: { id: text, title: text } }, timestamp: "1792234791" }
  : { id, from, type: "text", text: { body: text }, timestamp: "1792234791" }] } }] }] });
async function send(f: ReturnType<typeof fake>, id: string, from: string, text: string, interactive = false) {
  const raw = msg(id, from, text, interactive);
  const c0 = calls; const t0 = performance.now();
  const r = await handle(new Request("https://x/", { method: "POST", body: raw, headers: { "x-hub-signature-256": "sha256=" + (await hmacHex(SECRET, raw)) } }), f.deps, env);
  await f.settle();
  return { ms: performance.now() - t0, rt: calls - c0, status: r.status };
}
const pct = (a: number[], p: number) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };

const CASES: [string, string, boolean][] = [
  ["hi", "hi", false], ["Hello", "Hello", false], ["Telugu hi", "హాయ్", false],
  ["devotee row", "hm.r.devotee", true], ["temple word", "దేవాలయాలు", false], ["jobs entrance", "ent.j", true],
  ["business tap", "ent.b", true], ["JOBS", "JOBS", false], ["STOP", "STOP", false], ["telugu text", "నాకు సహాయం కావాలి", false], ["zero menu", "0", false],
];
Deno.test("bench: 100+ synthetic messages (sequential), per-case round trips and latency", async () => {
  const f = fake(); const rows: string[] = []; const all: number[] = []; let n = 0, bad = 0;
  for (const registered of [false, true]) {
    for (const [name, text, inter] of CASES) {
      const ms: number[] = []; let rt = 0;
      for (let i = 0; i < 5; i++) {
        const from = `91900${registered ? 2 : 1}${String(n).padStart(5, "0")}`;
        if (registered) await f.deps.store.upsertContact(from, { opted_in: true, lang: "te" } as any);
        const r = await send(f, `b${n++}`, from, text, inter); if (r.status !== 200) bad++;
        ms.push(r.ms); rt = r.rt; all.push(r.ms);
      }
      rows.push(`${registered ? "existing" : "new     "} ${name.padEnd(14)} round-trips=${String(rt).padStart(2)}  p50=${pct(ms, .5).toFixed(0)}ms p95=${pct(ms, .95).toFixed(0)}ms`);
    }
  }
  console.log(`SIM_MS=${SIM_MS} per awaited dependency call (synthetic); messages=${n}; non-200=${bad}`);
  console.log(rows.join("\n"));
  console.log(`ALL p50=${pct(all, .5).toFixed(0)}ms p95=${pct(all, .95).toFixed(0)}ms`);
  assert(bad === 0);
});
Deno.test("bench: 100 concurrent users, no duplicates, no errors", async () => {
  const f = fake(); const t0 = performance.now();
  const rs = await Promise.all(Array.from({ length: 100 }, (_, i) => send(f, `c${i}`, `91901${String(i).padStart(6, "0")}`, i % 2 ? "hi" : "హాయ్")));
  const dur = performance.now() - t0; const ms = rs.map((r) => r.ms);
  const dup = f.out.length - new Set(f.out.map((o) => o.to)).size;
  console.log(`CONCURRENT 100: wall=${dur.toFixed(0)}ms p50=${pct(ms, .5).toFixed(0)}ms p95=${pct(ms, .95).toFixed(0)}ms replies=${f.out.length} duplicates=${dup}`);
  assert(rs.every((r) => r.status === 200)); assert(dup === 0);
});

Deno.test("bench: order of awaited dependency calls for one Hi (new number)", async () => {
  const f = fake(); trace.length = 0;
  await send(f, "t1", "919003000001", "hi");
  console.log("CALL ORDER (hi, new number): " + trace.join(" → "));
});
