import { assert, assertEquals } from "jsr:@std/assert@1";
import { handleTemple, type TempleOps, type TUser } from "./temple.ts";
import { codeOf, tripOpen, type Group, type Post } from "./tgroups.ts";
import { outBody, type Inbound, type Out } from "./bot.ts";

const PUJ = "919000000021", SITA = "919000000022", RAVI = "919000000023", NEW = "919000000024";
const TG = "33333333-3333-3333-3333-333333333333", YG = "44444444-4444-4444-4444-444444444444";
const NOW = Date.UTC(2026, 11, 12, 4, 0, 0); // 12 Dec 2026, 9:30 am India
const msg = (from: string, text: string, extra: Partial<Inbound> = {}): Inbound => ({ id: "m" + Math.random(), from, text, kind: "text", phoneNumberId: "p1", ...extra });

function fake() {
  const users = new Map<string, TUser>();
  const reg = (n: string, name: string) => users.set(n, { phone_e164: n, display_name: name, role: "watcher", language: "en", state: null, state_data: {}, registered_at: "2026-12-01T00:00:00Z", last_at: new Date(NOW).toISOString() });
  reg(PUJ, "PujariG"); reg(SITA, "Sita"); reg(RAVI, "Ravi");
  const posts: (Post & { by: string; g: string })[] = [];
  const yatra = new Map<string, "admin" | "member" | "pending">([[SITA, "admin"]]);
  const places = new Map<string, { lat: number; lng: number }>();
  const calls: string[] = [];
  const made: Group[] = [];
  const name = (n: string) => users.get(n)?.display_name ?? "Devotee";
  const groupsOf = (n: string): Group[] => [
    { id: TG, kind: "temple", name: "Sri Venkateswara", about: null, place: null, starts_on: null, ends_on: null, role: n === PUJ ? "admin" : n === SITA ? "member" : null, code: null, members: 2, last_at: null },
    ...made.filter(() => n === SITA),
    ...(yatra.has(n) ? [{ id: YG, kind: "yatra" as const, name: "Srisailam trip", about: null, place: "Srisailam", starts_on: "2026-12-12", ends_on: "2026-12-14", role: yatra.get(n)!, code: yatra.get(n) === "admin" ? "7F3A91C2" : null, members: 1, last_at: null }] : []),
  ];
  const ops = {
    botNumber: "917842449808",
    async user(n: string) { const u = users.get(n); return u ? structuredClone(u) : null; },
    async saveUser(n: string, p: Partial<TUser>) { users.set(n, { ...users.get(n)!, ...p } as TUser); },
    async removeUser() {},
    async groups(n: string, op: string, g: string | null, a: Record<string, unknown>) {
      calls.push(`${op}:${n}`);
      if (op === "list") return groupsOf(n);
      if (op === "create") { made.push({ id: "66666666-6666-6666-6666-666666666666", kind: "devotee", name: String(a.name), about: null, place: null, starts_on: null, ends_on: null, role: "admin", code: null, members: 1, last_at: null }); return { id: made[0]!.id }; }
      if (op === "find_code") { if (a.code !== "7F3A91C2") throw new Error("no_group"); return { id: YG, name: "Srisailam trip", place: "Srisailam", starts_on: "2026-12-12", ends_on: "2026-12-14", role: yatra.get(n) ?? null }; }
      const role = groupsOf(n).find((x) => x.id === g)?.role ?? null;
      if (op === "join") { if (g === YG) { if (a.code !== "7F3A91C2") throw new Error("bad_code"); yatra.set(n, "pending"); return { role: "pending" }; } return { role: "member" }; }
      if (!role || role === "pending") throw new Error("not_member");
      if (op === "posts") return posts.filter((p) => p.g === g && (p.status === "shown" || p.by === n || role === "admin")).map(({ by, g: _g, ...p }) => ({ ...p, mine: by === n }));
      if (op === "post") {
        if (/\d{5}\s?\d{5}/.test(String(a.body))) throw new Error("no_phone");
        const status = g === TG && role !== "admin" ? "pending" : "shown";
        posts.push({ id: `55555555-5555-5555-5555-${String(posts.length).padStart(12, "0")}`, body: String(a.body), photo: null, status, at: new Date(NOW).toISOString(), mine: false, name: name(n), pujari: n === PUJ, by: n, g: g! });
        return { id: "x", status };
      }
      if (op === "approve" || op === "hide") { if (role !== "admin") throw new Error("not_admin"); const p = posts.find((x) => x.id === a.post)!; p.status = op === "approve" ? "shown" : "hidden"; return { ok: true }; }
      if (op === "members") return { count: 1, list: [...yatra].map(([ph, r]) => ({ mid: ph === RAVI ? "abcdef0123456789" : "0000000000000000", name: name(ph), role: r, me: ph === n })) };
      if (op === "accept") { if (role !== "admin") throw new Error("not_admin"); if (a.mid === "abcdef0123456789") yatra.set(RAVI, "member"); return { ok: true }; }
      if (op === "locate") { places.set(n, { lat: Number(a.lat), lng: Number(a.lng) }); return { ok: true }; }
      if (op === "stop_locate") { places.delete(n); return { ok: true }; }
      if (op === "locations") return [...places].map(([ph, p]) => ({ name: name(ph), lat: p.lat, lng: p.lng, at: new Date(NOW).toISOString(), me: ph === n }));
      
      throw new Error("bad_op");
    },
  } as unknown as TempleOps;
  return { ops, users, posts, yatra, places, calls };
}
const say = async (ops: TempleOps, from: string, text: string, extra: Partial<Inbound> = {}) => (await handleTemple(msg(from, text, extra), "en", ops, NOW)) ?? [];
const textOf = (o: Out[]) => o.map((x) => `${x.text ?? ""} ${(x.buttons ?? []).map((b) => b.title).join(" ")} ${(x.list?.rows ?? []).map((r) => `${r.title} ${r.description ?? ""}`).join(" ")}`).join("\n");
const ids = (o: Out[]) => o.flatMap((x) => [...(x.buttons ?? []).map((b) => b.id), ...(x.list?.rows ?? []).map((r) => r.id)]);

