import { assert, assertEquals } from "jsr:@std/assert@1";
import { handleFind, kindOf, mapsSearch, queryOf, resultsText, type FindOps, type Place } from "./find.ts";
import { intentOf, processPayload, replyFor, tidy, type BotStore, type OpsHook } from "./bot.ts";

const A = "https://rx-fingertip.lovable.app";
const msg = (o: Record<string, unknown>) => ({ id: "w1", from: "919000000001", text: "", kind: "text", phoneNumberId: "1", ...o }) as never;
const P = (o: Partial<Place> = {}): Place => ({ name: "Sri Sai Hospital", address: "Main Road, Karimnagar", phone: "0878 222 3333", rating: 4.3,
  ratingCount: 120, openNow: true, mapsUrl: "https://maps.google.com/?cid=1", type: "hospital", ...o });

function fake(places: Place[] | null = [P(), P({ name: "Apollo Pharmacy", type: "pharmacy" }), P({ name: "City Lab", type: "medical_lab", phone: null, rating: null, openNow: null })]) {
  const st = { asked: false, other: false, queries: [] as { text: string; near?: unknown }[] };
  const ops: FindOps = {
    async state() { return { asked: st.asked, other: st.other }; },
    async ask() { st.asked = true; },
    async clear() { st.asked = false; },
    async places(q) { st.queries.push(q); return places; },
  };
  return { st, ops };
}
const text = (r: { text?: string }[] | undefined) => r?.map((o) => o.text ?? "").join("\n") ?? "";

Deno.test("v23: 2 / FIND / HOSPITAL alone → 108 line first, then the question; state is kept", async () => {
  for (const w of ["FIND", "hospital", "ఆసుపత్రి", "108", "Ambulance"]) {
    const f = fake();
    const r = text(await handleFind(msg({ text: w }), "en", A, f.ops));
    assert(r.startsWith("🚨 Emergency? Call 108 now"), w);
    assert(r.includes("What do you need, and where?"));
    assertEquals(f.st.asked, true);
    assertEquals(f.st.queries.length, 0);
  }
});

Deno.test("v23: the next line is searched; pharmacies are dropped; missing details are left out; state cleared", async () => {
  const f = fake(); f.st.asked = true;
  const r = text(await handleFind(msg({ text: "eye hospital Karimnagar" }), "en", A, f.ops));
  assertEquals(f.st.queries[0]!.text, "eye hospital Karimnagar");
  assert(r.includes("1. Sri Sai Hospital ⭐4.3 (120) · 🟢 open now") && r.includes("📞 0878 222 3333") && r.includes("🗺️ https://maps.google.com/?cid=1"));
  assert(!r.includes("Apollo Pharmacy"));
  assert(r.includes("2. City Lab\n📍 Main Road, Karimnagar"));   // no rating / phone / open line invented
  assert(r.includes(mapsSearch("eye hospital Karimnagar")));
  assertEquals(f.st.asked, false);
});

Deno.test("v23: keyword + words searches at once; kind word added when not said", async () => {
  const f = fake();
  await handleFind(msg({ text: "LAB blood test Huzurabad" }), "en", A, f.ops);
  assertEquals(f.st.queries[0]!.text, "LAB blood test Huzurabad");
  assertEquals(queryOf("blood test Huzurabad"), "blood test Huzurabad diagnostic lab");
  assertEquals(queryOf("child doctor Jagtial"), "child doctor Jagtial clinic");
  assertEquals(queryOf("Karimnagar"), "Karimnagar hospital");
  assertEquals([kindOf("108 Kaman"), kindOf("x-ray"), kindOf("clinic"), kindOf("eye")], ["ambulance", "lab", "clinic", "hospital"]);
});

Deno.test("v23: a 📍 pin while asked searches nearby; a pin when not asked is left for autos", async () => {
  const f = fake(); f.st.asked = true;
  const r = text(await handleFind(msg({ kind: "location", loc: { lat: 18.43, lng: 79.12 } }), "te", A, f.ops));
  assertEquals(f.st.queries[0]!.near, { lat: 18.43, lng: 79.12 });
  assert(r.includes("ఇప్పుడు తెరిచి ఉంది"));
  const g = fake();
  assertEquals(await handleFind(msg({ kind: "location", loc: { lat: 18.43, lng: 79.12 } }), "en", A, g.ops), undefined);
});

