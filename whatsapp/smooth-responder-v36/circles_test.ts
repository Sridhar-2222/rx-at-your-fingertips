import { assert, assertEquals } from "jsr:@std/assert@1";
import { challengeOf, FAILED, handleCircles, helloOffer, isHello, IB, POSTED, wallOuts, type IcCircle, type IcMe, type IcOps, type IcPost } from "./circles.ts";
import { outBody, type Inbound } from "./bot.ts";

const msg = (text: string, kind = "text"): Inbound => ({ id: "m1", from: "919000000001", text, kind, phoneNumberId: "p1" });
const NURSES: IcCircle = { id: "c1", code: "nurses", name_en: "Nurses & Health", name_te: "నర్సులు & ఆరోగ్యం", jobs: true };
const FUN: IcCircle = { id: "c8", code: "fun", name_en: "Fun & Talent", name_te: "సరదా & టాలెంట్", jobs: false };

function fake(me: IcMe, opts: { postReason?: string; kept?: string | null; media?: string | null } = {}) {
  const calls: string[] = [];
  const ops: IcOps = {
    async me() { calls.push("me"); return me; },
    async list() { calls.push("list"); return [{ n: 1, code: "nurses", name_en: NURSES.name_en, name_te: NURSES.name_te, members: 12 }, { n: 8, code: "fun", name_en: FUN.name_en, name_te: FUN.name_te, members: 40 }]; },
    async pick(_n, k) { calls.push(`pick:${k}`); return me.nickname ? { ok: true, circle: NURSES, nickname: me.nickname } : { ok: false, reason: "no_name", circle: NURSES }; },
    async name(_n, nm) { calls.push(`name:${nm}`); return /\d{10}/.test(nm.replace(/\D/g, "")) ? { ok: false, reason: "no_phone" } : { ok: true, nickname: nm, circle: NURSES }; },
    async postOpen() { calls.push("postOpen"); return { ok: true, circle: NURSES }; },
    async postCancel() { calls.push("postCancel"); },
    async post(_n, kind, body, mid, link) { calls.push(`post:${kind}:${body}:${link}${mid ? `:${mid}` : ""}`); return opts.postReason ? { ok: false, reason: opts.postReason }
      : { ok: true, circle: NURSES, name: "Ravi", sparks: 8, streak: 3, first_today: false, notify: [{ phone: "919000000005", lang: "te" }, { phone: "bad", lang: "en" }] }; },
    async wall() { calls.push("wall"); return { ok: true, circle: NURSES, posts: [
      { n: 1, kind: "text", name: "Ravi", me: false, body: "Any ICU jobs?", media_id: null, link: null, at: "" },
      { n: 2, kind: "voice", name: "Swathi", me: false, body: null, media_id: "MID9", link: null, at: "" },
      { n: 3, kind: "link", name: "Kiran", me: true, body: "my reel", media_id: null, link: "https://youtu.be/abc", at: "" },
    ] as IcPost[] }; },
    async report(_n, k) { calls.push(`report:${k}`); return { ok: true, reports: 3, hidden: true }; },
    async who() { calls.push("who"); return { ok: true, circle: NURSES, members: 12, active: ["Ravi", "Swathi"] }; },
    async leave() { calls.push("leave"); return { ok: true, circle: NURSES }; },
    async talk(_n, name) { calls.push(`talk:${name}`); return name === "nobody" ? { ok: false, reason: "no_member" }
      : { ok: true, id: "0b0b0b0b-1111-2222-3333-444455556666", to_phone: "919000000002", to_name: "Ravi", from_name: "Kiran", circle: NURSES }; },
    async answer(_n, id, yes) { calls.push(`answer:${id}:${yes}`); return { ok: true, yes, from_name: "Kiran", to_name: "Ravi", from_phone: "919000000003", to_phone: yes ? "919000000001" : null }; },
    async home() { calls.push("home"); return { ok: true, sparks: 12, streak: 2, star: { name: "Swathi", kind: "video", reacts: 5 }, fresh: 3 }; },
    async top() { calls.push("top"); return { ok: true, sparks: 12, top: [{ name: "Swathi", sparks: 20, me: false }, { name: "Ravi", sparks: 12, me: true }] }; },
    async react(_n, k, e) { calls.push(`react:${k}:${e}`); return k === 3 ? { ok: false, reason: "own_post" } : { ok: true, total: 4, from_name: "Ravi", ping: { phone: "919000000002", lang: "en", sparks: 9 } }; },
    async mute(_n, on) { calls.push(`mute:${on}`); return { ok: true }; },
    async keepMedia(_n, id, kind) { calls.push(`keep:${kind}:${id}`); return opts.media === undefined ? "NEW1" : opts.media; },
    async takeKept() { calls.push("takeKept"); return opts.kept === undefined ? "VOICE1" : opts.kept; },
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
  assert(text(a).includes("What should the gang call you"));
  const g = fake({ known: true, naming: true });
  assert(text(await handleCircles(msg("98480 12345"), "en", g.ops)).includes("Phone numbers are not allowed"));
  const out = await handleCircles(msg("Ravi"), "en", g.ops);
  assert(text(out).includes("Hey Ravi, you've joined Nurses & Health"));
  assertEquals(out![1]!.buttons!.map((b) => b.id), [IB.wall, IB.post, IB.top]);
});

