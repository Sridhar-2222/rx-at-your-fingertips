import { assert, assertEquals } from "jsr:@std/assert@1";
import type { Inbound, Out } from "./bot.ts";
import { availFrom, handlePani, isStart, villageFrom, workFrom, type PnMe, type PnOps, type PnSave } from "./pani.ts";

// In-memory stand-in for pn_get_svc / pn_save_svc.
function fake() {
  const rows = new Map<string, PnMe & { lat?: number; ready?: boolean; no_work?: boolean }>();
  const ops: PnOps = {
    me(n) {
      const r = rows.get(n);
      if (!r) return Promise.resolve({ known: false });
      return Promise.resolve({ ...r, known: true, has_loc: r.lat !== undefined, ready_today: !!r.ready,
        registered: !!r.work && (!!r.village || r.lat !== undefined) && !!r.avail });
    },
    save(n, p: PnSave) {
      const r = rows.get(n) ?? { known: true };
      Object.assign(r, p);
      rows.set(n, r);
      return Promise.resolve({ ok: true });
    },
  };
  return { ops, rows };
}
const msg = (text: string, extra: Partial<Inbound> = {}): Inbound =>
  ({ id: "w1", from: "919000000001", text, kind: "text", phoneNumberId: null, name: "Ramesh", ...extra });
const buttons = (o: Out[]) => o.flatMap((x) => x.buttons ?? []);
const rows = (o: Out[]) => o.flatMap((x) => x.list?.rows ?? []);
const text = (o: Out[]) => o.map((x) => x.text ?? "").join("\n");

Deno.test("pani: tap-only sign-up, one question per screen, ≤3 buttons, ≤10 list rows", async () => {
  const { ops, rows: db } = fake();
  let o = (await handlePani(msg("నాకు పని కావాలి"), "te", ops))!;
  assert(text(o).includes("ఏం పని చేస్తారు?"));
  assertEquals(rows(o).length, 10); // v122: nine work types + "more work" (25 types over three pages)
  assertEquals(rows(o).at(-1)?.id, "PN_MORE");
  for (const r of rows(o)) assert(r.title.length <= 24, r.title);
  o = (await handlePani(msg("PN_W:paint"), "te", ops))!;
  assert(text(o).includes("మీ పేరు, వయసు, ఊరు / ఏరియా"));
  assertEquals(buttons(o).length, 2);
  o = (await handlePani(msg("PN_LOC"), "te", ops))!;
  assert(o[0].askLocation);
  o = (await handlePani(msg("", { kind: "location", loc: { lat: 18.43, lng: 79.12 } }), "te", ops))!;
  assert(text(o).includes("మీరు ఎప్పుడు పనికి వస్తారు?"));
  assertEquals(buttons(o).map((b) => b.id), ["PN_A:today", "PN_A:tomorrow", "PN_A:daily"]);
  o = (await handlePani(msg("PN_A:daily"), "te", ops))!;
  const t = text(o);
  assert(t.includes("మీ వివరాలు నమోదయ్యాయి") && t.includes("పెయింటింగ్") && t.includes("ప్రతి రోజు"));
  assert(t.includes("తర్వాత మళ్లీ \"పని\" అని పంపండి")); // v131-r2: no unverified alert promise
  assertEquals(buttons(o).map((b) => b.id), ["PN_JOBS", "PN_CHANGE"]); // v131: no jobs yet → all work nearby / other work
  assertEquals(db.get("919000000001")?.name, "Ramesh"); // WhatsApp name, never asked
});

Deno.test("v131: the second visit shows the work types, then the jobs of that type (no ready/today/change buttons)", async () => {
  const { ops, rows: db } = fake();
  db.set("919000000001", { known: true, name: "Ramesh", work: "farm", village: "Manakondur", avail: "daily" });
  let o = (await handlePani(msg("పని"), "te", ops))!;
  assert(text(o).includes("ఏం పని చేస్తారు?"));
  assertEquals(buttons(o), []);
  assertEquals(rows(o).length, 10);
  o = (await handlePani(msg("PN_W:cook"), "te", ops))!; // nothing asked again; no jobs yet
  assert(text(o).includes("వంట") && text(o).includes("ఎవరూ అడగలేదు"));
  assertEquals(buttons(o).map((b) => b.id), ["PN_JOBS", "PN_CHANGE"]);
  assertEquals(db.get("919000000001")?.work, "cook");
  o = (await handlePani(msg("నేను ఈరోజు పనికి రెడీగా ఉన్నాను"), "te", ops))!; // typed words still work
  assert(text(o).includes("అందుబాటులో"));
  assert(db.get("919000000001")?.ready);
});

