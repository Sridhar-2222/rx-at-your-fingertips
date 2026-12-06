import { assert, assertEquals } from "jsr:@std/assert@1";
import {
  amountPaise, customerTurn, findAnswer, handleBiz, langOf, parseStaffReport, spokenText, textKey, topicOf, voiceAllowed,
  type Biz, type BizOps, type BizState, type KbEntry, type Role,
} from "./bizvoice.ts";
import { cleanForSpeech, speak } from "./tts.ts";
import type { Inbound } from "./bot.ts";

const HOTEL: Biz = { id: "b1", word: "sunrise", name: "Sunrise Hotel", kind: "hotel" };
const HOSP: Biz = { id: "b2", word: "careplus", name: "CarePlus Hospital", kind: "hospital" };
const KB: Record<string, KbEntry[]> = {
  b1: [
    { id: 1, topic: "hours", title: "Timings", body: "Open 6 AM to 11 PM daily.", keywords: ["timing", "open"] },
    { id: 2, topic: "location", title: "Address", body: "Main Road, Karimnagar.", keywords: ["address"] },
    { id: 3, topic: "price", title: "Room rates", body: "Rates depend on the day. Call us for today's rate.", keywords: ["room", "rate"] },
  ],
  b2: [{ id: 4, topic: "hours", title: "OPD", body: "OPD 9 AM to 1 PM.", keywords: ["opd"] }],
};
function mk(over: Partial<{ on: boolean }> = {}) {
  const states = new Map<string, BizState>();
  const leads: { biz: string; kind: string; text: string; key: string }[] = [];
  const reports: { biz: string; kind: string; paise: number | null; key: string }[] = [];
  const staff = new Map<string, { biz: Biz; role: Role }>([["919900000001", { biz: HOTEL, role: "owner" }], ["919900000002", { biz: HOTEL, role: "staff" }], ["919900000003", { biz: HOSP, role: "owner" }]]);
  const ops: BizOps = {
    on: async () => over.on ?? true,
    open: async (w, p) => { const b = [HOTEL, HOSP].find((x) => x.word === w); if (!b) return null; return { biz: b, role: staff.get(p)?.biz.id === b.id ? staff.get(p)!.role : "customer" }; },
    staffOf: async (p) => staff.get(p) ?? null,
    state: async (p) => states.get(p) ?? null,
    setState: async (p, s) => { if (s) states.set(p, s); else states.delete(p); },
    kb: async (id) => KB[id] ?? [],
    addLead: async (biz, _p, kind, text, key) => { if (leads.some((l) => l.key === key)) return { id: 0, dup: true }; leads.push({ biz, kind, text, key }); return { id: leads.length, dup: false }; },
    addReport: async (biz, _p, kind, paise, _n, key) => { if (reports.some((r) => r.key === key)) return { id: 0, dup: true }; reports.push({ biz, kind, paise, key }); return { id: reports.length, dup: false }; },
    addKb: async (biz, _p, topic, title, body) => { (KB[biz] ??= []).push({ id: 99, topic, title, body, keywords: [] }); return true; },
    summary: async (biz) => ({ enquiries: leads.filter((l) => l.biz === biz && l.kind === "enquiry").length, bookings: 0, complaints: 0, open_complaints: 0, expenses_paise: reports.filter((r) => r.biz === biz && r.kind === "expense").reduce((a, r) => a + (r.paise ?? 0), 0), collections_paise: 0, issues: 0 }),
    owners: async (biz) => (biz === "b1" ? ["919900000001"] : ["919900000003"]),
    now: () => Date.UTC(2026, 11, 4, 6, 0),
  };
  return { ops, states, leads, reports };
}
let n = 0;
const msg = (from: string, text: string, extra: Partial<Inbound> = {}): Inbound => ({ id: "m" + ++n, from, text, kind: "text", phoneNumberId: "1", ...extra });
const say = async (ops: BizOps, from: string, text: string, extra: Partial<Inbound> = {}) => (await handleBiz(msg(from, text, extra), "en", ops)) ?? [];

