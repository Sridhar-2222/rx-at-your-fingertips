import { assertEquals, assertMatch } from "jsr:@std/assert@1";
import { planEntry, needsPref, entranceOut, RUN_WORD, driverNotReady, roleMenu } from "./entry.ts";

const base = { media: false, lang: "en" as const, pref: null, rideOpen: false, jobsWaiting: false };

Deno.test("AUTO shows only passenger and driver (plus other services)", () => {
  const p = planEntry({ ...base, text: "AUTO" });
  assertEquals(p?.kind, "reply");
  if (p?.kind !== "reply") throw new Error("no reply");
  const ids = p.out[0]!.buttons!.map((b) => b.id);
  assertEquals(ids, ["ent.a.p", "ent.a.d", "ent.more"]);
  assertEquals(p.out[0]!.buttons!.some((b) => /jobs|employer|job seeker/i.test(b.title)), false);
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

Deno.test("a button tap saves the role and runs its flow", () => {
  assertEquals(planEntry({ ...base, text: "ent.a.p" }), { kind: "run", run: "passenger", service: "auto", role: "passenger", save: true });
  assertEquals(planEntry({ ...base, text: "ent.a.d" }), { kind: "run", run: "driver", service: "auto", role: "driver", save: true });
  assertEquals(planEntry({ ...base, text: "ent.j.s" }), { kind: "run", run: "jobs", service: "jobs", role: "jobseeker", save: true });
  assertEquals(planEntry({ ...base, text: "ent.j.e" }), { kind: "run", run: "employer", service: "jobs", role: "employer", save: true });
});

Deno.test("Hi with a saved role opens that role, never the full list", () => {
  const pref = { service: "jobs" as const, role: "employer" as const };
  assertEquals(planEntry({ ...base, text: "hi", pref }), { kind: "run", run: "employer", service: "jobs", role: "employer", save: false });
});

Deno.test("Hi with no saved role shows the two-door card", () => {
  const p = planEntry({ ...base, text: "Hi" });
  if (p?.kind !== "reply") throw new Error("no reply");
  assertEquals(p.out[0]!.buttons!.map((b) => b.id), ["ent.a", "ent.j", "ent.more"]);
});

Deno.test("an explicit AUTO overrides a saved jobs role (card shown, pref not used)", () => {
  const pref = { service: "jobs" as const, role: "jobseeker" as const };
  assertEquals(planEntry({ ...base, text: "AUTO", pref })?.kind, "reply");
});

Deno.test("AUTO during a ride keeps the ride's replies", () => {
  assertEquals(planEntry({ ...base, text: "AUTO", rideOpen: true }), undefined);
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

Deno.test("role menus open existing services without changing the saved role", () => {
  const expected = {
    passenger: ["auto", "devotee", "pujari"],
    employer: ["post", "myJobs", "circles"],
  };
  for (const role of ["passenger", "employer"] as const) {
    for (const lang of ["en", "te"] as const) {
      const buttons = roleMenu(role, lang).buttons!;
      assertEquals(buttons.every((button) => button.title.length <= 20), true);
      assertEquals(buttons.map((button) => {
        const plan = planEntry({ ...base, lang, text: button.id });
        if (plan?.kind !== "run") throw new Error("no shortcut");
        assertEquals(plan.role, role);
        assertEquals(plan.save, false);
        return plan.run;
      }), expected[role]);
    }
  }
});
