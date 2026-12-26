import { assert, assertEquals, assertStringIncludes } from "jsr:@std/assert@1";
import { handleHj, proofKind, toProfile, type HjOps, type HjProfile, type HjState } from "./hjres.ts";
import type { Inbound } from "./bot.ts";

const P: HjProfile = { name: "Raju", title: "Staff nurse", qualification: "GNM", experience_years: 4, past_work: "Apollo Karimnagar",
  skills: "ICU", town: "Huzurabad", expected_salary: "₹18,000/month", shift: "night", languages: "Telugu, English" };
function fake(read: HjProfile | null = P) {
  const st = new Map<string, HjState>(); const saved: string[] = [];
  const ops: HjOps = {
    appUrl: "https://x.app",
    async state(n) { return { hj: st.get(n) ?? null, other: false }; },
    async set(n, s) { st.set(n, s); }, async clear(n) { st.delete(n); },
    async read() { return read; },
    async finish(n) { saved.push(n); return { code: "HJ-1001" }; },
  };
  return { ops, st, saved };
}
const txt = (t: string): Inbound => ({ id: "1", from: "919000000001", text: t, kind: "text", phoneNumberId: null });
const img = (mime = "image/jpeg"): Inbound => ({ id: "2", from: "919000000001", text: "", kind: "image", phoneNumberId: null, media: { id: "m1", mime } as never });

