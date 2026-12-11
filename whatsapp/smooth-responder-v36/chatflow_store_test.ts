import { assertEquals } from "jsr:@std/assert@1";
import { cachedChatflow, hiMenu, CACHE_MS } from "./chatflow_store.ts";
import { defaultChatflow } from "./chatflow.ts";
import { homeMenu } from "./homemenu.ts";

const edited = () => { const d = defaultChatflow(); return { ...d, welcomeEn: "Welcome to Bharose" }; };

Deno.test("chatflow store: no row, bad row and a throwing reader all give the built-in menu", async () => {
  for (const read of [async () => null, async () => ({ rows: [] }), async () => { throw new Error("db down"); }])
    assertEquals(await hiMenu(cachedChatflow(read), "en"), homeMenu("en"));
  assertEquals(await hiMenu(undefined, "te"), homeMenu("te"));
});

Deno.test("chatflow store: a published row is used and cached for a minute (one read, not one per Hi)", async () => {
  let reads = 0, t = 1000;
  const s = cachedChatflow(async () => { reads++; return edited(); }, () => t);
  assertEquals((await hiMenu(s, "en"))[0]!.text, "Welcome to Bharose");
  await hiMenu(s, "en"); await hiMenu(s, "te");
  assertEquals(reads, 1);
  t += CACHE_MS + 1;
  await hiMenu(s, "en");              // answered from the old value; refresh runs behind it
  await new Promise((r) => setTimeout(r, 10));
  assertEquals(reads, 2);
});

Deno.test("chatflow store: a hanging reader never stalls Hi beyond the time limit; a later failure keeps the last good menu", async () => {
  const slow = cachedChatflow(() => new Promise(() => {}));
  const t0 = Date.now();
  assertEquals(await hiMenu(slow, "en"), homeMenu("en"));
  assertEquals(Date.now() - t0 < 2000, true);
  let ok = true, t = 0;
  const s = cachedChatflow(async () => { if (!ok) throw new Error("x"); return edited(); }, () => t);
  await hiMenu(s, "en");
  ok = false; t += CACHE_MS + 1;
  await hiMenu(s, "en"); await new Promise((r) => setTimeout(r, 10));
  assertEquals((await hiMenu(s, "en"))[0]!.text, "Welcome to Bharose");
});
