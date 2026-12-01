import { assert, assertEquals } from "jsr:@std/assert@1";
import { CB, handleCircle, wallOuts, whoText, type CircleMe, type CircleOps, type WallNote } from "./circle.ts";
import { outBody, type Inbound } from "./bot.ts";

const msg = (text: string, kind = "text"): Inbound => ({ id: "m1", from: "919000000001", text, kind, phoneNumberId: "p1" });

function fake(me: CircleMe, opts: { ride?: boolean; asks?: { id: string; from_name: string }[] } = {}) {
  const calls: string[] = [];
  const ops: CircleOps = {
    async me() { calls.push("me"); return me; },
    async onRide() { return !!opts.ride; },
    async ask() { calls.push("ask"); },
    async join(_n, pick, name) { calls.push(`join:${pick ?? name}`); return { ok: true, stand: pick ? "Kothirampur" : String(name) }; },
    async here(_n, on) { calls.push(`here:${on}`); return { ok: true, stand: "Kothirampur", here: [{ name: "Ravi", me: false, mins: 5 }, { name: "Sai", me: true, mins: 0 }], notes: 2 }; },
    async who() { calls.push("who"); return { ok: true, stand: "Kothirampur", here: [], notes: 0 }; },
    async record() { calls.push("record"); },
    async wall() { calls.push("wall"); return { ok: true, stand: "Kothirampur", notes: [
      { kind: "voice", name: "Ravi", to: null, body: null, media_id: "MID123", me: false, at: "10:42 am" },
      { kind: "shout", name: "Srinu", to: "Ravi", body: "helped with puncture", media_id: null, me: false, at: "11:00 am" },
    ] as WallNote[] }; },
    async saved(_n, id) { calls.push(`saved:${id}`); return "Kothirampur"; },
    async shout(_n, to, body) { calls.push(`shout:${to}:${body}`); return to === "nobody" ? { ok: false, reason: "not_found" }
      : { ok: true, to_phone: "919000000002", to_name: "Srinu", from_name: "Sai", stand: "Kothirampur", body: body || "🙏" }; },
    async talk(_n, to) { calls.push(`talk:${to}`); return to === "nobody" ? { ok: false, reason: "not_found" }
      : { ok: true, id: "0b0b0b0b-1111-2222-3333-444455556666", to_phone: "919000000002", to_name: "Srinu", from_name: "Sai", stand: "Kothirampur" }; },
    async answer(_n, id, yes) { calls.push(`answer:${id}:${yes}`); return { ok: true, yes, from_name: "Ravi", to_name: "Sai", from_phone: "919000000003", to_phone: yes ? "919000000001" : null }; },
    async pending() { calls.push("pending"); return opts.asks ?? []; },
    async group(_n, link) { calls.push(`group:${link}`); return { ok: true, stand: "Kothirampur" }; },
  };
  return { ops, calls };
}
const member: CircleMe = { driver: true, name: "Sai", stand: { id: "s1", name: "Kothirampur" }, picking: false, recording: false, choices: [] };

Deno.test("circle: other words never ask the database", async () => {
  const { ops, calls } = fake(member);
  for (const t of ["hi", "auto to busstand", "bus stand", "5", "thank you", "hello there"]) assertEquals(await handleCircle(msg(t), "en", ops), undefined);
  assertEquals(calls, []);
});

Deno.test("circle: non-drivers are left to the rest of the bot", async () => {
  const { ops } = fake({ driver: false });
  assertEquals(await handleCircle(msg("STAND"), "en", ops), undefined);
  assertEquals(await handleCircle(msg(CB.here), "en", ops), undefined);
});

Deno.test("circle: STAND opens the three buttons", async () => {
  const { ops } = fake(member);
  const r = await handleCircle(msg("stand"), "en", ops);
  assertEquals(r?.[0]?.buttons?.map((b) => b.id), [CB.here, CB.who, CB.wall]);
  assert(r?.[0]?.text?.includes("Kothirampur"));
  assert(r?.[0]?.text?.includes("భరోసే AI స్టోర్"), "Telugu only (owner, 1 Dec 2026)");
  const te = await handleCircle(msg(CB.menu), "te", ops);
  assert(te?.[0]?.text?.includes("భరోసే AI స్టోర్"));
});

