import { assert, assertEquals } from "jsr:@std/assert@1";
import { handleClasses, LB, splitSubjects, type LtMy, type LtOps, type LtPost, type LtState } from "./classes.ts";
import type { Inbound, Out } from "./bot.ts";

const P = "919000030002", TCH = "919000030001";
const msg = (text: string, from = P): Inbound => ({ id: "m", from, text, kind: "text", phoneNumberId: "p1" });
const post = (id: string, title: string, kids = false): LtPost => ({ id, kind: "batch", title, when_text: "Sat 4 pm", town: null, body: null,
  is_free: false, seats: null, for_kids: kids, age_from: kids ? 6 : null, age_to: kids ? 9 : null,
  teacher: { name: "Lalitha Madam", kind: "music", town: "Karimnagar", subjects: ["Veena"] } });

function fake(opts: { posts?: LtPost[]; teacher?: boolean; kidsOk?: boolean; fail?: string } = {}) {
  const st = new Map<string, LtState>();
  const calls: string[] = [];
  const my: LtMy = { teacher: opts.teacher ? { display_name: "Lalitha Madam", kind: "music", subjects: ["Veena"], town: null, kids_ok: !!opts.kidsOk } : null,
    posts: [{ id: "p1", title: "Veena for kids", when_text: null, hidden: false }],
    to_me: [{ id: "r1", direction: "ask", status: "waiting", learner_name: "Anu", for_child: true, about: "Veena for kids", phone: null }], mine: [] };
  const ops: LtOps = {
    async state(n) { return st.get(n) ?? null; },
    async setState(n, s) { if (s) st.set(n, structuredClone(s)); else st.delete(n); },
    async browse(kids) { return (opts.posts ?? []).filter((p) => !kids || p.for_kids); },
    async my() { return my; },
    async account(n) { calls.push(`account:${n}`); },
    async saveTeacher(_n, c, share) { if (opts.fail) throw new Error(opts.fail); calls.push(`teacher:${c.name}:${c.kind}:${c.subjects?.join("|")}:${c.town}:${c.kids}:${share}`); my.teacher = { display_name: c.name, kind: c.kind, subjects: c.subjects ?? [], town: c.town ?? null, kids_ok: !!c.kids }; },
    async announce(_n, a, kids, ages) { calls.push(`announce:${a.kind}:${a.title}:${a.when}:${kids}:${ages?.join("-")}`); },
    async remove(_n, id) { calls.push(`remove:${id}`); },
    async ask(_n, p, name, share) { if (opts.fail) throw new Error(opts.fail); calls.push(`ask:${p}:${name}:${share}`); return { title: "Veena for kids", for_kids: true, teacher_wa: TCH }; },
    async answer(_n, r, a) { calls.push(`answer:${r}:${a}`); return { status: a ? "accepted" : "declined", about: "Veena for kids", learner_name: "Anu", learner_wa: P,
      learner_phone: a ? "+919000030002" : null, teacher_name: "Lalitha Madam", teacher_phone: a ? "+919000030001" : null }; },
  };
  return { ops, calls, st };
}
const arr = (r: unknown) => r as Out[];
const allText = (r: unknown) => (typeof r === "string" ? r : arr(r).map((o) => o.text ?? "").join("\n"));

Deno.test("classes: ordinary messages are not ours", async () => {
  const f = fake();
  for (const t of ["auto to busstand", "1", "hi", "KIDS", "SAVE notes", "STOP"]) assertEquals(await handleClasses(msg(t), "en", f.ops), undefined);
});

Deno.test("classes: parent finds a kids class, asks to join, teacher is told; no number shown", async () => {
  const f = fake({ posts: [post("a", "Tabla"), post("k", "Veena for kids", true)] });
  const l = arr(await handleClasses(msg("KIDS CLASSES"), "en", f.ops));
  assertEquals(l[0].list?.rows.length, 1);
  const d = arr(await handleClasses(msg(l[0].list!.rows[0].id), "en", f.ops));
  assert(d[0].text?.includes("Ages 6–9"));
  assert(d[0].text?.includes("parent"));
  assertEquals(d[0].buttons?.[0].id, LB.ask);
  assert(allText(await handleClasses(msg(LB.ask), "en", f.ops)).includes("name"));
  await handleClasses(msg("Ravi for Anu"), "en", f.ops);
  const done = arr(await handleClasses(msg(LB.shareY), "en", f.ops));
  assertEquals(f.calls, [`account:${P}`, "ask:k:Ravi for Anu:true"]);
  assert(done[0].text?.includes("Never pay"));
  const alert = done.find((o) => o.to === TCH);
  assert(alert?.text?.includes("Ravi for Anu"));
  assert(!/\d{10}/.test(allText(done)));
  assertEquals(f.st.get(P), undefined);
});

