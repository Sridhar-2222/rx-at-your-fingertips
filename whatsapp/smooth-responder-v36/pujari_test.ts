import { assert, assertEquals } from "jsr:@std/assert@1";
import { handleTemple, type Temple, type TempleOps, type TUser } from "./temple.ts";
import { parseSeva, timeText } from "./pujari.ts";
import { outBody, type Inbound, type Out } from "./bot.ts";

const OWNER = "919000000011", P = "919000000012", X = "919000000013";
const TID = "11111111-1111-1111-1111-111111111111";
const NOW = Date.UTC(2026, 11, 1, 6, 0, 0);
const msg = (from: string, text: string): Inbound => ({ id: "m" + Math.random(), from, text, kind: "text", phoneNumberId: "p1" });

function fake() {
  const users = new Map<string, TUser>();
  const reg = (n: string, name: string) => users.set(n, { phone_e164: n, display_name: name, role: "watcher", language: "en", state: null, state_data: {}, registered_at: "2026-12-01T00:00:00Z", last_at: new Date(NOW).toISOString() });
  reg(OWNER, "Owner"); reg(P, "Pandit"); reg(X, "Stranger");
  const temple: Temple = { id: TID, name: "Sri Rajarajeshwara", town: "Vemulawada", lat: null, lng: null, added_by: OWNER };
  const pj = new Map<string, "pending" | "approved" | "removed">();
  const sevas: { id: string; at: string; name: string }[] = [];
  const log: string[] = [];
  const sent: { to: string; text: string }[] = [];
  let ann = 0;
  const ops = {
    botNumber: "917842449808",
    async user(n: string) { const u = users.get(n); return u ? structuredClone(u) : null; },
    async saveUser(n: string, p: Partial<TUser>) { users.set(n, { ...users.get(n)!, ...p } as TUser); },
    async removeUser() {},
    async temples() { return [temple]; },
    async temple() { return temple; },
    async templesBy() { return 0; },
    async webLink() { return "https://example.test/temple?c=abc"; },
    async pujari(n: string, op: string, _t: string | null, a: Record<string, unknown>) {
      log.push(`${op}:${n}`);
      const ok = n === OWNER || pj.get(n) === "approved";
      if (op === "mine") return ok ? [{ id: TID, name: temple.name, town: temple.town, owner: n === OWNER }] : [];
      if (op === "pending") return n === OWNER ? [...pj].filter(([, s]) => s === "pending").map(([ph]) => ({ temple: TID, temple_name: temple.name, pujari: ph, name: "Pandit" })) : [];
      if (op === "request") { if (n === OWNER) return { result: "owner" }; pj.set(n, "pending"); return { result: "pending" }; }
      if (op === "decide") { if (n !== OWNER) throw new Error("not_owner"); pj.set(String(a.pujari), a.ok ? "approved" : "removed"); return { result: "ok" }; }
      if (!ok) throw new Error("not_pujari");
      if (op === "home") return { temple: { id: TID, name: temple.name, town: temple.town, deity: "Shiva", about: null, timings: null, festivals: null, owner: n === OWNER }, sevas: [...sevas].sort((x, y) => x.at.localeCompare(y.at)), devotees: 3, pujaris: 1, announced: null, live: [] };
      if (op === "seva_add") { if (sevas.length >= 20) throw new Error("too_many"); sevas.push({ id: `22222222-2222-2222-2222-${String(sevas.length).padStart(12, "0")}`, at: String(a.at), name: String(a.name) }); return {}; }
      if (op === "seva_del") { const i = sevas.findIndex((s) => s.id === a.id); if (i >= 0) sevas.splice(i, 1); return {}; }
      if (op === "announce") { if (ann >= 3) throw new Error("too_often"); ann++; sent.push({ to: "919000000099", text: String(a.body) }); return { sent: 1 }; }
      if (op === "info") return {};
      throw new Error("bad_op");
    },
  } as unknown as TempleOps;
  return { ops, users, pj, sevas, log, sent };
}
const say = async (ops: TempleOps, from: string, text: string) => (await handleTemple(msg(from, text), "en", ops, NOW)) ?? [];
const textOf = (o: Out[]) => o.map((x) => `${x.text ?? ""} ${(x.buttons ?? []).map((b) => b.title).join(" ")} ${(x.list?.rows ?? []).map((r) => `${r.title} ${r.description ?? ""}`).join(" ")}`).join("\n");
const ids = (o: Out[]) => o.flatMap((x) => [...(x.buttons ?? []).map((b) => b.id), ...(x.list?.rows ?? []).map((r) => r.id)]);

