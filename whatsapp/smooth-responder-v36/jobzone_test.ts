import { assert, assertEquals } from "jsr:@std/assert@1";
import { cardCaption, handleJobZone, JB, LINES, readiness, STICKERS, type JzMe, type JzOps } from "./jobzone.ts";
import { outBody, type Inbound } from "./bot.ts";
import type { Seeker } from "./wajobs.ts";

const msg = (text: string, kind = "text", from = "919000000001"): Inbound => ({ id: "m1", from, text, kind, phoneNumberId: "p1" });
const media = (kind: string): Inbound => ({ ...msg("", kind), media: { id: "ORIG1", mime: kind === "image" ? "image/jpeg" : "video/mp4", filename: null } });
const RAVI: Seeker = { number: "919000000001", code: "HJ-12", proofs: [], p: { name: "Ravi Kumar", title: "Driver", qualification: "10th", experience_years: 2, past_work: "", skills: "Delivery, bike", town: "Karimnagar", expected_salary: "", shift: "", languages: "Telugu, Hindi" } };

function fake(me: Partial<JzMe> = {}, o: { idle?: boolean; keep?: boolean; pending?: boolean; active?: boolean } = {}) {
  const calls: string[] = [];
  const ops: JzOps = {
    async idle() { calls.push("idle"); return o.idle ?? true; },
    async me() { calls.push("me"); return { seeker: null, photo: null, video: null, waiting: null, ...me }; },
    async newJobs() { return 12; },
    async wait(_n, k) { calls.push(`wait:${k}`); },
    async keep(_n, k, id) { calls.push(`keep:${k}:${id}`); return o.keep ?? true; },
    async asset(name) { calls.push(`asset:${name}`); return `A_${name}`; },
    async byCode(code) { calls.push(`byCode:${code}`); return code === "HJ-12" ? { phone: "919000000001", seeker: RAVI, photo: "PH1", video: "VD1" } : null; },
    async ask(e, s) { calls.push(`ask:${e}:${s}`); return { ok: true, id: "0b0b0b0b-1111-2222-3333-444455556666", active: o.active ?? true }; },
    async pending() { return o.pending ? { id: "0b0b0b0b-1111-2222-3333-444455556666" } : null; },
    async answer(_n, id, yes) { calls.push(`answer:${id}:${yes}`); return { ok: true, yes, employer: "919000000009" }; },
  };
  return { ops, calls };
}
const text = (o: { text?: string; image?: { caption?: string } }[] | undefined) => (o ?? []).map((x) => x.text ?? x.image?.caption ?? "").join("\n");
const valid = (o: unknown[] | undefined) => { for (const x of o ?? []) assert(outBody(x as never, "919000000001") !== null, JSON.stringify(x)); };

Deno.test("job zone: JOBS / ఉద్యోగాలు / menu 9 open the home with Find jobs · My job card · Fun zone", async () => {
  for (const t of ["JOBS", "jobs", "ఉద్యోగాలు", "Job Zone", "9"]) {
    const f = fake({ seeker: RAVI, photo: "PH1" });
    const out = await handleJobZone(msg(t), "en", f.ops, Date.parse("2026-12-01T10:00:00+05:30"));
    assert(text(out).includes("Hey Ravi!") && text(out).includes("What would you like to do?") && text(out).includes("Never pay money for a job"), t);
    assert(text(out).includes("POST JOB") && text(out).includes("MY JOBS"), "employers still see their words");
    assertEquals(out![0]!.buttons!.map((b) => b.id), ["JOB_LIST", JB.card, "hm.lang"]);
    valid(out);
  }
  // "9" inside another jobs step is not ours.
  assertEquals(await handleJobZone(msg("9"), "en", fake({}, { idle: false }).ops), undefined);
  // "JOB_LIST" (the Find jobs button), POST JOB, APPLY and plain words go on to wajobs.ts / the rest of the bot.
  for (const t of ["JOB_LIST", "POST JOB", "hire", "MY JOBS", "APPLY HJ-3", "hello", "1"]) assertEquals(await handleJobZone(msg(t), "en", fake().ops), undefined, t);
});

