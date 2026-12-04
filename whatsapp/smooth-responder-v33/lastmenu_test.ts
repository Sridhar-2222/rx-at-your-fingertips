// v29d: one number, many roles. The menu opened last wins: a "1" in the Jobs menu is not "I'm coming" to a passenger.
import { assertEquals } from "jsr:@std/assert@1";
import { jobsFirst } from "./handler.ts";

// deno-lint-ignore no-explicit-any
const deps = (wj: unknown, hj: unknown, driver = true): any => ({
  drivers: driver ? {} : undefined,
  waJobs: { state: async () => ({ st: wj, other: false }) },
  hj: { state: async () => ({ hj, other: false }) },
});
const m = (text: string, kind = "text") => ({ from: "919059549808", text, kind });

Deno.test("v29d: Jobs menu open → its number goes to jobs before the ride", async () => {
  assertEquals(await jobsFirst(m("1"), deps({ a: "menu" }, null)), true);
});
Deno.test("v29d: resume step open → its words go to the resume before the ride", async () => {
  assertEquals(await jobsFirst(m("1"), deps(null, { step: "category" })), true);
  assertEquals(await jobsFirst(m("GNM nurse 3 years"), deps(null, { step: "details" })), true);
});
Deno.test("v29d: nothing open → driver first, as before", async () => {
  assertEquals(await jobsFirst(m("1"), deps(null, null)), false);
});
Deno.test("v29d: driver buttons and location pins stay with the driver", async () => {
  assertEquals(await jobsFirst(m("DRV_ACCEPT:abc", "interactive"), deps({ a: "menu" }, null)), false);
  assertEquals(await jobsFirst(m("", "location"), deps({ a: "menu" }, null)), false);
});
Deno.test("v29d: numbers without a driver side never ask", async () => {
  assertEquals(await jobsFirst(m("1"), deps({ a: "menu" }, null, false)), false);
});
