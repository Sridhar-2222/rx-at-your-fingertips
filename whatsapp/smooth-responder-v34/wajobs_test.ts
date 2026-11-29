// v29: jobs entirely in chat — full employer ↔ seeker round against an in-memory fake of the database.
import { assert, assertEquals, assertStringIncludes } from "jsr:@std/assert@1";
import { BAD_POST, codeOf, handleWaJobs, isJobsWord, type Job, type JobsOps, type JobsState, type Seeker } from "./wajobs.ts";
import { isBotWordForTest } from "./drivers.ts";
import type { Inbound, Out } from "./bot.ts";

const EMP = "919000000001", SEEK = "917730054273", NOPROF = "919000000003";

function fake() {
  const pend = new Map<string, { action: string; st: JobsState }>();
  const jobs: Job[] = [];
  const apps: { job: string; seeker: string; status: string }[] = [];
  const seekers: Seeker[] = [{ number: SEEK, code: "HJ-7", proofs: ["p/917730054273/a.pdf"], p: {
    name: "Anitha", title: "Staff nurse", qualification: "GNM", experience_years: 3, past_work: "City Hospital", skills: "",
    town: "Karimnagar", expected_salary: "18000", shift: "Day", languages: "Telugu, English" } }];
  let seq = 0;
  const ops: JobsOps = {
    async state(n) { const r = pend.get(n); return !r ? { st: null, other: false } : r.action === "hj_jobs" ? { st: r.st, other: false } : { st: null, other: true }; },
    async set(n, st) { pend.set(n, { action: "hj_jobs", st }); },
    async offer(n, st) { const r = pend.get(n); if (r && r.action !== "hj_jobs") return false; pend.set(n, { action: "hj_jobs", st }); return true; },
    async clear(n) { if (pend.get(n)?.action === "hj_jobs") pend.delete(n); },
    async open(limit) { return jobs.filter((j) => j.status === "open").reverse().slice(0, limit); },
    async get(code) { return jobs.find((j) => j.code === code) ?? null; },
    async post(n, d) {
      if (jobs.filter((j) => j.employer === n && j.status === "open").length >= 10) return "too_many";
      const j: Job = { id: `id${++seq}`, code: `JB-${seq}`, employer: n, status: "open", ...d }; jobs.push(j); return { code: j.code };
    },
    async mine(n) { return jobs.filter((j) => j.employer === n && j.status === "open").map((j) => ({ ...j,
      applicants: apps.filter((a) => a.job === j.code).map((a) => ({ code: seekers.find((s) => s.number === a.seeker)?.code ?? "HJ-?", status: a.status })) })); },
    async close(n, code) { const j = jobs.find((x) => x.code === code && x.employer === n && x.status === "open"); if (!j) return false; j.status = "closed"; return true; },
    async seeker(n) { return seekers.find((s) => s.number === n) ?? null; },
    async apply(n, job) { if (apps.some((a) => a.job === job.code && a.seeker === n)) return "again"; apps.push({ job: job.code, seeker: n, status: "applied" }); return "ok"; },
    async shortlist(employer, sc, jc) {
      const s = seekers.find((x) => x.code === sc); if (!s) return null;
      const a = apps.filter((x) => x.seeker === s.number && ["applied", "shortlisted"].includes(x.status))
        .find((x) => { const j = jobs.find((y) => y.code === x.job)!; return j.employer === employer && j.status === "open" && (!jc || j.code === jc); });
      if (!a) return null; a.status = "shortlisted"; return { job: jobs.find((y) => y.code === a.job)!, seeker: s };
    },
    async share(seeker, jc, yes) { const a = apps.find((x) => x.seeker === seeker && x.job === jc && x.status === "shortlisted"); if (!a) return null;
      a.status = yes ? "shared" : "declined"; return { job: jobs.find((y) => y.code === jc)! }; },
    async proofLinks(paths) { return paths.map((p) => `https://signed.example/${p}`); },
    async startResume() { return [{ text: "RESUME_STARTED" }]; },
  };
  return { ops, pend, jobs, apps };
}

