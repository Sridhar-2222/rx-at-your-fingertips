import { assert, assertEquals } from "jsr:@std/assert@1";
import { ROLE_ROUTES, routeClashes, routeOf } from "./router.ts";
import { HOME_ROWS, WORK_ROWS } from "./homemenu.ts";

// Every word that more than one module used to claim (audit of live v129, 13 Dec 2026) now has exactly one owner.
const OWNERS: [string, string][] = [
  ["jobs", "hm.r.job"], ["Job", "hm.r.job"], ["ఉద్యోగాలు", "hm.r.job"], ["naukri", "hm.r.job"], ["जॉब", "hm.r.job"],
  ["work", "hm.r.worker"], ["పని", "hm.r.worker"],
  ["i am hiring", "hm.r.employer"], ["Hiring!", "hm.r.employer"],
  ["need a worker", "hm.r.needworker"], ["పనివాళ్ళు కావాలి", "hm.r.needworker"],
  ["108", "hm.sos"], ["ambulance", "hm.sos"], ["అంబులెన్స్", "hm.sos"],
  ["business", "hm.r.business"], ["బిజినెస్", "hm.r.business"],
  ["business opportunities", "hm.r.bizopp"],
];

Deno.test("v130 router: each clashing word goes to exactly one role", () => {
  for (const [w, id] of OWNERS) assertEquals(routeOf(w), id, w);
  assertEquals(routeClashes(OWNERS.map(([w]) => w)), []);
});

Deno.test("v130 router: only whole messages are taken; sentences and waiting-step answers fall through", () => {
  for (const w of ["", "hi", "my name is ravi", "Karimnagar", "I need a plumber in karimnagar", "jobs in hyderabad", "1", "2", "yes", "chemist"]) {
    assertEquals(routeOf(w), null, w);
  }
  assertEquals(routeOf("x".repeat(80)), null);
});

Deno.test("v130 router: every route id is a real Hi / work menu row", () => {
  for (const r of ROLE_ROUTES) assert(r.id in HOME_ROWS || r.id in WORK_ROWS || r.id === "hm.sos", r.id);
});
