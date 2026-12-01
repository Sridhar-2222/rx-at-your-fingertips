// v51: full-screen pages for jobs, Kids' Corner, Circles and Learn & Teach. Each page is offered only when switched on
// (flowId gives an id), its answer is checked like a typed answer, and every page message survives outBody.
import { assert, assertEquals } from "jsr:@std/assert@1";
import { outBody, type Inbound, type Out } from "./bot.ts";
import { handleHj, type HjOps, type HjState } from "./hjres.ts";
import { handleWaJobs, type JobsOps, type JobsState } from "./wajobs.ts";
import { choicesFor, handleKids, KB, RIDDLES, mathOf, type KidsOps, type KidsRow } from "./kids.ts";
import { handleCircles, IB, type IcCircle, type IcMe, type IcOps } from "./circles.ts";
import { handleClasses, LB, type LtOps, type LtState } from "./classes.ts";

const N = "919000000001";
const NOW = Date.UTC(2026, 11, 1, 6, 0, 0);
const msg = (text: string, kind = "text", extra: Partial<Inbound> = {}): Inbound => ({ id: "m", from: N, text, kind, phoneNumberId: "p1", ...extra });
const page = (token: string, data: Record<string, string>): Inbound => ({ id: "f", from: N, text: "", kind: "interactive", phoneNumberId: "p1", flow: { token, data } });
const on = async (_name: string) => "1234567890123";
const off = async (_name: string) => null;
const flows = (o: unknown): Out[] => (Array.isArray(o) ? o as Out[] : []).filter((x) => x.flow);
const text = (o: unknown): string => typeof o === "string" ? o : (Array.isArray(o) ? (o as Out[]).map((x) => x.text ?? "").join("\n") : "");
const sends = (o: unknown) => { for (const x of Array.isArray(o) ? o as Out[] : []) assert(outBody(x, N) !== null, JSON.stringify(x)); };

// ---- jobs: job seeker card ----
function hjFake(flowId = on) {
  let st: HjState | null = null;
  const ops: HjOps = {
    async state() { return { hj: st, other: false }; }, async set(_n, s) { st = s; }, async clear() { st = null; },
    async read() { return null; }, async finish() { return { code: "HJ-1" }; }, appUrl: "https://x", flowId,
  };
  return { ops, st: () => st };
}

Deno.test("v51 jobs: HEALTH JOBS opens the job card page (switched on) above the numbered list; off = the list only", async () => {
  const f = hjFake();
  const out = await handleHj(msg("HEALTH JOBS", "text", { name: "Ravi" }), "en", f.ops);
  const pg = flows(out);
  assertEquals(pg.length, 1);
  assertEquals(pg[0]!.flow!.token, "hj:profile");
  assertEquals(pg[0]!.flow!.screen, "PROFILE");
  assertEquals((pg[0]!.flow!.data as Record<string, unknown>).name, "Ravi");
  for (const k of ["edus", "exps"]) for (const r of (pg[0]!.flow!.data as Record<string, { title: string }[]>)[k]!) assert(r.title.length <= 30, r.title);
  assert(text(out).includes("1"), "numbered list still below");
  sends(out);
  assertEquals(typeof await handleHj(msg("HEALTH JOBS"), "en", hjFake(off).ops), "string");
});

Deno.test("v51 jobs: a filled job card becomes the same summary (1 = yes); bad cards are refused", async () => {
  const f = hjFake();
  const good = { name: "Ravi", job: "Staff nurse", edu: "e4", exp: "x1", town: "Karimnagar", pay: "18000", langs: "Telugu", work: "2 years ICU" };
  const s = text(await handleHj(page("hj:profile", good), "en", f.ops));
  assert(s.includes("Ravi") && s.includes("Staff nurse"), s);
  assertEquals(f.st()?.step, "confirm");
  const p = (f.st() as { p: { experience_years: number; town: string } }).p;
  assertEquals(p.experience_years, 1);
  assertEquals(p.town, "Karimnagar");
  for (const bad of [{ ...good, work: "call 9876543210" }, { ...good, edu: "e9" }, { ...good, name: "R" }, { ...good, work: "see https://x.y" }]) {
    const g = hjFake();
    const r = text(await handleHj(page("hj:profile", bad), "en", g.ops));
    assertEquals(g.st(), null, r);
  }
});

// ---- jobs: post a job ----
function wjFake(flowId = on) {
  let st: JobsState | null = null;
  const posted: string[] = [];
  const ops = {
    async state() { return { st, other: false }; }, async set(_n: string, s: JobsState) { st = s; }, async clear() { st = null; },
    async post(_n: string, d: { title: string }) { posted.push(d.title); return { code: "JB-7" }; }, flowId,
  } as unknown as JobsOps;
  return { ops, st: () => st, posted };
}