Deno.test("v131: with open requests, the chosen work type shows them as one list", async () => {
  const { ops, rows: db } = fake();
  const asked: (string | undefined)[] = [];
  ops.board = (_n, _l, _h, work) => { asked.push(work); return Promise.resolve({ text: "💼 దగ్గర్లో పని (1)", list: { button: "పని చూడండి", rows: [{ id: "ND_V:1", title: "⚡ వంట" }] } }); };
  db.set("919000000001", { known: true, name: "Ramesh", work: "farm", village: "Manakondur", avail: "daily" });
  await handlePani(msg("నాకు పని కావాలి"), "te", ops);
  const o = (await handlePani(msg("వంట పని", { viaVoice: true }), "te", ops))!;
  assertEquals(asked, ["cook"]);
  assertEquals(rows(o).map((r) => r.id), ["ND_V:1"]);
});

Deno.test("pani: voice answers pick one clear option; unclear voice brings the buttons back", async () => {
  const { ops } = fake();
  await handlePani(msg("నాకు పని కావాలి"), "te", ops);
  let o = (await handlePani(msg("నేను పొలం పని చేస్తాను", { viaVoice: true }), "te", ops))!;
  assert(text(o).includes("పేరు, వయసు"));
  o = (await handlePani(msg("PN_SAY"), "te", ops))!;
  o = (await handlePani(msg("మా ఊరు తిమ్మాపూర్", { viaVoice: true }), "te", ops))!;
  assert(text(o).includes("ఎప్పుడు"));
  o = (await handlePani(msg("హ్మ్", { viaVoice: true }), "te", ops))!;
  assert(text(o).includes("అర్థం కాలేదు"));
  assertEquals(buttons(o).length, 3);
  o = (await handlePani(msg("రేపు వస్తాను", { viaVoice: true }), "te", ops))!;
  assert(text(o).includes("తిమ్మాపూర్") && text(o).includes("రేపు"));
});

Deno.test("pani: more work types, change work, no work today", async () => {
  const { ops } = fake();
  await handlePani(msg("నాకు పని కావాలి"), "te", ops);
  let o = (await handlePani(msg("PN_MORE"), "te", ops))!;
  assertEquals(rows(o).length, 10);
  assertEquals(rows(o)[0].id, "PN_W:shop");
  assertEquals(rows(o).at(-1)?.id, "PN_MORE3");
  // six pages: 49 work types + any + other, each page ≤10 rows, every title ≤24
  const seen = new Set<string>();
  for (let p = 3; p <= 6; p++) {
    for (const r of rows(o)) { assert(r.title.length <= 24, r.title); seen.add(r.id); }
    o = (await handlePani(msg(p === 3 ? "PN_MORE3" : `PN_MORE${p}`), "te", ops))!;
    assert(rows(o).length <= 10);
  }
  for (const r of rows(o)) { assert(r.title.length <= 24, r.title); seen.add(r.id); }
  assertEquals(rows(o).map((r) => r.id).slice(-2), ["PN_W:any", "PN_W:other"]);
  assertEquals([...seen].filter((id) => id.startsWith("PN_W:")).length, 51 - 9);
  o = (await handlePani(msg("PN_W:cattle"), "te", ops))!;
  assert(text(o).includes("పేరు, వయసు"));
  o = (await handlePani(msg("PN_NONE"), "te", ops))!;
  assertEquals(buttons(o).map((b) => b.id), ["PN_READY"]);
  o = (await handlePani(msg("PN_CHANGE"), "te", ops))!;
  assert(text(o).includes("ఏం పని చేస్తారు?"));
});

