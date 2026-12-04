import { assert, assertEquals } from "jsr:@std/assert@1";
import { DAILY_LIMIT, DRAW, handleKids, kidsActive, KB, mathOf, numberIn, RIDDLES, riddleRight, VOICE, type Clip, type KidsOps, type KidsRow } from "./kids.ts";
import { outBody, type Inbound } from "./bot.ts";

const N = "919000000001";
const NOW = Date.UTC(2026, 10, 30, 6, 0, 0);
const msg = (text: string, kind = "text", extra: Partial<Inbound> = {}): Inbound => ({ id: "m", from: N, text, kind, phoneNumberId: "p1", ...extra });

function fake(start: KidsRow | null = null, opts: { host?: boolean; clip?: Clip | null } = {}) {
  let row: KidsRow | null = start;
  const calls: string[] = [];
  const ops: KidsOps = {
    async get() { calls.push("get"); return row ? structuredClone(row) : null; },
    async save(_n, p) { calls.push("save"); row = { consent_at: null, nickname: null, state: {}, day: null, plays: 0, ...(row ?? {}), ...p }; },
    async remove() { calls.push("remove"); row = null; },
    async clip() { return opts.clip ?? null; },
    async isHost() { return !!opts.host; },
    async keep(id) { calls.push(`keep:${id}`); return "KEPT1"; },
    async addClip(_n, title, kind, id) { calls.push(`clip:${title}:${kind}:${id}`); },
  };
  return { ops, calls, row: () => row };
}
const consented = (state = {}, extra: Partial<KidsRow> = {}): KidsRow => ({ consent_at: "2026-11-30T00:00:00Z", nickname: "Chintu", state, day: null, plays: 0, ...extra });

Deno.test("kids: ordinary messages never touch Kids' Corner", async () => {
  const f = fake();
  for (const t of ["auto to busstand", "1", "hello", "SAVE notes"]) assertEquals(await handleKids(msg(t), "en", f.ops, NOW), undefined);
  assertEquals(await handleKids(msg("", "image", { media: { id: "IMG", mime: "image/jpeg", filename: null } }), "en", f.ops, NOW), undefined);
  assertEquals(f.calls.filter((c) => c !== "get"), []);
});

Deno.test("kids: KIDS asks the parent's consent first; 1 agrees, then a nickname, then the menu", async () => {
  const f = fake();
  const a = await handleKids(msg("KIDS"), "en", f.ops, NOW);
  assert(a?.[0]?.text?.includes("parent or guardian"));
  assert(a?.[0]?.text?.includes("DELETE KIDS"));
  assertEquals(f.row()?.consent_at, null);
  const b = await handleKids(msg("1"), "en", f.ops, NOW + 1000);
  assert(f.row()?.consent_at);
  assert(b?.[0]?.text?.includes("nickname"));
  const c = await handleKids(msg("Chintu"), "en", f.ops, NOW + 2000);
  assertEquals(f.row()?.nickname, "Chintu");
  assert(c?.[0]?.text?.includes("Hi Chintu"));
  assertEquals(c?.[0]?.list?.rows.map((r) => r.id), [KB.riddle, KB.math, KB.draw, "MY_STORE", KB.stop]);
});

Deno.test("kids: 2 = no keeps nothing; Telugu consent text", async () => {
  const f = fake();
  const te = await handleKids(msg("ఆటలు"), "te", f.ops, NOW);
  assert(te?.[0]?.text?.includes("తల్లి/తండ్రి"));
  await handleKids(msg("2"), "te", f.ops, NOW + 1000);
  assertEquals(f.row(), null);
});

Deno.test("kids: riddle — right answer in either language, hint after a wrong one, reveal after two", async () => {
  const f = fake(consented({ step: "menu", until: NOW + 60_000, rc: 0 }));
  const q = await handleKids(msg(KB.riddle, "interactive"), "en", f.ops, NOW);
  assert(q?.[0]?.text?.includes(RIDDLES[0]!.en));
  assertEquals(f.row()?.plays, 1);
  const ok = await handleKids(msg("గడియారం"), "en", f.ops, NOW + 1000);
  assert(ok?.[0]?.text?.includes("Right answer"));
  await handleKids(msg("1"), "en", f.ops, NOW + 2000); // menu still open: 1 = riddle
  const wrong = await handleKids(msg("dog"), "en", f.ops, NOW + 3000);
  assert(wrong?.[0]?.text?.includes("Hint"));
  const reveal = await handleKids(msg("cat"), "en", f.ops, NOW + 4000);
  assert(reveal?.[0]?.text?.includes(RIDDLES[1]!.say_en));
});