Deno.test("switch off: nothing is handled", async () => {
  const { ops } = mk({ on: false });
  assertEquals(await handleBiz(msg("91x", "BIZ sunrise"), "en", ops), undefined);
});
Deno.test("language detection", () => {
  assertEquals(langOf("టైమింగ్ ఏమిటి", "en"), "te");
  assertEquals(langOf("समय क्या है", "en"), "hi");
  assertEquals(langOf("what time", "te"), "en");
});
Deno.test("accuracy: answers only from saved knowledge, never invents", async () => {
  const { ops } = mk();
  await say(ops, "919811111111", "BIZ sunrise");
  const a = (await say(ops, "919811111111", "what are your timings"))[0]!.text;
  assert(a.includes("6 AM to 11 PM"));
  const price = (await say(ops, "919811111111", "room rate"))[0]!.text;
  assert(price.includes("Call us") && !/₹|rs\.?\s?\d/i.test(price));
  const miss = (await say(ops, "919811111111", "do you have a swimming pool"))[0]!.text;
  assert(miss.includes("HUMAN") && !miss.includes("6 AM"));
});
Deno.test("no price is ever produced when none is saved", () => {
  const r = customerTurn({ biz: "b9", word: "x", name: "X", kind: "shop", role: "customer", turns: 0, misses: 0 }, "price of rice?", [], "en");
  assert(!/\d/.test(r.reply));
});
Deno.test("isolation: a business never answers from another's knowledge", async () => {
  const { ops } = mk();
  await say(ops, "919811111111", "BIZ careplus");
  const a = (await say(ops, "919811111111", "opd timing"))[0]!.text;
  assert(a.includes("OPD 9 AM") && !a.includes("Karimnagar"));
  // text cannot switch business: the id comes from saved state only
  const b = (await say(ops, "919811111111", "b1 address"))[0]!.text;
  assert(!b.includes("Main Road"));
});
Deno.test("privacy: medicine and symptom words are refused, health-business voice is not sent to the AI", async () => {
  const { ops } = mk();
  await say(ops, "919811111111", "BIZ careplus");
  assert((await say(ops, "919811111111", "which tablet for fever"))[0]!.text.includes("108"));
  assert((await say(ops, "919811111111", "dolo 650 mg tablet price"))[0]!.text.toLowerCase().includes("medicines"));
  assertEquals(await voiceAllowed("919811111111", ops), false);
  assertEquals(await voiceAllowed("919822222222", ops), true);
  const v = await say(ops, "919811111111", "", { kind: "audio" });
  assert(v[0]!.text.includes("type"));
});
Deno.test("multi-turn booking saved once as a request, owner told once", async () => {
  const { ops, leads } = mk();
  await say(ops, "919811111111", "BIZ sunrise");
  const q = (await say(ops, "919811111111", "I want to book a room"))[0]!.text;
  assert(q.includes("dates"));
  const r1 = await say(ops, "919811111111", "5th to 7th, 2 guests");
  assert(r1[0]!.text.includes("not confirmed"));
  assertEquals(r1.filter((o) => o.to).length, 1);
  assertEquals(leads.filter((l) => l.kind === "booking").length, 1);
  // same text again: duplicate guard, no second alert
  await say(ops, "919811111111", "I want to book a room");
  const r2 = await say(ops, "919811111111", "5th to 7th, 2 guests");
  assertEquals(r2.filter((o) => o.to).length, 0);
  assertEquals(leads.filter((l) => l.kind === "booking").length, 1);
});
Deno.test("complaint and human escalation alert the owner; phone numbers are stripped", async () => {
  const { ops, leads } = mk();
  await say(ops, "919811111111", "BIZ sunrise");
  await say(ops, "919811111111", "I have a complaint");
  const r = await say(ops, "919811111111", "room was dirty call 9811111111");
  assert(r.some((o) => o.to === "919900000001"));
  assert(!leads[leads.length - 1]!.text.includes("9811111111"));
  const h = await say(ops, "919811111111", "talk to a person");
  assert(h.some((o) => o.to));
});
Deno.test("staff report: read back, save only after YES, duplicate prevented", async () => {
  const { ops, reports } = mk();
  const rb = (await say(ops, "919900000002", "milk expense 500"))[0]!.text;
  assert(rb.includes("₹500") && rb.includes("Save"));
  assertEquals(reports.length, 0);
  assertEquals((await say(ops, "919900000002", "yes"))[0]!.text, "Saved.");
  assertEquals(reports.length, 1);
  await say(ops, "919900000002", "milk expense 500");
  assertEquals((await say(ops, "919900000002", "yes"))[0]!.text, "Already saved.");
  assertEquals(reports.length, 1);
  await say(ops, "919900000002", "gas expense 800");
  await say(ops, "919900000002", "no");
  assertEquals(reports.length, 1);
});
Deno.test("staff voice (heard words) is accepted; Telugu and Hindi amounts", async () => {
  const { ops } = mk();
  const r = (await say(ops, "919900000002", "milk expense two thousand", { viaVoice: true, heard: "milk expense two thousand" }))[0]!.text;
  assert(r.includes("₹2,000"));
  assertEquals(amountPaise("ఐదు వందలు ఖర్చు"), 50000);
  assertEquals(amountPaise("दो हज़ार"), 200000);
  assertEquals(amountPaise("5 thousand"), 500000);
  assertEquals(amountPaise("nothing here"), null);
});
Deno.test("report guards: amount needed, medicine refused", () => {
  assertEquals(parseStaffReport("milk expense").ok, false);
  const m = parseStaffReport("bought dolo tablet 200");
  assert(!m.ok && m.why === "medicine");
  assert(parseStaffReport("fridge not working").ok);
});
Deno.test("owner summary; staff cannot see it; only the owner adds knowledge", async () => {
  const { ops } = mk();
  await say(ops, "919900000001", "milk expense 300"); await say(ops, "919900000001", "yes");
  assert((await say(ops, "919900000001", "summary"))[0]!.text.includes("₹300"));
  await say(ops, "919900000002", "BIZ sunrise");
  assert((await say(ops, "919900000002", "summary"))[0]!.text.includes("owner only"));
  assert((await say(ops, "919900000002", "KB hours: 5 to 9"))[0]!.text.includes("owner"));
  assertEquals((await say(ops, "919900000001", "KB hours: Open 24 hours"))[0]!.text, "Added.");
});
Deno.test("a random customer message with no business state is ignored (existing bot flows unaffected)", async () => {
  const { ops } = mk();
  assertEquals(await handleBiz(msg("919833333333", "AUTO"), "en", ops), undefined);
  assertEquals(await handleBiz(msg("919833333333", "milk expense 500"), "en", ops), undefined); // not registered staff
});
Deno.test("speed: a turn with 200 knowledge entries stays well under 50 ms", () => {
  const big: KbEntry[] = Array.from({ length: 200 }, (_, i) => ({ id: i, topic: "faq", title: "item " + i, body: "details about thing " + i, keywords: ["k" + i] }));
  const st: BizState = { biz: "b", word: "w", name: "W", kind: "shop", role: "customer", turns: 0, misses: 0 };
  const t0 = performance.now();
  for (let i = 0; i < 20; i++) customerTurn(st, "tell me about thing 150", big, "en");
  assert((performance.now() - t0) / 20 < 50);
  assertEquals(findAnswer(big, "thing 150").hits[0]?.id, 150);
});
Deno.test("duplicate keys are stable and text-normalised", async () => {
  assertEquals(await textKey("a", "B  c"), await textKey("a", "b c"));
});
Deno.test("spokenText strips links and emoji, cuts at a sentence", () => {
  assertEquals(spokenText("Hello 🙏 see https://x.y/z now."), "Hello see now.");
  assert(spokenText("a. ".repeat(200)).length <= 280);
});
Deno.test("tts: no key / cap reached / provider error -> null; success decodes mp3; cleaning", async () => {
  const ok = { claim: async () => true };
  assertEquals(await speak("hello", "en", undefined, ok), null);
  assertEquals(await speak("hello", "en", "k", { claim: async () => false }), null);
  assertEquals(await speak("hello", "en", "k", ok, async () => new Response("x", { status: 500 })), null);
  const b64 = btoa("x".repeat(200));
  const r = await speak("నమస్తే 🙏 https://a.b", "te", "k", ok, async (_u, init) => {
    assert(String(init.body).includes("te-IN") && !String(init.body).includes("http"));
    return new Response(JSON.stringify({ audios: [b64] }));
  });
  assertEquals(r?.mp3.length, 200);
  assertEquals(cleanForSpeech("**hi** https://q.r there"), "hi there");
});
Deno.test("one message: BIZ word plus the question answers at once", async () => {
  const { ops, states } = mk();
  const a = (await say(ops, "919822222222", "Biz sunrise what are your timings"))[0]!.text;
  assert(a.includes("6 AM to 11 PM"));
  assertEquals(states.get("919822222222")?.word, "sunrise");
  assertEquals(await handleBiz(msg("919833333333", "BIZ nosuchbiz what time"), "en", ops), undefined);
});
Deno.test("hospital customer voice goes to speech only when the bharose_voice_health switch is on", async () => {
  const { ops } = mk();
  await say(ops, "919855555555", "BIZ careplus");
  assertEquals(await voiceAllowed("919855555555", ops), false);
  assertEquals(await voiceAllowed("919855555555", { ...ops, healthVoice: async () => true }), true);
  assertEquals(await voiceAllowed("919855555555", { ...ops, healthVoice: async () => { throw new Error("x"); } }), false);
});
Deno.test("job words leave the business chat instead of 'I do not have that'", async () => {
  const { ops, states } = mk();
  for (const w of ["Udyogam ivvali", "ఉద్యోగం ఇవ్వాలి", "ఉద్యోగం కావాలి", "udyogam kavali"]) {
    await say(ops, "919844444444", "BIZ sunrise");
    assertEquals(await handleBiz(msg("919844444444", w), "en", ops), undefined);
    assertEquals(states.get("919844444444"), undefined);
  }
});
Deno.test("industry codes: HO hotel, HOS hospital; wrong kind or unknown falls through silently", async () => {
  const { ops, states } = mk();
  const a = (await say(ops, "919866666666", "HO sunrise"))[0]!.text;
  assert(a.includes("Sunrise Hotel"));
  assertEquals(states.get("919866666666")?.word, "sunrise");
  const b = (await say(ops, "919877777777", "hos careplus what time is opd"))[0]!.text;
  assert(b.includes("9 AM"));
  assertEquals(await handleBiz(msg("919888888888", "HOS sunrise"), "en", ops), undefined);
  assertEquals(await handleBiz(msg("919888888888", "CH sunrise"), "en", ops), undefined);
  assertEquals(await handleBiz(msg("919888888888", "ho bhai kaise"), "en", ops), undefined);
  assertEquals(states.get("919888888888"), undefined);
});
Deno.test("callback request: name, address, number are taken, owner alerted once, medicine words refused", async () => {
  const { ops, leads } = mk();
  const me = "919899999999";
  await say(ops, me, "BIZ sunrise");
  assert((await say(ops, me, "please call me back"))[0]!.text.includes("name"));
  assert((await say(ops, me, "Ravi Kumar"))[0]!.text.includes("address"));
  assert((await say(ops, me, "paracetamol tablet"))[0]!.text.includes("medicines"));
  assert((await say(ops, me, "Main Road Karimnagar"))[0]!.text.includes("number"));
  assert((await say(ops, me, "12345"))[0]!.text.includes("10 digits"));
  const done = await say(ops, me, "9848012345");
  assert(done[0]!.text.includes("will call you back"));
  assertEquals(done.length, 2);
  assertEquals(done[1]!.to, "919900000001");
  assert(done[1]!.text.includes("Ravi Kumar") && done[1]!.text.includes("9848012345") && done[1]!.text.includes("callback"));
  assertEquals(leads.length, 1);
  assert(leads[0]!.text.startsWith("CALLBACK | Ravi Kumar | Main Road Karimnagar | call: 9848012345"));
});
Deno.test("callback request: 1 uses this WhatsApp number, address can be skipped, 0 cancels", async () => {
  const { ops, leads, states } = mk();
  const me = "919811112222";
  await say(ops, me, "BIZ sunrise"); await say(ops, me, "feedback"); await say(ops, me, "Sita"); await say(ops, me, "no");
  const done = await say(ops, me, "1");
  assert(done[0]!.text.includes("Sita"));
  assert(leads[0]!.text === "CALLBACK | Sita |  | call: 9811112222");
  await say(ops, me, "callback"); await say(ops, me, "Rama");
  await say(ops, me, "0");
  assertEquals(states.get(me)?.step, undefined);
});
Deno.test("standard words: Telugu plurals and Telugu typed in English find their topic", () => {
  for (const [q, t] of [["సమయాలు", "hours"], ["డాక్టర్ల అందుబాటు", "hours"], ["feez entha", "price"], ["కన్సల్టేషన్ ఫీజు ఎంత", "price"], ["ఎక్కడుంది", "location"], ["ఫోన్ నెంబర్", "contact"]] as const) assertEquals(topicOf(q), t);
});