Deno.test("groups: codes and trip days", () => {
  assertEquals(codeOf("7f3a 91c2"), "7F3A91C2");
  assertEquals(codeOf("7F3A-91C2"), "7F3A91C2");
  assertEquals(codeOf("7F3A91"), null);
  const g = { kind: "yatra" as const, starts_on: "2026-12-12", ends_on: "2026-12-14" };
  assert(tripOpen(g, Date.UTC(2026, 11, 11, 6)));
  assert(tripOpen(g, Date.UTC(2026, 11, 15, 6)));
  assert(!tripOpen(g, Date.UTC(2026, 11, 16, 6)));
  assert(!tripOpen({ ...g, kind: "devotee" as never }, NOW));
});

Deno.test("groups: the word lists my groups; unregistered numbers and other words are left alone", async () => {
  const f = fake();
  const out = await say(f.ops, SITA, "TEMPLE GROUPS");
  assert(ids(out).includes(`td:gr:o:${TG}`) && ids(out).includes(`td:gr:o:${YG}`) && ids(out).includes("td:gr:new"));
  assert((await say(f.ops, SITA, "సమూహాలు")).length > 0);
  assertEquals(await handleTemple(msg(SITA, "groups"), "en", f.ops, NOW), undefined); // Interest Circles keep "groups"
  const fresh = await say(f.ops, NEW, "TEMPLE GROUPS"); // never registered → Temple registration first
  assert(!ids(fresh).some((i) => i.startsWith("td:gr")));
  for (const o of out) outBody("919000000022", o); // every reply is a valid WhatsApp message
});