Deno.test("circle: a driver without a stand picks one by number", async () => {
  const none: CircleMe = { driver: true, name: "Sai", stand: null, picking: false, choices: ["Kothirampur", "Mankammathota", "Karimnagar Bus Stand", "Tower Circle"] };
  const a = fake(none);
  const r = await handleCircle(msg("STAND"), "en", a.ops);
  assert(r?.[0]?.text?.includes("1 – Kothirampur"));
  assertEquals(a.calls, ["me", "ask"]);
  const b = fake({ ...none, picking: true });
  const j = await handleCircle(msg("1"), "en", b.ops);
  assertEquals(b.calls, ["me", "join:1"]);
  assert(j?.[0]?.text?.includes("Kothirampur"));
  // a number with no choice open is not ours
  const c = fake(none);
  assertEquals(await handleCircle(msg("2"), "en", c.ops), undefined);
});

Deno.test("circle: MY STAND names a stand", async () => {
  const { ops, calls } = fake(member);
  const r = await handleCircle(msg("MY STAND Rekurthi X Road"), "en", ops);
  assertEquals(calls, ["me", "join:Rekurthi X Road"]);
  assert(r?.[0]?.text?.includes("Rekurthi X Road"));
});

Deno.test("circle: I'm here lists who is at the stand", async () => {
  const { ops, calls } = fake(member);
  const r = await handleCircle(msg(CB.here, "interactive"), "en", ops);
  assertEquals(calls, ["me", "here:true"]);
  assert(r?.[0]?.text?.includes("Ravi, మీరు"));
  const te = await handleCircle(msg("ఇక్కడ ఉన్నా"), "te", fake(member).ops);
  assert(te?.[0]?.text?.includes("మీరు"));
});

Deno.test("circle: during a ride, 'here' and numbers stay with the passenger; buttons still work", async () => {
  const { ops } = fake(member, { ride: true });
  assertEquals(await handleCircle(msg("here"), "en", ops), undefined);
  assertEquals(await handleCircle(msg("who"), "en", ops), undefined);
  assertEquals(await handleCircle(msg("1"), "en", ops), undefined);
  assert(await handleCircle(msg(CB.here), "en", ops));
  assert(await handleCircle(msg("STAND"), "en", ops));
});

Deno.test("circle: Stand wall plays notes as audio and opens the voice window", async () => {
  const { ops, calls } = fake(member);
  const r = await handleCircle(msg(CB.wall), "en", ops) ?? [];
  assertEquals(calls, ["me", "wall", "record"]);
  assertEquals(r.filter((o) => o.audio).map((o) => o.audio?.id), ["MID123"]);
  assert(r.some((o) => o.text?.includes("Srinu → Ravi")));
  assert(r[r.length - 1]?.text?.includes("మైక్ నొక్కి పట్టి"));
});

Deno.test("circle: a kept voice note gets a quiet confirmation; the marker is checked in the database", async () => {
  const { ops, calls } = fake(member);
  const id = "0b0b0b0b-1111-2222-3333-444455556666";
  const r = await handleCircle(msg(`CIRCLE_SAVED:${id}`), "en", ops);
  assertEquals(calls, [`saved:${id}`]);
  assert(r?.[0]?.text?.includes("స్టాండ్ గోడపై ఉంది"));
  const f = await handleCircle(msg("CIRCLE_FAILED"), "en", ops);
  assert(f?.[0]?.text?.includes("1 నిమిషం లోపు"));
});

Deno.test("circle: SHOUT reaches the friend with a family-forward line", async () => {
  const { ops, calls } = fake(member);
  const r = await handleCircle(msg("SHOUT Srinu helped with my puncture"), "en", ops) ?? [];
  assertEquals(calls, ["me", "shout:Srinu:helped with my puncture"]);
  assertEquals(r[1]?.to, "919000000002");
  assert(r[1]?.text?.includes("కుటుంబానికి"));
  const te = await handleCircle(msg("శభాష్ శ్రీను సాయం చేశాడు"), "te", fake(member).ops) ?? [];
  assert(te[1]?.text?.includes("కుటుంబానికి"));
  const no = await handleCircle(msg("SHOUT nobody"), "en", fake(member).ops) ?? [];
  assertEquals(no.length, 1);
  assert(no[0]?.text?.includes("పేరుతో డ్రైవర్ దొరకలేదు"));
});

