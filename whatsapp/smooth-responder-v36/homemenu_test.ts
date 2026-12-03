import { assert, assertEquals } from "jsr:@std/assert@1";
import { ROLE_SCREENS, roleOf, roleScreen, appScreen, familyScreen, screenButton, HOME_ROWS, homeMenu, homeTap, nityaScreen, NITYA_URL } from "./homemenu.ts";
import { outBody } from "./bot.ts";

Deno.test("v61 Hi list: native list, seven rows, Telugu first, valid ids and lengths", () => {
  const [o] = homeMenu("te");
  const b = outBody(o!, "919000000001") as Record<string, any>;
  assertEquals(b.interactive.type, "list");
  const rows = b.interactive.action.sections[0].rows as { id: string; title: string; description: string }[];
  assertEquals(rows.length, 10);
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
  assertEquals(Object.keys(HOME_ROWS).length, 10);
  assertEquals(homeTap({ text: "hm.fingertip" }, "te"), null);
  const ab = outBody(appScreen("te", "https://rx-fingertip.lovable.app")[0]!, "919000000001") as Record<string, any>;
  assertEquals(ab.interactive.type, "cta_url");
  assertEquals(ab.interactive.action.parameters.url, "https://rx-fingertip.lovable.app/screens");
  assert(!ab.interactive.body.text.includes("http"), "no visible link");
});

Deno.test("v64 Nitya Bhakti: one button, link hidden, row on the Hi list", () => {
  assertEquals(homeTap({ text: "hm.nitya" }, "te"), null);
  assertEquals(homeTap({ text: "hm.family" }, "te"), null);
  for (const l of ["te", "en"] as const) {
    const b = outBody(nityaScreen(l)[0]!, "919000000001") as Record<string, any>;
    assertEquals(b.interactive.type, "cta_url");
    assertEquals(b.interactive.action.parameters.url, NITYA_URL);
    assert(!b.interactive.body.text.includes("http"));
    assert(b.interactive.action.parameters.display_text.length <= 20);
  }
  assert(NITYA_URL.endsWith("/temple?tab=nitya"));
});

Deno.test("v65 Family Safety button: cta, no visible link", () => {
  const o = familyScreen("te")[0];
  assert(o.cta!.url.endsWith("/family")); assert(!/http/.test(o.text)); assert(o.cta!.button.length <= 20);
});

Deno.test("v66 screen buttons: kids, auto, temple carry a named button; papers has none yet", () => {
  for (const id of ["hm.kids", "hm.auto", "hm.temple", "hm.jobs"]) { const o = screenButton(id, "te", "")![0]; assert(o.cta!.button.length <= 20); assert(!/http/.test(o.text)); assert(o.cta!.url.startsWith("https://rx-fingertip.lovable.app/")); }
  assertEquals(screenButton("hm.papers", "te", ""), null);
});

Deno.test("v69 role entry: Hi lists roles only; every role has a screen and a clean button", () => {
  assertEquals(Object.keys(HOME_ROWS).length, 10);
  assertEquals(Object.keys(HOME_ROWS).sort(), Object.keys(ROLE_SCREENS).sort());
  const b = outBody(homeMenu("te")[0]!, "919000000001") as Record<string, any>;
  for (const r of b.interactive.action.sections[0].rows) assert(r.id.startsWith("hm.r."), r.id);
  assertEquals(roleOf("hm.r.parent"), "parent"); assertEquals(roleOf("hm.kids"), null);
  for (const id of Object.keys(ROLE_SCREENS)) {
    const o = roleScreen(id, "te", "");
    if (!o) { assert(ROLE_SCREENS[id]!.fallback, id); continue; }
    assert(o[0]!.cta!.button.length <= 20, id); assert(!/http/.test(o[0]!.text)); assert(o[0]!.cta!.url.startsWith("https://rx-fingertip.lovable.app/"));
  }
  assertEquals(homeTap({ text: "hm.r.driver" }, "te"), null);
});

Deno.test("v81: the passenger and employer role cards can carry their screen button", () => {
  for (const id of ["hm.r.passenger", "hm.r.employer"]) {
    const out = roleScreen(id, "te", "https://rx-fingertip.lovable.app");
    assert(out !== null && out.some((o) => o.cta?.url.startsWith("https://rx-fingertip.lovable.app/")), id);
  }
});
