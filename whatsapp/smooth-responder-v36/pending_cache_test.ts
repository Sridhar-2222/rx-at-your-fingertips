import { assertEquals } from "jsr:@std/assert@1";
import { supabaseDeps } from "./handler.ts";

// v130 speed: several modules ask for the same waiting step during one message; the database is read once.
// deno-lint-ignore no-explicit-any
function fakeDb(row: any) {
  const calls = { reads: 0, writes: 0 };
  // deno-lint-ignore no-explicit-any
  const chain: any = new Proxy({}, {
    get(_t, k) {
      if (k === "then") return undefined;
      if (k === "maybeSingle") return () => { calls.reads++; return Promise.resolve({ data: row, error: null }); };
      if (k === "upsert" || k === "delete") return () => { calls.writes++; const p: any = Promise.resolve({ data: null, error: null }); p.eq = () => p; p.in = () => p; return p; };
      return () => chain;
    },
  });
  // deno-lint-ignore no-explicit-any
  const db: any = { from: () => chain, rpc: () => Promise.resolve({ data: null, error: null }) };
  return { db, calls };
}

Deno.test("v130 waiting step: read once per message, re-read after a write or a new message", async () => {
  const expires_at = new Date(Date.now() + 60_000).toISOString();
  const { db, calls } = fakeDb({ action: "shop", payload: { step: "item" }, expires_at });
  const deps = supabaseDeps(db, () => {}, () => undefined);
  const s1 = await deps.seva!.state("919000000001");
  const s2 = await deps.shops!.state("919000000001");
  const s3 = await deps.vault!.state("919000000001");
  assertEquals(calls.reads, 1);
  assertEquals(s1, { seva: null, other: true });
  assertEquals(s2.shop, { step: "item" });
  assertEquals(s3, { vault: null, other: true });
  // each caller gets its own copy: changing one does not change the next
  (s2.shop as Record<string, unknown>).step = "changed";
  assertEquals((await deps.shops!.state("919000000001")).shop, { step: "item" });
  assertEquals(calls.reads, 1);
  // a write drops the copy
  await deps.seva!.setState("919000000001", {} as never);
  await deps.seva!.state("919000000001");
  assertEquals(calls.reads, 2);
  // a new message drops every copy
  deps.newMessage!();
  await deps.seva!.state("919000000001");
  assertEquals(calls.reads, 3);
  // another number is its own read
  await deps.seva!.state("919000000002");
  assertEquals(calls.reads, 4);
});