Deno.test("circle: texts name no ride, passenger or medicine and never say 'app'", () => {
  const all = [
    whoText("en", { ok: true, stand: "K", here: [], notes: 1 }), whoText("te", { ok: true, stand: "K", here: [], notes: 1 }),
    ...wallOuts("en", "K", []).map((o) => o.text ?? ""), ...wallOuts("te", "K", []).map((o) => o.text ?? ""),
  ].join("\n");
  assert(!/\bapp\b|medicine|passenger|prescription/i.test(all));
});

Deno.test("audio Out becomes a WhatsApp audio message by media id", () => {
  assertEquals(outBody({ audio: { id: "MID123" } }, "919000000001"), { messaging_product: "whatsapp", to: "919000000001", type: "audio", audio: { id: "MID123" } });
  assertEquals(outBody({ audio: { id: "bad id!" } }, "919000000001"), null);
});

const ID = "0b0b0b0b-1111-2222-3333-444455556666";

Deno.test("circle: TALK asks the other driver with Yes / No; no number shared yet", async () => {
  const { ops, calls } = fake(member);
  const r = await handleCircle(msg("TALK Srinu"), "en", ops) ?? [];
  assertEquals(calls, ["me", "talk:Srinu"]);
  assert(!r[0]?.text?.includes("wa.me"));
  assertEquals(r[1]?.to, "919000000002");
  assertEquals(r[1]?.buttons?.map((b) => b.id), [`CIRCLE_YES:${ID}`, `CIRCLE_NO:${ID}`]);
  assert(!r[1]?.text?.includes("9190"));
  const te = await handleCircle(msg("మాట్లాడు శ్రీను"), "te", fake(member).ops) ?? [];
  assert(te[1]?.text?.includes("మాట్లాడాలనుకుంటున్నారు"));
});

Deno.test("circle: YES gives both chat links; NO tells the asker kindly, no number", async () => {
  const y = await handleCircle(msg(`CIRCLE_YES:${ID}`, "interactive"), "en", fake(member).ops) ?? [];
  assert(y[0]?.text?.includes("https://wa.me/919000000003"));
  assertEquals(y[1]?.to, "919000000003");
  assert(y[1]?.text?.includes("https://wa.me/919000000001"));
  const n = await handleCircle(msg(`CIRCLE_NO:${ID}`, "interactive"), "en", fake(member).ops) ?? [];
  assert(!n.some((o) => o.text?.includes("wa.me")));
  assertEquals(n[1]?.to, "919000000003");
});

Deno.test("circle: opening the circle shows open chat requests", async () => {
  const r = await handleCircle(msg("STAND"), "en", fake(member, { asks: [{ id: ID, from_name: "Ravi" }] }).ops) ?? [];
  assertEquals(r.length, 2);
  assert(r[1]?.text?.includes("Ravi"));
});

Deno.test("circle: GROUP gives the stand's group link or how to add one; GROUP <link> saves it", async () => {
  const none = await handleCircle(msg("GROUP"), "en", fake(member).ops) ?? [];
  assert(none[0]?.text?.includes("గ్రూప్ https://chat.whatsapp.com/"));
  const withLink = { ...member, stand: { id: "s1", name: "Kothirampur", group_link: "https://chat.whatsapp.com/AbCdEfGhIj12" } };
  const has = await handleCircle(msg("గ్రూప్"), "te", fake(withLink).ops) ?? [];
  assert(has[0]?.text?.includes("https://chat.whatsapp.com/AbCdEfGhIj12"));
  const f = fake(member);
  const set = await handleCircle(msg("GROUP https://chat.whatsapp.com/AbCdEfGhIj12"), "en", f.ops) ?? [];
  assertEquals(f.calls, ["me", "group:https://chat.whatsapp.com/AbCdEfGhIj12"]);
  assert(set[0]?.text?.includes("గ్రూప్ లింక్ ఉంచాం"));
  // other links are not ours
  assertEquals(await handleCircle(msg("GROUP https://example.com/x"), "en", fake(member).ops), undefined);
});
