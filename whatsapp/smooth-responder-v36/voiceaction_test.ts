import { assert, assertEquals } from "jsr:@std/assert@1";
import { ActionEngine, type ActionDef } from "./voiceaction.ts";

const T0 = Date.parse("2026-12-03T10:00:00Z");
function setup() {
  const db = new Map<string, Record<string, string>>(); let n = 0;
  const calls = { run: 0 };
  const order: ActionDef = {
    id: "order.place", audiences: ["customer"], write: true, slots: ["medicine", "qty"],
    validate: (a) => (Number(a.qty) > 0 && Number(a.qty) <= 50 ? null : "qty_range"),
    run: async (t, a) => { calls.run++; const id = `${t}-${++n}`; db.set(id, { ...a }); return { id }; },
    read: async (t, id) => (id.startsWith(t) ? db.get(id) ?? null : null),
  };
  const e = new ActionEngine(); e.register(order);
  e.register({ id: "stock.adjust", audiences: ["staff"], write: true, slots: ["item"], run: async () => ({ id: "x" }), read: async () => null });
  return { e, db, calls };
}

Deno.test("#576 actions: allowlist and permissions are enforced and audited", () => {
  const { e } = setup();
  assertEquals(e.start("t1", "9190", "customer", "delete.everything", T0), { ok: false, why: "unknown_action" });
  assertEquals(e.start("t1", "9190", "customer", "stock.adjust", T0), { ok: false, why: "not_allowed" });
  assertEquals(e.audit.at(-1)?.outcome, "denied");
  assert(e.start("t1", "9190", "customer", "order.place", T0).ok);
});

Deno.test("#576 actions: slots are collected one at a time, corrections overwrite, write waits for confirmation", async () => {
  const { e, calls } = setup();
  e.start("t1", "9190", "customer", "order.place", T0);
  assertEquals(e.fill("t1", "9190", "medicine", "Dolo", T0 + 1), { next: "qty" });
  assertEquals(await e.confirm("t1", "9190", T0 + 2), { ok: false, why: "not_ready" }); // nothing runs before the details are complete
  assertEquals(e.fill("t1", "9190", "qty", "2", T0 + 3), { next: "confirm" });
  assertEquals(e.fill("t1", "9190", "qty", "3", T0 + 4), { next: "confirm" });          // correction: 3 not 2
  assertEquals(calls.run, 0);
  const r = await e.confirm("t1", "9190", T0 + 5);
  assert(r.ok && r.verified && !r.repeat);
  assertEquals(calls.run, 1);
});

Deno.test("#576 actions: idempotent confirm (duplicate delivery), validation, read-after-write, audit", async () => {
  const { e, calls, db } = setup();
  e.start("t1", "9190", "customer", "order.place", T0);
  e.fill("t1", "9190", "medicine", "Dolo", T0);
  assertEquals(e.fill("t1", "9190", "qty", "500", T0), { error: "qty_range" });
  assertEquals(e.fill("t1", "9190", "qty", "2", T0), { next: "confirm" });
  const a = await e.confirm("t1", "9190", T0 + 1), b = await e.confirm("t1", "9190", T0 + 2);
  assert(a.ok && b.ok && a.id === b.id && b.repeat);
  assertEquals(calls.run, 1); assertEquals(db.size, 1);
  assertEquals(e.audit.at(-1)?.outcome, "done");
});

Deno.test("#576 actions: cancel, resume, expiry and tenant isolation", async () => {
  const { e } = setup();
  const s1 = e.start("t1", "9190", "customer", "order.place", T0); assert(s1.ok);
  e.fill("t1", "9190", "medicine", "Dolo", T0 + 1000);
  const again = e.start("t1", "9190", "customer", "order.place", T0 + 60_000); assert(again.ok && again.resumed && again.task.args.medicine === "Dolo");
  assertEquals(e.task("t2", "9190"), null);                                         // same person id in another business: nothing
  assertEquals(e.fill("t2", "9190", "qty", "1", T0), { error: "no_task" });
  assertEquals(await e.confirm("t2", "9190", T0), { ok: false, why: "no_task" });
  assert(e.cancel("t1", "9190", T0 + 2000));
  assertEquals(e.fill("t1", "9190", "qty", "1", T0 + 3000), { error: "no_task" });
  e.start("t1", "9191", "customer", "order.place", T0); e.fill("t1", "9191", "medicine", "x", T0); e.fill("t1", "9191", "qty", "1", T0);
  assertEquals(await e.confirm("t1", "9191", T0 + 31 * 60_000), { ok: false, why: "not_ready" }); // confirmation window expired
});

Deno.test("#576 actions: a failing write is reported, audited and never marked done", async () => {
  const e = new ActionEngine();
  e.register({ id: "x.fail", audiences: ["customer"], write: true, slots: ["a"], run: async () => { throw new Error("db down"); }, read: async () => null });
  e.start("t1", "9190", "customer", "x.fail", T0); e.fill("t1", "9190", "a", "1", T0);
  assertEquals(await e.confirm("t1", "9190", T0 + 1), { ok: false, why: "failed" });
  assertEquals(e.audit.at(-1)?.outcome, "failed");
  assertEquals(e.task("t1", "9190")?.state, "confirming");   // can be retried once the fault clears
});