Deno.test("circles: a typed number joins while picking; every circle gets Wall / Post / Top 5", async () => {
  const f = fake({ known: true, nickname: "Ravi", picking: true });
  const out = await handleCircles(msg("1"), "en", f.ops);
  assert(f.calls.includes("pick:1"));
  assert(text(out).includes("You're in Nurses"));
  const fun = fake({ known: true, nickname: "Ravi", circle: FUN });
  const home = await handleCircles(msg(IB.menu, "interactive"), "en", fun.ops);
  assertEquals(home![0]!.buttons!.map((b) => b.id), [IB.wall, IB.post, IB.top]);
  const ht = text(home);
  assert(ht.includes("✨ Your sparks: 12 · 🔥 2-day streak") && ht.includes("🌟 Star of yesterday: Swathi") && ht.includes("🆕 3 new") && ht.includes("🎯 Today's challenge"), ht);
});

Deno.test("circles: Post opens a 5-minute window; the next words or a video link go on the wall", async () => {
  const f = fake({ known: true, nickname: "Ravi", circle: NURSES });
  assert(text(await handleCircles(msg(IB.post, "interactive"), "en", f.ops)).includes("within 5 minutes"));
  const p = fake({ known: true, nickname: "Ravi", circle: NURSES, posting: true });
  assert(text(await handleCircles(msg("Anyone going to the walk-in tomorrow?"), "en", p.ops)).includes("live on the wall"));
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
  const last = out[out.length - 1]!;
  assertEquals(last.list!.rows.map((r) => r.id), ["IC_R:heart:1", "IC_R:heart:2", IB.post, IB.top, IB.menu]);
  for (const o of out) assert(outBody(o, "919000000001") !== null, JSON.stringify(o));
  assert(text(wallOuts("en", NURSES, [])).includes("Be the first"));
});

Deno.test("circles: REPORT, WHO, Jobs and LEAVE inside a circle", async () => {
  const f = fake({ known: true, nickname: "Ravi", circle: NURSES });
  assert(text(await handleCircles(msg("REPORT 2"), "en", f.ops)).includes("now hidden"));
  assert(text(await handleCircles(msg("who"), "en", f.ops)).includes("12 members"));
  // v44: no jobs inside Circles; an old 💼 button points to the main menu.
  assert(text(await handleCircles(msg(IB.jobs, "interactive"), "en", f.ops)).includes("send JOBS"));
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
  const v = fake({ known: true });
  assert(text(await handleCircles(msg(POSTED), "te", v.ops)).includes("గోడపై లైవ్"));
  assert(v.calls.includes("post:voice:null:null:VOICE1"));
  const typed = fake({ known: true }, { kept: null });
  await handleCircles(msg(POSTED), "en", typed.ops);
  assert(!typed.calls.some((c) => c.startsWith("post:")));
  assert(text(await handleCircles(msg(FAILED), "en", fake({ known: true }).ops)).includes("under 1 minute"));
  const src = await Deno.readTextFile(new URL("./circles.ts", import.meta.url));
  for (const bad of [/medicine/i, /tablet/i, /prescription/i, /మందు/]) assert(!bad.test(src), String(bad));
});

