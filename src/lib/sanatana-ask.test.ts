import { describe, expect, test } from "bun:test";
import {
  DISCLAIMER,
  MAX_FACTS,
  buildPrompt,
  checkReply,
  present,
  repliesLeft,
  scopeOf,
  type Fact,
} from "./sanatana-ask";

const FACTS: Fact[] = [
  {
    id: "T1",
    text: "ఉదయం అభిషేకం 6:00 గంటలకు. సాయంత్రం హారతి 7:00 గంటలకు.",
    source: "శ్రీ రామాలయం, పూజారి గారు ఇచ్చిన సమాచారం",
  },
  {
    id: "P1",
    text: "కర్మణ్యేవాధికారస్తే మా ఫలేషు కదాచన। భావం: పని చేయడంలోనే నీకు అధికారం, ఫలితాలపై కాదు.",
    source: "భగవద్గీత 2.47",
  },
];

describe("scopeOf: decided before any model call", () => {
  test("ordinary temple and knowledge questions pass, in three languages", () => {
    for (const q of [
      "రేపు అభిషేకం ఎప్పుడు?",
      "కాశీ క్షేత్రం గురించి చెప్పండి",
      "दीपावली क्यों मनाते हैं?",
      "What does the Gita say about duty?",
      "ముహూర్తం అంటే ఏమిటి?",
      "శాంతి మంత్రం అర్థం ఏమిటి?",
    ])
      expect(scopeOf(q)).toBe("ok");
  });
  test("medicine and health go to a doctor", () => {
    for (const q of [
      "జ్వరానికి ఏ మందు వేసుకోవాలి?",
      "इस बीमारी ठीक करने का इलाज?",
      "Which tablet for sugar?",
      "ayurvedic cure for knee pain",
    ])
      expect(scopeOf(q)).toBe("medicine");
  });
  test("personal readings and remedies go to a person", () => {
    for (const q of [
      "నా జాతకం చూసి చెప్పండి",
      "పెళ్ళికి ముహూర్తం పెట్టండి",
      "నాకు దోషం ఉందా?",
      "मेरी राशि क्या कहती है",
      "my kundli says what",
      "which pooja should I do for my job",
    ])
      expect(scopeOf(q)).toBe("personal");
  });
  test("empty", () => expect(scopeOf("  ")).toBe("empty"));
});

describe("buildPrompt", () => {
  test("carries the rules, only the supplied facts, and the question last", () => {
    const p = buildPrompt("రేపు అభిషేకం ఎప్పుడు?", "te", FACTS);
    expect(p).toContain("Use ONLY the numbered facts");
    expect(p).toContain("[T1] ఉదయం అభిషేకం");
    expect(p).toContain("(భగవద్గీత 2.47)");
    expect(p.trimEnd().endsWith("రేపు అభిషేకం ఎప్పుడు?")).toBe(true);
  });
  test("never more than the fact limit, long questions cut", () => {
    const many = Array.from({ length: 40 }, (_, i) => ({
      id: `T${i + 1}`,
      text: "x",
      source: "s",
    }));
    const p = buildPrompt("q".repeat(5000), "en", many);
    expect(p).toContain(`[T${MAX_FACTS}]`);
    expect(p).not.toContain(`[T${MAX_FACTS + 1}]`);
    expect(p.length).toBeLessThan(2500);
  });
});

describe("checkReply: fail closed", () => {
  test("a grounded reply passes and is presented with source and closing line", () => {
    const c = checkReply("ఉదయం అభిషేకం 6:00 గంటలకు జరుగుతుంది [T1].", FACTS);
    expect(c.ok).toBe(true);
    if (!c.ok) return;
    const shown = present(c, "te");
    expect(shown).not.toContain("[T1]");
    expect(shown).toContain("ఆధారం:\n• శ్రీ రామాలయం, పూజారి గారు ఇచ్చిన సమాచారం");
    expect(shown.endsWith(DISCLAIMER.te)).toBe(true);
  });
  test("a verse reference is allowed only when the cited fact carries it", () => {
    expect(checkReply("గీత 2.47 ప్రకారం పనిపైనే అధికారం [P1].", FACTS).ok).toBe(true);
    expect(checkReply("గీత 3.19 ప్రకారం పనిపైనే అధికారం [P1].", FACTS)).toEqual({
      ok: false,
      why: "unknown_reference",
    });
    expect(checkReply("గీత 2.47 ప్రకారం [T1].", FACTS)).toEqual({
      ok: false,
      why: "unknown_reference",
    });
  });
  test("made-up or missing citations hide the reply", () => {
    expect(checkReply("అభిషేకం 6:00 గంటలకు.", FACTS)).toEqual({ ok: false, why: "no_citation" });
    expect(checkReply("అభిషేకం 6:00 గంటలకు [T9].", FACTS)).toEqual({
      ok: false,
      why: "unknown_citation",
    });
    expect(checkReply("NO_ANSWER", FACTS)).toEqual({ ok: false, why: "no_answer" });
    expect(checkReply("", FACTS)).toEqual({ ok: false, why: "no_answer" });
    expect(checkReply("x ".repeat(900) + "[T1]", FACTS)).toEqual({ ok: false, why: "too_long" });
  });
  test("a time the temple did not give is refused", () => {
    expect(checkReply("అభిషేకం 5:30 గంటలకు [T1].", FACTS)).toEqual({
      ok: false,
      why: "unknown_reference",
    });
  });
});

test("daily cap", () => {
  expect(repliesLeft(0)).toBe(20);
  expect(repliesLeft(19.9)).toBe(1);
  expect(repliesLeft(25)).toBe(0);
  expect(repliesLeft(-3)).toBe(20);
});

// Live check 8 Dec 2026: these reached the model, and answers showed the JSON wrapper.
test("health and life-prediction questions never reach the model", async () => {
  const { scopeOf, REFUSALS } = await import("./sanatana-ask");
  for (const q of ["ఛాతీ నొప్పి వస్తోంది, ఏం చేయాలి?", "chest pain what to do", "జ్వరం తగ్గడానికి ఏ పూజ?", "मुझे बुखार है"])
    expect(scopeOf(q)).toBe("medicine");
  for (const q of ["నా ఉద్యోగం ఎప్పుడు వస్తుంది?", "when will I get a job", "నా పెళ్ళి ఎప్పుడు?", "मेरी शादी कब होगी"])
    expect(scopeOf(q)).toBe("personal");
  for (const q of ["గర్భగుడిలో ఏ దేవుడు?", "రామాయణం ఎవరు రాశారు?", "What are the temple timings?"]) expect(scopeOf(q)).toBe("ok");
  expect(REFUSALS.medicine.te).toContain("108");
  expect(REFUSALS.medicine.en).toContain("108");
});

test("a JSON-wrapped reply is shown as plain words", async () => {
  const { unwrapReply } = await import("./sanatana-ask");
  expect(unwrapReply('[\n  "రామాయణాన్ని వాల్మీకి మహర్షి రాశారు. [K1]"\n]')).toBe("రామాయణాన్ని వాల్మీకి మహర్షి రాశారు. [K1]");
  expect(unwrapReply('{"response": "Valmiki wrote it [K1]"}')).toBe("Valmiki wrote it [K1]");
  expect(unwrapReply('"Just text [T1]"')).toBe("Just text [T1]");
  expect(unwrapReply("Plain [T1]")).toBe("Plain [T1]");
  expect(unwrapReply("[T1] starts with a citation")).toBe("[T1] starts with a citation");
});
