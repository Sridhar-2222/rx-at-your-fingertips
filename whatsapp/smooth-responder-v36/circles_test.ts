import { assert, assertEquals } from "jsr:@std/assert@1";
import { dailyJobsText, FAILED, handleCircles, IB, POSTED, wallOuts, type IcCircle, type IcMe, type IcOps, type IcPost } from "./circles.ts";
import { outBody, type Inbound } from "./bot.ts";

const msg = (text: string, kind = "text"): Inbound => ({ id: "m1", from: "919000000001", text, kind, phoneNumberId: "p1" });
const NURSES: IcCircle = { id: "c1", code: "nurses", name_en: "Nurses & Health jobs", name_te: "నర్సులు & ఆరోగ్య ఉద్యోగాలు", jobs: true };
const FUN: IcCircle = { id: "c8", code: "fun", name_en: "Fun & Talent", name_te: "సరదా & టాలెంట్", jobs: false };

function fake(me: IcMe, opts: { postReason?: string } = {}) {
  const calls: string[] = [];
  const ops: IcOps = {
    async me() { calls.push("me"); return me; },
    async list() { calls.push("list"); return [{ n: 1, code: "nurses", name_en: NURSES.name_en, name_te: NURSES.name_te, members: 12 }, { n: 8, code: "fun", name_en: FUN.name_en, name_te: FUN.name_te, members: 40 }]; },
    async pick(_n, k) { calls.push(`pick:${k}`); return me.nickname ? { ok: true, circle: NURSES, nickname: me.nickname } : { ok: false, reason: "no_name", circle: NURSES }; },
    async name(_n, nm) { calls.push(`name:${nm}`); return /\d{10}/.test(nm.replace(/\D/g, "")) ? { ok: false, reason: "no_phone" } : { ok: true, nickname: nm, circle: NURSES }; },
    async postOpen() { calls.push("postOpen"); return { ok: true, circle: NURSES }; },
    async postCancel() { calls.push("postCancel"); },
    async post(_n, kind, body, _m, link) { calls.push(`post:${kind}:${body}:${link}`); return opts.postReason ? { ok: false, reason: opts.postReason } : { ok: true, circle: NURSES }; },
    async wall() { calls.push("wall"); return { ok: true, circle: NURSES, posts: [
      { n: 1, kind: "text", name: "Ravi", me: false, body: "Any ICU jobs?", media_id: null, link: null, at: "" },
      { n: 2, kind: "voice", name: "Swathi", me: false, body: null, media_id: "MID9", link: null, at: "" },
      { n: 3, kind: "link", name: "Kiran", me: true, body: "my reel", media_id: null, link: "https://youtu.be/abc", at: "" },
    ] as IcPost[] }; },
    async report(_n, k) { calls.push(`report:${k}`); return { ok: true, reports: 3, hidden: true }; },
    async who() { calls.push("who"); return { ok: true, circle: NURSES, members: 12, active: ["Ravi", "Swathi"] }; },
    async leave() { calls.push("leave"); return { ok: true, circle: NURSES }; },
    async jobs() { calls.push("jobs"); return { ok: true, circle: NURSES, jobs: [{ code: "JB-12", title: "Staff nurse", place: "Karimnagar", pay: "18000" }] }; },
    async talk(_n, name) { calls.push(`talk:${name}`); return name === "nobody" ? { ok: false, reason: "no_member" }
      : { ok: true, id: "0b0b0b0b-1111-2222-3333-444455556666", to_phone: "919000000002", to_name: "Ravi", from_name: "Kiran", circle: NURSES }; },
    async answer(_n, id, yes) { calls.push(`answer:${id}:${yes}`); return { ok: true, yes, from_name: "Kiran", to_name: "Ravi", from_phone: "919000000003", to_phone: yes ? "919000000001" : null }; },
    async daily(_n, on) { calls.push(`daily:${on}`); return { ok: true }; },
  };
  return { ops, calls };
}
const text = (o: { text?: string }[] | undefined) => (o ?? []).map((x) => x.text ?? "").join("\n");

Deno.test("circles: ordinary messages from people outside the circles are never taken", async () => {
  for (const t of ["hello there", "AUTO", "who", "wall", "JOBS", "5", "TALK Ravi", "REPORT 2"]) {
    const f = fake({ known: false });
    assertEquals(await handleCircles(msg(t), "en", f.ops), undefined, t);
  }
  assertEquals(await handleCircles(msg("photo", "image"), "en", fake({ known: true, circle: NURSES, posting: true }).ops), undefined);
});

