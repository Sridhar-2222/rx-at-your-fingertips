import { assert, assertEquals, assertMatch } from "jsr:@std/assert@1";
import { outBody } from "./bot.ts";
import { autoPausedOut, homeMenu, WORK_ROWS } from "./homemenu.ts";
import { planEntry, needsPref, entranceOut, RUN_WORD, driverNotReady, roleMenu, employerAppOut, jobPageOut, JOB_PAGE, workCard, businessOut, WORK_POSTER, BUSINESS_PAGE, chemistOut, CHEMIST_PAGE, homeOut, HOME_PAGE, HOME_BUTTON, HOME_FALLBACK_URL } from "./entry.ts";

const base = { media: false, lang: "en" as const, pref: null, rideOpen: false, jobsWaiting: false };

Deno.test("v81: AUTO answers with the paused line, never the passenger/driver card", () => {
  const p = planEntry({ ...base, text: "AUTO" });
  assertEquals(p, { kind: "reply", out: [autoPausedOut("en")] });
});

Deno.test("v101 JOBS shows the work card: Jobs, Employers, Business", () => {
  const p = planEntry({ ...base, text: "JOBS" });
  if (p?.kind !== "reply") throw new Error("no reply");
  assertEquals(p.out[0]!.buttons!.map((b) => b.id), ["ent.j.s", "ent.j.e", "ent.b"]);
});

Deno.test("Telugu entrance words work too", () => {
  assertEquals(planEntry({ ...base, text: "ఆటో", lang: "te" })?.kind, "reply");
  assertEquals(planEntry({ ...base, text: "ఉద్యోగాలు", lang: "te" })?.kind, "reply");
});

Deno.test("a button tap saves the role and runs its flow (auto buttons are paused)", () => {
  assertEquals(planEntry({ ...base, text: "ent.a.p" }), { kind: "reply", out: [autoPausedOut("en")] });
  assertEquals(planEntry({ ...base, text: "ent.a.d" }), { kind: "reply", out: [autoPausedOut("en")] });
  assertEquals(planEntry({ ...base, text: "ent.j.s" }), { kind: "run", run: "jobs", service: "jobs", role: "jobseeker", save: true });
  assertEquals(planEntry({ ...base, text: "ent.j.e" }), { kind: "run", run: "employer", service: "jobs", role: "employer", save: true });
});

Deno.test("owner 10 Dec 2026: every Hi word, any saved role or none, shows the list of all roles", () => {
  const prefs = [null, { service: "jobs" as const, role: "employer" as const }, { service: "jobs" as const, role: "jobseeker" as const },
    { service: "auto" as const, role: "passenger" as const }, { service: "auto" as const, role: "driver" as const }];
  for (const pref of prefs) for (const w of ["hi", "Hi", "HELLO", "నమస్తే", "హాయ్"]) {
    assertEquals(planEntry({ ...base, text: w, pref }), { kind: "reply", out: homeMenu("en") });
  }
  // A jobs step waiting for an answer keeps its own reply.
  assertEquals(planEntry({ ...base, text: "hi", jobsWaiting: true }), undefined);
  // The list carries every role row, not only the jobs doors.
  const p = planEntry({ ...base, text: "hi", lang: "te" });
  if (p?.kind !== "reply") throw new Error("no reply");
  const ids = p.out[0].list!.rows.map((r) => r.id);
  assertEquals(ids, Object.keys(WORK_ROWS)); // v125: work menu
  for (const id of ["hm.r.worker", "hm.r.job", "hm.r.employer", "hm.r.business", "hm.sos"]) assert(ids.includes(id), id);
});

Deno.test("universal entry: native cta_url button, Telugu label, no raw link in the text", () => {
  assertEquals(HOME_PAGE, "/work");
  assertEquals(HOME_BUTTON, "భరోసే AI తెరవండి");
  assert(HOME_BUTTON.length <= 20);
  for (const l of ["te", "en"] as const) {
    const go = "https://rx-fingertip.lovable.app/go/abcDEF123";
    const b = outBody(homeOut(l, go), "919000000001") as Record<string, any>;
    assertEquals(b.type, "interactive");
    assertEquals(b.interactive.type, "cta_url");
    assertEquals(b.interactive.action.parameters, { display_text: HOME_BUTTON, url: go });
    assert(!/https?:|www\.|lovable/i.test(b.interactive.body.text), b.interactive.body.text);
    assert(!/medicine|ఔషధ|మందు|tablet|prescription/i.test(JSON.stringify(b)));
    // No link could be made: the button still opens the public home (sign-in by PIN there).
    assertEquals(homeOut(l, null).cta!.url, HOME_FALLBACK_URL);
  }
});

