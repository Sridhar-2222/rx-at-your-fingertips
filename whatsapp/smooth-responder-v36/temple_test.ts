import { assert, assertEquals } from "jsr:@std/assert@1";
import { codeIn, handleTemple, parseWhen, poojaAt, POOJA_TIMES, textProblem, youtubeOf, BLESS_PER_HOUR, REPORTS_TO_HIDE, WRONG_CODES_PER_HOUR,
  type Act, type TEvent, type Temple, type TempleOps, type TUser } from "./temple.ts";
import { flowReply, outBody, parsePayload, type Inbound, type Out } from "./bot.ts";

const A = "919000000001", B = "919000000002", C = "919000000003";
const NOW = Date.UTC(2026, 10, 30, 6, 0, 0); // 11:30 IST
const msg = (from: string, text: string, extra: Partial<Inbound> = {}): Inbound => ({ id: "m" + Math.random(), from, text, kind: "text", phoneNumberId: "p1", ...extra });

function fakeDb() {
  const users = new Map<string, TUser>();
  const events: (TEvent & { created: number })[] = [];
  const invites: { event_id: string; phone: string }[] = [];
  const acts: { event_id: string; phone: string; action: Act; note: string | null; at: string }[] = [];
  const temples: Temple[] = [];
  const calls: string[] = [];
  let seq = 0, clock = NOW;
  const iso = () => new Date(clock).toISOString();
  const ops: TempleOps = {
    botNumber: "917842449808",
    async user(n) { calls.push("user"); const u = users.get(n); return u ? structuredClone(u) : null; },
    async saveUser(n, p) { calls.push("save"); users.set(n, { phone_e164: n, display_name: null, role: "watcher", language: "en", state: null, state_data: {}, registered_at: null, last_at: null, ...(users.get(n) ?? {}), ...p } as TUser); },
    async removeUser(n) { calls.push("remove"); users.delete(n); for (let i = events.length - 1; i >= 0; i--) if (events[i]!.owner_phone_e164 === n) events.splice(i, 1); },
    async createEvent(e) {
      calls.push("create");
      const code = "TD-" + "ABCDEFGHJK"[seq % 10]! + "2345" + "MNPQR"[seq % 5]!; seq++;
      const ev = { ...e, id: `00000000-0000-0000-0000-${String(seq).padStart(12, "0")}`, code, share_token: "a".repeat(32), owner_name: users.get(e.owner_phone_e164)?.display_name ?? null, created: seq };
      events.push(ev); return structuredClone(ev);
    },
    async updateEvent(id, p) { calls.push("update"); Object.assign(events.find((e) => e.id === id)!, p); },
    async event(code) { const e = events.find((x) => x.code === code); return e ? { ...structuredClone(e), owner_name: users.get(e.owner_phone_e164)?.display_name ?? null } : null; },
    async myEvents(n) { return events.filter((e) => e.owner_phone_e164 === n).reverse(); },
    async liveEvents() { return events.filter((e) => e.is_public && e.status === "live" && (!e.expires_at || Date.parse(e.expires_at) > clock)); },
    async joinedEvents(n) { const ids = invites.filter((i) => i.phone === n).map((i) => i.event_id); return events.filter((e) => ids.includes(e.id) && e.status !== "cancelled"); },
    async join(id, n) { if (!invites.some((i) => i.event_id === id && i.phone === n)) invites.push({ event_id: id, phone: n }); },
    async joined(id, n) { return invites.some((i) => i.event_id === id && i.phone === n); },
    async invitees(id) { return invites.filter((i) => i.event_id === id).map((i) => i.phone); },
    async act(id, n, action, note) { acts.push({ event_id: id, phone: n, action, note: note ?? null, at: iso() }); },
    async countActs(id, action) { return acts.filter((a) => a.event_id === id && a.action === action).length; },
    async actsSince(n, action, since, id) { return acts.filter((a) => a.phone === n && a.action === action && a.at >= since && (!id || a.event_id === id)).length; },
    async blessings(id) { return acts.filter((a) => a.event_id === id && a.action === "blessing").map((a) => ({ name: users.get(a.phone)?.display_name ?? null, note: a.note!, at: a.at })); },
    async addTemple(t) { const tp = { ...t, id: `11111111-1111-1111-1111-${String(temples.length + 1).padStart(12, "0")}` }; temples.push(tp); return tp; },
    async temples() { return [...temples].reverse(); },
    async templesBy(n) { return temples.filter((t) => t.added_by === n).length; },
    async temple(id) { return temples.find((t) => t.id === id) ?? null; },
    async keepVideo(id) { calls.push(`keep:${id}`); return id === "BAD" ? null : "KEPT_VIDEO_1"; },
    playerUrl(t) { return `https://player.example/watch?t=${t}`; },
  };
  return { ops, users, events, invites, acts, temples, calls, tick(ms: number) { clock += ms; }, now: () => clock };
}
type Db = ReturnType<typeof fakeDb>;
const say = async (db: Db, from: string, text: string, extra: Partial<Inbound> = {}) => await handleTemple(msg(from, text, extra), "en", db.ops, db.now());
const allText = (o: Out[] | undefined) => (o ?? []).map((x) => x.text ?? "").join("\n");
const ids = (o: Out[] | undefined) => (o ?? []).flatMap((x) => [...(x.list?.rows ?? []).map((r) => r.id), ...(x.buttons ?? []).map((b) => b.id)]);

async function register(db: Db, n: string, name: string, role: "watcher" | "uploader", lang: "en" | "te" = "en") {
  await say(db, n, "TEMPLE");
  await say(db, n, `td:rl:${lang}`);
  await say(db, n, name);
  return await say(db, n, `td:rr:${role}`);
}
async function liveEvent(db: Db, isPublic = true): Promise<TEvent> {
  await say(db, A, "td:u_live");
  await say(db, A, "Morning aarti at Sri Rama Temple");
  await say(db, A, "skip");
  await say(db, A, "https://youtu.be/dQw4w9WgXcQ");
  await say(db, A, isPublic ? "td:vis:pub" : "td:vis:fam");
  return db.events.at(-1)!;
}