Deno.test("kids: maths puzzle accepts digits and number words", async () => {
  const f = fake(consented({ step: "menu", until: NOW + 60_000, mc: 4 }));
  const q = await handleKids(msg("2"), "en", f.ops, NOW);
  const p = mathOf(4);
  assert(q?.[0]?.text?.includes(p.en));
  const r = await handleKids(msg(String(p.ans)), "en", f.ops, NOW + 1000);
  assert(r?.[0]?.text?.includes("is right"));
  assertEquals(numberIn("seventeen"), 17);
  assertEquals(numberIn("ఏడు"), 7);
  assertEquals(numberIn("పదకొండు"), 11);
  for (let k = 0; k < 60; k++) { const m = mathOf(k); assert(m.ans >= 0 && m.ans <= 20, `k=${k}`); }
});

Deno.test("kids: a child's photo or voice during a game is cheered and never kept or forwarded", async () => {
  const f = fake(consented({ step: "draw", until: NOW + 60_000, dc: 1 }));
  const r = await handleKids(msg("", "image", { media: { id: "IMG1", mime: "image/jpeg", filename: null } }), "en", f.ops, NOW);
  assert(r?.[0]?.text?.includes("never keep"));
  assert(!f.calls.some((c) => c.startsWith("keep")));
  assert(!r?.some((o) => o.to || o.image || o.audio || o.video));
  const v = await handleKids(msg(VOICE), "te", f.ops, NOW);
  assert(v?.[0]?.text?.includes("ఉంచం"));
  assertEquals(await kidsActive(N, f.ops, NOW), "kid");
});

Deno.test("kids: drawing ideas and the daily limit", async () => {
  const f = fake(consented({ step: "menu", until: NOW + 60_000, dc: 0 }, { day: "2026-11-30", plays: DAILY_LIMIT - 1 }));
  const d = await handleKids(msg(KB.draw, "interactive"), "en", f.ops, NOW);
  assert(d?.[0]?.text?.includes(DRAW[0]![1]));
  const stop = await handleKids(msg(KB.riddle, "interactive"), "en", f.ops, NOW + 1000);
  assert(stop?.[0]?.text?.includes("play outside"));
  // a new day resets the count
  const tomorrow = await handleKids(msg(KB.riddle, "interactive"), "en", f.ops, NOW + 86_400_000);
  assert(tomorrow?.[0]?.text?.includes("🧩"));
});

Deno.test("kids: hosts post a show clip; parents see it in the menu and get it", async () => {
  const h = fake(null, { host: true });
  const a = await handleKids(msg("KIDS SHOW Violin by Ravi"), "en", h.ops, NOW);
  assert(a?.[0]?.text?.includes("Violin by Ravi"));
  assertEquals(await kidsActive(N, h.ops, NOW), "host");
  await handleKids(msg("", "video", { media: { id: "VID9", mime: "video/mp4", filename: null } }), "en", h.ops, NOW + 1000);
  assert(h.calls.includes("keep:VID9"));
  assert(h.calls.includes("clip:Violin by Ravi:video:KEPT1"));
  // a non-host cannot post
  const nh = fake(null, { host: false });
  assertEquals(await handleKids(msg("KIDS SHOW x"), "en", nh.ops, NOW), undefined);
  // parent side
  const p = fake(consented({ step: "menu", until: NOW + 60_000 }), { clip: { title: "Violin by Ravi", kind: "video", media_id: "KEPT1" } });
  const menu = await handleKids(msg("PLAY"), "en", p.ops, NOW);
  assert(menu?.[0]?.list?.rows.some((r) => r.id === KB.show));
  const show = await handleKids(msg("4"), "en", p.ops, NOW + 1000);
  assertEquals(show?.[1]?.video?.id, "KEPT1");
  assertEquals(outBody({ video: { id: "KEPT1" } }, N), { messaging_product: "whatsapp", to: N, type: "video", video: { id: "KEPT1" } });
});