Deno.test("circles v44: Circles live in the Bharose AI Store; jobs words are not ours", async () => {
  const f = fake({ known: true, nickname: "Ravi", circle: NURSES });
  for (const t of ["MY STORE", "vault", "భరోసే AI స్టోర్"]) {
    const out = await handleCircles(msg(t), "en", f.ops);
    assert(text(out).includes("Your Bharose Store") && text(out).includes("Circles: Nurses & Health · ✨ 12 sparks · 🆕 3 new"), t);
    assertEquals(out![0]!.buttons!.map((b) => b.id), ["MY_PAPERS", IB.menu]);
  }
  // Every Store button reaches WhatsApp (ids without spaces) and "MY_PAPERS" is the vault's own word.
  const sb = outBody((await handleCircles(msg("MY STORE"), "en", f.ops))![0]!, "919000000001") as { interactive: { action: { buttons: unknown[] } } };
  assertEquals(sb.interactive.action.buttons.length, 2);
  const fresh = await handleCircles(msg("MY STORE"), "en", fake({ known: false }).ops);
  assert(text(fresh).includes("not joined yet"));
  assertEquals(fresh![0]!.buttons!.map((b) => b.id), ["MY_PAPERS", IB.list]);
  // Bare "store" stays the business role; jobs words go to the jobs part of the bot.
  for (const t of ["store", "STOP JOBS", "start jobs", "JOBS"]) assertEquals(await handleCircles(msg(t), "en", f.ops), undefined, t);
  const home = text(await handleCircles(msg(IB.menu, "interactive"), "en", f.ops));
  assert(home.includes("Bharose Store · Circles") && !home.includes("💼"), home);
  const src = await Deno.readTextFile(new URL("./circles.ts", import.meta.url));
  assert(!src.includes("ic_jobs"), "no jobs calls from circles");
});

Deno.test("circles v42: photo / video while Post is open go on the wall and ping active members", async () => {
  const media = (kind: string, caption?: string): Inbound => ({ ...msg("", kind), media: { id: "ORIG1", mime: kind === "image" ? "image/jpeg" : "video/mp4", filename: null, ...(caption ? { caption } : {}) } });
  const f = fake({ known: true, nickname: "Ravi", circle: NURSES, posting: true });
  const out = await handleCircles(media("image", "my work"), "en", f.ops);
  assert(f.calls.includes("keep:photo:ORIG1") && f.calls.includes("post:photo:my work:null:NEW1"), f.calls.join());
  assert(text(out).includes("+2 ✨ (total 8)") && text(out).includes("3-day streak"));
  const ping = out!.filter((o) => o.to);
  assertEquals(ping.map((o) => o.to), ["919000000005"]);
  assert(ping[0]!.text!.includes("📸 ఫోటో") && ping[0]!.text!.includes("MUTE"));
  for (const o of out!) assert(outBody(o, "919000000001") !== null);
  const v = fake({ known: true, nickname: "Ravi", circle: NURSES, posting: true });
  await handleCircles(media("video"), "en", v.ops);
  assert(v.calls.includes("post:video:null:null:NEW1"));
  const big = fake({ known: true, nickname: "Ravi", circle: NURSES, posting: true }, { media: null });
  assert(text(await handleCircles(media("video"), "en", big.ops)).includes("under 16 MB"));
  assert(!big.calls.some((c) => c.startsWith("post:")));
  // Not posting: photos belong to the rest of the bot (Store, shops …).
  assertEquals(await handleCircles(media("image"), "en", fake({ known: true, nickname: "Ravi", circle: NURSES }).ops), undefined);
});