Deno.test("temple: ordinary messages of the rest of the bot are never taken", async () => {
  const db = fakeDb();
  for (const t of ["hi", "Hello", "1", "9", "menu", "auto to busstand", "JOBS", "CIRCLES", "KIDS", "SAVE notes", "HJ-12", "JB-4", "temple run game"]) assertEquals(await say(db, A, t), undefined, t);
  assertEquals(await say(db, A, "", { kind: "image", media: { id: "IMG", mime: "image/jpeg", filename: null } }), undefined);
  assertEquals(await say(db, A, "", { kind: "video", media: { id: "VID", mime: "video/mp4", filename: null } }), undefined);
  assertEquals(db.calls.filter((c) => c !== "user"), []);
});

Deno.test("temple: registration is language → name → role, then the role's bilingual menu", async () => {
  const db = fakeDb();
  const a = await say(db, A, "temple");
  assertEquals(ids(a), ["td:rl:te", "td:rl:en"]);
  const b = await handleTemple(msg(A, "td:rl:te", { name: "Sridhar" }), "en", db.ops, NOW);
  assert(allText(b).includes("పేరు"));
  assertEquals(ids(b), ["td:rn:profile"]);
  const c = await handleTemple(msg(A, "td:rn:profile", { name: "Sridhar" }), "en", db.ops, NOW);
  assert(allText(c).includes("DELETE TEMPLE"));
  const d = await say(db, A, "td:rr:uploader");
  assertEquals(db.users.get(A)?.display_name, "Sridhar");
  assertEquals(db.users.get(A)?.language, "te");
  assert(db.users.get(A)?.registered_at);
  assert(allText(d).includes("పంచుకునే పాత్ర"));
  assertEquals(ids(d).slice(0, 7), ["td:u_live", "td:u_video", "td:u_visit", "td:u_pooja", "td:u_temple", "td:u_manage", "td:u_share"]);
  for (const r of d!.at(-1)!.list!.rows) assert(r.title.length <= 24, r.title);
});

Deno.test("temple: names with links or phone numbers are refused at registration", async () => {
  const db = fakeDb();
  await say(db, A, "TEMPLE"); await say(db, A, "td:rl:en");
  const r = await say(db, A, "call 98765 43210");
  assert(allText(r).includes("What should we call you"));
  assertEquals(db.users.get(A)?.state, "reg_name");
});

Deno.test("temple: role switching both ways and language switching", async () => {
  const db = fakeDb();
  await register(db, A, "Ravi", "watcher");
  const up = await say(db, A, "td:role");
  assertEquals(db.users.get(A)?.role, "uploader");
  assert(ids(up).includes("td:u_live"));
  const wa = await say(db, A, "td:role");
  assertEquals(db.users.get(A)?.role, "watcher");
  assert(ids(wa).includes("td:w_live"));
  const te = await say(db, A, "td:lang");
  assertEquals(db.users.get(A)?.language, "te");
  assert(allText(te).includes("గుడి వాకిలి"));
  // a watcher cannot start uploader flows
  await say(db, A, "td:lang");
  const no = await say(db, A, "td:u_live");
  assert(allText(no).includes("Switch to 📹 Uploader"));
});