Deno.test("v51 jobs: POST JOB opens the post page; a filled page shows the draft, 1 posts it; fees refused", async () => {
  const f = wjFake();
  const out = await handleWaJobs(msg("POST JOB"), "en", f.ops);
  assertEquals(flows(out)[0]!.flow!.token, "wj:post");
  sends(out);
  const d = await handleWaJobs(page("wj:post", { role: "Electrician", place: "Karimnagar", pay: "15000", note: "Sri Ram Electricals" }), "en", f.ops);
  assert(text(d).includes("Electrician"), text(d));
  assertEquals((f.st() as { step: string }).step, "confirm");
  await handleWaJobs(msg("1"), "en", f.ops);
  assertEquals(f.posted, ["Electrician"]);
  const g = wjFake();
  await handleWaJobs(page("wj:post", { role: "Helper", place: "Karimnagar", pay: "10000", note: "registration fee 500" }), "en", g.ops);
  assertEquals(g.st(), null);
  assertEquals(flows(await handleWaJobs(msg("POST JOB"), "en", wjFake(off).ops)).length, 0);
});

// ---- Kids' Corner ----
function kidsFake(start: KidsRow, flowId = on) {
  let row: KidsRow = start;
  const ops: KidsOps = {
    async get() { return structuredClone(row); }, async save(_n, p) { row = { ...row, ...p }; }, async remove() {},
    async clip() { return null; }, async isHost() { return false; }, async keep() { return null; }, async addClip() {}, flowId,
  };
  return { ops, row: () => row };
}
const kid = (state = {}): KidsRow => ({ consent_at: "2026-12-01T00:00:00Z", nickname: "Chintu", state, day: null, plays: 0 });

Deno.test("v51 kids: a riddle opens full screen with three answers, one right; tapping it is checked like typing", async () => {
  const f = kidsFake(kid({ step: "menu", until: NOW + 60_000, rc: 0 }));
  const out = await handleKids(msg(KB.riddle, "interactive"), "en", f.ops, NOW);
  const pg = flows(out)[0]!;
  assertEquals(pg.flow!.token, "kids:r:0");
  const opts = (pg.flow!.data as { options: { id: string }[] }).options.map((o) => o.id);
  assertEquals(opts.length, 3);
  assert(opts.includes("r0"));
  sends(out);
  const right = await handleKids(page("kids:r:0", { pick: "r0" }), "en", f.ops, NOW + 1000);
  assert(text(right).includes(RIDDLES[0]!.say_en), text(right));
  // wrong first: hint + the page again
  const g = kidsFake(kid({ step: "riddle", i: 0, tries: 0, until: NOW + 60_000 }));
  const wrong = await handleKids(page("kids:r:0", { pick: "r7" }), "en", g.ops, NOW);
  assert(text(wrong).includes("Hint"), text(wrong));
  assertEquals(flows(wrong).length, 1);
  // an old page for a game that moved on
  const h = kidsFake(kid({ step: "menu", until: NOW + 60_000 }));
  assert(text(await handleKids(page("kids:r:3", { pick: "r3" }), "en", h.ops, NOW)).includes("already over"));
});

Deno.test("v51 kids: counting puzzle choices hold the answer (0–20), 0 included; switched off = chat game", async () => {
  for (let i = 0; i < 60; i++) {
    const c = choicesFor("math", i, "en").map((x) => Number(x.id.slice(1)));
    assertEquals(new Set(c).size, 3, `${i}`);
    assert(c.includes(mathOf(i).ans), `${i}`);
    for (const v of c) assert(v >= 0 && v <= 20, `${i}:${v}`);
  }
  const f = kidsFake(kid({ step: "math", i: 3, tries: 0, until: NOW + 60_000 }));
  const out = await handleKids(page("kids:m:3", { pick: `n${mathOf(3).ans}` }), "en", f.ops, NOW);
  assert(text(out).includes("is right"), text(out));
  const off1 = kidsFake(kid({ step: "menu", until: NOW + 60_000 }), off);
  assertEquals(flows(await handleKids(msg(KB.math, "interactive"), "en", off1.ops, NOW)).length, 0);
});

// ---- Circles ----
const NURSES: IcCircle = { id: "c1", code: "nurses", name_en: "Nurses & Health", name_te: "నర్సులు & ఆరోగ్యం", jobs: true };
function icFake(me: IcMe, flowId = on) {
  const calls: string[] = [];
  const ops = {
    async me() { return me; }, async postOpen() { calls.push("postOpen"); return { ok: true, circle: NURSES }; }, async postCancel() { calls.push("postCancel"); },
    async post(_n: string, kind: string, body: string | null, _mid: string | null, link: string | null) { calls.push(`post:${kind}:${body}:${link}`); return { ok: true, circle: NURSES, name: "Ravi", sparks: 4, notify: [] }; },
    async home() { return { ok: true, sparks: 4 }; }, flowId,
  } as unknown as IcOps;
  return { ops, calls };
}