Deno.test("pani: not ours without its words, taps or a waiting question; Hi lets go", async () => {
  const { ops } = fake();
  assertEquals(await handlePani(msg("JOBS"), "te", ops), undefined);
  assertEquals(await handlePani(msg("", { kind: "location", loc: { lat: 1, lng: 2 } }), "te", ops), undefined);
  await handlePani(msg("నాకు పని కావాలి"), "te", ops);
  assertEquals(await handlePani(msg("Hi"), "te", ops), undefined);
  assertEquals(await handlePani(msg("TEMPLE"), "te", ops), undefined); // step cleared by Hi
});

Deno.test("pani: word readers", () => {
  assertEquals(workFrom("హమాలీ పని"), "loading");
  assertEquals(workFrom("వంట"), "cook");
  assertEquals(workFrom("డ్రైవర్ పని"), "driver");
  assertEquals(workFrom("టైలరింగ్"), "tailor");
  assertEquals(workFrom("పత్తి ఏరడం"), "cotton");
  assertEquals(workFrom("బీడీలు చుడతాను"), "beedi");
  assertEquals(workFrom("granite polishing"), "granite");
  assertEquals(workFrom("పెయింట్ మరియు వడ్రంగి"), null); // two matches → ask again
  assertEquals(availFrom("ఇవాళే"), "today");
  assertEquals(villageFrom("ఊరు: కరీంనగర్"), "కరీంనగర్");
  assertEquals(villageFrom("9876543210"), null);
});

Deno.test("pani: English", async () => {
  const { ops } = fake();
  const o = (await handlePani(msg("I want work"), "en", ops))!;
  assert(text(o).includes("What work do you do?"));
});

Deno.test("v117: Hindi words start the flow too", () => {
  for (const t of ["मुझे काम चाहिए", "काम चाहिए", "I want work", "నాకు పని కావాలి"]) assert(isStart(t), t);
  assert(!isStart("काम चाहिए क्या"));
});

Deno.test("v117: typed 'నేను ఈరోజు పనికి రెడీగా ఉన్నాను' marks today; 'ఈరోజు పని వద్దు' cancels; a new person is asked the questions first", async () => {
  const run = async (text: string, me: PnMe) => { const saved: PnSave[] = []; const out = await handlePani({ from: "919000000001", text } as Inbound, "te", { async me() { return me; }, async save(_n, p) { saved.push(p); return { ok: true }; } }); return { out, saved }; };
  const reg = { known: true, registered: true, name: "R", work: "construction", village: "X", avail: "today" } as PnMe;
  for (const w of ["నేను ఈరోజు పనికి రెడీగా ఉన్నాను", "ఈరోజు రెడీ", "Ready today", "आज तैयार हूँ"]) { const r = await run(w, reg); assert(r.out, w); assert(r.saved.some((p) => (p as any).ready === true), w); }
  for (const w of ["ఈరోజు పని వద్దు", "No work today"]) { const r = await run(w, reg); assert(r.saved.some((p) => (p as any).no_work === true), w); }
  const fresh = await run("నేను ఈరోజు పనికి రెడీగా ఉన్నాను", { known: false } as PnMe);
  assert(fresh.out); assert(!fresh.saved.some((p) => (p as any).ready === true));
});

Deno.test("v119: start always asks 'ఏం పని?' first (even with a saved work); after the work, one details-page button", async () => {
  const saved: PnSave[] = [];
  const ops: PnOps = { async me() { return { known: true, work: "plumb" } as PnMe; }, async save(_n, p) { saved.push(p); return { ok: true }; } };
  const a = await handlePani({ from: "919000000001", text: "నాకు పని కావాలి" } as Inbound, "te", ops, async () => "https://x/go/1");
  assert(a?.[0]?.list, "work list first");
  const b = await handlePani({ from: "919000000001", text: "PN_W:paint" } as Inbound, "te", ops, async () => "https://x/go/1");
  assertEquals(b?.[0]?.cta?.url, "https://x/go/1");
  const c = await handlePani({ from: "919000000001", text: "PN_W:paint" } as Inbound, "te", ops, async () => null);
  assert(!c?.[0]?.cta, "no link: the chat questions go on");
});