Deno.test("circles v42: reactions by emoji, LIKE word or list tap; the author gets a ping", async () => {
  for (const [t, want] of [["❤️ 2", "react:2:heart"], ["❤2", "react:2:heart"], ["🔥 2", "react:2:fire"], ["😂 #2", "react:2:lol"], ["👏 2", "react:2:clap"], ["LIKE 2", "react:2:heart"], ["IC_R:fire:2", "react:2:fire"]]) {
    const f = fake({ known: true, nickname: "Ravi", circle: NURSES });
    const out = await handleCircles(msg(t!), "en", f.ops);
    assert(f.calls.includes(want!), `${t} ${f.calls.join()}`);
    assert(text(out).includes("Post 2 now has 4 reactions"));
    assertEquals(out![1]!.to, "919000000002");
    assert(out![1]!.text!.includes("Ravi gave your post"));
  }
  const own = fake({ known: true, nickname: "Ravi", circle: NURSES });
  assert(text(await handleCircles(msg("❤️ 3"), "en", own.ops)).includes("can't like your own post"));
  // Outside the circles, "👍 2" is not ours.
  assertEquals(await handleCircles(msg("👍 2"), "en", fake({ known: false }).ops), undefined);
});

Deno.test("circles v42: TOP 5, MUTE / UNMUTE, daily challenge rotates per circle", async () => {
  const f = fake({ known: true, nickname: "Ravi", circle: NURSES });
  const top = text(await handleCircles(msg("TOP"), "en", f.ops));
  assert(top.includes("🥇 Swathi – 20 ✨") && top.includes("🥈 You – 12 ✨"), top);
  assert(text(await handleCircles(msg("MUTE"), "en", f.ops)).includes("pings are off"));
  assert(text(await handleCircles(msg("unmute"), "en", f.ops)).includes("Pings on"));
  assertEquals(f.calls.filter((c) => c.startsWith("mute:")), ["mute:true", "mute:false"]);
  const day = 86_400_000, t0 = Date.parse("2026-12-01T00:00:00+05:30");
  const days = [0, 1, 2].map((i) => challengeOf("en", "english", t0 + i * day));
  assertEquals(new Set(days).size, 3);
  assertEquals(challengeOf("en", "english", t0), challengeOf("en", "english", t0 + 3 * day));
  assert(challengeOf("te", "unknown", t0).includes("హాయ్"));
  assertEquals(await handleCircles(msg("TOP"), "en", fake({ known: false }).ops), undefined);
});

Deno.test("circles v49: every screen has a way back to the circle home; BACK while posting cancels the post", async () => {
  // Wall list (≤ 10 rows even with many posts), empty wall, Top 5 and the Post prompt all carry ⬅️ My circle.
  const many = Array.from({ length: 12 }, (_, i) => ({ n: i + 1, kind: "text", name: `P${i}`, me: false, body: "hi", media_id: null, link: null, at: "" })) as IcPost[];
  const rows = wallOuts("en", NURSES, many).at(-1)!.list!.rows;
  assert(rows.length <= 10);
  assertEquals(rows.at(-1)!.id, IB.menu);
  assert(wallOuts("en", NURSES, [])[0]!.buttons!.some((b) => b.id === IB.menu));
  const top = await handleCircles(msg("TOP"), "en", fake({ known: true, nickname: "Ravi", circle: NURSES }).ops);
  assert(top?.[0]?.buttons?.some((b) => b.id === IB.menu));
  const prompt = await handleCircles(msg(IB.post, "interactive"), "en", fake({ known: true, nickname: "Ravi", circle: NURSES }).ops);
  assert(prompt?.[0]?.buttons?.some((b) => b.id === IB.menu));
  for (const o of [...(top ?? []), ...(prompt ?? [])]) assert(outBody(o, "919000000001") !== null, JSON.stringify(o));
  // BACK / ⬅️ tap / వెనక్కి while posting: post cancelled, nothing posted, circle home shown.
  for (const [t, kind] of [["BACK", "text"], [IB.menu, "interactive"], ["వెనక్కి", "text"]]) {
    const f = fake({ known: true, nickname: "Ravi", circle: NURSES, posting: true });
    const out = await handleCircles(msg(t!, kind), "en", f.ops);
    assert(f.calls.includes("postCancel"), t);
    assert(!f.calls.some((c) => c.startsWith("post:")), t);
    assert(text(out).includes("Today's challenge"), t);
  }
  // "back" from someone with no circle step is not ours.
  assertEquals(await handleCircles(msg("back"), "en", fake({ known: true, nickname: "Ravi", circle: NURSES }).ops), undefined);
  assertEquals(await handleCircles(msg("back"), "en", fake({ known: false }).ops), undefined);
});