let id = 0;
const msg = (from: string, text: string, kind = "text"): Inbound => ({ id: `m${++id}`, from, text, kind, phoneNumberId: "pn" });
const all = (o: Out[] | undefined) => (o ?? []).map((x) => x.text ?? "").join("\n");
const send = (f: ReturnType<typeof fake>, from: string, text: string) => handleWaJobs(msg(from, text), "en", f.ops);

async function postJob(f: ReturnType<typeof fake>, title = "Staff nurse") {
  await send(f, EMP, "POST JOB");
  await send(f, EMP, title);
  await send(f, EMP, "Karimnagar");
  await send(f, EMP, "18000");
  await send(f, EMP, "Sri Sai Hospital, day shift");
  return await send(f, EMP, "1");
}

Deno.test("POST JOB walks role → place → pay → details → confirm and posts", async () => {
  const f = fake();
  assertStringIncludes(all(await send(f, EMP, "post job")), "What kind of worker");
  assertStringIncludes(all(await send(f, EMP, "Staff nurse")), "Where?");
  assertStringIncludes(all(await send(f, EMP, "Karimnagar")), "Pay per month?");
  assertStringIncludes(all(await send(f, EMP, "18000")), "Or SKIP");
  const draft = all(await send(f, EMP, "skip"));
  assertStringIncludes(draft, "Your job post");
  assertStringIncludes(draft, "1 – Post it");
  const done = all(await send(f, EMP, "1"));
  assertStringIncludes(done, "Posted: *JB-1 · Staff nurse*");
  assert(!/https?:/.test(done), "no links");
  assertEquals(f.jobs[0]!.note, "");
  assertEquals(f.pend.has(EMP), false);
});

Deno.test("a job post may not ask for money or carry phone numbers / links", async () => {
  const f = fake();
  await send(f, EMP, "POST JOB");
  await send(f, EMP, "Nurse");
  await send(f, EMP, "Karimnagar");
  await send(f, EMP, "15000");
  assertStringIncludes(all(await send(f, EMP, "Registration fee 2000, call 9876543210")), "can't ask for money");
  assert(BAD_POST.test("visit www.x.com") && BAD_POST.test("+91 98765") && !BAD_POST.test("Sri Sai Hospital, 2 yrs experience"));
  assertEquals(f.jobs.length, 0);
});

Deno.test("cancel in the middle of POST JOB stops it", async () => {
  const f = fake();
  await send(f, EMP, "POST JOB");
  assertStringIncludes(all(await send(f, EMP, "cancel")), "stopped");
  assertEquals(f.pend.has(EMP), false);
});

Deno.test("JOBS lists numbered jobs in chat; a number shows one; APPLY sends details (not phone) to the employer", async () => {
  const f = fake();
  await postJob(f);
  const list = all(await send(f, SEEK, "JOBS"));
  assertStringIncludes(list, "1 – Staff nurse");
  assertStringIncludes(list, "Staff nurse");
  assert(!/https?:/.test(list), "no links in the list");
  assertStringIncludes(all(await send(f, SEEK, "1")), "Reply *APPLY*");
  const out = await send(f, SEEK, "apply");
  assertStringIncludes(out![0]!.text!, "Applied to *JB-1");
  const toEmp = out!.find((o) => o.to === EMP)!;
  assertStringIncludes(toEmp.text!, "HJ-7 · Anitha");
  assertStringIncludes(toEmp.text!, "Reply *1* to shortlist");
  assert(!toEmp.text!.includes(SEEK), "employer never sees the phone before the seeker agrees");
  assertEquals(f.pend.get(EMP)?.st, { a: "review", job: "JB-1", seeker: "HJ-7" });
  assertStringIncludes(all(await send(f, SEEK, "APPLY JB-1")), "already applied");
});

