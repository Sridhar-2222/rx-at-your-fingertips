import { assertEquals, assert } from "jsr:@std/assert@1";
import { handleMock, speechPoints, scoreAnswer, questions, feedback, type MockOps, type MockState } from "./mock.ts";

function ops(init: MockState | null = null, other = false): MockOps & { st: MockState | null } {
  const o = { st: init, async state() { return { mock: o.st, other }; }, async set(_n: string, s: MockState) { o.st = s; }, async clear() { o.st = null; } };
  return o;
}
const msg = (text: string) => ({ id: "x", from: "91999", text, kind: "text", phoneNumberId: null });

Deno.test("mock: five questions per sector, sector-first then general", () => {
  for (let g = 0; g < 10; g++) assertEquals(questions(g).length, 5);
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

Deno.test("mock: Doctors (9) and Government (10) have their own questions; speech score counts respect, sentences, no slang", async () => {
  assert(questions(8)[1]!.en.includes("patient"));
  assert(questions(9)[1]!.en.includes("public service"));
  const o = ops(); await handleMock(msg("MOCK"), "en", o);
  assert(String(await handleMock(msg("10"), "en", o)).startsWith("Question 1/5"));
  const good = speechPoints(["Thank you sir. I worked 3 years in this line.", "Yes madam, I can join in two weeks.", "I handled 20 cases a day with care."]);
  assertEquals(good.pts, 5);
  const bad = speechPoints(["ok bro", "yes", "no"]);
  assertEquals(bad.pts, 0);
});