Deno.test("hj: full flow text → confirm → proof → code + JOBS, no link", async () => {
  const f = fake();
  assertStringIncludes((await handleHj(txt("HEALTH JOBS"), "en", f.ops))!, "What kind of work do you want?");
  assertStringIncludes((await handleHj(txt("1"), "en", f.ops))!, "1 – Staff nurse");
  assertStringIncludes((await handleHj(txt("1"), "en", f.ops))!, "Your education?");
  assertStringIncludes((await handleHj(txt("4"), "en", f.ops))!, "Experience in this work?");
  assertStringIncludes((await handleHj(txt("3"), "en", f.ops))!, "How will you send your details?");
  assertStringIncludes((await handleHj(txt("Raju GNM 4 years nurse Huzurabad"), "en", f.ops))!, "Is this correct?");
  assertStringIncludes((await handleHj(txt("1"), "en", f.ops))!, "Proof is a must");
  assertStringIncludes((await handleHj(txt("ok"), "en", f.ops))!, "Proof is a must"); // no proof, no profile
  const out = (await handleHj(img(), "en", f.ops))!;
  assertStringIncludes(out, "HJ-1001"); assertStringIncludes(out, "reference number: *HJ-1001*"); assertStringIncludes(out, "Send *9*, then *2*"); assertEquals(/https?:/.test(out), false); // v29: no link
  assertEquals(f.saved.length, 1); assertEquals(f.st.size, 0);
});
Deno.test("hj: resume photo as details; not in a step → undefined", async () => {
  const f = fake();
  assertEquals(await handleHj(img(), "en", f.ops), undefined);
  await handleHj(txt("resume"), "te", f.ops);
  assertStringIncludes((await handleHj(img("application/pdf"), "te", f.ops))!, "సరైనవేనా");
});
Deno.test("hj: unreadable, missing title, cancel, login reply", async () => {
  const f = fake(null);
  f.st.set("919000000001", { step: "details" });
  assertStringIncludes((await handleHj(txt("blah blah blah blah"), "en", f.ops))!, "Could not read");
  const g = fake({ ...P, title: "" });
  await handleHj(txt("HEALTH JOBS"), "en", g.ops);
  await handleHj(txt("9"), "en", g.ops);
  await handleHj(txt("Physiotherapist"), "en", g.ops);
  assertEquals(g.st.get("919000000001"), { step: "edu", cat: "Physiotherapist" });
  await handleHj(txt("4"), "en", g.ops); await handleHj(txt("3"), "en", g.ops);
  assertEquals(g.st.get("919000000001"), { step: "details", cat: "Physiotherapist", edu: "Degree / ITI / Diploma", exp: 3 });
  assertStringIncludes((await handleHj(txt("Raju 4 years"), "en", g.ops))!, "Physiotherapist"); // picked job fills the blank title
  g.st.set("919000000001", { step: "details" });
  assertStringIncludes((await handleHj(txt("Raju GNM Karimnagar"), "en", g.ops))!, "Which job");
  assertStringIncludes((await handleHj(txt("0"), "en", g.ops))!, "stopped"); assertEquals(g.st.size, 0);
  assertStringIncludes((await handleHj(txt("JOBS LOGIN ABCDE12345"), "en", g.ops))!, "Login message received");
});
Deno.test("hj: proof kinds and profile clean-up", () => {
  assertEquals(proofKind("Ambulance driver"), "licence"); assertEquals(proofKind("Ward boy"), "id"); assertEquals(proofKind("Pharmacist"), "certificate");
  assertEquals(proofKind("Electrician"), "id"); assertEquals(proofKind("Lorry driver"), "licence"); assertEquals(proofKind("JCB / Crane operator"), "licence");
  assertEquals(proofKind("Teacher / Tutor"), "certificate"); assertEquals(proofKind("Handloom weaver"), "id"); assertEquals(proofKind("Gym trainer"), "id");
  assertEquals(toProfile({ not_details: true }), null); assertEquals(toProfile({}), null);
  const p = toProfile({ name: " Raju ", title: "Staff nurse", experience_years: "99" })!;
  assertEquals(p.name, "Raju"); assertEquals(p.experience_years, null);
  assert(toProfile({ title: "x", experience_years: 3.25 })!.experience_years === 3.3);
});
Deno.test("hj v29: intro numbered 1–4; a bare number says what to send, never goes to the AI", async () => {
  const f = fake();
  const heads = (await handleHj(txt("HEALTH JOBS"), "en", f.ops))!;
  assert(heads.indexOf("1 – 🏥 Hospital") < heads.indexOf("2 – 🎓") && heads.includes("6 – 🪔") && heads.includes("9 – ✍️ Other"));
  const cats = (await handleHj(txt("1"), "en", f.ops))!;
  assert(cats.indexOf("1 – Staff nurse") < cats.indexOf("2 – Pharmacist") && cats.includes("9 – ✍️ Other") && cats.includes("Back to the list: 0"));
  assertStringIncludes((await handleHj(txt("2"), "en", f.ops))!, "*Pharmacist* ✅");
  await handleHj(txt("5"), "en", f.ops);
  const intro = (await handleHj(txt("2"), "en", f.ops))!;
  assertStringIncludes(intro, "*Pharmacist* ✅");
  assert(intro.indexOf("1️⃣ 📄 Resume") < intro.indexOf("2️⃣ 🎤 Voice") && intro.indexOf("2️⃣") < intro.indexOf("3️⃣ ⌨️ Typed") && intro.indexOf("3️⃣") < intro.indexOf("4️⃣ 📝"));
  assertStringIncludes((await handleHj(txt("1"), "en", f.ops))!, "resume PDF or photo");
  assertStringIncludes((await handleHj(txt("2"), "en", f.ops))!, "Hold the mic");
  assertStringIncludes((await handleHj(txt("3"), "te", f.ops))!, "టైప్");
  assertStringIncludes((await handleHj(txt("4"), "en", f.ops))!, "on paper");
  assertStringIncludes((await handleHj(txt("Raju GNM 4 years nurse Huzurabad"), "en", f.ops))!, "Is this correct?");
});
Deno.test("hj v29: job picked by name; a resume sent first skips the question; Telugu list", async () => {
  const f = fake();
  assertStringIncludes((await handleHj(txt("health jobs"), "te", f.ops))!, "మీకు ఏ రకం పని కావాలి?");
  assertStringIncludes((await handleHj(txt("lab"), "te", f.ops))!, "ల్యాబ్ టెక్నీషియన్");
  const g = fake();
  await handleHj(txt("HEALTH JOBS"), "en", g.ops);
  assertStringIncludes((await handleHj(img("application/pdf"), "en", g.ops))!, "Is this correct?");
});
Deno.test("hj v29c: Hi leaves the resume step (menu shows); a word or two is not sent to the AI", async () => {
  const f = fake();
  f.st.set("919000000001", { step: "details" });
  assertStringIncludes((await handleHj(txt("ok"), "en", f.ops))!, "Send all your details in one message");
  assertEquals(await handleHj(txt("Hi"), "en", f.ops), undefined);
  assertEquals(f.st.size, 0);
  await handleHj(txt("HEALTH JOBS"), "te", f.ops);
  assertEquals(await handleHj(txt("నమస్తే"), "te", f.ops), undefined);
});


