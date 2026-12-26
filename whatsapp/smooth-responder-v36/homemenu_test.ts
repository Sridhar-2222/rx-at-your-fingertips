import { assert, assertEquals } from "jsr:@std/assert@1";
import { CHAT_ROWS, CHEMIST_DESK_WORD, CHEMIST_MENU_WORD, ROLE_SCREENS, roleFromWords, roleOf, roleScreen, appScreen, familyScreen, screenButton, HOME_ROWS, WORK_ROWS, homeMenu, homeTap, sosOut, nityaScreen, NITYA_URL } from "./homemenu.ts";
import { outBody } from "./bot.ts";

Deno.test("v61 Hi list: native list, eight rows, Telugu first, valid ids and lengths", () => {
  const [o] = homeMenu("te");
  const b = outBody(o!, "919000000001") as Record<string, any>;
  assertEquals(b.interactive.type, "list");
  const rows = b.interactive.action.sections[0].rows as { id: string; title: string; description: string }[];
  assertEquals(rows.length, 8); // v132: plus 🏥 Hospital jobs (Bharose Jobs); v126 work menu + business opportunities (old: 9); v120: plus 🙋 పనివారు కావాలి; v117: minus 💼 job seeker; v116: plus 👷 నాకు పని కావాలి; v85: v82 five plus Chemist / shop (opens the Rx Desk); v101: plus Business; v104: plus My chemist
  for (const r of rows) { assert(/^[\x21-\x7e]{1,200}$/.test(r.id), r.id); assert(r.title.length <= 24, r.title); assert(r.description.length <= 72, r.id); }
  assert(b.interactive.action.button.length <= 20);
  assert(/[ఀ-౿]/.test(b.interactive.body.text));
  assert(!/[ఀ-౿]/.test((outBody(homeMenu("en")[0]!, "919000000001") as any).interactive.body.text));
});

Deno.test("v61 Hi list: every tap triggers its service word, no typing", () => {
  const w: Record<string, string> = { "hm.kids": "KIDS", "hm.temple": "TEMPLE", "hm.jobs": "JOBS", "hm.papers": "MY PAPERS", "hm.circle": "CIRCLES" };
  for (const [id, word] of Object.entries(w)) assertEquals(homeTap({ text: id }, "te"), word);
  assertEquals(homeTap({ text: "hm.lang" }, "te"), "ENGLISH");
  assertEquals(homeTap({ text: "hm.lang" }, "en"), "TELUGU");
  assertEquals(homeTap({ text: "kids" }, "te"), null);
  assertEquals(Object.keys(HOME_ROWS).length, 9);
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
  // v87: 💊 Chemist AI first; handler.ts answers it with chemai.ts (one-time Rx Desk link); ROLE_SCREENS is the plain fallback.
  assertEquals(Object.keys(HOME_ROWS).length, 9);
  assertEquals(Object.keys(HOME_ROWS).filter((k) => !CHAT_ROWS.has(k)).sort(), Object.keys(ROLE_SCREENS).sort());
  const b = outBody(homeMenu("te")[0]!, "919000000001") as Record<string, any>;
  for (const r of b.interactive.action.sections[0].rows) assert(r.id.startsWith("hm.r.") || r.id === "hm.sos", r.id);
  assertEquals(roleOf("hm.r.devotee"), "devotee"); assertEquals(ROLE_SCREENS["hm.r.devotee"]!.path, "/temple/space"); assertEquals(roleOf("hm.kids"), null);
  for (const id of Object.keys(ROLE_SCREENS)) {
    const o = roleScreen(id, "te", "");
    if (!o) { assert(ROLE_SCREENS[id]!.fallback, id); continue; }
    assert(o[0]!.cta!.button.length <= 20, id); assert(!/http/.test(o[0]!.text)); assert(o[0]!.cta!.url.startsWith("https://rx-fingertip.lovable.app/"));
  }
  assertEquals(homeTap({ text: "hm.r.driver" }, "te"), null);
  assertEquals(roleOf("hm.r.chemist"), "chemist"); assertEquals(ROLE_SCREENS["hm.r.chemist"]!.path, "/rx-desk");
  assert(roleScreen("hm.r.chemist", "te", "")![0]!.cta!.url.endsWith("/rx-desk"));
  assert(!("hm.r.passenger" in HOME_ROWS) && !("hm.r.driver" in HOME_ROWS) && !("hm.auto" in HOME_ROWS), "auto rows are paused");
});