Deno.test("v51 circles: Post also offers the full-screen page; a filled page posts words or a video link", async () => {
  const f = icFake({ known: true, nickname: "Ravi", circle: NURSES });
  const out = await handleCircles(msg(IB.post, "interactive"), "en", f.ops, NOW);
  assertEquals(flows(out)[0]!.flow!.token, "ic:post");
  sends(out);
  const p = icFake({ known: true, nickname: "Ravi", circle: NURSES, posting: true });
  assert(text(await handleCircles(page("ic:post", { words: "Walk-in tomorrow?", link: "" }), "en", p.ops, NOW)).includes("live on the wall"));
  assert(p.calls.includes("post:text:Walk-in tomorrow?:null"));
  assert(p.calls.includes("postCancel"), "the chat post window closes");
  const l = icFake({ known: true, nickname: "Ravi", circle: NURSES });
  await handleCircles(page("ic:post", { words: "my dance", link: "https://youtu.be/abc" }), "en", l.ops, NOW);
  assert(l.calls.includes("post:link:my dance:https://youtu.be/abc"));
  const bad = icFake({ known: true, nickname: "Ravi", circle: NURSES });
  assert(text(await handleCircles(page("ic:post", { words: "see", link: "https://evil.example/x" }), "en", bad.ops, NOW)).includes("Only YouTube"));
  assert(!bad.calls.some((c) => c.startsWith("post:")));
  assertEquals(flows(await handleCircles(msg(IB.post, "interactive"), "en", icFake({ known: true, nickname: "Ravi", circle: NURSES }, off).ops, NOW)).length, 0);
});

// ---- Learn & Teach ----
const POST = "0b0b0b0b-1111-2222-3333-444455556666";
function ltFake(st: LtState | null, flowId = on) {
  let state = st;
  const calls: string[] = [];
  const ops = {
    async state() { return state; }, async setState(_n: string, s: LtState | null) { state = s; },
    async my() { calls.push("my"); return { teacher: null, posts: [], to_me: [] }; }, async account() { calls.push("account"); },
    async ask(_n: string, post: string, name: string, share: boolean) { calls.push(`ask:${post}:${name}:${share}`); return { title: "Keyboard", for_kids: false, teacher_wa: "919000000009" }; },
    async saveTeacher(_n: string, c: { name: string; kind: string; subjects?: string[]; kids?: boolean }, share: boolean) { calls.push(`card:${c.name}:${c.kind}:${(c.subjects ?? []).join("|")}:${c.kids}:${share}`); },
    flowId,
  } as unknown as LtOps;
  return { ops, calls, state: () => state };
}

Deno.test("v51 classes: Ask to join and the teacher card open full screen; filled pages do the same as typing", async () => {
  const a = ltFake({ step: "detail", post: POST });
  const askOut = await handleClasses(msg(LB.ask, "interactive"), "en", a.ops);
  assertEquals(flows(askOut)[0]!.flow!.token, `lt:ask:${POST}`);
  sends(askOut);
  const done = await handleClasses(page(`lt:ask:${POST}`, { name: "Ravi + Chintu", share: "no" }), "en", a.ops);
  assert(a.calls.includes(`ask:${POST}:Ravi + Chintu:false`), a.calls.join());
  assert(text(done).includes("Asked to join"));
  const t = ltFake(null);
  const card = await handleClasses(msg("TEACH"), "en", t.ops);
  assertEquals(flows(card)[0]!.flow!.token, "lt:card");
  sends(card);
  await handleClasses(page("lt:card", { name: "Lalitha Madam", kind: "music", subjects: "keyboard, tabla", town: "", kids: "yes", share: "yes" }), "en", t.ops);
  assert(t.calls.includes("card:Lalitha Madam:music:keyboard|tabla:true:true"), t.calls.join());
  const bad = ltFake(null);
  assert(text(await handleClasses(page("lt:card", { name: "L", kind: "music", subjects: "x", kids: "no", share: "no" }), "en", bad.ops)).includes("not right"));
  assert(!bad.calls.some((c) => c.startsWith("card:")));
});

Deno.test("v51: page words are Telugu first and never name a medicine or say 'app'", async () => {
  const outs: unknown[] = [
    await handleHj(msg("HEALTH JOBS"), "te", hjFake().ops), await handleWaJobs(msg("POST JOB"), "te", wjFake().ops),
    await handleKids(msg(KB.riddle, "interactive"), "te", kidsFake(kid({ step: "menu", until: NOW + 60_000 })).ops, NOW),
    await handleCircles(msg(IB.post, "interactive"), "te", icFake({ known: true, nickname: "R", circle: NURSES }).ops, NOW),
    await handleClasses(msg("TEACH"), "te", ltFake(null).ops),
  ];
  for (const o of outs) for (const p of flows(o)) {
    const all = JSON.stringify(p.flow!.data) + (p.text ?? "");
    assert(!/medicine|tablet|prescription|మందు|\bapp\b|యాప్/i.test(all), all);
    assert(/[ఀ-౿]/.test(all), "Telugu");
  }
});