Deno.test("classes: Hi during a step leaves it for the menu", async () => {
  const f = fake({ posts: [post("a", "Tabla")] });
  await handleClasses(msg("CLASSES"), "en", f.ops);
  assertEquals(await handleClasses(msg("Hi"), "en", f.ops), undefined);
  assertEquals(f.st.get(P), undefined);
});

Deno.test("classes: a teacher makes a card with the children's promise", async () => {
  const f = fake();
  assert(allText(await handleClasses(msg("TEACH", TCH), "te", f.ops)).includes("పేరు"));
  await handleClasses(msg("Lalitha Madam", TCH), "en", f.ops);
  await handleClasses(msg("LT_K:music", TCH), "en", f.ops);
  await handleClasses(msg("Veena, singing and keyboard", TCH), "en", f.ops);
  const k = arr(await handleClasses(msg("SKIP", TCH), "en", f.ops));
  assert(k[0].text?.includes("parent's OK"));
  await handleClasses(msg(LB.kidsY, TCH), "en", f.ops);
  const menu = arr(await handleClasses(msg(LB.phN, TCH), "en", f.ops));
  assertEquals(f.calls, [`account:${TCH}`, "teacher:Lalitha Madam:music:Veena|singing|keyboard:null:true:false"]);
  assertEquals(menu[1].buttons?.map((b) => b.id), [LB.ann, LB.req, LB.mine]);
});

Deno.test("classes: announce a children's class with an age group", async () => {
  const f = fake({ teacher: true, kidsOk: true });
  await handleClasses(msg(LB.ann, TCH), "en", f.ops);
  await handleClasses(msg("LT_AK:batch", TCH), "en", f.ops);
  await handleClasses(msg("Veena for kids", TCH), "en", f.ops);
  const age = arr(await handleClasses(msg("Sat 4 pm", TCH), "en", f.ops));
  assert(age[0].list?.rows.some((r) => r.id === "LT_AGE:6-9"));
  const c = arr(await handleClasses(msg("LT_AGE:6-9", TCH), "en", f.ops));
  assertEquals(c[0].buttons?.[0].id, LB.postY);
  assert(allText(await handleClasses(msg(LB.postY, TCH), "en", f.ops)).includes("KIDS CLASSES"));
  assertEquals(f.calls, ["announce:batch:Veena for kids:Sat 4 pm:true:6-9"]);
});

Deno.test("classes: teacher accepts; both sides get the shared numbers only now", async () => {
  const f = fake({ teacher: true });
  const l = arr(await handleClasses(msg(LB.req, TCH), "en", f.ops));
  await handleClasses(msg(l[0].list!.rows[0].id, TCH), "en", f.ops);
  const r = arr(await handleClasses(msg(LB.acc, TCH), "en", f.ops));
  assertEquals(f.calls, ["answer:r1:true"]);
  assert(r[0].text?.includes("wa.me/919000030002"));
  assert(r.find((o) => o.to === P)?.text?.includes("wa.me/919000030001"));
});

Deno.test("classes: database refusals become short replies; REMOVE CLASS works", async () => {
  const f = fake({ posts: [post("a", "Tabla")], fail: "ERROR: already" });
  await handleClasses(msg("CLASSES"), "en", f.ops);
  await handleClasses(msg("1"), "en", f.ops);
  await handleClasses(msg(LB.ask), "en", f.ops);
  await handleClasses(msg("Ravi"), "en", f.ops);
  assert(allText(await handleClasses(msg(LB.shareN), "en", f.ops)).includes("Already asked"));
  const g = fake({ teacher: true });
  assert(allText(await handleClasses(msg("REMOVE CLASS 1", TCH), "en", g.ops)).includes("Removed"));
  assertEquals(g.calls, ["remove:p1"]);
});

Deno.test("classes: subjects split in English and Telugu", () => {
  assertEquals(splitSubjects("కీబోర్డ్ మరియు తబలా"), ["కీబోర్డ్", "తబలా"]);
  assertEquals(splitSubjects("a1, a1 / b2"), ["a1", "b2"]);
});