Deno.test("hj v29e: headers → sub list → job → education → experience → details; 0 goes back; words work too", async () => {
  const f = fake({ ...P, title: "", qualification: "", experience_years: null });
  await handleHj(txt("HEALTH JOBS"), "en", f.ops);
  assertStringIncludes((await handleHj(txt("3"), "en", f.ops))!, "2 – Plumber");          // Skilled trades
  assertStringIncludes((await handleHj(txt("0"), "en", f.ops))!, "What kind of work");     // back, not stop
  assertStringIncludes((await handleHj(txt("6"), "en", f.ops))!, "Handloom weaver");       // వృత్తి పని
  assertStringIncludes((await handleHj(txt("7"), "en", f.ops))!, "Your education?");       // 7 = Cobbler
  assertStringIncludes((await handleHj(txt("abc"), "en", f.ops))!, "Your education?");     // not understood → asked again
  assertStringIncludes((await handleHj(txt("10th pass"), "en", f.ops))!, "Experience");    // words work
  assertStringIncludes((await handleHj(txt("5 years"), "en", f.ops))!, "How will you send");
  assertEquals(f.st.get("919000000001"), { step: "details", cat: "Cobbler", edu: "10th", exp: 3 });
  const sum = (await handleHj(txt("Ramesh, Karimnagar, 12000"), "en", f.ops))!;
  assertStringIncludes(sum, "Cobbler"); assertStringIncludes(sum, "10th"); assertStringIncludes(sum, "Experience: 3");
});
Deno.test("hj v29e: a typed job name skips the lists; Telugu education words; a resume at the education step is read", async () => {
  const f = fake();
  await handleHj(txt("HEALTH JOBS"), "te", f.ops);
  assertStringIncludes((await handleHj(txt("electrician"), "te", f.ops))!, "ఎలక్ట్రీషియన్");
  assertStringIncludes((await handleHj(txt("పది"), "te", f.ops))!, "అనుభవం");
  const g = fake();
  await handleHj(txt("HEALTH JOBS"), "en", g.ops); await handleHj(txt("4"), "en", g.ops); await handleHj(txt("1"), "en", g.ops);
  assertStringIncludes((await handleHj(img("application/pdf"), "en", g.ops))!, "Is this correct?");
});

Deno.test("v91: a tapped RESUME button (interactive) starts the resume, like the typed word", async () => {
  const f = fake();
  const r = await handleHj({ ...txt("RESUME"), kind: "interactive" }, "te", f.ops);
  assert(r !== undefined);
  assertEquals(f.st.get("919000000001")?.step, "category");
});

Deno.test("v91: EDIT RESUME gives a link button; no resume gives a hint", async () => {
  const f = fake();
  const url = "https://rx-fingertip.lovable.app/resume-edit?c=ABCDEFGHJKLMNPQRSTUV";
  const r = await handleHj(txt("EDIT RESUME"), "en", { ...f.ops, editLink: () => Promise.resolve(url) });
  assertEquals((r as Array<{ cta?: { url: string } }>)[0]!.cta!.url, url);
  const none = await handleHj(txt("edit resume"), "en", { ...f.ops, editLink: () => Promise.resolve(null) });
  assertStringIncludes(none as string, "Make your resume first");
  assertEquals(f.st.size, 0);
});