Deno.test("job zone: a pending employer request shows on the home with Yes / No", async () => {
  const out = await handleJobZone(msg("JOBS"), "te", fake({ seeker: RAVI }, { pending: true }).ops);
  assertEquals(out![1]!.buttons!.map((b) => b.id), ["JZ_YES:0b0b0b0b-1111-2222-3333-444455556666", "JZ_NO:0b0b0b0b-1111-2222-3333-444455556666"]);
  assert(out![0]!.text!.includes("జాబ్ జోన్"));
});

Deno.test("job zone: my job card is a picture with OPEN TO WORK, never a phone number; no profile → make it first", async () => {
  const none = await handleJobZone(msg(JB.card, "interactive"), "en", fake().ops);
  assertEquals(none![0]!.buttons!.map((b) => b.id), ["RESUME"]);
  const f = fake({ seeker: RAVI, photo: null, video: "VD1" });
  const out = await handleJobZone(msg("MY CARD"), "en", f.ops);
  assertEquals(out![0]!.image!.id, "A_jz_card");
  const cap = out![0]!.image!.caption!;
  assert(cap.includes("OPEN TO WORK") && cap.includes("Ravi Kumar") && cap.includes("Driver") && cap.includes("HIRE%20HJ-12"), cap);
  assert(!/9190000/.test(cap), "no phone number on the card");
  assert(out!.some((x) => x.video?.id === "VD1"));
  assert(text(out).includes("Forward → My status"));
  valid(out);
  assertEquals(readiness(RAVI, null, null), 75);
  assertEquals(readiness(RAVI, "P", "V"), 100);
  assertEquals(readiness(null, "P", "V"), 0);
  assert(!cardCaption("en", RAVI, false).includes("HIRE"));
});

Deno.test("job zone: 📸 / 🎥 wait 5 minutes; the next photo or clip goes on the card; other media is not ours", async () => {
  const f = fake({ seeker: RAVI });
  assert(text(await handleJobZone(msg(JB.photo, "interactive"), "en", f.ops)).includes("Send your photo now"));
  assert(text(await handleJobZone(msg("VIDEO INTRO"), "en", f.ops)).includes("30-second video"));
  assertEquals(f.calls.filter((c) => c.startsWith("wait:")), ["wait:photo", "wait:video"]);
  const p = fake({ seeker: RAVI, waiting: "photo" });
  const out = await handleJobZone(media("image"), "en", p.ops);
  assert(p.calls.includes("keep:photo:ORIG1") && text(out).includes("Great photo"));
  const bad = fake({ seeker: RAVI, waiting: "video" }, { keep: false });
  assert(text(await handleJobZone(media("video"), "en", bad.ops)).includes("under 16 MB"));
  // Waiting for a video, a photo is not ours (Store / shops keep it); nothing waiting → not ours.
  assertEquals(await handleJobZone(media("image"), "en", fake({ seeker: RAVI, waiting: "video" }).ops), undefined);
  assertEquals(await handleJobZone(media("image"), "en", fake({ seeker: RAVI }).ops), undefined);
});

Deno.test("job zone: fun zone, 6 real stickers, status lines one by one, tip cards with Next", async () => {
  const fun = await handleJobZone(msg(JB.fun, "interactive"), "en", fake().ops);
  assertEquals(fun![0]!.list!.rows.map((r) => r.id), [JB.stickers, JB.lines, JB.tips, JB.card, JB.video]);
  const st = await handleJobZone(msg("STICKERS"), "en", fake().ops);
  assertEquals(st!.filter((x) => x.sticker).map((x) => x.sticker!.id), STICKERS.map((s) => `A_jz_${s}`));
  assertEquals(outBody(st![0]!, "919000000001"), { messaging_product: "whatsapp", to: "919000000001", type: "sticker", sticker: { id: "A_jz_open" } });
  valid(st);
  const lines = await handleJobZone(msg(JB.lines, "interactive"), "en", fake().ops);
  assertEquals(lines![0]!.list!.rows.length, LINES.length);
  assert(lines![0]!.list!.rows.every((r) => r.title.length <= 24 && (r.description ?? "").length <= 72));
  const one = await handleJobZone(msg("JZ_L:3", "interactive"), "en", fake().ops);
  assertEquals(one![0]!.text, LINES[2]);
  const tip = await handleJobZone(msg("JZ_TIP:5", "interactive"), "en", fake().ops);
  assertEquals(tip![0]!.image!.id, "A_jz_tip5");
  assertEquals(tip![1]!.buttons![0]!.id, "JZ_TIP:1");
  valid(tip);
});

