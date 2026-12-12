import { assert, assertEquals } from "jsr:@std/assert@1";
import { boardOut, handleNeed, knowSkill, SKILLS, skillFrom, urgencyFrom, type NeedOps, type NeedSaved, type Urgency } from "./need.ts";
import { WORKS } from "./pani.ts";
import type { Inbound, Out } from "./bot.ts";

const msg = (text: string, from = "919000000001", loc?: { lat: number; lng: number }): Inbound => ({ id: "x", from, text, kind: "text", phoneNumberId: null, loc });
function fake(placeKnown = false) {
  const calls: string[] = [];
  let draft: { id: string | null; skill?: string | null; urgency?: Urgency | null; place?: string | null } = { id: null };
  const ops: NeedOps = {
    async draft() { return { id: draft.id, skill: draft.skill, urgency: draft.urgency, has_place: !!draft.place }; },
    async save(_n, p): Promise<NeedSaved> {
      calls.push("save " + JSON.stringify(p));
      draft = { id: "d", skill: p.skill ?? draft.skill ?? null, urgency: p.urgency ?? draft.urgency ?? null,
        place: p.village ?? (p.lat ? "📍" : null) ?? draft.place ?? (placeKnown ? "Karimnagar" : null) };
      if (draft.skill && draft.urgency && draft.place) {
        const r: NeedSaved = { ok: true, opened: true, id: "11111111-1111-1111-1111-111111111111", skill: draft.skill, urgency: draft.urgency,
          place: draft.place, name: "Suresh", workers: draft.urgency === "enquiry" ? [] : ["919000000002", "919000000003"] };
        draft = { id: null };
        return r;
      }
      return { ok: true, opened: false, id: "d", skill: draft.skill ?? undefined, urgency: draft.urgency, has_place: !!draft.place };
    },
    async offer(r, w) { calls.push(`offer ${r} ${w}`); return { ok: true, offer: "22222222-2222-2222-2222-222222222222", asker: "919000000001", skill: "plumb", name: "Ravi", village: "Manakondur" }; },
    async share(o, a) { calls.push(`share ${o} ${a}`); return { ok: true, worker: "919000000002", asker: a, skill: "plumb", name: "Ravi" }; },
    async skills(n, s) { calls.push(`skills ${n} ${s.join()}`); return { ok: true }; },
    async board() { return [{ id: "11111111-1111-1111-1111-111111111111", skill: "plumb", urgency: "now", village: "Karimnagar", km: 2 }]; },
    async view(id) { return { ok: true, id, skill: "plumb", urgency: "now", village: "Karimnagar", name: "Suresh" }; },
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
    assert(txt(o).includes("ఎప్పుడు కావాలి"), say);
    assert(calls.some((c) => c.includes(`"skill":"${id}"`)), `${say} → ${calls.join()}`);
  }
  const { ops } = fake();
  assertEquals((await handleNeed(msg("నాకు పని చేసేవారు కావాలి"), "te", ops))?.[0].list?.rows.length, 10);
  assertEquals(await handleNeed(msg("నాకు పని కావాలి"), "te", fake().ops), undefined); // the worker's own words
});
Deno.test("need: short loop — work → when → place (first time) → workers asked, no numbers in text", async () => {
  const { ops } = fake();
  const a = await handleNeed(msg("Plumber కావాలి"), "te", ops);
  assertEquals(a?.[0].buttons?.map((b) => b.id), ["ND_U:now", "ND_U:today", "ND_U:enquiry"]);
  const u = await handleNeed(msg("ND_U:now"), "te", ops);
  assert(txt(u).includes("ఏ ఊరిలో"));
  const b = await handleNeed(msg("Karimnagar"), "te", ops);
  assert(txt([b![0]]).includes("⚡") && txt([b![0]]).includes("2 మందికి"));
  assert(txt([b![1]]).includes("Suresh") && txt([b![1]]).includes("Karimnagar"));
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
Deno.test("need: second time = 2 taps (place remembered)", async () => {
  const { ops } = fake(true);
  const a = await handleNeed(msg("ND_S:garden"), "te", ops);
  assert(a?.[0].buttons?.length === 3);
  const b = await handleNeed(msg("ND_U:today"), "te", ops);
  assert(txt([b![0]]).includes("✅ 📅 ఈ రోజే"));
});
Deno.test("need: one sentence carries work, when and place", async () => {
  const { ops, calls } = fake();
  const o = await handleNeed(msg("ఇప్పుడే ప్లంబర్ కావాలి కరీంనగర్ లో"), "te", ops);
  assert(calls.some((c) => c.includes('"skill":"plumb"') && c.includes('"urgency":"now"') && c.includes('"village":"కరీంనగర్"')), calls.join());
  assert(txt([o![0]]).startsWith("✅"));
  assertEquals(urgencyFrom("ఎంక్వైరీ కోసం"), "enquiry");
  assertEquals(urgencyFrom("ఈ రోజే"), "today");
});
Deno.test("need: enquiry is not pushed to workers", async () => {
  const { ops } = fake(true);
  await handleNeed(msg("ND_S:paint"), "te", ops);
  const o = await handleNeed(msg("ND_U:enquiry"), "te", ops);
  assertEquals(o?.length, 1);
  assert(txt(o).includes("7 రోజులు"));
});
Deno.test("need: worker board → one alert → ✋", async () => {
  const { ops } = fake();
  const b = boardOut("te", await ops.board("919000000002"))!;
  assertEquals(b.list?.rows[0].id, "ND_V:11111111-1111-1111-1111-111111111111");
  assert(b.list!.rows[0].title.startsWith("⚡"));
  assertEquals(boardOut("te", []), null);
  const v = await handleNeed(msg("ND_V:11111111-1111-1111-1111-111111111111", "919000000002"), "te", ops);
  assert(txt(v).includes("Suresh") && !/\d{6,}/.test(txt(v)));
  assertEquals(v?.[0].buttons?.[0].id, "ND_O:11111111-1111-1111-1111-111111111111");
  const o = await handleNeed(msg("ND_O:11111111-1111-1111-1111-111111111111", "919000000002"), "te", ops);
  assert(txt([o![1]]).includes("Ravi (Manakondur)"));
});
Deno.test("need: location answers the place", async () => {
  const { ops } = fake();
  await handleNeed(msg("ND_S:electric"), "te", ops);
  await handleNeed(msg("ND_U:now"), "te", ops);
  const o = await handleNeed(msg("", "919000000001", { lat: 18.4, lng: 79.1 }), "te", ops);
  assertEquals(o?.length, 3);
});

Deno.test("need: village and area in one answer", async () => {
  const { ops, calls } = fake();
  await handleNeed(msg("ND_S:cook"), "te", ops);
  await handleNeed(msg("ND_U:today"), "te", ops);
  await handleNeed(msg("కరీంనగర్, మంకమ్మతోట"), "te", ops);
  assert(calls.some((c) => c.includes('"village":"కరీంనగర్"') && c.includes('"area":"మంకమ్మతోట"')), calls.join());
});