Deno.test("circles v56: SCREEN CIRCLE sends the one-time page link; plain SCREEN stays the driver's", async () => {
  const f = fake({ known: true, nickname: "Ravi", circle: NURSES });
  f.ops.screenLink = async () => "https://rx-fingertip.lovable.app/circle?c=" + "a".repeat(24);
  for (const t of ["SCREEN CIRCLE", "circle screen", "సర్కిల్ స్క్రీన్"]) {
    const out = await handleCircles(msg(t), "te", f.ops);
    assert(out?.[0]?.cta?.url.includes("/circle?c="), t);   // v61: a button, the link is not shown
    assert(!text(out).includes("http"), t);
    assert(text(out).includes("10"), t);
  }
  // plain SCREEN is not ours (it belongs to the driver menu)
  assertEquals(await handleCircles(msg("SCREEN"), "en", f.ops), undefined);
  // no link available → a calm line, never a broken link
  const g = fake({ known: true, nickname: "Ravi", circle: NURSES });
  g.ops.screenLink = async () => null;
  assert(text(await handleCircles(msg("SCREEN CIRCLE"), "en", g.ops)).includes("not available"));
});

// v114: join by code, invite a friend's number, "Hi" offer, no invites.
function withJoin(me: IcMe, extra: Partial<IcOps> = {}) {
  const f = fake(me);
  const calls = f.calls;
  f.ops.joinCode = async (_n, code) => { calls.push(`joinCode:${code}`); return code === "FUN2K7XM" ? (me.nickname ? { ok: true, circle: FUN, nickname: me.nickname } : { ok: false, reason: "no_name", circle: FUN }) : { ok: false, reason: "bad_code" }; };
  f.ops.invite = async (_n, to) => { calls.push(`invite:${to}`); return /^\+?9\d{9}$/.test(to.replace(/\s/g, "")) ? { ok: true, code: "FUN2K7XM" } : { ok: false, reason: "bad_number" }; };
  f.ops.hello = async () => { calls.push("hello"); return { ok: true, circle: FUN, from_name: "Raju" }; };
  f.ops.joinInvite = async () => { calls.push("joinInvite"); return { ok: true, circle: FUN, nickname: "Kiran" }; };
  f.ops.optOut = async () => { calls.push("optOut"); return { ok: true }; };
  Object.assign(f.ops, extra);
  return f;
}

Deno.test("circles v114: JOIN <code> joins, asks a nickname once, refuses a wrong code", async () => {
  const a = withJoin({ known: true, nickname: "Kiran" });
  const ok = await handleCircles(msg("join fun2k7xm"), "en", a.ops);
  assert(a.calls.includes("joinCode:FUN2K7XM"));
  assert(text(ok).includes("You're in Fun & Talent"));
  const b = withJoin({ known: false });
  assert(text(await handleCircles(msg("JOIN FUN2K7XM"), "en", b.ops)).includes("What should the gang call you?"));
  const c = withJoin({ known: false });
  assertEquals(await handleCircles(msg("JOIN ABCD2345"), "en", c.ops), undefined); // not ours: a shop join code goes on to the rest of the bot
  assertEquals(await handleCircles(msg("JOIN ABC"), "en", withJoin({ known: false }).ops), undefined);
});

Deno.test("circles v114: INVITE saves a number, never messages it, tells the member what to say", async () => {
  const f = withJoin({ known: true, circle: FUN, nickname: "Raju" });
  const out = text(await handleCircles(msg("INVITE 9000000003"), "en", f.ops));
  assert(out.includes("Nothing is sent to that number until they join"));
  assert(out.includes("JOIN FUN2K7XM"));
  assert(f.calls.includes("invite:9000000003"));
  assertEquals(await handleCircles(msg("INVITE 1234567890123456789"), "en", withJoin({ known: true, circle: FUN }).ops), undefined);
  const bad = text(await handleCircles(msg("INVITE 5000000000"), "en", withJoin({ known: true, circle: FUN }).ops));
  assert(bad.includes("10-digit"));
});