Deno.test("circles: CIRCLES shows a WhatsApp list of circles with member counts", async () => {
  for (const t of ["CIRCLES", "circles", "సర్కిల్స్", "groups", "గ్రూపులు"]) {
    const f = fake({ known: false });
    const out = await handleCircles(msg(t), "en", f.ops);
    assert(out?.[0]?.list, t);
    assertEquals(out![0]!.list!.rows[0]!.id, "IC_PICK:1");
    assertEquals(out![0]!.list!.rows[0]!.description, "12 members");
    assert(text(out).includes("Numbers are never shown"));
  }
});

Deno.test("circles: first pick asks a nickname; a phone number as name is refused; a name joins", async () => {
  const f = fake({ known: true, nickname: null, picking: true });
  const a = await handleCircles(msg("IC_PICK:1", "interactive"), "en", f.ops);
  assert(text(a).includes("what name should the circle see"));
  const g = fake({ known: true, naming: true });
  assert(text(await handleCircles(msg("98480 12345"), "en", g.ops)).includes("Phone numbers are not allowed"));
  const out = await handleCircles(msg("Ravi"), "en", g.ops);
  assert(text(out).includes("Ravi, you've joined Nurses & Health jobs"));
  assertEquals(out![1]!.buttons!.map((b) => b.id), [IB.wall, IB.post, IB.jobs]);
});

Deno.test("circles: a typed number joins while picking; circles without jobs get Who's in instead", async () => {
  const f = fake({ known: true, nickname: "Ravi", picking: true });
  const out = await handleCircles(msg("1"), "en", f.ops);
  assert(f.calls.includes("pick:1"));
  assert(text(out).includes("joined Nurses"));
  const fun = fake({ known: true, nickname: "Ravi", circle: FUN });
  const home = await handleCircles(msg(IB.menu, "interactive"), "en", fun.ops);
  assertEquals(home![0]!.buttons!.map((b) => b.id), [IB.wall, IB.post, IB.who]);
});

Deno.test("circles: Post opens a 5-minute window; the next words or a video link go on the wall", async () => {
  const f = fake({ known: true, nickname: "Ravi", circle: NURSES });
  assert(text(await handleCircles(msg(IB.post, "interactive"), "en", f.ops)).includes("within 5 minutes"));
  const p = fake({ known: true, nickname: "Ravi", circle: NURSES, posting: true });
  assert(text(await handleCircles(msg("Anyone going to the walk-in tomorrow?"), "en", p.ops)).includes("Posted on the wall"));
  assert(p.calls.includes("post:text:Anyone going to the walk-in tomorrow?:null"));
  const l = fake({ known: true, nickname: "Ravi", circle: NURSES, posting: true });
  await handleCircles(msg("my dance https://www.instagram.com/reel/xyz"), "en", l.ops);
  assert(l.calls.includes("post:link:my dance:https://www.instagram.com/reel/xyz"));
  const bad = fake({ known: true, nickname: "Ravi", circle: NURSES, posting: true });
  assert(text(await handleCircles(msg("see https://evil.example/x"), "en", bad.ops)).includes("Only YouTube"));
  assert(!bad.calls.some((c) => c.startsWith("post:")));
  const direct = fake({ known: true, nickname: "Ravi", circle: NURSES });
  await handleCircles(msg("POST hello all"), "en", direct.ops);
  assert(direct.calls.includes("post:text:hello all:null"));
});

Deno.test("circles: the database's refusals are explained (phone, fee, too fast)", async () => {
  for (const [r, want] of [["no_phone", "Phone numbers are not allowed"], ["no_fee", "Never pay money"], ["too_fast", "10 posts an hour"]]) {
    const f = fake({ known: true, nickname: "Ravi", circle: NURSES, posting: true }, { postReason: r });
    assert(text(await handleCircles(msg("some words"), "en", f.ops)).includes(want!), r);
  }
});

Deno.test("circles: Hi / 0 / menu always leave a waiting step and go to the rest of the bot", async () => {
  for (const t of ["Hi", "0", "menu", "హాయ్"]) {
    const f = fake({ known: true, nickname: "Ravi", circle: NURSES, posting: true });
    assertEquals(await handleCircles(msg(t), "en", f.ops), undefined, t);
    assert(f.calls.includes("postCancel"), t);
  }
});

