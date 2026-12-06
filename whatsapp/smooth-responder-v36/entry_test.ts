import { assert, assertEquals, assertMatch } from "jsr:@std/assert@1";
import { outBody } from "./bot.ts";
import { autoPausedOut } from "./homemenu.ts";
import { planEntry, needsPref, entranceOut, RUN_WORD, driverNotReady, roleMenu, employerAppOut, jobPageOut, JOB_PAGE } from "./entry.ts";

const base = { media: false, lang: "en" as const, pref: null, rideOpen: false, jobsWaiting: false };

Deno.test("v81: AUTO answers with the paused line, never the passenger/driver card", () => {
  const p = planEntry({ ...base, text: "AUTO" });
  assertEquals(p, { kind: "reply", out: [autoPausedOut("en")] });
});

Deno.test("JOBS shows only job seeker and employer", () => {
  const p = planEntry({ ...base, text: "JOBS" });
  if (p?.kind !== "reply") throw new Error("no reply");
  assertEquals(p.out[0]!.buttons!.map((b) => b.id), ["ent.j.s", "ent.j.e", "ent.more"]);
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

Deno.test("Hi with a saved role opens that role, never the full list", () => {
  const pref = { service: "jobs" as const, role: "employer" as const };
  assertEquals(planEntry({ ...base, text: "hi", pref }), { kind: "run", run: "employer", service: "jobs", role: "employer", save: false });
});

Deno.test("Hi with no saved role shows the service card without Auto", () => {
  const p = planEntry({ ...base, text: "Hi" });
  if (p?.kind !== "reply") throw new Error("no reply");
  assertEquals(p.out[0]!.buttons!.map((b) => b.id), ["ent.j", "ent.more"]);
});

Deno.test("v81: Hi with a saved passenger or driver role opens the menu, not the auto flow", () => {
  for (const role of ["passenger", "driver"] as const) {
    const p = planEntry({ ...base, text: "hi", pref: { service: "auto", role } });
    assertEquals(p?.kind, "reply");
  }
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
