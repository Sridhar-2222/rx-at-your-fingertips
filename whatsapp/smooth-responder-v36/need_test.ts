import { assert, assertEquals } from "jsr:@std/assert@1";
import { handleNeed, knowSkill, SKILLS, skillFrom, type NeedOps, type NeedSaved } from "./need.ts";
import { WORKS } from "./pani.ts";
import type { Inbound, Out } from "./bot.ts";

const msg = (text: string, from = "919000000001", loc?: { lat: number; lng: number }): Inbound => ({ id: "x", from, text, kind: "text", phoneNumberId: null, loc });
function fake() {
  const calls: string[] = [];
  let draft: { id: string | null; skill?: string | null; has_place?: boolean } = { id: null };
  const ops: NeedOps = {
    async draft() { return draft; },
    async save(_n, p): Promise<NeedSaved> {
      calls.push("save " + JSON.stringify(p));
      draft = { id: "d", skill: p.skill ?? draft.skill ?? null };
      if (draft.skill && (p.village || p.lat)) { draft = { id: null }; return { ok: true, opened: true, id: "11111111-1111-1111-1111-111111111111", skill: p.skill ?? "plumb", place: p.village ?? "", workers: ["919000000002", "919000000003"] }; }
      return { ok: true, opened: false, id: "d", skill: draft.skill ?? undefined };
    },
    async offer(r, w) { calls.push(`offer ${r} ${w}`); return { ok: true, offer: "22222222-2222-2222-2222-222222222222", asker: "919000000001", skill: "plumb", name: "Ravi" }; },
    async share(o, a) { calls.push(`share ${o} ${a}`); return { ok: true, worker: "919000000002", asker: a, skill: "plumb", name: "Ravi" }; },
    async skills(n, s) { calls.push(`skills ${n} ${s.join()}`); return { ok: true }; },
  };
  return { ops, calls };
}
const txt = (o: Out[] | undefined) => (o ?? []).map((x) => x.text ?? "").join("\n");

Deno.test("need: ~40 skills, unique ids, worker work types all covered", () => {
  assert(SKILLS.length >= 40);
  assertEquals(new Set(SKILLS.map((s) => s.id)).size, SKILLS.length);
  for (const w of WORKS.filter((w) => !["any", "other"].includes(w.id))) assert(SKILLS.some((s) => s.id === w.id), w.id);
});
Deno.test("need: words → skill", () => {
  assertEquals(skillFrom("ప్లంబర్"), "plumb");
  assertEquals(skillFrom("welder"), "welder");
  assertEquals(skillFrom("ట్రాక్టర్ డ్రైవర్"), "tractor");
  assertEquals(skillFrom("పెయింట్ మరియు వడ్రంగి"), null); // two kinds → ask with taps
  assertEquals(knowSkill("నాకు plumber పని తెలుసు"), "plumb");
  assertEquals(knowSkill("I am a welder"), "welder");
});
Deno.test("need: Hi row start → the same six pages as the worker list", async () => {
  const { ops } = fake();
  let o = await handleNeed(msg("ND_START"), "te", ops);
  assertEquals(o?.[0].list?.rows.length, 10);
  const seen = new Set<string>();
  for (let p = 2; ; p++) {
    for (const r of o![0].list!.rows) { assert(r.title.length <= 24, r.title); seen.add(r.id); }
    const more = o![0].list!.rows.at(-1)!.id;
    if (!more.startsWith("ND_MORE")) break;
    assertEquals(more, `ND_MORE${p}`);
    o = await handleNeed(msg(more), "te", ops);
  }
  assertEquals([...seen].filter((id) => id.startsWith("ND_S:")).length, SKILLS.length);
});
Deno.test("need: owner's sentences open the right worker", async () => {
  const cases: [string, string][] = [["నాకు తోటమాలి కావాలి", "garden"], ["నాకు క్లీనర్ కావాలి", "clean"], ["నాకు డ్రైవర్ కావాలి", "driver"],
    ["నాకు ప్లంబర్ కావాలి", "plumb"], ["నాకు ఎలక్ట్రీషియన్ కావాలి", "electric"], ["నాకు కార్పెంటర్ కావాలి", "carpenter"],
    ["నాకు వంట మనిషి కావాలి", "cook"], ["నాకు కూలీ కావాలి", "any"]];
  for (const [say, id] of cases) {
    const { ops, calls } = fake();
    const o = await handleNeed(msg(say), "te", ops);
    assert(txt(o).includes("ఏ ఊరిలో"), say);
    assert(calls.includes(`save {"skill":"${id}"}`), `${say} → ${calls.join()}`);
  }
  const { ops } = fake();
  assertEquals((await handleNeed(msg("నాకు పని చేసేవారు కావాలి"), "te", ops))?.[0].list?.rows.length, 10);
  assertEquals(await handleNeed(msg("నాకు పని కావాలి"), "te", fake().ops), undefined); // the worker's own words
});
Deno.test("need: 'Plumber కావాలి' + village → workers asked, no numbers in text", async () => {
  const { ops } = fake();
  const a = await handleNeed(msg("Plumber కావాలి"), "te", ops);
  assert(txt(a).includes("ఏ ఊరిలో"));
  const b = await handleNeed(msg("Karimnagar"), "te", ops);
  assertEquals(b?.length, 3);
  assertEquals(b?.[1].to, "919000000002");
  assertEquals(b?.[1].buttons?.[0].id, "ND_O:11111111-1111-1111-1111-111111111111");
  assert(!/\d{6,}/.test(txt(b)));
});
Deno.test("need: worker tap tells asker; numbers only after asker taps", async () => {
  const { ops, calls } = fake();
  const a = await handleNeed(msg("ND_O:11111111-1111-1111-1111-111111111111", "919000000002"), "te", ops);
  assertEquals(a?.[1].to, "919000000001");
  assert(!/\d{6,}/.test(txt(a)));
  const b = await handleNeed(msg("ND_G:22222222-2222-2222-2222-222222222222"), "te", ops);
  assert(txt([b![0]]).includes("+919000000002"));
  assertEquals(b?.[1].to, "919000000002");
  assert(calls.some((c) => c.startsWith("share")));
});
Deno.test("need: worker says their skill", async () => {
  const { ops, calls } = fake();
  await handleNeed(msg("నాకు plumber పని తెలుసు"), "te", ops);
  assert(calls.includes("skills 919000000001 plumb"));
});
Deno.test("need: not ours without a draft; Hi lets go", async () => {
  const { ops } = fake();
  assertEquals(await handleNeed(msg("hello there"), "te", ops), undefined);
  await handleNeed(msg("ND_START"), "te", ops);
  assertEquals(await handleNeed(msg("Hi"), "te", ops), undefined);
});
Deno.test("need: location answers the place", async () => {
  const { ops } = fake();
  await handleNeed(msg("ND_S:electric"), "te", ops);
  const o = await handleNeed(msg("", "919000000001", { lat: 18.4, lng: 79.1 }), "te", ops);
  assertEquals(o?.length, 3);
});