Deno.test("v101 work card: poster on top, 3 buttons within WhatsApp limits, Telugu first, no medicine words", () => {
  for (const l of ["te", "en"] as const) {
    const b = outBody(workCard(l), "919000000001") as Record<string, any>;
    assertEquals(b.interactive.type, "button");
    assertEquals(b.interactive.header, { type: "image", image: { link: WORK_POSTER } });
    const btns = b.interactive.action.buttons as { reply: { id: string; title: string } }[];
    assertEquals(btns.length, 3);
    for (const x of btns) assert(x.reply.title.length <= 20, x.reply.title);
    assert(!/medicine|ఔషధ|మందు|tablet|prescription/i.test(JSON.stringify(b)));
  }
  assertEquals(workCard("te").buttons!.map((x) => x.title), ["ఉద్యోగాలు/పని కొరకు", "ఉద్యోగాలు ఇచ్చేవారు", "బిజినెస్"]);
  assert(WORK_POSTER.startsWith("https://rx-fingertip.lovable.app/posters/"));
});

Deno.test("v101 Business door and FEST / పని words", () => {
  assertEquals(planEntry({ ...base, text: "ent.b" }), { kind: "business" });
  assertEquals(planEntry({ ...base, text: "hm.r.business" }), { kind: "business" });
  for (const w of ["FEST", "fest", "పని", "ఫెస్ట్", "work"]) {
    const p = planEntry({ ...base, text: w });
    if (p?.kind !== "reply") throw new Error(w);
    assertEquals(p.out[0]!.buttons!.map((b) => b.id), ["ent.j.s", "ent.j.e", "ent.b"]);
  }
  assertEquals(BUSINESS_PAGE, "/business-app");
  const o = businessOut("te", "https://rx-fingertip.lovable.app/go/abc");
  assert(o.cta!.button.length <= 20); assert(!/http/.test(o.text ?? ""));
  assertEquals(o.cta!.url, "https://rx-fingertip.lovable.app/go/abc");
});


Deno.test("an explicit AUTO overrides a saved jobs role (card shown, pref not used)", () => {
  const pref = { service: "jobs" as const, role: "jobseeker" as const };
  assertEquals(planEntry({ ...base, text: "AUTO", pref })?.kind, "reply");
});

Deno.test("AUTO during a ride also gets the paused line (service switched off)", () => {
  assertEquals(planEntry({ ...base, text: "AUTO", rideOpen: true })?.kind, "reply");
});

Deno.test("JOBS while a jobs step waits keeps that step", () => {
  assertEquals(planEntry({ ...base, text: "JOBS", jobsWaiting: true }), undefined);
  assertEquals(planEntry({ ...base, text: "hi", jobsWaiting: true }), undefined);
});

Deno.test("0 / MENU / other services show the full secondary list", () => {
  const p = planEntry({ ...base, text: "0" });
  if (p?.kind !== "reply") throw new Error("no reply");
  assertEquals(p.out.length >= 1, true);
  assertEquals(planEntry({ ...base, text: "ent.more" })?.kind, "reply");
});

Deno.test("Switch shows the service choice", () => {
  assertEquals(planEntry({ ...base, text: "SWITCH" })?.kind, "reply");
  assertEquals(planEntry({ ...base, text: "మార్చు", lang: "te" })?.kind, "reply");
});

Deno.test("a sentence with auto or jobs in it is not an entrance", () => {
  assertEquals(planEntry({ ...base, text: "auto kavali ikkada nundi" }), undefined);
  assertEquals(planEntry({ ...base, text: "I want jobs in pharmacy" }), undefined);
});

Deno.test("media never enters the entrance", () => {
  assertEquals(planEntry({ ...base, text: "AUTO", media: true }), undefined);
});

Deno.test("needsPref is true only for Hi and Switch words", () => {
  assertEquals(needsPref("hi"), true);
  assertEquals(needsPref("SWITCH"), true);
  assertEquals(needsPref("AUTO"), false);
});

Deno.test("run words map to the flows the handler already answers", () => {
  assertEquals(RUN_WORD.auto, "AUTO");
  assertEquals(RUN_WORD.jobs, "JOBS");
  assertEquals(RUN_WORD.post, "POST JOB");
  assertEquals(RUN_WORD.devotee, "SANATANA"); // Devotee Space opens Sanatana AI, not the old Temple menu
});

