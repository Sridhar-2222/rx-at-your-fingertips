import { assert, assertEquals } from "jsr:@std/assert@1";
import { HOME_ROWS, homeMenu, homeTap, screenMenu } from "./homemenu.ts";
import { outBody } from "./bot.ts";

Deno.test("v61 Hi list: native list, seven rows, Telugu first, valid ids and lengths", () => {
  const [o] = homeMenu("te");
  const b = outBody(o!, "919000000001") as Record<string, any>;
  assertEquals(b.interactive.type, "list");
  const rows = b.interactive.action.sections[0].rows as { id: string; title: string; description: string }[];
  assertEquals(rows.length, 8);
  for (const r of rows) { assert(/^[\x21-\x7e]{1,200}$/.test(r.id), r.id); assert(r.title.length <= 24, r.title); assert(r.description.length <= 72, r.id); }
  assert(b.interactive.action.button.length <= 20);
  assert(/[ఀ-౿]/.test(b.interactive.body.text));
  assert(!/[ఀ-౿]/.test((outBody(homeMenu("en")[0]!, "919000000001") as any).interactive.body.text));
});

Deno.test("v61 Hi list: every tap triggers its service word, no typing", () => {
  const w: Record<string, string> = { "hm.kids": "KIDS", "hm.auto": "AUTO", "hm.temple": "TEMPLE", "hm.jobs": "JOBS", "hm.papers": "MY PAPERS", "hm.circle": "CIRCLES" };
  for (const [id, word] of Object.entries(w)) assertEquals(homeTap({ text: id }, "te"), word);
  assertEquals(homeTap({ text: "hm.lang" }, "te"), "ENGLISH");
  assertEquals(homeTap({ text: "hm.lang" }, "en"), "TELUGU");
  assertEquals(homeTap({ text: "kids" }, "te"), null);
  assertEquals(Object.keys(HOME_ROWS).length, 8);
  assertEquals(homeTap({ text: "hm.s.driver" }, "te"), "స్క్రీన్");
  assertEquals(homeTap({ text: "hm.s.circle" }, "te"), "SCREEN CIRCLE");
  assertEquals(homeTap({ text: "hm.s.temple" }, "te"), "TEMPLE SCREEN");
  assertEquals(homeTap({ text: "hm.screen" }, "te"), null);
  const sm = outBody(screenMenu("te")[0]!, "919000000001") as Record<string, any>;
  assertEquals(sm.interactive.type, "list");
  assertEquals(sm.interactive.action.sections[0].rows.length, 3);
});
