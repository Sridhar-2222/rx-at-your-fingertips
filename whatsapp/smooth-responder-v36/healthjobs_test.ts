import { assert, assertEquals } from "jsr:@std/assert@1";
import { APP_WORDS, HJ_APP_DEFAULT, LOGIN_RE, appAlsoOut, bharoseJobsOut, healthEmployerOut, healthJobOf, jobsUrl, loginOut , withWl } from "./healthjobs.ts";
import { routeOf } from "./router.ts";
import { HI_WORDS, MENU_WORDS } from "./entry.ts";
import { START as HJ_START } from "./hjres.ts";
import { WORK_ROWS } from "./homemenu.ts";

Deno.test("v132: health job names map to the Bharose Jobs group or role (te / en / hi, with or without 'job')", () => {
  const cases: [string, string][] = [
    ["nurse", "group=nursing"], ["Staff Nurse", "group=nursing"], ["నర్స్", "group=nursing"], ["नर्स", "group=nursing"],
    ["pharmacist", "group=pharmacists"], ["ఫార్మసిస్ట్", "group=pharmacists"], ["lab technician", "group=lab"], ["DMLT", "group=lab"],
    ["x-ray technician", "group=radiology"], ["ward boy", "role=ward_boy_aaya"], ["ఆయా", "role=ward_boy_aaya"],
    ["dialysis technician", "role=dialysis_technician"], ["medical rep", "group=medical_reps"], ["physio", "group=physio"],
    ["nurse job", "group=nursing"], ["doctor jobs", "group=doctors"], ["డాక్టర్ ఉద్యోగం", "group=doctors"], ["pharmacy job", "group=pharmacy_staff"],
    ["ambulance driver", "role=ambulance_driver"], ["receptionist!", "role=front_office"],
  ];
  for (const [w, q] of cases) {
    const tg = healthJobOf(w);
    assert(tg, w);
    assertEquals(jobsUrl(HJ_APP_DEFAULT, tg), `${HJ_APP_DEFAULT}/jobs?${q}`, w);
  }
  assertEquals(jobsUrl(HJ_APP_DEFAULT, healthJobOf("medical job")), `${HJ_APP_DEFAULT}/jobs`);
});

Deno.test("v132: patient-help words and sentences are NOT job words", () => {
  for (const w of ["doctor", "hospital", "ambulance", "pharmacy", "108", "hi", "jobs", "work", "electrician", "plumber", "I need a nurse at home tonight please", "nurse ki phone number kavali"]) {
    assertEquals(healthJobOf(w), null, w);
  }
});

Deno.test("v132: the new words never clash with the router, Hi/menu words or the in-chat job card start", () => {
  const samples = ["nurse", "pharmacist", "lab technician", "ward boy", "nurse job", "doctor jobs", "bharose jobs", "HCJOBS", "భరోసే జాబ్స్"];
  for (const w of samples) {
    assertEquals(routeOf(w), null, w);
    assert(!HI_WORDS.test(w) && !MENU_WORDS.test(w) && !HJ_START.test(w), w);
  }
  assert(APP_WORDS.test("HCJOBS") && APP_WORDS.test("Bharose Health Jobs") && APP_WORDS.test("భరోసే హెల్త్ జాబ్స్") && APP_WORDS.test("Bharose Jobs") && APP_WORDS.test("భరోసే జాబ్స్"));
});

Deno.test("v132: login message pattern matches only the app's one-time code", () => {
  assert(LOGIN_RE.test("JOBS LOGIN AB12CD34EF"));
  assert(LOGIN_RE.test("jobs  login ab12cd34ef"));
  assert(!LOGIN_RE.test("JOBS LOGIN 123"));
  assert(!LOGIN_RE.test("jobs login please"));
  // Supervisor 7677413447: the bot cannot know whether the code is valid, expired, replayed or for the wrong role (the
  // app checks that), so the reply never says "logged in".
  for (const l of ["en", "te"] as const) assert(!/Logged in|✅|లాగిన్ అయింది/.test(loginOut(l).text!), loginOut(l).text);
  assertEquals(loginOut("en").text, "📩 Login message received. Go back to Bharose Health Jobs — if the code is valid, you are signed in within a few seconds. If not, get a new code there.");
});

Deno.test("v132: every button fits WhatsApp (≤ 20) and points to the app; the Hi list stays ≤ 10 rows with the 🏥 row", () => {
  for (const l of ["te", "en"] as const) {
    for (const o of [bharoseJobsOut(l, HJ_APP_DEFAULT), bharoseJobsOut(l, HJ_APP_DEFAULT, healthJobOf("nurse")), healthEmployerOut(l, HJ_APP_DEFAULT), appAlsoOut(l, HJ_APP_DEFAULT)]) {
      assert(o.cta && o.cta.button.length <= 20, o.cta?.button);
      assert(o.cta!.url.startsWith(HJ_APP_DEFAULT + "/"), o.cta!.url);
      assert(!/rx-fingertip/.test(o.cta!.url));
    }
  }
  assertEquals(healthEmployerOut("en", HJ_APP_DEFAULT + "/").cta!.url, `${HJ_APP_DEFAULT}/employer`);
  const ids = Object.keys(WORK_ROWS);
  assert(ids.includes("hm.r.health") && ids.length <= 10);
  assertEquals(ids.indexOf("hm.r.health"), ids.indexOf("hm.r.job") + 1);
});

Deno.test("v132 one-tap: withWl adds only a well-formed secret", () => {
  const W = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  assertEquals(withWl("https://x.app/jobs", W), `https://x.app/jobs?wl=${W}`);
  assertEquals(withWl("https://x.app/jobs?group=nursing", W), `https://x.app/jobs?group=nursing&wl=${W}`);
  assertEquals(withWl("https://x.app/jobs", null), "https://x.app/jobs");
  assertEquals(withWl("https://x.app/jobs", "bad&x=1"), "https://x.app/jobs");
});

Deno.test("v132 one-tap: 'already logged in' is said only when the link carries the secret", () => {
  const W = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  assert(/already logged in/.test(bharoseJobsOut("en", HJ_APP_DEFAULT, null, W).text!));
  assert(/Log in with WhatsApp, no password/.test(bharoseJobsOut("en", HJ_APP_DEFAULT).text!));
  assert(/లాగిన్ అయ్యే తెరుచుకుంటుంది/.test(bharoseJobsOut("te", HJ_APP_DEFAULT, null, W).text!));
});

Deno.test("v132: Bharose Health Jobs replies never say Karimnagar (owner, 13 Dec 2026)", () => {
  const W = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  for (const l of ["en", "te"] as const) {
    for (const o of [bharoseJobsOut(l, HJ_APP_DEFAULT), bharoseJobsOut(l, HJ_APP_DEFAULT, null, W), healthEmployerOut(l, HJ_APP_DEFAULT), appAlsoOut(l, HJ_APP_DEFAULT), loginOut(l)]) {
      assert(!/karimnagar|కరీంనగర్/i.test(`${o.text} ${o.cta?.button ?? ""}`), o.text);
    }
  }
});