Deno.test("entrance texts carry no medicine words and no 'app'", () => {
  for (const lang of ["en", "te"] as const) {
    for (const s of ["auto", "jobs"] as const) {
      const o = entranceOut(s, lang);
      const all = [o.text ?? "", ...(o.buttons ?? []).map((b) => b.title)].join(" ");
      assertEquals(/medicine|tablet|prescription|మందు|మాత్ర/i.test(all), false);
      assertMatch(all, /./);
      assertEquals(/\bapp\b/i.test(all), false);
    }
  }
  assertMatch(driverNotReady("en").text!, /0/);
});

Deno.test("employer role menu opens existing services without changing the saved role", () => {
  const expected = ["post", "myJobs"];
  for (const lang of ["en", "te"] as const) {
    const buttons = roleMenu("employer", lang).buttons!;
    assertEquals(buttons.every((button) => button.title.length <= 20), true);
    assertEquals(buttons.map((button) => {
      const plan = planEntry({ ...base, lang, text: button.id });
      if (plan?.kind !== "run") throw new Error("no shortcut");
      assertEquals(plan.role, "employer");
      assertEquals(plan.save, false);
      return plan.run;
    }), expected);
  }
});

Deno.test("v93: the employer door opens the app page (cta_url), nothing to type", () => {
  for (const lang of ["te", "en"] as const) {
    const o = employerAppOut(lang);
    assertEquals(o.cta!.url, "https://rx-fingertip.lovable.app/jobzone/employer");
    assert(o.cta!.button.length <= 20 && o.buttons === undefined);
    assert(outBody(o, "919000000001") !== null);
  }
});

Deno.test("v100: job doors send one link button to the work page, no medicine words, both languages", () => {
  assertEquals(JOB_PAGE, { jobseeker: "/work/me", employer: "/work/hire" });
  for (const lang of ["te", "en"] as const) {
    for (const r of ["jobseeker", "employer"] as const) {
      const o = jobPageOut(r, lang, "https://rx-fingertip.lovable.app/go/abcdefghijklmnopqrstuvwx");
      assertEquals(o.cta?.url, "https://rx-fingertip.lovable.app/go/abcdefghijklmnopqrstuvwx");
      assert((o.cta?.button.length ?? 99) <= 20, o.cta?.button);
      assert(!/medicine|మందు|order/i.test(o.text ?? ""));
    }
  }
});

Deno.test("one loop (Approve G): MY CHEMIST opens My shops with one link and names no medicine", () => {
  for (const w of ["MY CHEMIST", "my chemist", "mychemist", "నా కెమిస్ట్", "నా మెడికల్ షాప్", "My chemist.", "my chemist!"]) assertEquals(planEntry({ ...base, text: w }), { kind: "chemist" });
  for (const w of ["my chemist please", "chemist"]) assert(planEntry({ ...base, text: w })?.kind !== "chemist");
  assertEquals(CHEMIST_PAGE, "/my-shops");
  for (const lang of ["te", "en"] as const) {
    const o = chemistOut(lang, "https://rx-fingertip.lovable.app/go/abc");
    assert(o.cta!.button.length <= 20); assert(!/http/.test(o.text ?? ""));
    assert(!/tablet|syrup|mg\b|మాత్ర|సిరప్/i.test(o.text ?? ""));
    assertEquals(o.cta!.url, "https://rx-fingertip.lovable.app/go/abc");
  }
});

Deno.test("v105 X1: the Business door reply names no catalogue, orders or khata and repeats nothing a business typed", () => {
  for (const l of ["te", "en"] as const) {
    const o = businessOut(l, "https://rx-fingertip.lovable.app/go/abc");
    assertEquals(/క్యాటలాగ్|ఆర్డర్లు|ఖాతా|catalogue|orders|khata/i.test(o.text), false);
    assertEquals(o.cta!.url, "https://rx-fingertip.lovable.app/go/abc");
    assertEquals(o.buttons, undefined);
  }
});


Deno.test("v128: business tools — three buttons to existing chat flows, titles within limits", async () => {
  const { bizToolsOut } = await import("./entry.ts");
  for (const l of ["te", "en"] as const) {
    const o = bizToolsOut(l);
    assertEquals(o.buttons!.map((b) => b.id), ["hm.r.needworker", "hm.r.employer", "hm.r.bizopp"]);
    for (const b of o.buttons!) if ([...b.title].length > 20) throw new Error("title too long: " + b.title);
  }
});