Deno.test("APPLY without a HEALTH JOBS profile asks for the resume first", async () => {
  const f = fake();
  await postJob(f);
  const out = all(await send(f, NOPROF, "APPLY JB-1"));
  assertStringIncludes(out, "HEALTH JOBS");
  assertEquals(f.apps.length, 0);
});

Deno.test("employer 1 = shortlist → seeker asked → 1 Yes shares number + proof files with the employer only", async () => {
  const f = fake();
  await postJob(f);
  await send(f, SEEK, "APPLY JB-1");
  const sl = await send(f, EMP, "1");
  assertStringIncludes(sl![0]!.text!, "Shortlisted HJ-7 for JB-1");
  const ask = sl!.find((o) => o.to === SEEK)!;
  assertStringIncludes(ask.text!, "1 – Yes");
  assertEquals(f.pend.get(SEEK)?.st, { a: "share", job: "JB-1" });
  const yes = await send(f, SEEK, "1");
  assertStringIncludes(yes![0]!.text!, "Shared with the employer");
  const phone = yes!.find((o) => o.to === EMP && o.text)!;
  assertStringIncludes(phone.text!, `+${SEEK}`);
  const doc = yes!.find((o) => o.document)!;
  assertEquals(doc.to, EMP);
  assertEquals(doc.document!.filename, "HJ-7-proof-1.pdf");
  assertEquals(f.apps[0]!.status, "shared");
  assertEquals(f.pend.has(SEEK), false);
});

Deno.test("seeker 2 = No: the employer is told, no number", async () => {
  const f = fake();
  await postJob(f);
  await send(f, SEEK, "APPLY JB-1");
  await send(f, EMP, "SHORTLIST hj7");
  const no = await send(f, SEEK, "2");
  assertStringIncludes(no![0]!.text!, "not shared");
  const toEmp = no!.find((o) => o.to === EMP)!;
  assert(!toEmp.text!.includes(SEEK));
  assertEquals(f.apps[0]!.status, "declined");
});

Deno.test("if the seeker is busy in another bot step, the share ask falls back to SHARE / NO words", async () => {
  const f = fake();
  await postJob(f);
  await send(f, SEEK, "APPLY JB-1");
  f.pend.set(SEEK, { action: "ride", st: { a: "share", job: "x" } });
  const sl = await send(f, EMP, "SHORTLIST HJ-7");
  assertStringIncludes(sl!.find((o) => o.to === SEEK)!.text!, "SHARE JB-1");
  f.pend.delete(SEEK);
  const yes = await send(f, SEEK, "share jb-1");
  assertStringIncludes(yes![0]!.text!, "Shared");
});

Deno.test("SHORTLIST on someone who didn't apply to your jobs is refused", async () => {
  const f = fake();
  await postJob(f);
  assertStringIncludes(all(await send(f, "919000000009", "SHORTLIST HJ-7")), "has not applied");
});

Deno.test("MY JOBS shows applicants; CLOSE takes a job off the list", async () => {
  const f = fake();
  await postJob(f);
  await send(f, SEEK, "APPLY JB-1");
  const mine = all(await send(f, EMP, "my jobs"));
  assertStringIncludes(mine, "JB-1");
  assertStringIncludes(mine, "HJ-7 (applied)");
  assertStringIncludes(all(await send(f, "919000000009", "CLOSE JB-1")), "not your open job");
  assertStringIncludes(all(await send(f, EMP, "close jb1")), "Closed JB-1");
  assertStringIncludes(all(await send(f, SEEK, "JOBS")), "HEALTH JOBS");
});

Deno.test("JOBS with nothing posted points to HEALTH JOBS and POST JOB", async () => {
  const f = fake();
  const out = all(await send(f, SEEK, "jobs"));
  assertStringIncludes(out, "HEALTH JOBS");
  assertStringIncludes(out, "POST JOB");
});