Deno.test("v121: నాకు పని కావాలి = worker list; ఉద్యోగం / job కావాలి = Jobs with 3 kinds", async () => {
  const { JOB_WORDS, NAUKRI_WORDS, instantWorkList, jobsMenu } = await import("./pani.ts");
  for (const t of ["నాకు పని కావాలి", "పని కావాలి", "Naku pani kavali", "naaku pani kaavali"]) assert(JOB_WORDS.test(t) && !NAUKRI_WORDS.test(t), t);
  for (const t of ["ఉద్యోగం కావాలి", "job కావాలి", "Job కావాలి", "నాకు ఉద్యోగం కావాలి", "I want a job", "Udyogam kavali", "job kavali"]) assert(NAUKRI_WORDS.test(t) && !JOB_WORDS.test(t), t);
  assert(!JOB_WORDS.test("పనివారు కావాలి"));
  assertEquals(instantWorkList("te").list?.rows.length, 10);
  assertEquals(jobsMenu("te").list?.rows.map((r) => r.id), ["NK_C:qualified", "NK_C:professional", "NK_C:business"]);
});

Deno.test("v121: Jobs — kind tap asks one line, then village and when, all in WhatsApp", async () => {
  const { handlePani } = await import("./pani.ts");
  // deno-lint-ignore no-explicit-any
  let me: any = { known: false };
  const ops = { async me() { return me; }, async save(_n: string, p: Record<string, unknown>) { me = { ...me, ...p, known: true }; if (p.village) me.has_loc = false; return { ok: true }; } };
  const m = (text: string) => ({ id: "x", from: "919000000001", text, kind: "text", phoneNumberId: null });
  const a = await handlePani(m("ఉద్యోగం కావాలి"), "te", ops);
  assertEquals(a?.[0].list?.rows.length, 3);
  const b = await handlePani(m("NK_C:qualified"), "te", ops);
  assert((b?.[0].text ?? "").includes("చదువు"));
  assertEquals(me.category, "qualified");
  const c = await handlePani(m("Degree, accounts ఉద్యోగం"), "te", ops);
  assertEquals(me.detail, "Degree, accounts ఉద్యోగం");
  assert((c?.[0].text ?? "").includes("పేరు, వయసు"));
  await handlePani(m("Karimnagar"), "te", ops);
  const d = await handlePani(m("PN_A:daily"), "te", ops);
  assert((d?.[0].text ?? "").includes("Degree, accounts"));
});

Deno.test("pani: name, age, village and area in one message (voice or typed)", async () => {
  const { ops, rows: db } = fake();
  await handlePani(msg("నాకు పని కావాలి"), "te", ops);
  await handlePani(msg("PN_W:plumb"), "te", ops);
  const o = (await handlePani(msg("నా పేరు సురేష్ వయసు 29 కరీంనగర్ మంకమ్మతోట లో ఉంటాను", { viaVoice: true }), "te", ops))!;
  assert(text(o).includes("ఎప్పుడు"));
  const r = db.get("919000000001")!;
  assertEquals([r.name, r.age, r.village, r.area], ["సురేష్", 29, "కరీంనగర్", "మంకమ్మతోట"]);
  const s = (await handlePani(msg("PN_A:today"), "te", ops))!;
  assert(text(s).includes("👤 సురేష్ · 29 ఏళ్ళు") && text(s).includes("కరీంనగర్, మంకమ్మతోట"));
});

Deno.test("v129: a worker with a place who changes work is NOT asked name, age, place again (owner phone test)", async () => {
  const { ops, rows: db } = fake();
  db.set("919000000001", { known: true, name: "Ramesh", work: "farm", village: "Karimnagar", avail: "today" });
  let o = (await handlePani(msg("PN_CHANGE"), "te", ops))!;
  o = (await handlePani(msg("PN_W:carpenter"), "te", ops))!;
  assert(!text(o).includes("మీ పేరు, వయసు"), text(o));
  assertEquals(db.get("919000000001")?.work, "carpenter");
  o = (await handlePani(msg("PN_READY"), "te", ops))!;
  assertEquals(buttons(o).map((b) => b.id), ["PN_CHANGE"]);
  assert(text(o).includes("చూడటానికి")); // v131-r2: no unverified alert promise
});

Deno.test("v129: a worker with no place yet is still asked the details once", async () => {
  const { ops, rows: db } = fake();
  db.set("919000000002", { known: true, work: "farm" });
  const o = (await handlePani({ ...msg("PN_W:carpenter"), from: "919000000002" }, "te", ops))!;
  assert(text(o).includes("మీ పేరు, వయసు, ఊరు / ఏరియా"), text(o));
});