Deno.test("groups: a devotee post in the temple group waits; the Pujari approves it from the chat", async () => {
  const f = fake();
  await say(f.ops, SITA, `td:gr:o:${TG}`);
  const ask = await say(f.ops, SITA, `td:gr:p:${TG}`);
  assert(textOf(ask).includes("Write what to post"));
  const done = await say(f.ops, SITA, "Muggu in front of the temple today");
  assert(textOf(done).includes("Pujari approves posts"));
  assertEquals(f.posts[0]!.status, "pending");
  assert(!textOf(await say(f.ops, RAVI, `td:gr:o:${TG}`)).includes("Muggu")); // not a member: join button, no posts
  const pj = await say(f.ops, PUJ, `td:gr:o:${TG}`);
  assert(ids(pj).includes(`td:gr:a:${TG}`));
  const one = await say(f.ops, PUJ, `td:gr:a:${TG}`);
  const ok = ids(one).find((i) => i.startsWith(`td:gr:ok:${TG}:`))!;
  const after = await say(f.ops, PUJ, ok);
  assertEquals(f.posts[0]!.status, "shown");
  assert(textOf(after).includes("Everyone can see it now"));
  assert(!textOf(after).includes("919000000022")); // never a phone number
});

Deno.test("groups: a photo posts its words only; a phone number is refused", async () => {
  const f = fake();
  await say(f.ops, PUJ, `td:gr:p:${TG}`);
  const ph = await say(f.ops, PUJ, "Abhishekam at 6", { kind: "image", media: { id: "m1", mime: "image/jpeg" } as never });
  assert(textOf(ph).includes("photo is not kept"));
  assertEquals(f.posts[0]!.body, "Abhishekam at 6");
  await say(f.ops, PUJ, `td:gr:p:${TG}`);
  assert(textOf(await say(f.ops, PUJ, "call 98765 43210")).includes("No phone numbers"));
});

Deno.test("groups: YATRA code → ask → organiser accepts → trip-day location by name", async () => {
  const f = fake();
  const ask = await say(f.ops, RAVI, "YATRA 7f3a 91c2");
  assert(textOf(ask).includes("Srisailam trip") && ids(ask).includes(`td:gr:yj:${YG}`));
  const sent = await say(f.ops, RAVI, `td:gr:yj:${YG}`);
  assertEquals(f.yatra.get(RAVI), "pending");
  assert(textOf(sent).includes("Asked"));
  assert(textOf(await say(f.ops, RAVI, "YATRA 12345678")).includes("not found"));
  const org = await say(f.ops, SITA, `td:gr:o:${YG}`);
  assert(textOf(org).includes("YATRA 7F3A91C2") && ids(org).includes(`td:gr:mb:${YG}`));
  const req = await say(f.ops, SITA, `td:gr:mb:${YG}`);
  assert(textOf(req).includes("Ravi asks to join"));
  await say(f.ops, SITA, `td:gr:ac:${YG}:abcdef0123456789`);
  assertEquals(f.yatra.get(RAVI), "member");
  const loc = await say(f.ops, RAVI, `td:gr:loc:${YG}`);
  assert(loc.some((o) => o.askLocation));
  const where = await say(f.ops, RAVI, "", { kind: "location", loc: { lat: 16.0741, lng: 78.8681 } });
  assert(textOf(where).includes("maps?q=16.0741,78.8681") && textOf(where).includes("You"));
  const sita = await say(f.ops, SITA, `td:gr:wh:${YG}`);
  assert(textOf(sita).includes("Ravi") && !textOf(sita).includes("919000000023"));
});

Deno.test("groups: start a devotee group by name; a step lets go of Hi", async () => {
  const f = fake();
  await say(f.ops, SITA, "td:gr:new");
  assert(f.calls.length === 0);
  const made = await say(f.ops, SITA, "Hanuman Chalisa group");
  assert(f.calls.includes(`create:${SITA}`) && textOf(made).includes("Group started"));
  await say(f.ops, SITA, `td:gr:p:${TG}`);
  assertEquals(await handleTemple(msg(SITA, "hi"), "en", f.ops, NOW), undefined);
});