Deno.test("circles v115: Hi from a saved number is offered the circle once by helloOffer; Join joins; others are left alone", async () => {
  const f = withJoin({ known: false });
  const out = await helloOffer("en", f.ops, "919000000003");
  assert(text(out).includes("Raju invited you to Fun & Talent"));
  assertEquals(out![0]!.buttons![0]!.id, IB.joinInv);
  const j = await handleCircles(msg(IB.joinInv), "en", f.ops);
  assert(f.calls.includes("joinInvite"));
  assert(text(j).includes("You're in Fun & Talent"));
  const none = withJoin({ known: false }, { hello: async () => ({ ok: false }) });
  assertEquals(await helloOffer("en", none.ops, "919000000003"), undefined);
  assertEquals(await helloOffer("en", fake({ known: false }).ops, "919000000003"), undefined);
  const slow = withJoin({ known: false }, { hello: () => new Promise(() => {}) });
  assertEquals(await helloOffer("en", slow.ops, "919000000003"), undefined); // never blocks Hi for more than 1.2 s
  assert(isHello("Hi") && isHello("హాయ్") && !isHello("hi there"));
});

Deno.test("circles v115: 'circle reels' opens that circle; unknown words and plain words are not ours", async () => {
  const f = withJoin({ known: true, nickname: "Kiran" });
  f.ops.list = async () => [{ n: 1, code: "reels", name_en: "Reels", name_te: "రీల్స్", members: 3 }, { n: 2, code: "comedy", name_en: "Comedy", name_te: "కామెడీ", members: 5 }];
  f.ops.pick = async (_n, k) => { f.calls.push(`pick:${k}`); return { ok: true, circle: FUN, nickname: "Kiran" }; };
  assert(text(await handleCircles(msg("circle comedy"), "en", f.ops)).includes("You're in"));
  assert(f.calls.includes("pick:2"));
  assertEquals(await handleCircles(msg("circle zebra"), "en", f.ops), undefined);
  assertEquals(await handleCircles(msg("comedy"), "en", f.ops), undefined);
});

Deno.test("circles v114: NO INVITES opts the number out", async () => {
  const f = withJoin({ known: false });
  assert(text(await handleCircles(msg("no invites"), "en", f.ops)).includes("Nobody can invite your number"));
  assert(f.calls.includes("optOut"));
});

Deno.test("circles v120: feed and best words show the feed from ops.feed; non-members get the join hint; a plain word is not ours", async () => {
  const f = withJoin({ known: true, nickname: "Kiran" });
  const asked: boolean[] = [];
  f.ops.feed = async (_n, best) => { asked.push(best); return { ok: true, best, posts: [
    { kind: "link", name: "Raju", circle_te: "రీల్స్", circle: "Reels", me: false, body: null, link: "https://youtu.be/abc", likes: 5 },
    { kind: "photo", name: "Suma", circle_te: "ఫోటోగ్రఫీ", circle: "Photography", me: true, body: null, link: null, likes: 2 }] }; };
  const a = text(await handleCircles(msg("feed"), "en", f.ops));
  assert(a.includes("Feed") && a.includes("Raju · Reels · ❤️ 5") && a.includes("https://youtu.be/abc") && a.includes("You · Photography"));
  assert(!a.includes("9100") && !/\d{10}/.test(a));
  const b = text(await handleCircles(msg("బెస్ట్"), "te", f.ops));
  assert(b.includes("బెస్ట్") && b.includes("🥇"));
  assertEquals(asked, [false, true]);
  const bt = (await handleCircles(msg("IC_BEST"), "en", f.ops))![0]!.buttons!;
  assertEquals(bt[0]!.id, IB.feed);
  f.ops.feed = async () => ({ ok: false, reason: "no_circle" });
  assert(text(await handleCircles(msg("feed"), "en", f.ops)).length > 5);
  assertEquals(await handleCircles(msg("feedback"), "en", f.ops), undefined);
});