Deno.test("v23: menu words, numbers and links leave a waiting search; other messages are not taken", async () => {
  for (const w of ["0", "1", "AUTO", "seva", "menu", "UNDO", "https://x.in/a"]) {
    const f = fake(); f.st.asked = true;
    assertEquals(await handleFind(msg({ text: w }), "en", A, f.ops), undefined, w);
    assertEquals(f.st.asked, false);
  }
  assertEquals(await handleFind(msg({ text: "Kaman" }), "en", A, fake().ops), undefined);
  assertEquals(await handleFind(msg({ text: "HOSPITAL APP" }), "en", A, fake().ops), undefined);
});

Deno.test("v23: another step waiting → still answers HOSPITAL with 108, but does not take that step's state", async () => {
  const f = fake(); f.st.other = true;
  assert(text(await handleFind(msg({ text: "hospital" }), "en", A, f.ops)).includes("108"));
  assertEquals(f.st.asked, false);
});

Deno.test("v23: Rule 00 — medicine / pharmacy words are not searched on WhatsApp", async () => {
  const f = fake(); f.st.asked = true;
  const r = text(await handleFind(msg({ text: "medical shop Kaman" }), "en", A, f.ops));
  assertEquals(f.st.queries.length, 0);
  assert(r.includes(`${A}/directory`));
});

Deno.test("v23: no key / Google failed → Maps link and app link; nothing found → try again", () => {
  assert(resultsText("en", null, "M", A).includes("See them on Google Maps: M") && resultsText("en", null, "M", A).includes(`${A}/directory`));
  assert(resultsText("en", [], "M", A).startsWith("Nothing found"));
  assert(!resultsText("te", [P()], "M", A).match(/\b(tablet|medicine)\b/i));
});

Deno.test("v23: tidy — loose short replies", () => {
  assertEquals(["yes.", "AUTO!", "నమస్తే!", "avunu", "Sare", "vaddu", "hii", "🙏", "  2. ", "Kaman."].map(tidy),
    ["yes", "AUTO", "నమస్తే", "yes", "yes", "no", "hi", "hi", "2", "Kaman"]);
  const long = "Please send me the details of the eye hospital!";
  assertEquals(tidy(long), long);
  assertEquals(tidy("https://youtu.be/abc!"), "https://youtu.be/abc!");
  assertEquals(tidy("🛺"), "🛺");
});

Deno.test("v23: menu numbers and words", () => {
  assertEquals(["1", "2", "3", "4", "5", "more", "patient", "hospital app", "doctor", "hospital"].map(intentOf),
    ["auto", "search", "seva", "papers", "more", "more", "patient", "hospital", "doctor", "unknown"]);
  const en = replyFor("menu", "en", A)!;
  assert(en.includes("1 – 🛺 Book an auto") && en.includes("2 – 🏥 Find a hospital") && en.includes("5 – ➕ More") && en.includes("108"));
  assert(en.split("\n").length <= 11);
  assert(replyFor("more", "te", A)!.includes("HOSPITAL APP"));
});

function store(): BotStore & { sent: string[] } {
  const c = new Map<string, { opted_in: boolean; lang: "te" | "en" }>();
  return { sent: [],
    async claimEvent() { return true; }, async finishEvent() {}, async getContact(n) { return c.get(n) ?? null; },
    async upsertContact(n, x) { c.set(n, { opted_in: true, lang: "en", ...c.get(n), ...x } as never); }, async recordOutbound() {}, async applyStatus() {} };
}
const payload = (text: string) => ({ entry: [{ changes: [{ value: { metadata: { phone_number_id: "1" }, messages: [{ id: "x" + text, from: "919000000001", type: "text", text: { body: text } }] } }] }] });

Deno.test("v23: a menu number nobody claimed opens that service by its word; a step's own number comes first", async () => {
  const s = store(); const out: string[] = []; const seen: string[] = [];
  const send = async (b: unknown) => { out.push(JSON.stringify(b)); return { id: null, status: "dry_run", error: null }; };
  let waiting = false;
  const hook: OpsHook = async (m) => { seen.push(m.text); if (waiting && m.text === "1") return "step took 1"; return m.text === "AUTO" ? "auto flow" : m.text === "FIND" ? "find flow" : undefined; };
  await processPayload(payload("1"), s, send, A, hook);
  await processPayload(payload("2."), s, send, A, hook);
  assertEquals(seen, ["1", "AUTO", "2", "FIND"]);
  assert(out[0]!.includes("auto flow") && out[1]!.includes("find flow"));
  waiting = true; seen.length = 0;
  await processPayload(payload("1"), s, send, A, hook);
  assertEquals(seen, ["1"]);
  assert(out[2]!.includes("step took 1"));
});
