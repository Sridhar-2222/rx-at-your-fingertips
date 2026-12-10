import { assert, assertEquals } from "jsr:@std/assert@1";
import { ConvMemory, Knowledge, nextQuestion, readBack, resolveFollowUp } from "./voiceconv.ts";

const T0 = Date.parse("2026-12-03T10:00:00Z");

Deno.test("#576 memory: follow-ups resolve to the last subject, in all three languages; never guess without one", () => {
  const m = new ConvMemory();
  assertEquals(resolveFollowUp("that one", m.recent("t1", "9190", T0)), null);
  m.add("t1", "9190", { at: T0, role: "user", text: "Dolo 650", subject: "Dolo 650" });
  m.add("t1", "9190", { at: T0 + 1000, role: "bot", text: "Dolo 650 ఉంది" });
  for (const f of ["అది", "అదే కావాలి", "वो वाला", "वही चाहिए", "that one", "the same"]) assertEquals(resolveFollowUp(f, m.recent("t1", "9190", T0 + 2000)), "Dolo 650", f);
  assertEquals(resolveFollowUp("something else entirely", m.recent("t1", "9190", T0 + 2000)), null);
});

Deno.test("#576 memory: expires after 20 minutes, is bounded, hides secrets, and is per tenant and per person", () => {
  const m = new ConvMemory();
  m.add("t1", "9190", { at: T0, role: "user", text: "Dolo", subject: "Dolo" });
  assertEquals(m.recent("t1", "9190", T0 + 21 * 60_000).length, 0);
  assertEquals(m.recent("t2", "9190", T0).length, 0);   // another business sees nothing
  assertEquals(m.recent("t1", "9191", T0).length, 0);   // another person sees nothing
  for (let i = 0; i < 20; i++) m.add("t1", "9192", { at: T0 + i, role: "user", text: `x${i}` });
  assertEquals(m.recent("t1", "9192", T0 + 100).length, 8);
  m.add("t1", "9193", { at: T0, role: "user", text: "my OTP is 482913" });
  assertEquals(m.recent("t1", "9193", T0)[0]!.text, "[hidden]");
  m.forget("t1", "9190"); assertEquals(m.recent("t1", "9190", T0).length, 0);
});

Deno.test("#576 knowledge: answers come only from the asking business, in the person's language, and never from a weak match", () => {
  const k = new Knowledge();
  k.load("pharm", [{ id: "hours", q: ["shop timings", "when do you open", "టైమింగ్స్ ఎప్పుడు", "दुकान का समय"], a: { en: "Open 9 to 9.", te: "ఉదయం 9 నుండి రాత్రి 9 వరకు.", hi: "सुबह 9 से रात 9 बजे तक।" } }]);
  k.load("hotel", [{ id: "checkin", q: ["check in time", "when can i check in"], a: { en: "Check-in is at 12 noon." } }]);
  assertEquals(k.answer("pharm", "shop timings please", "en")?.text, "Open 9 to 9.");
  assertEquals(k.answer("pharm", "టైమింగ్స్ ఎప్పుడు", "te")?.text, "ఉదయం 9 నుండి రాత్రి 9 వరకు.");
  assertEquals(k.answer("pharm", "दुकान का समय क्या है", "hi")?.id, "hours");
  assertEquals(k.answer("pharm", "check in time", "en"), null);          // hotel knowledge is invisible to the pharmacy
  assertEquals(k.answer("hotel", "check in time", "te")?.text, "Check-in is at 12 noon."); // falls back to English
  assertEquals(k.answer("pharm", "weather tomorrow", "en"), null);
  assertEquals(k.answer("nobody", "shop timings", "en"), null);
});

Deno.test("#576 follow-up questions: ask the next missing detail, politely, in Telugu, Hindi or English", () => {
  assertEquals(nextQuestion(["medicine", "qty"], {}, "te"), "ఏ మందు కావాలి?");
  assertEquals(nextQuestion(["medicine", "qty"], { medicine: "Dolo" }, "hi"), "कितनी चाहिए?");
  assertEquals(nextQuestion(["medicine", "qty"], { medicine: "Dolo" }, "en"), "How many do you need?");
  assertEquals(nextQuestion(["medicine", "qty"], { medicine: "Dolo", qty: "2" }, "te"), null);
  assertEquals(nextQuestion(["medicine"], {}, "ta"), "Which medicine do you need?"); // registered-only language falls back to English
  assert(readBack("order.place", { medicine: "Dolo", qty: "2" }, "hi").includes("हाँ"));
  assert(readBack("order.place", { medicine: "Dolo", qty: "2" }, "te").includes("అవును"));
});