Deno.test("v87 Hi + role name (typed, spoken or from a wa.me link) opens that role like a row tap", () => {
  for (const t of ["Hi Chemist AI", "hi chemist", "Hello, Medical shop!", "Hi 💊 Chemist AI", "హాయ్ కెమిస్ట్ AI", "నమస్తే మెడికల్ షాప్", "Hi Rx Desk", "Hii pharmacy"]) assertEquals(roleFromWords(t), "hm.r.chemist", t);
  assertEquals(roleFromWords("Hi Sanatana AI"), "hm.r.devotee");
  assertEquals(roleFromWords("hi pujari"), "hm.r.pujari");
  assertEquals(roleFromWords("Hello Job seeker"), "hm.r.job"); // v126: job seekers have their own row
  assertEquals(roleFromWords("Hi Employer"), "hm.r.employer");
  assertEquals(roleFromWords("హాయ్ యువత"), "hm.r.youth");
  // Plain Hi keeps the list; a name without the greeting keeps its old meaning; sentences and paused roles are not taken.
  for (const t of ["Hi", "hi ", "Chemist", "Pujari", "Hi I need a chemist near the bus stand", "Hi auto", "Hi driver", "hike", "history", ""]) assertEquals(roleFromWords(t), null, t);
  // Every role on the Hi list can be opened this way.
  const titles = Object.entries(HOME_ROWS).map(([id, r]) => [id, `Hi ${r[1]}`, `హాయ్ ${r[0]}`]);
  for (const [id, en, te] of titles) { assertEquals(roleFromWords(en), id, en); assertEquals(roleFromWords(te), id, te); }
});

Deno.test("v86 chemist words: menu words and desk words match, shop-code words and others do not", () => {
  for (const w of ["chemist", "Chemist", "కెమిస్ట్", "pharmacy", "medical shop", "మెడికల్ షాప్"]) { assert(CHEMIST_MENU_WORD.test(w), w); assert(!CHEMIST_DESK_WORD.test(w), w); }
  for (const w of ["rx", "RX", "rx desk", "Rx Desk", "రెక్స్ డెస్క్"]) { assert(CHEMIST_DESK_WORD.test(w), w); assert(!CHEMIST_MENU_WORD.test(w), w); }
  for (const w of ["shop", "myshop", "hi", "chemist near me", "rxx", "my chemist", "doctor", "hm.r.chemist"]) { assert(!CHEMIST_MENU_WORD.test(w) && !CHEMIST_DESK_WORD.test(w), w); }
  assert(roleScreen("hm.r.chemist", "te", "")![0]!.cta!.url.endsWith("/rx-desk"));
});

Deno.test("v104 one loop: 💊 My chemist row on the Hi list; its words map to it", () => {
  assert("hm.r.mychemist" in HOME_ROWS);
  assertEquals(ROLE_SCREENS["hm.r.mychemist"]!.path, "/my-shops");
  assertEquals(roleFromWords("Hi my chemist"), "hm.r.mychemist");
  const b = outBody(homeMenu("te")[0]!, "919000000001") as Record<string, any>;
  const rows = b.interactive.action.sections[0].rows as { id: string; title: string; description: string }[];
  assert(rows.length <= 10);
  assert(!rows.some((x) => x.id === "hm.r.mychemist")); // v125: off the work menu, words still work
  const r = HOME_ROWS["hm.r.mychemist"]!;
  assert(r[0].length <= 24 && r[2].length <= 72);
});

Deno.test("Temple AI: 'Hi Temple Circles' / 'Hi Temple AI' open the devotee row", () => {
  assertEquals(roleFromWords("Hi Temple Circles"), "hm.r.devotee");
  assertEquals(roleFromWords("Hi Temple AI"), "hm.r.devotee");
});

Deno.test("v125 work menu: only work, jobs, workers, employer, business, emergency; emergency lists the national numbers", () => {
  const ids = homeMenu("te")[0]!.list!.rows.map((r) => r.id);
  assertEquals(ids, ["hm.r.worker", "hm.r.job", "hm.r.health", "hm.r.needworker", "hm.r.employer", "hm.r.business", "hm.r.bizopp", "hm.sos"]);
  for (const k of Object.keys(WORK_ROWS)) for (const r of [WORK_ROWS[k]!]) { assert(r[0].length <= 24 && r[1].length <= 24, k); assert(r[2].length <= 72 && r[3].length <= 72, k); }
  for (const n of ["108", "100", "101", "112"]) { assert(sosOut("te").text!.includes(n)); assert(sosOut("en").text!.includes(n)); }
  assert(!/medicine|మందు|order/i.test(sosOut("en").text! + sosOut("te").text!));
});

Deno.test("v126: typed words match the page buttons; business opportunities says coming soon", async () => {
  assertEquals(roleFromWords("Hi I need a worker"), "hm.r.needworker");
  assertEquals(roleFromWords("Hi employer"), "hm.r.employer");
  assertEquals(roleFromWords("Hi business"), "hm.r.business");
  assertEquals(roleFromWords("Hi business opportunities"), "hm.r.bizopp");
  assertEquals(roleFromWords("Hi job seeker"), "hm.r.job");
  const { bizOppOut } = await import("./homemenu.ts");
  assert(bizOppOut("te").text!.includes("త్వరలో") && bizOppOut("en").text!.includes("coming soon"));
});