Deno.test("circles: the wall lists posts, sends voice notes as audio, and explains REPORT", async () => {
  const out = wallOuts("en", NURSES, [
    { n: 1, kind: "text", name: "Ravi", me: false, body: "Any ICU jobs?", media_id: null, link: null, at: "" },
    { n: 2, kind: "voice", name: "Swathi", me: false, body: null, media_id: "MID9", link: null, at: "" },
    { n: 3, kind: "link", name: "Kiran", me: true, body: "my reel", media_id: null, link: "https://youtu.be/abc", at: "" },
  ]);
  assert(out.some((o) => o.audio?.id === "MID9"));
  assert(text(out).includes("1. 💬 Ravi: Any ICU jobs?"));
  assert(text(out).includes("3. 🎬 You: my reel\nhttps://youtu.be/abc"));
  assert(text(out).includes("REPORT <number>"));
  for (const o of out) assert(outBody(o, "919000000001") !== null, JSON.stringify(o));
  assert(text(wallOuts("en", NURSES, [])).includes("Be the first"));
});

Deno.test("circles: REPORT, WHO, Jobs and LEAVE inside a circle", async () => {
  const f = fake({ known: true, nickname: "Ravi", circle: NURSES });
  assert(text(await handleCircles(msg("REPORT 2"), "en", f.ops)).includes("now hidden"));
  assert(text(await handleCircles(msg("who"), "en", f.ops)).includes("12 members"));
  const jobs = text(await handleCircles(msg(IB.jobs, "interactive"), "en", f.ops));
  assert(jobs.includes("Staff nurse · Karimnagar · ₹18000 (JB-12)") && jobs.includes("Never pay money for a job"));
  assert(text(await handleCircles(msg("LEAVE CIRCLE"), "en", f.ops)).includes("You left"));
});

Deno.test("circles: TALK asks the other person; numbers go to both only on YES", async () => {
  const f = fake({ known: true, nickname: "Kiran", circle: NURSES });
  const out = await handleCircles(msg("TALK Ravi"), "en", f.ops);
  assertEquals(out![1]!.to, "919000000002");
  assertEquals(out![1]!.buttons!.map((b) => b.id), ["IC_YES:0b0b0b0b-1111-2222-3333-444455556666", "IC_NO:0b0b0b0b-1111-2222-3333-444455556666"]);
  assert(!text(out).includes("9190000"));
  const yes = await handleCircles(msg("IC_YES:0b0b0b0b-1111-2222-3333-444455556666", "interactive"), "en", f.ops);
  assert(text(yes).includes("wa.me/919000000003"));
  assertEquals(yes![1]!.to, "919000000003");
  const no = await handleCircles(msg("IC_NO:0b0b0b0b-1111-2222-3333-444455556666", "interactive"), "en", f.ops);
  assert(text(no).includes("not shared"));
  assert(text(await handleCircles(msg("TALK nobody"), "en", f.ops)).includes("Nobody with that name"));
});

Deno.test("circles: voice note results; Telugu first; no medicine words anywhere", async () => {
  assert(text(await handleCircles(msg(POSTED), "te", fake({ known: true }).ops)).includes("వాయిస్ నోట్ గోడపై ఉంది"));
  assert(text(await handleCircles(msg(FAILED), "en", fake({ known: true }).ops)).includes("under 1 minute"));
  const src = await Deno.readTextFile(new URL("./circles.ts", import.meta.url));
  for (const bad of [/medicine/i, /tablet/i, /prescription/i, /మందు/]) assert(!bad.test(src), String(bad));
});

Deno.test("circles v41: evening jobs message (Telugu first) and STOP / START JOBS", async () => {
  const te = dailyJobsText({ phone: "919000000001", lang: "te", circle_en: "Nurses & Health jobs", circle_te: "నర్సులు & ఆరోగ్య ఉద్యోగాలు",
    jobs: [{ code: "JB-12", title: "Staff nurse", place: "Karimnagar", pay: "18000" }] });
  assert(te.includes("ఈ రోజు మీ కోసం ఉద్యోగాలు") && te.includes("1. Staff nurse · Karimnagar · ₹18000 (JB-12)") && te.includes("STOP JOBS"));
  const en = dailyJobsText({ phone: "919000000001", lang: "en", circle_en: "Drivers & Delivery", circle_te: "", jobs: [{ code: "JB-3", title: "Delivery rider", place: null, pay: null }] });
  assert(en.includes("Today's jobs for you – Drivers & Delivery") && en.includes("Never pay money for a job"));
  const f = fake({ known: true, nickname: "Ravi", circle: NURSES });
  assert(text(await handleCircles(msg("STOP JOBS"), "en", f.ops)).includes("daily jobs stopped"));
  assert(text(await handleCircles(msg("start jobs"), "en", f.ops)).includes("in the evening"));
  assertEquals(f.calls.filter((c) => c.startsWith("daily:")), ["daily:false", "daily:true"]);
  assertEquals(await handleCircles(msg("STOP JOBS"), "en", fake({ known: false }).ops), undefined);
});