Deno.test("kids: Bye, Hi and DELETE KIDS", async () => {
  const f = fake(consented({ step: "riddle", i: 0, until: NOW + 60_000 }));
  // v49: inside a game 0 is one step back (the games menu); "bye" still leaves.
  const zero = await handleKids(msg("0"), "en", f.ops, NOW);
  assert(zero?.[0]?.list);
  const bye = await handleKids(msg("bye"), "en", f.ops, NOW);
  assert(bye?.[0]?.text?.includes("Bye"));
  assertEquals(f.row()?.state.step, undefined);
  const g = fake(consented({ step: "riddle", i: 0, until: NOW + 60_000 }));
  assertEquals(await handleKids(msg("Hi"), "en", g.ops, NOW), undefined); // greeting leaves the game, the main menu answers
  const d = await handleKids(msg("DELETE KIDS"), "en", f.ops, NOW);
  assert(d?.[0]?.text?.includes("deleted"));
  assertEquals(f.row(), null);
});

Deno.test("kids: riddle answers and texts", () => {
  assert(riddleRight(RIDDLES[0]!, "It is a clock!"));
  assert(riddleRight(RIDDLES[6]!, "అరటి పండు"));
  assert(!riddleRight(RIDDLES[0]!, "cockroach"));
  const all = RIDDLES.map((r) => r.en + r.te + r.hint_en + r.hint_te).join(" ") + DRAW.flat().join(" ");
  assert(!/\bapp\b|medicine|tablet|మందు/i.test(all));
});

Deno.test("kids: a database error steps aside instead of breaking the bot", async () => {
  const f = fake();
  f.ops.get = () => Promise.reject(new Error("relation kids_players does not exist"));
  assertEquals(await handleKids(msg("hello there"), "en", f.ops, NOW), undefined);
  assertEquals(await handleKids(msg("KIDS"), "en", f.ops, NOW), undefined);
  assertEquals(await kidsActive(N, f.ops, NOW), null);
});

Deno.test("kids v49: every game screen has Another + Back; BACK / 0 go one step back; 0 is still a maths answer", async () => {
  for (const g of [KB.riddle, KB.math, KB.draw]) {
    const f = fake(consented({ step: "menu", until: NOW + 60_000 }));
    const q = await handleKids(msg(g, "interactive"), "en", f.ops, NOW);
    const ids = q?.[0]?.buttons?.map((b) => b.id);
    assertEquals(ids, [g, KB.menu], g);
    assert(q?.[0]?.buttons?.[1]?.title.includes("Back"), g);
    assert(outBody(q![0]!, N) !== null, g);
  }
  // BACK in a riddle → games menu (no play used); 0 in a drawing → games menu, not Bye.
  for (const [step, t] of [["riddle", "BACK"], ["riddle", "వెనక్కి"], ["draw", "0"], ["math", "back"]]) {
    const f = fake(consented({ step, i: 0, until: NOW + 60_000 }, { day: "2026-11-30", plays: 3 }));
    const out = await handleKids(msg(t!), "en", f.ops, NOW);
    assert(out?.[0]?.list, `${step}/${t}`);
    assertEquals(f.row()?.state.step, "menu", `${step}/${t}`);
    assertEquals(f.row()?.plays, 3, `${step}/${t}`);
  }
  // BACK in the games menu leaves Kids' Corner.
  const m = fake(consented({ step: "menu", until: NOW + 60_000 }));
  assert((await handleKids(msg("back"), "en", m.ops, NOW))?.[0]?.text?.includes("Bye"));
  // 0 in a maths puzzle whose answer is 0 is the answer, not Bye.
  let i = 0;
  while (mathOf(i).ans !== 0 && i < 500) i++;
  if (mathOf(i).ans === 0) {
    const z = fake(consented({ step: "math", i, until: NOW + 60_000 }));
    const out = await handleKids(msg("0"), "en", z.ops, NOW);
    assert(out?.[0]?.text?.includes("is right"), JSON.stringify(out));
  }
  // A wrong riddle answer's hint offers Back too.
  const h = fake(consented({ step: "riddle", i: 0, tries: 0, until: NOW + 60_000 }));
  const hint = await handleKids(msg("banana"), "en", h.ops, NOW);
  assert(hint?.[0]?.buttons?.some((b) => b.id === KB.menu));
});

Deno.test("v76: game messages are followed by a button that opens the Kids screen", async () => {
  const { kidsScreenBtn } = await import("./kids.ts");
  for (const g of ["riddle", "maths", "draw"] as const) {
    const o = kidsScreenBtn("te", g);
    if (!o.cta || !o.cta.url.startsWith("https://rx-fingertip.lovable.app/kids?s=" + g) || o.cta.button.length > 20) throw new Error("bad button " + g);
    if (/http/.test(o.text ?? "")) throw new Error("link shown");
  }
});