Deno.test("ordinary chat is not taken: undefined when no jobs step waits", async () => {
  const f = fake();
  assertEquals(await send(f, SEEK, "hi"), undefined);
  assertEquals(await send(f, SEEK, "1"), undefined);
  assertEquals(await send(f, SEEK, "HEALTH JOBS"), undefined);
});

Deno.test("another bot step waiting: plain numbers are left to it", async () => {
  const f = fake();
  f.pend.set(SEEK, { action: "ride", st: { a: "share", job: "x" } });
  assertEquals(await send(f, SEEK, "1"), undefined);
});

Deno.test("codes and words", () => {
  assertEquals(codeOf("jb3"), "JB-3");
  assertEquals(codeOf("hj-12"), "HJ-12");
  assert(isJobsWord("JOBS") && isJobsWord("post job") && isJobsWord("apply jb-2") && isJobsWord("SHORTLIST HJ-3"));
  assert(!isJobsWord("hi") && !isJobsWord("1"));
  // the auto relay never forwards these to a passenger
  assert(isBotWordForTest("POST JOB") && isBotWordForTest("my jobs") && !isBotWordForTest("coming in 5 min"));
});
Deno.test("v29 menu: 9 opens the Jobs menu; 1 starts the resume, 2 lists, 3 posts, 4 my jobs; busy elsewhere = left alone", async () => {
  const f = fake();
  assertStringIncludes(all(await send(f, SEEK, "9")), "1 – 🙋 I want a job");
  assertEquals(all(await send(f, SEEK, "1")), "RESUME_STARTED");
  assertEquals(f.pend.has(SEEK), false);
  await send(f, SEEK, "9");
  assertStringIncludes(all(await send(f, SEEK, "2")), "No jobs posted yet");
  await send(f, EMP, "9");
  assertStringIncludes(all(await send(f, EMP, "3")), "What kind of worker");
  await send(f, EMP, "Nurse"); await send(f, EMP, "Karimnagar"); await send(f, EMP, "15000"); await send(f, EMP, "skip"); await send(f, EMP, "1");
  await send(f, EMP, "9");
  assertStringIncludes(all(await send(f, EMP, "4")), "JB-1");
  await send(f, SEEK, "9");
  assertStringIncludes(all(await send(f, SEEK, "7")), "reply a number");
  assertEquals(await send(f, SEEK, "hello"), undefined);
  f.pend.set(SEEK, { action: "hj_resume", st: { a: "menu" } });
  assertEquals(await send(f, SEEK, "9"), undefined); // "9 – Other" in the resume step stays with hjres
});
Deno.test("v29c: Hi in the middle of POST JOB or the Jobs menu leaves it", async () => {
  const f = fake();
  await send(f, EMP, "POST JOB");
  assertEquals(await send(f, EMP, "Hi"), undefined);
  assertEquals(f.pend.has(EMP), false);
  await send(f, EMP, "9");
  assertEquals(await send(f, EMP, "hello"), undefined);
  assertEquals(f.pend.has(EMP), false);
});


Deno.test("v29e POST JOB: header → job list → pick fills the role; 0 goes back; 9 lets them type", async () => {
  const f = fake();
  await send(f, EMP, "POST JOB");
  assertStringIncludes(all(await send(f, EMP, "3")), "2 – Plumber");
  assertStringIncludes(all(await send(f, EMP, "0")), "What kind of worker");
  await send(f, EMP, "3");
  assertStringIncludes(all(await send(f, EMP, "2")), "Where?");
  await send(f, EMP, "Karimnagar"); await send(f, EMP, "600 per day");
  assertStringIncludes(all(await send(f, EMP, "skip")), "💼 Plumber");
  const g = fake();
  await send(g, EMP, "POST JOB");
  assertStringIncludes(all(await send(g, EMP, "9")), "Type its name");
  assertStringIncludes(all(await send(g, EMP, "Hotel waiter")), "Where?");
  const h = fake();
  await send(h, EMP, "POST JOB");
  assertStringIncludes(all(await send(h, EMP, "77")), "What kind of worker"); // a wrong number gets the list again
});