Deno.test("pujari: seva words — 12-hour needs AM/PM, 24-hour does not, links refused", () => {
  assertEquals(parseSeva("5:30 AM Suprabhatam"), { at: "05:30", name: "Suprabhatam" });
  assertEquals(parseSeva("6.30 pm Evening aarti"), { at: "18:30", name: "Evening aarti" });
  assertEquals(parseSeva("12 AM Midnight seva"), { at: "00:00", name: "Midnight seva" });
  assertEquals(parseSeva("05:30 Suprabhatam"), { at: "05:30", name: "Suprabhatam" });
  assertEquals(parseSeva("18:00 Aarti"), { at: "18:00", name: "Aarti" });
  assertEquals(parseSeva("5:30 Suprabhatam"), { problem: "ampm" });
  assertEquals(parseSeva("25:00 Aarti"), { problem: "time" });
  assertEquals(parseSeva("Suprabhatam"), { problem: "form" });
  assertEquals(parseSeva("6 PM see www.example.com"), { problem: "name" });
  assertEquals(timeText("05:30"), "5:30 AM"); assertEquals(timeText("00:05"), "12:05 AM"); assertEquals(timeText("12:00"), "12:00 PM"); assertEquals(timeText("18:30"), "6:30 PM");
});

Deno.test("pujari: a stranger asks, the owner approves with one tap, the Pujari then sees the menu", async () => {
  const f = fake();
  const a = await say(f.ops, P, "PUJARI");
  assert(ids(a).includes(`td:pj:req:${TID}`), "temple list to ask from");
  const r = await say(f.ops, P, `td:pj:req:${TID}`);
  assert(/Request sent/.test(textOf(r)));
  assertEquals(f.pj.get(P), "pending");
  // not yet a Pujari: the menu action is refused in words
  const no = await say(f.ops, P, `td:pj:sch:${TID}`);
  assert(/not a Pujari/.test(textOf(no)));
  // the owner opens PUJARI and sees the request with Approve / No
  const o = await say(f.ops, OWNER, "pujari");
  assert(ids(o).includes(`td:pj:yes:${TID}:${P}`) && ids(o).includes(`td:pj:no:${TID}:${P}`));
  await say(f.ops, OWNER, `td:pj:yes:${TID}:${P}`);
  assertEquals(f.pj.get(P), "approved");
  const menu = await say(f.ops, P, "PUJARI");
  assert(ids(menu).includes(`td:pj:sch:${TID}`) && ids(menu).includes(`td:pj:an:${TID}`) && ids(menu).includes(`td:pj:live:${TID}`) && ids(menu).includes("td:pj:web"));
  assert(/Sri Rajarajeshwara/.test(textOf(menu)));
});

Deno.test("pujari: only the owner can approve; a 'no' removes", async () => {
  const f = fake();
  f.pj.set(P, "pending");
  const bad = await say(f.ops, X, `td:pj:yes:${TID}:${P}`);
  assert(/Only the person who added/.test(textOf(bad)));
  assertEquals(f.pj.get(P), "pending");
  await say(f.ops, OWNER, `td:pj:no:${TID}:${P}`);
  assertEquals(f.pj.get(P), "removed");
});

Deno.test("pujari: the owner is a Pujari of their own temple without asking", async () => {
  const f = fake();
  const m = await say(f.ops, OWNER, "పూజారి");
  assert(ids(m).includes(`td:pj:sch:${TID}`));
});

