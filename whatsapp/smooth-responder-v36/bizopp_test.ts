import { assert, assertEquals } from "jsr:@std/assert@1";
import type { Inbound, Out } from "./bot.ts";
import { BO, handleBizOpp, placeOf, postProblem, type BoOps, type BoPost } from "./bizopp.ts";

function fake() {
  const posts: (BoPost & { phone: string; status: string })[] = []; const ints: { id: string; post: string; phone: string; name: string | null }[] = [];
  const drafts = new Map<string, "offer" | "need">(); let k = 0;
  const id = () => `00000000-0000-0000-0000-${String(++k).padStart(12, "0")}`;
  const ops: BoOps = {
    async start(n, kind, name) { if (posts.filter((p) => p.phone === n && p.status === "open").length >= 3) return { ok: false, reason: "too_many" }; drafts.set(n, kind); void name; return { ok: true }; },
    async draft(n) { return drafts.has(n) ? { kind: drafts.get(n) } : {}; },
    async publish(n, text, village) { const kind = drafts.get(n); if (!kind) return { ok: false }; drafts.delete(n); posts.push({ id: id(), phone: n, kind, text, village, name: "Ravi", status: "open" }); return { ok: true }; },
    async list(n) { return posts.filter((p) => p.phone !== n && p.status === "open"); },
    async mine(n) { return posts.filter((p) => p.phone === n && p.status === "open"); },
    async view(i) { const p = posts.find((x) => x.id === i && x.status === "open"); return p ? { ok: true, ...p } : { ok: false }; },
    async interest(i, n, name) { const p = posts.find((x) => x.id === i); if (!p) return { ok: false }; if (p.phone === n) return { ok: false, reason: "own" }; const x = { id: id(), post: i, phone: n, name }; ints.push(x); return { ok: true, interest: x.id, owner: p.phone, text: p.text }; },
    async share(i, o) { const x = ints.find((y) => y.id === i); const p = x && posts.find((q) => q.id === x.post); if (!x || !p || p.phone !== o) return { ok: false }; return { ok: true, other: x.phone, owner: o, text: p.text, name: x.name }; },
    async close(i, n) { const p = posts.find((x) => x.id === i && x.phone === n); if (p) p.status = "closed"; return { ok: !!p }; },
  };
  return { ops, posts };
}
const msg = (from: string, text: string, name = "Ravi"): Inbound => ({ id: "b", from, text, kind: "text", phoneNumberId: null, name });
const txt = (o: Out[]) => o.map((x) => x.text ?? "").join("\n");

Deno.test("v127 business opportunities: post → others see → interested → poster shares numbers", async () => {
  const { ops } = fake();
  let o = (await handleBizOpp(msg("919000008001", BO.start), "te", ops))!;
  assertEquals(o[0].buttons!.map((b) => b.id), ["BO_K:offer", "BO_K:need", "BO_SEE"]);
  o = (await handleBizOpp(msg("919000008001", "BO_K:offer"), "te", ops))!;
  assert(txt(o).includes("ఒక్క message లో"));
  o = (await handleBizOpp(msg("919000008001", "పత్తి విత్తనాలు 10 క్వింటాళ్లు, కరీంనగర్"), "te", ops))!;
  assert(txt(o).includes("30 రోజులు"));
  o = (await handleBizOpp(msg("919000008002", "BO_SEE", "Sita"), "te", ops))!;
  const row = o[0].list!.rows[0]!;
  assert(row.id.startsWith("BO_V:") && row.title.length <= 24 && o[0].list!.rows.length <= 10);
  o = (await handleBizOpp(msg("919000008002", row.id, "Sita"), "te", ops))!;
  assert(txt(o).includes("ముందుగా డబ్బు పంపకండి") && !txt(o).includes("9190000080"));
  o = (await handleBizOpp(msg("919000008002", o[0].buttons![0]!.id, "Sita"), "te", ops))!;
  assertEquals(o[1].to, "919000008001");
  assert(!o[0].text!.includes("9190000080")); // the interested person does not get the number yet
  o = (await handleBizOpp(msg("919000008001", o[1].buttons![0]!.id), "te", ops))!;
  assert(o[0].text!.includes("+919000008002") && o[1].to === "919000008002" && o[1].text!.includes("+919000008001"));
});

Deno.test("v127: refusals (medicine, number, link), 3-post limit, close, not ours without a draft", async () => {
  assertEquals(postProblem("Dolo tablets for sale"), "medicine");
  assertEquals(postProblem("మందులు అమ్ముతాను"), "medicine");
  assertEquals(postProblem("call 98765 43210"), "phone");
  assertEquals(postProblem("see wa.me/123"), "link");
  assertEquals(postProblem("Milk 50 litres daily"), null);
  assertEquals(placeOf("Cotton seeds 10 quintals, Karimnagar"), "Karimnagar");
  assertEquals(placeOf("Cotton seeds"), null);
  const { ops } = fake();
  assertEquals(await handleBizOpp(msg("919000008001", "random words"), "te", ops), undefined);
  await handleBizOpp(msg("919000008001", "BO_K:need"), "en", ops);
  const r = (await handleBizOpp(msg("919000008001", "Dolo tablets wanted"), "en", ops))!;
  assert(r[0].text!.includes("Medicine"));
  for (const w of ["Milk 50 litres, Karimnagar", "Tractor for 2 days", "Shop space on rent"]) {
    await handleBizOpp(msg("919000008001", "BO_K:offer"), "en", ops); await handleBizOpp(msg("919000008001", w), "en", ops);
  }
  const four = (await handleBizOpp(msg("919000008001", "BO_K:offer"), "en", ops))!;
  assert(four[0].text!.includes("3 open posts"));
  const mine = (await handleBizOpp(msg("919000008001", "BO_MINE"), "en", ops))!;
  const close = mine[0].list!.rows[0]!.id;
  assert((await handleBizOpp(msg("919000008001", close), "en", ops))![0].text!.includes("Closed"));
});