Deno.test("job zone: HIRE HJ-n shows the card to an employer; numbers only after the seeker's YES", async () => {
  const f = fake();
  const out = await handleJobZone(msg("HIRE HJ-12", "text", "919000000009"), "en", f.ops);
  assertEquals(out![0]!.image!.id, "PH1");
  assert(!out![0]!.image!.caption!.includes("HIRE"));
  assert(out!.some((x) => x.video?.id === "VD1"));
  assertEquals(out![out!.length - 1]!.buttons![0]!.id, "JZ_ASK:HJ-12");
  assert(!text(out).includes("9190000"));
  const ask = await handleJobZone(msg("JZ_ASK:HJ-12", "interactive", "919000000009"), "en", f.ops);
  assert(f.calls.includes("ask:919000000009:919000000001"));
  assertEquals(ask![1]!.to, "919000000001");
  assert(!text(ask).includes("wa.me"));
  const later = await handleJobZone(msg("JZ_ASK:HJ-12", "interactive", "919000000009"), "en", fake({}, { active: false }).ops);
  assertEquals(later!.length, 1, "outside the free window the seeker sees it on their next Job Zone visit");
  const yes = await handleJobZone(msg("JZ_YES:0b0b0b0b-1111-2222-3333-444455556666", "interactive"), "en", f.ops);
  assert(yes![0]!.text!.includes("wa.me/919000000009"));
  assertEquals(yes![1]!.to, "919000000009");
  assert(yes![1]!.text!.includes("wa.me/919000000001"));
  assert(text(await handleJobZone(msg("HIRE HJ-99"), "en", fake().ops)).includes("No job card HJ-99"));
});

Deno.test("job zone: Telugu first, jobs only (no medicine words), no paid-template wording", async () => {
  const src = await Deno.readTextFile(new URL("./jobzone.ts", import.meta.url));
  for (const bad of [/medicine/i, /tablet/i, /prescription/i, /మందు/]) assert(!bad.test(src), String(bad));
  const out = await handleJobZone(msg("JOBS"), "te", fake({ seeker: RAVI }).ops);
  assert(out![0]!.text!.includes("ఉద్యోగానికి ఎప్పుడూ డబ్బు కట్టకండి"));
});

Deno.test("job zone v48: the poster is the home screen; every button reaches WhatsApp (no spaces in ids)", async () => {
  const out = await handleJobZone(msg("JOBS"), "en", fake({ seeker: RAVI }).ops);
  assertEquals(out![0]!.header, { image: "A_jz_poster" });
  const body = outBody(out![0]!, "919000000001") as { interactive: { header: unknown; action: { buttons: { reply: { id: string } }[] }; body: { text: string } } };
  assertEquals(body.interactive.header, { type: "image", image: { id: "A_jz_poster" } });
  assertEquals(body.interactive.action.buttons.map((b) => b.reply.id), ["JOB_LIST", JB.card, "hm.lang"]);
  assert(body.interactive.body.text.length <= 1024 && body.interactive.body.text.includes("What would you like to do?"));
  // Without a poster the home still works as plain buttons.
  const noPoster = fake({ seeker: RAVI });
  noPoster.ops.asset = async () => null;
  const plain = await handleJobZone(msg("JOBS"), "te", noPoster.ops);
  assertEquals(plain![0]!.header, undefined);
  assertEquals((outBody(plain![0]!, "919000000001") as { interactive: { action: { buttons: unknown[] } } }).interactive.action.buttons.length, 3);
});

Deno.test("job zone v92: options first – no 'job card not made' line; a new person gets Make resume + language", async () => {
  const out = await handleJobZone(msg("JOBS"), "te", fake({}).ops);
  assert(!text(out).includes("ఇంకా లేదు") && !text(out).includes("తయారు చేయండి"));
  assertEquals(out![0]!.buttons!.map((b) => b.id), ["JOB_LIST", "RESUME", "hm.lang"]);
  valid(out);
});