Deno.test("pujari: add sevas by typing, list them in time order, remove one", async () => {
  const f = fake();
  await say(f.ops, OWNER, `td:pj:sa:${TID}`);
  const bad = await say(f.ops, OWNER, "5:30 Suprabhatam");
  assert(/AM or PM/.test(textOf(bad)));
  await say(f.ops, OWNER, "6:30 PM Evening aarti");
  const s = await say(f.ops, OWNER, `td:pj:sa:${TID}`).then(() => say(f.ops, OWNER, "5:30 AM Suprabhatam"));
  const t = textOf(s);
  assert(t.indexOf("5:30 AM") < t.indexOf("6:30 PM"), "time order");
  assertEquals(f.sevas.length, 2);
  const del = ids(s).find((i) => i.startsWith(`td:pj:sd:${TID}:`))!;
  const after = await say(f.ops, OWNER, del);
  assertEquals(f.sevas.length, 1);
  assert(/6:30 PM/.test(textOf(after)) || /5:30 AM/.test(textOf(after)));
});

Deno.test("pujari: an announcement is previewed, sent only after Send, and slows down after three a day", async () => {
  const f = fake();
  await say(f.ops, OWNER, `td:pj:an:${TID}`);
  const links = await say(f.ops, OWNER, "visit www.example.com now please");
  assert(/no links or phone/i.test(textOf(links)));
  const pre = await say(f.ops, OWNER, "Special pooja at 8 PM on Shivaratri");
  assert(ids(pre).includes(`td:pj:as:${TID}`));
  assertEquals(f.sent.length, 0);
  const done = await say(f.ops, OWNER, `td:pj:as:${TID}`);
  assertEquals(f.sent.length, 1);
  assert(/queued for 1 devotee/.test(textOf(done)));
  for (let i = 0; i < 2; i++) { await say(f.ops, OWNER, `td:pj:an:${TID}`); await say(f.ops, OWNER, "Another notice for everyone"); await say(f.ops, OWNER, `td:pj:as:${TID}`); }
  await say(f.ops, OWNER, `td:pj:an:${TID}`); await say(f.ops, OWNER, "A fourth notice for everyone");
  const slow = await say(f.ops, OWNER, `td:pj:as:${TID}`);
  assert(/Three announcements a day/.test(textOf(slow)));
});

Deno.test("pujari: temple details change one field and keep the rest; go live starts a darshan for this temple", async () => {
  const f = fake();
  await say(f.ops, OWNER, `td:pj:if:${TID}:timings`);
  const r = await say(f.ops, OWNER, "5 AM to 9 PM daily");
  assert(/updated/.test(textOf(r)));
  await say(f.ops, OWNER, `td:pj:live:${TID}`);
  assertEquals(f.users.get(OWNER)!.state, "live_title");
  assertEquals(f.users.get(OWNER)!.state_data.temple_id, TID);
});

Deno.test("pujari: Hi leaves a waiting step; a stranger is refused before any step; no reply says 'app'", async () => {
  const f = fake();
  await say(f.ops, OWNER, `td:pj:an:${TID}`);
  assertEquals((await handleTemple(msg(OWNER, "Hi"), "en", f.ops, NOW)), undefined);
  const refused = await say(f.ops, X, `td:pj:an:${TID}`);
  assert(/not a Pujari/.test(textOf(refused)));
  assert(f.users.get(X)!.state !== "pj_ann");
  const all = [...(await say(f.ops, OWNER, "PUJARI")), ...(await say(f.ops, P, "PUJARI")), ...refused];
  assert(!/\bapp\b/i.test(textOf(all)));
});

Deno.test("v58: the Pujari first page shows the temple's about details and every main option", async () => {
  const f = fake();
  const o = await say(f.ops, OWNER, "PUJARI");
  const t = textOf(o);
  assert(t.includes("Sri Rajarajeshwara") && t.includes("Vemulawada") && t.includes("Shiva") && t.includes("devotees"));
  assert(t.includes("none yet"));
  const i = ids(o);
  for (const want of [`td:pj:live:${TID}`, `td:pj:sch:${TID}`, `td:pj:an:${TID}`, `td:pj:in:${TID}`, "td:pj:web", "td:pj:add", "MY_STORE", "td:menu"]) assert(i.includes(want), want);
  assert(i.length <= 10);
});
