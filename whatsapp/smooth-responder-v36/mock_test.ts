import { assertEquals, assert } from "jsr:@std/assert@1";
import { handleMock, MOCK_WORD, speechPoints, scoreAnswer, questions, feedback, type MockOps, type MockState } from "./mock.ts";

function ops(init: MockState | null = null, other = false): MockOps & { st: MockState | null } {
  const o = { st: init, async state() { return { mock: o.st, other }; }, async set(_n: string, s: MockState) { o.st = s; }, async clear() { o.st = null; } };
  return o;
}
const msg = (text: string) => ({ id: "x", from: "91999", text, kind: "text", phoneNumberId: null });

Deno.test("mock: five questions per sector, sector-first then general", () => {
  for (let g = 0; g < 8; g++) assertEquals(questions(g).length, 5);
  assertEquals(questions(-1).length, 5);
});
Deno.test("mock: scoring rewards length, an example and a real answer", () => {
  assertEquals(scoreAnswer("ok").pts, 0);
  assertEquals(scoreAnswer("నేను 3 సంవత్సరాలు ఎలక్ట్రీషియన్‌గా పని చేశాను, రోజుకు 4 ఇళ్లు చేసేవాడిని").pts, 3);
  assert(scoreAnswer("నేను బాగా పని చేస్తాను అండి").pts >= 1);
});
Deno.test("mock: MOCK → sector → 5 answers → score and friend link; 0 stops", async () => {
  const o = ops();
  const r1 = await handleMock(msg("MOCK"), "en", o) as string;
  assert(r1.includes("Mock interview"));
  const r2 = await handleMock(msg("3"), "en", o) as string;
  assert(r2.startsWith("Question 1/5"));
  let last: unknown;
  for (let i = 0; i < 5; i++) last = await handleMock(msg("I worked 3 years and handled 20 people a day"), "en", o);
  assert(Array.isArray(last));
  const out = last as { text: string }[];
  assert(out[0]!.text.includes("/15"));
  assert(out[1]!.text.includes("wa.me/917842449808?text=MOCK"));
  assertEquals(o.st, null);
  const o2 = ops({ step: "ask", g: 0, i: 2, pts: [1, 1] });
  assert(String(await handleMock(msg("0"), "en", o2)).includes("stopped"));
  assertEquals(o2.st, null);
});
Deno.test("mock: ordinary words with no mock step are left to the rest of the bot", async () => {
  assertEquals(await handleMock(msg("JOBS"), "en", ops()), undefined);
  assertEquals(await handleMock(msg("Hi"), "en", ops({ step: "sector" })), undefined);
});
Deno.test("mock: feedback never empty", () => { assertEquals(feedback("te", [0, 0, 0, 0, 0]).length, 2); });

Deno.test("v91: Practice / ప్రాక్టీస్ / interview start the mock like MOCK", () => {
  for (const w of ["Practice", "practise", "ప్రాక్టీస్", "interview", "Interview Practice", "MOCK"]) assert(MOCK_WORD.test(w), w);
  for (const w of ["practice makes", "interviews today", "hi"]) assert(!MOCK_WORD.test(w), w);
});

Deno.test("mock: professional speech score counts respect, sentences and no slang; shown after five answers", async () => {
  assertEquals(speechPoints(["Thank you sir. I worked 3 years in this line.", "Yes madam, I can join in two weeks.", "I handled 20 cases a day with care."]).pts, 5);
  assertEquals(speechPoints(["ok bro", "yes", "no"]).pts, 0);
  assertEquals(speechPoints([]).pts, 1);
  const o = ops({ step: "ask", g: -1, i: 0, pts: [], ans: [] });
  for (let i = 0; i < 4; i++) await handleMock(msg("Thank you sir. I worked 3 years as a helper."), "en", o);
  const out = await handleMock(msg("I can join next week, madam. Thank you."), "en", o) as { text?: string }[];
  assert(String(out[0]!.text).includes("Professional speech: 5/5"));
  assertEquals(o.st, null);
});

Deno.test("mock: sector menu has one question, the numbered sectors and Stop, no resume line (owner phone test)", async () => {
  for (const l of ["te", "en"] as const) {
    const o = ops(null);
    const out = String(await handleMock(msg("MOCK"), l, o));
    assert(!out.includes("రెజ్యూమ్") && !out.toLowerCase().includes("resume"), out);
    assert(!out.includes("మీకు ఏ రకం పని కావాలి") && !out.includes("What kind of work"), out);
    assertEquals(out.split("\n").filter((x) => /^\d+ – /.test(x)).length, 9);
  }
});