Deno.test("temple: live darshan needs a real YouTube link; the invite is forwardable with a wa.me code link", async () => {
  const db = fakeDb();
  await register(db, A, "Sridhar", "uploader");
  await say(db, A, "td:u_live");
  await say(db, A, "Morning aarti");
  await say(db, A, "skip");
  for (const bad of ["https://evil.example/youtube.com/watch?v=dQw4w9WgXcQ", "https://youtube.com.evil.io/watch?v=dQw4w9WgXcQ", "youtube.com/watch?v=dQw4w9WgXcQ", "https://www.youtube.com/watch?v=short"]) {
    const r = await say(db, A, bad);
    assert(allText(r).includes("YouTube link only"), bad);
  }
  await say(db, A, "https://www.youtube.com/live/dQw4w9WgXcQ?si=abc");
  const done = await say(db, A, "td:vis:pub");
  const e = db.events.at(-1)!;
  assertEquals(e.youtube_url, "https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  assertEquals(e.status, "live");
  assertEquals(e.is_public, true);
  assert(allText(done).includes(`https://wa.me/917842449808?text=TEMPLE%20${e.code}`));
  assert(allText(done).includes("Sridhar invites you"));
  assert(!allText(done).includes(A), "the owner's phone number is never in the invite");
});

Deno.test("temple: a watcher sees public live darshan, watches, prays (owner told once) and blesses", async () => {
  const db = fakeDb();
  await register(db, A, "Sridhar", "uploader");
  const e = await liveEvent(db);
  await register(db, B, "Lakshmi", "watcher");
  const list = await say(db, B, "td:w_live");
  assert(ids(list).includes(`td:e:${e.code}`));
  const card = await say(db, B, `td:e:${e.code}`);
  assert(ids(card).includes(`td:watch:${e.code}`));
  const w = await say(db, B, `td:watch:${e.code}`);
  assert(allText(w).includes("https://www.youtube.com/watch?v=dQw4w9WgXcQ"));
  assert(allText(w).includes("https://player.example/watch?t="));
  const p1 = await say(db, B, `td:p:${e.code}`);
  assertEquals(p1!.filter((o) => o.to === A).length, 1);
  assert(p1!.find((o) => o.to === A)!.text!.includes("Lakshmi"));
  const p2 = await say(db, B, `td:p:${e.code}`);
  assertEquals(p2!.filter((o) => o.to === A).length, 0, "praying twice in an hour does not message the owner again");
  await say(db, B, `td:b:${e.code}`);
  const bad = await say(db, B, "visit www.scam.com now");
  assert(allText(bad).includes("no links"));
  const ok = await say(db, B, "May God bless your family 🙏");
  const toOwner = ok!.find((o) => o.to === A);
  assert(toOwner?.text?.includes("May God bless your family"));
  assertEquals(db.acts.filter((a) => a.action === "blessing").length, 1);
  const bl = await say(db, A, `td:bl:${e.code}`);
  assert(allText(bl).includes("Lakshmi: May God bless your family"));
});

Deno.test("temple: blessings are limited per hour", async () => {
  const db = fakeDb();
  await register(db, A, "Sridhar", "uploader");
  const e = await liveEvent(db);
  await register(db, B, "Lakshmi", "watcher");
  for (let i = 0; i < BLESS_PER_HOUR; i++) { await say(db, B, `td:b:${e.code}`); await say(db, B, `Blessing number ${i}`); }
  const r = await say(db, B, `td:b:${e.code}`);
  assert(allText(r).includes("many blessings"));
});

Deno.test("temple: a family-only event needs its code; a forwarded code registers a new person and joins them", async () => {
  const db = fakeDb();
  await register(db, A, "Sridhar", "uploader");
  const e = await liveEvent(db, false);
  await register(db, C, "Stranger", "watcher");
  assert(!ids(await say(db, C, "td:w_live")).includes(`td:e:${e.code}`));
  assert(allText(await say(db, C, `td:e:${e.code}`)).includes("need this event's code"));
  // B has never used Temple Doorway and taps the forwarded wa.me link
  const first = await say(db, B, `TEMPLE ${e.code.toLowerCase()}`);
  assertEquals(ids(first), ["td:rl:te", "td:rl:en"]);
  await say(db, B, "td:rl:en"); await say(db, B, "Lakshmi");
  const done = await say(db, B, "td:rr:watcher");
  assert(allText(done).includes("You joined"));
  assert(await db.ops.joined(e.id, B));
  assert(ids(await say(db, B, "td:w_visits")).includes(`td:e:${e.code}`));
});

Deno.test("temple: wrong codes are limited per hour", async () => {
  const db = fakeDb();
  await register(db, B, "Lakshmi", "watcher");
  for (let i = 0; i < WRONG_CODES_PER_HOUR; i++) { assert(allText(await say(db, B, "TD-ZZZZZZ")).includes("No open event")); await say(db, B, "TEMPLE"); await say(db, B, "td:menu"); }
  assert(allText(await say(db, B, "TD-ZZZZZZ")).includes("Too many wrong codes"));
  db.tick(61 * 60_000);
  assert(allText(await say(db, B, "TD-ZZZZZZ")).includes("No open event"));
});

Deno.test("temple: family pooja is scheduled from words; Go live messages everyone who joined", async () => {
  const db = fakeDb();
  await register(db, A, "Sridhar", "uploader");
  await say(db, A, "td:u_pooja");
  await say(db, A, "Satyanarayana Vratham");
  assert(allText(await say(db, A, "tomorrow 7")).includes("am/pm"));
  const w = await say(db, A, "tomorrow 7 am");
  assert(allText(w).includes("1 Dec, 7:00 AM"));
  await say(db, A, "td:skip");
  const e = db.events.at(-1)!;
  assertEquals([e.event_type, e.status, e.is_public, e.youtube_url], ["family_pooja", "scheduled", false, null]);
  assertEquals(e.starts_at, new Date(Date.UTC(2026, 11, 1, 1, 30)).toISOString());
  await register(db, B, "Lakshmi", "watcher"); await say(db, B, e.code);
  await register(db, C, "Kiran", "watcher"); await say(db, C, e.code);
  assert(allText(await say(db, B, `td:watch:${e.code}`)).includes("not started yet"));
  // Go live without a link asks for it first
  assert(allText(await say(db, A, `td:golive:${e.code}`)).includes("YouTube Live link"));
  await say(db, A, "https://youtu.be/dQw4w9WgXcQ");
  const live = await say(db, A, `td:golive:${e.code}`);
  const sent = live!.filter((o) => o.to);
  assertEquals(sent.map((o) => o.to).sort(), [B, C]);
  assert(sent.every((o) => o.buttons?.[0]?.id === `td:watch:${e.code}`));
  assertEquals(db.events.at(-1)!.status, "live");
  assert(allText(live).includes("told the 2 people"));
});

Deno.test("temple: only the creator manages an event; cancel stops its code", async () => {
  const db = fakeDb();
  await register(db, A, "Sridhar", "uploader");
  const e = await liveEvent(db);
  await register(db, B, "Lakshmi", "uploader");
  for (const act of ["m", "golive", "end", "cancel", "link", "bl", "share"]) assert(allText(await say(db, B, `td:${act}:${e.code}`)).includes("Only the person who created"), act);
  const card = await say(db, A, `td:m:${e.code}`);
  assert(ids(card).includes(`td:end:${e.code}`));
  assert(allText(card).includes("joined 0"));
  await say(db, A, `td:end:${e.code}`);
  assertEquals(db.events.at(-1)!.status, "ended");
  await say(db, A, `td:cancel:${e.code}`);
  assertEquals(db.events.at(-1)!.status, "cancelled");
  assert(allText(await say(db, B, e.code)).includes("No open event"));
});

Deno.test("temple: a shared video is re-uploaded and sent back as a video", async () => {
  const db = fakeDb();
  await register(db, A, "Sridhar", "uploader");
  await say(db, A, "td:u_video");
  await say(db, A, "Vemulawada temple");
  assert(allText(await say(db, A, "", { kind: "video", media: { id: "BAD", mime: "video/mp4", filename: null } })).includes("could not take"));
  await say(db, A, "", { kind: "video", media: { id: "VID9", mime: "video/mp4", filename: null } });
  assert(db.calls.includes("keep:VID9"));
  await say(db, A, "td:vis:fam");
  const e = db.events.at(-1)!;
  assertEquals([e.event_type, e.video_media_id, e.is_public], ["video", "KEPT_VIDEO_1", false]);
  await register(db, B, "Lakshmi", "watcher"); await say(db, B, e.code);
  const w = await say(db, B, `td:watch:${e.code}`);
  assertEquals(w![0]!.video, { id: "KEPT_VIDEO_1" });
  assertEquals(outBody(w![0]!, B)?.type, "video");
});

Deno.test("temple: friend's visit is always family-only", async () => {
  const db = fakeDb();
  await register(db, A, "Sridhar", "uploader");
  await say(db, A, "td:u_visit"); await say(db, A, "Our visit to Yadadri");
  const r = await say(db, A, "https://youtube.com/watch?v=dQw4w9WgXcQ");
  assert(allText(r).includes("Ready! Code"));
  assertEquals([db.events.at(-1)!.event_type, db.events.at(-1)!.is_public], ["friend_visit", false]);
});

Deno.test("temple: a temple with a location pin is sent as a WhatsApp location", async () => {
  const db = fakeDb();
  await register(db, A, "Sridhar", "uploader");
  await say(db, A, "td:u_temple");
  await say(db, A, "Sri Rajarajeshwara Temple");
  const ask = await say(db, A, "Vemulawada");
  assert(ask![0]!.askLocation);
  await say(db, A, "", { kind: "location", loc: { lat: 18.4663, lng: 78.8681 } });
  const tp = db.temples[0]!;
  assertEquals([tp.lat, tp.lng, tp.town], [18.4663, 78.8681, "Vemulawada"]);
  // the live darshan picks it from the list
  await say(db, A, "td:u_live"); await say(db, A, "Evening aarti");
  await say(db, A, `td:t:${tp.id}`);
  await say(db, A, "https://youtu.be/dQw4w9WgXcQ"); await say(db, A, "td:vis:pub");
  const e = db.events.at(-1)!;
  assertEquals(e.temple_id, tp.id);
  await register(db, B, "Lakshmi", "watcher");
  assert(ids(await say(db, B, `td:e:${e.code}`)).includes(`td:loc:${e.code}`));
  const loc = await say(db, B, `td:loc:${e.code}`);
  const body = outBody(loc![0]!, B) as { type: string; location: { latitude: number; longitude: number; name: string } };
  assertEquals(body.type, "location");
  assertEquals([body.location.latitude, body.location.longitude, body.location.name], [18.4663, 78.8681, "Sri Rajarajeshwara Temple"]);
  const tl = await say(db, B, `td:t:${tp.id}`);
  assertEquals(tl![0]!.location?.lat, 18.4663);
});

Deno.test("temple: Hi, 0 and other bot words leave a waiting step; numbers work at the menu", async () => {
  const db = fakeDb();
  await register(db, A, "Sridhar", "uploader");
  await say(db, A, "td:u_live");
  assertEquals(await say(db, A, "hi"), undefined);
  assertEquals(db.users.get(A)?.state, null);
  await say(db, A, "td:u_pooja");
  assertEquals(await say(db, A, "AUTO"), undefined);
  assertEquals(await say(db, A, "auto to busstand"), undefined, "no step waiting any more");
  await say(db, A, "TEMPLE");
  const six = await say(db, A, "6");
  assert(allText(six).includes("not created any events"));
  // a step older than 30 minutes is forgotten
  await say(db, A, "td:u_live");
  db.tick(31 * 60_000);
  assertEquals(await say(db, A, "Morning aarti"), undefined);
  // anything else typed at the menu goes back to the bot
  await say(db, A, "TEMPLE");
  assertEquals(await say(db, A, "where is my order"), undefined);
});

Deno.test("temple: EXIT closes, DELETE TEMPLE removes the person and their events", async () => {
  const db = fakeDb();
  await register(db, A, "Sridhar", "uploader");
  await liveEvent(db);
  assert(allText(await say(db, A, "td:exit")).includes("closed"));
  const d = await say(db, A, "delete temple");
  assert(allText(d).includes("deleted"));
  assertEquals(db.users.has(A), false);
  assertEquals(db.events.length, 0);
});

Deno.test("temple: three reports hide a public event from the list", async () => {
  const db = fakeDb();
  await register(db, A, "Sridhar", "uploader");
  const e = await liveEvent(db);
  for (const [i, n] of ["919100000001", "919100000002", "919100000002", "919100000003"].entries()) {
    await register(db, n, `P${i}`, "watcher");
    await say(db, n, `REPORT ${e.code}`);
  }
  assertEquals(db.acts.filter((a) => a.action === "report").length, REPORTS_TO_HIDE);
  assertEquals(db.events.at(-1)!.is_public, false);
});

Deno.test("temple: helpers — codes, YouTube links, plain text, pooja times", () => {
  assertEquals(codeIn("TD-7KQ2MX"), "TD-7KQ2MX");
  assertEquals(codeIn("temple td 7kq2mx"), "TD-7KQ2MX");
  assertEquals(codeIn("గుడి TD-7KQ2MX"), "TD-7KQ2MX");
  assertEquals(codeIn("TD-7KQ2M0"), null); // 0 is not used in codes
  assertEquals(codeIn("HJ-12"), null);
  assertEquals(youtubeOf("https://youtu.be/dQw4w9WgXcQ?t=3"), "https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  assertEquals(youtubeOf("https://m.youtube.com/shorts/dQw4w9WgXcQ"), "https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  assertEquals(youtubeOf("https://user:pw@youtube.com/watch?v=dQw4w9WgXcQ"), null);
  assertEquals(youtubeOf("javascript:alert(1)"), null);
  assertEquals(textProblem("Om Namah Shivaya"), null);
  assertEquals(textProblem("call 9876543210"), "phone");
  assertEquals(textProblem("see bit.ly/x"), "link");
  const at = (t: string) => { const r = parseWhen(t, NOW); return "at" in r ? new Date(r.at).toISOString() : r.problem; };
  assertEquals(at("today 6:30 pm"), "2026-11-30T13:00:00.000Z");
  assertEquals(at("రేపు ఉదయం 7"), "2026-12-01T01:30:00.000Z");
  assertEquals(at("ఈరోజు సాయంత్రం 6"), "2026-11-30T12:30:00.000Z");
  assertEquals(at("5 Dec 7 am"), "2026-12-05T01:30:00.000Z");
  assertEquals(at("5/12 18:00"), "2026-12-05T12:30:00.000Z");
  assertEquals(at("today 6 am"), "past");
  assertEquals(at("tomorrow 7"), "ampm");
  assertEquals(at("soon"), "time");
  assertEquals(at("5 Mar 7 am"), "far");
});

Deno.test("temple: no reply says 'app' or names a medicine", async () => {
  const src = await Deno.readTextFile(new URL("./temple.ts", import.meta.url));
  const strings = src.match(/"[^"\n]*"|`[^`]*`/g) ?? [];
  for (const s of strings) {
    if (s.includes("http") || s.startsWith('"td:') || s.startsWith('"./')) continue;
    assert(!/\bapps?\b|యాప్/i.test(s), `app word in: ${s}`);
    assert(!/\b(medicine|tablet|prescription|pharmacy)\b|మందు/i.test(s), `medicine word in: ${s}`);
  }
});

Deno.test("temple v46: 🖥️ Temple screen sends a one-time signed-in link that the chat-only filter keeps", async () => {
  const db = fakeDb();
  const asked: string[] = [];
  db.ops.webLink = async (n) => { asked.push(n); return "https://rx-fingertip.lovable.app/temple?c=0123456789abcdef01234567"; };
  const menu = await register(db, A, "Sridhar", "uploader");
  assert(ids(menu).includes("td:web"));
  const r = await say(db, A, "td:web");
  assertEquals(asked, [A]);
  const text = allText(r);
  assert(r!.some((o) => o.cta?.url.includes("/temple?c=0123456789abcdef01234567")));   // v61: a button, no visible link
  assert(!text.includes("http"));
  assert(text.includes("once, for 15 minutes"));
  const { cleanBody, hostsFrom } = await import("./chatonly.ts");
  const body = outBody(r![0]!, A);
  const cleaned = cleanBody(body, hostsFrom("https://rx-fingertip.lovable.app"));
  assertEquals(cleaned.cut, 0);
  // typed words work too, and a page link to any other path is still cut
  assert((await say(db, A, "temple screen"))!.some((o) => o.cta?.url.includes("/temple?c=")));
  assertEquals(cleanBody({ type: "text", text: { body: "Open: https://rx-fingertip.lovable.app/pharmacy" } }, hostsFrom(null)).cut, 1);
});

Deno.test("temple v46: without a screen link (not set up) the reply says so calmly", async () => {
  const db = fakeDb();
  await register(db, A, "Sridhar", "watcher");
  assert(allText(await say(db, A, "td:web")).includes("not available right now"));
});

// ---- v48: WhatsApp Flow screens
const FLOW_IDS: Record<string, string> = { temple_signup: "1000001", temple_add: "1000002", temple_live: "1000003", temple_pooja: "1000004", temple_bless: "1000005", temple_decor: "1000006" };
function flowDb() { const db = fakeDb(); db.ops.flowId = async (n) => FLOW_IDS[n] ?? null; return db; }
const answer = (db: Db, from: string, token: string, data: Record<string, string>) => say(db, from, "", { kind: "interactive", flow: { token, data } });
const flowOf = (o: Out[] | undefined) => (o ?? []).find((x) => x.flow)?.flow;

Deno.test("temple v48: nfm_reply is parsed into Inbound.flow; odd answers are dropped", () => {
  assertEquals(flowReply('{"flow_token":"td:reg","name":"Ravi","role":"uploader","n":3,"x":{"a":1}}'), { token: "td:reg", data: { name: "Ravi", role: "uploader", n: "3" } });
  assertEquals(flowReply("not json"), undefined);
  assertEquals(flowReply('{"name":"no token"}'), undefined);
  const p = { entry: [{ changes: [{ value: { metadata: { phone_number_id: "p1" }, messages: [{ id: "w1", from: A, type: "interactive",
    interactive: { type: "nfm_reply", nfm_reply: { name: "flow", body: "Sent", response_json: '{"flow_token":"td:live","title":"Aarti"}' } } }] } }] }] };
  const m = parsePayload(p).messages[0]!;
  assertEquals(m.text, "");
  assertEquals(m.flow, { token: "td:live", data: { title: "Aarti" } });
});

Deno.test("temple v48: sign-up is one screen (name from the profile, role) and typing still works", async () => {
  const db = flowDb();
  await say(db, A, "TEMPLE");
  const o = await say(db, A, "td:rl:en", { name: "Ravi Kumar" });
  const f = flowOf(o)!;
  assertEquals([f.id, f.token, f.screen, (f.data as Record<string, unknown>).name], ["1000001", "td:reg", "REGISTER", "Ravi Kumar"]);
  const body = outBody(o![0]!, A) as Record<string, any>;
  assertEquals(body.interactive.type, "flow");
  assertEquals(body.interactive.action.parameters.flow_action_payload.screen, "REGISTER");
  assertEquals(body.interactive.action.parameters.flow_message_version, "3");
  // a bad name gets the screen again, nothing registered
  const bad = await answer(db, A, "td:reg", { name: "call 9876543210", role: "watcher" });
  assert(flowOf(bad)); assertEquals(db.users.get(A)!.registered_at, null);
  const ok = await answer(db, A, "td:reg", { name: "Ravi", role: "uploader" });
  assertEquals([db.users.get(A)!.display_name, db.users.get(A)!.role, !!db.users.get(A)!.registered_at], ["Ravi", "uploader", true]);
  assert(ids(ok).includes("td:u_live"));
  // typed path with screens on: still language → name → role
  await say(db, B, "TEMPLE"); await say(db, B, "td:rl:te"); await say(db, B, "Lakshmi");
  await say(db, B, "td:rr:watcher");
  assertEquals([db.users.get(B)!.display_name, db.users.get(B)!.role], ["Lakshmi", "watcher"]);
});

Deno.test("temple v48: add-temple screen keeps deity, timings, festivals, about; then asks the location", async () => {
  const db = flowDb();
  await register(db, A, "Ravi", "uploader");
  assertEquals(flowOf(await say(db, A, "td:u_temple"))?.screen, "ADD_TEMPLE");
  const bad = await answer(db, A, "td:tpl", { name: "S", town: "Karimnagar" });
  assert(flowOf(bad)); assertEquals(db.temples.length, 0);
  const o = await answer(db, A, "td:tpl", { name: "Sri Rama Temple", town: "Karimnagar", deity: "Sri Rama", timings: "6 AM – 12 PM, 4 – 8 PM", festivals: "Sri Rama Navami", about: "" });
  assert(o![0]!.askLocation);
  await say(db, A, "", { kind: "location", loc: { lat: 18.43, lng: 79.12 } });
  const t = db.temples[0] as Temple & Record<string, unknown>;
  assertEquals([t.name, t.town, t.deity, t.timings, t.festivals, t.about, t.lat], ["Sri Rama Temple", "Karimnagar", "Sri Rama", "6 AM – 12 PM, 4 – 8 PM", "Sri Rama Navami", null, 18.43]);
});

Deno.test("temple v48: live darshan screen creates the event; watchers cannot; bad link asks again", async () => {
  const db = flowDb();
  await register(db, A, "Ravi", "uploader");
  await register(db, B, "Lakshmi", "watcher");
  const tp = await db.ops.addTemple({ name: "Vemulawada", town: "Vemulawada", lat: null, lng: null, added_by: A });
  const scr = flowOf(await say(db, A, "td:u_live"))!;
  const temples = (scr.data as { temples: { id: string }[] }).temples;
  assertEquals(temples.map((t) => t.id), [tp.id, "none"]);
  assert(flowOf(await answer(db, A, "td:live", { title: "Morning aarti", link: "https://example.com/x", vis: "pub" })));
  assertEquals(db.events.length, 0);
  const o = await answer(db, A, "td:live", { title: "Morning aarti", temple: tp.id, link: "https://youtu.be/dQw4w9WgXcQ", vis: "pub" });
  const e = db.events[0]!;
  assertEquals([e.event_type, e.status, e.is_public, e.temple_id, e.youtube_url], ["darshan", "live", true, tp.id, "https://www.youtube.com/watch?v=dQw4w9WgXcQ"]);
  assert(allText(o).includes(e.code));
  await answer(db, A, "td:live", { title: "Evening aarti", temple: "none", link: "https://youtu.be/dQw4w9WgXcQ", vis: "fam" });
  assertEquals([db.events[1]!.is_public, db.events[1]!.temple_id], [false, null]);
  assertEquals(allText(await answer(db, B, "td:live", { title: "Not mine", link: "https://youtu.be/dQw4w9WgXcQ", vis: "pub" })).includes("uploaders"), true);
  assertEquals(db.events.length, 2);
});

Deno.test("temple v48: pooja screen — date + India time; past or far times are refused", async () => {
  const db = flowDb();
  await register(db, A, "Ravi", "uploader");
  const scr = flowOf(await say(db, A, "td:u_pooja"))!;
  const d = scr.data as Record<string, unknown>;
  assertEquals([d.min_date, d.max_date], ["2026-11-30", "2027-01-29"]);
  assertEquals(POOJA_TIMES.length, 34); assertEquals(POOJA_TIMES[0], { id: "05:00", title: "5:00 AM" }); assertEquals(POOJA_TIMES.at(-1), { id: "21:30", title: "9:30 PM" });
  assertEquals(poojaAt("2026-12-01", "07:00"), Date.UTC(2026, 11, 1, 1, 30));
  assertEquals(poojaAt(String(Date.UTC(2026, 11, 1, 0, 0) - 5.5 * 3_600_000), "07:00"), Date.UTC(2026, 11, 1, 1, 30));
  assertEquals(poojaAt("2026-12-01", "7am"), null);
  assert(flowOf(await answer(db, A, "td:pooja", { title: "Satyanarayana Vratham", date: "2026-11-29", time: "07:00" })));
  assert(flowOf(await answer(db, A, "td:pooja", { title: "Satyanarayana Vratham", date: "2027-03-01", time: "07:00" })));
  assert(flowOf(await answer(db, A, "td:pooja", { title: "Satyanarayana Vratham", date: "2026-12-01", time: "07:00", link: "www.example.com" })));
  assertEquals(db.events.length, 0);
  await answer(db, A, "td:pooja", { title: "Satyanarayana Vratham", date: "2026-12-01", time: "07:00", link: "" });
  const e = db.events[0]!;
  assertEquals([e.event_type, e.status, e.is_public, e.starts_at, e.youtube_url], ["family_pooja", "scheduled", false, new Date(Date.UTC(2026, 11, 1, 1, 30)).toISOString(), null]);
});

Deno.test("temple v48: blessing screen sends to the uploader; limits and checks as typed; works after the step expired", async () => {
  const db = flowDb();
  await register(db, A, "Ravi", "uploader");
  await register(db, B, "Lakshmi", "watcher");
  const e = await liveEvent(db, true);
  const scr = flowOf(await say(db, B, `td:b:${e.code}`))!;
  assertEquals([scr.token, scr.screen], [`td:bless:${e.code}`, "BLESS"]);
  assert(flowOf(await answer(db, B, scr.token, { text: "call me 98765 43210" })));
  db.tick(2 * 3_600_000); // the step has long expired: the screen answer still counts
  const o = await answer(db, B, scr.token, { text: "Sarve jana sukhino bhavantu 🙏" });
  assertEquals(db.acts.filter((a) => a.action === "blessing").map((a) => a.note), ["Sarve jana sukhino bhavantu 🙏"]);
  assertEquals(o!.find((x) => x.to === A)?.text?.includes("Lakshmi"), true);
  for (let i = 0; i < BLESS_PER_HOUR; i++) await answer(db, B, scr.token, { text: `Blessing ${i}` });
  assertEquals(db.acts.filter((a) => a.action === "blessing").length, BLESS_PER_HOUR);
  // a family-only event cannot be blessed by someone without the code
  const fam = await liveEvent(db, false);
  assert(allText(await answer(db, C, `td:bless:${fam.code}`, { text: "hello" })).length > 0);
  assertEquals(db.acts.filter((a) => a.event_id === fam.id).length, 0);
});

Deno.test("temple v48: screens that are not ours, or no flow id, leave everything as before", async () => {
  const db = flowDb();
  assertEquals(await answer(db, A, "jb:apply", { x: "1" }), undefined);
  const plain = fakeDb();
  await register(plain, A, "Ravi", "uploader");
  const o = await say(plain, A, "td:u_temple");
  assertEquals(flowOf(o), undefined);
  assert(allText(o).includes("temple's name"));
});

// ---- v51: Decorate & share
import { decorOf, SLOKAS } from "./decor.ts";
function decorDb(withScreens: boolean) {
  const db = withScreens ? flowDb() : fakeDb();
  const decors = new Map<string, { decor: Record<string, unknown>; version: number }>();
  const photos: { event: string; media: string }[] = [];
  db.ops.decor = async (id) => decors.get(id) ?? null;
  db.ops.saveDecor = async (id, d) => { const v = (decors.get(id)?.version ?? 0) + 1; decors.set(id, { decor: structuredClone(d) as unknown as Record<string, unknown>, version: v }); return v; };
  db.ops.photoCount = async (id) => photos.filter((p) => p.event === id).length;
  db.ops.keepPhoto = async (id, media) => { if (media === "BAD") return "bad"; if (photos.filter((p) => p.event === id).length >= 5) return "limit"; photos.push({ event: id, media }); return "ok"; };
  db.ops.cardUrl = (t, v) => `https://x.supabase.co/functions/v1/temple-card?t=${t}&card=1&v=${v}`;
  db.ops.pageUrl = (t) => `https://rx-fingertip.lovable.app/temple?d=${t}`;
  return Object.assign(db, { decors, photos });
}
const img = (id: string): Partial<Inbound> => ({ kind: "image", media: { id, mime: "image/jpeg", filename: null } });

Deno.test("temple v51: decorOf keeps only known choices, at most 3 slokas, and refuses phone numbers in words", () => {
  assertEquals(SLOKAS.length, 20);
  const a = decorOf({ theme: "neon", slokas: "ga1,zz9,sh1,ve1,ha1", show: "temple,name", own_lines: "Om namah", family: "call 98765 43210" });
  assertEquals([a.decor.theme, a.decor.slokas, a.decor.show_temple, a.decor.show_time, a.decor.show_name, a.decor.meaning, a.decor.own_lines, a.decor.family, a.problem],
    ["marigold", ["ga1", "sh1", "ve1"], true, false, true, false, "Om namah", null, "words"]);
  assertEquals(decorOf({}).decor.show_time, true);
});

Deno.test("temple v51: decorate screen → choices saved → photos → card picture with caption, page link and Change", async () => {
  const db = decorDb(true);
  await register(db, A, "Ravi", "uploader");
  const e = await liveEvent(db, true);
  assert(ids(await say(db, A, `td:m:${e.code}`)).includes(`td:dec:${e.code}`));
  const scr = flowOf(await say(db, A, `td:dec:${e.code}`))!;
  assertEquals([scr.id, scr.token, scr.screen], ["1000006", `td:decor:${e.code}`, "LOOK"]);
  assertEquals(((scr.data as Record<string, unknown>).slokas as unknown[]).length, 20);
  const o = await answer(db, A, `td:decor:${e.code}`, { theme: "deepam", frame: "kumkum", slokas: "sh1,al1", own_lines: "", occasion: "festival", family: "Ravi family", show: "temple,name" });
  const saved = db.decors.get(e.id)!;
  assertEquals([saved.version, saved.decor.theme, saved.decor.slokas, saved.decor.show_time, saved.decor.family], [1, "deepam", ["sh1", "al1"], false, "Ravi family"]);
  assert(ids(o).includes(`td:card:${e.code}`));
  for (let i = 0; i < 5; i++) await say(db, A, "", img(`P${i}`));
  assert(allText(await say(db, A, "", img("P6"))).includes("5"));
  assertEquals(db.photos.length, 5);
  const c = await say(db, A, `td:card:${e.code}`);
  assertEquals(c![0]!.image!.link, `https://x.supabase.co/functions/v1/temple-card?t=${e.share_token}&card=1&v=1`);
  assert(c![0]!.image!.caption!.includes("ఓం త్ర్యంబకం") && c![0]!.image!.caption!.includes(`https://wa.me/917842449808?text=TEMPLE%20${e.code}`));
  assert(allText(c).includes(`/temple?d=${e.share_token}`));
  assertEquals(ids(c), [`td:dec:${e.code}`, `td:dph:${e.code}`, `td:m:${e.code}`]);
  // Change reopens the screen with the saved choices
  const again = flowOf(await say(db, A, `td:dec:${e.code}`))!;
  assertEquals([(again.data as Record<string, unknown>).theme, (again.data as Record<string, unknown>).sel], ["deepam", ["sh1", "al1"]]);
});

Deno.test("temple v51: without the screen the chat lists do it: theme → deity → sloka → occasion", async () => {
  const db = decorDb(false);
  await register(db, A, "Ravi", "uploader");
  const e = await liveEvent(db, true);
  assert(ids(await say(db, A, `td:dec:${e.code}`)).includes("td:dt:lotus"));
  assert(ids(await say(db, A, "td:dt:lotus")).includes("td:dd:shiva"));
  assertEquals(ids(await say(db, A, "td:dd:shiva")), ["td:ds:sh1", "td:ds:sh2", "td:ds:none"]);
  assert(ids(await say(db, A, "td:ds:sh1")).includes("td:do:vratham"));
  const o = await say(db, A, "td:do:vratham");
  const d = db.decors.get(e.id)!.decor;
  assertEquals([d.theme, d.slokas, d.occasion], ["lotus", ["sh1"], "vratham"]);
  assert(ids(o).includes(`td:card:${e.code}`));
  // a typed word in a list step shows the list again; a list tap outside its step is not taken
  await say(db, A, `td:dec:${e.code}`);
  assert(ids(await say(db, A, "something")).includes("td:dt:marigold"));
});

Deno.test("temple v51: only the creator decorates; photo look asks for a photo; links/phones in words are refused", async () => {
  const db = decorDb(true);
  await register(db, A, "Ravi", "uploader");
  await register(db, B, "Lakshmi", "watcher");
  const e = await liveEvent(db, true);
  assert(allText(await say(db, B, `td:dec:${e.code}`)).includes("Only the person"));
  assert(allText(await say(db, B, `td:card:${e.code}`)).includes("Only the person"));
  assertEquals((await answer(db, B, `td:decor:${e.code}`, { theme: "lotus" }))!.length > 0 && !db.decors.has(e.id), true);
  const bad = await answer(db, A, `td:decor:${e.code}`, { theme: "lotus", own_lines: "visit www.example.com" });
  assert(flowOf(bad)); assertEquals(db.decors.has(e.id), false);
  const ph = await answer(db, A, `td:decor:${e.code}`, { theme: "photo", slokas: "", show: "" });
  assert(allText(ph).includes("photo for your card"));
  assertEquals(db.users.get(A)!.state, "dec_photos");
});

Deno.test("temple v64: NITYA opens the Nitya Bhakti button at once; the Temple menu is followed by the button", async () => {
  const db = fakeDb();
  for (const t of ["NITYA", "Nitya Bhakti", "నిత్య భక్తి"]) {
    const r = await say(db, A, t);
    assertEquals(r!.length, 1);
    assert(r![0]!.cta?.url.endsWith("/temple?tab=nitya"), t);
  }
  db.ops.webLink = async (_n, path) => `https://rx-fingertip.lovable.app/temple/${path}?c=0123456789abcdef01234567`;
  const menu = await register(db, A, "Sridhar", "uploader");
  const again = await say(db, A, "temple");
  assert(again!.some((o) => o.cta?.url.includes("/temple/space")), "v82: TEMPLE opens the Sanatana AI screen, not the old menu");
  assert(menu !== undefined);
});

Deno.test("temple v74: సనాతన sends a one-time link to /temple/space that the chat-only filter keeps", async () => {
  const db = fakeDb();
  const seen: (string | undefined)[] = [];
  db.ops.webLink = async (_n, path) => { seen.push(path); return `https://rx-fingertip.lovable.app/temple${path ? "/" + path : ""}?c=0123456789abcdef01234567`; };
  await register(db, A, "Sridhar", "uploader");
  for (const word of ["సనాతన", "Sanatana AI", "Sanathana", "sanathana ai", "భక్తులు"]) {
    const r = await say(db, A, word);
    assert(r!.some((o) => o.cta?.url.includes("/temple/space?c=0123456789abcdef01234567")));
    assert(!allText(r).includes("http"));
    assertEquals(r!.length, 1); // v77: one screen button only, no extra menu message
  }
  assertEquals(seen, ["space", "space", "space", "space", "space"]);
  const { cleanBody, hostsFrom } = await import("./chatonly.ts");
  assertEquals(cleanBody({ type: "text", text: { body: "https://rx-fingertip.lovable.app/temple/space?c=ab" } }, hostsFrom("https://rx-fingertip.lovable.app")).cut, 0);
});

Deno.test("temple v79: Games, Fun, ఆటలు, ఆనంద వేదిక send a one-time link to /ananda that the chat-only filter keeps", async () => {
  const db = fakeDb();
  const seen: (string | undefined)[] = [];
  db.ops.webLink = async (_n, path) => { seen.push(path); return `https://rx-fingertip.lovable.app/${path === "ananda" ? "ananda" : "temple"}?c=0123456789abcdef01234567`; };
  await register(db, A, "Sridhar", "uploader");
  for (const word of ["Games", "fun", "ఆటలు", "ఆనంద వేదిక", "Ananda Vedika"]) {
    const r = await say(db, A, word);
    assert(r!.some((o) => o.cta?.url.includes("/ananda?c=0123456789abcdef01234567")), word);
    assert(!allText(r).includes("http"));
    assertEquals(r!.length, 1);
  }
  assertEquals(seen, ["ananda", "ananda", "ananda", "ananda", "ananda"]);
  const { cleanBody, hostsFrom } = await import("./chatonly.ts");
  assertEquals(cleanBody({ type: "text", text: { body: "https://rx-fingertip.lovable.app/ananda?c=ab" } }, hostsFrom("https://rx-fingertip.lovable.app")).cut, 0);
});

Deno.test("temple v80: Bhakthula sthalam opens Sanatana AI, and the Temple screen button opens Sanatana AI too", async () => {
  const db = fakeDb();
  const seen: (string | undefined)[] = [];
  db.ops.webLink = async (_n, path) => { seen.push(path); return `https://rx-fingertip.lovable.app/temple${path ? "/" + path : ""}?c=0123456789abcdef01234567`; };
  await register(db, A, "Sridhar", "uploader");
  const r = await say(db, A, "Bhakthula sthalam");
  assert(r!.some((o) => o.cta?.url.includes("/temple/space?c=")));
  const w = await say(db, A, "td:web");
  assert(w!.some((o) => o.cta?.url.includes("/temple/space?c=")));
  assertEquals(seen, ["space", "space"]);
});
