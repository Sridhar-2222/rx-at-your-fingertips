import { describe, expect, test } from "bun:test";
import { CORE, EXTRA, INDUSTRIES, NO_CLINICAL_ADVICE, industryOf, industryOfKind, questionsFor } from "./industries";
import { canLearn, gaps, missedTopics, nextQuestion, placeAnswer, progress } from "./knowledge";
import { type PriceRule, checkRule, decide, leaksLimit, lowestAllowed } from "./negotiation";
import { confirmAnswer, parseOwnerUpdate, readBack } from "./owner-update";
import { bizExecOn, liveWords } from "./flags";

describe("industries", () => {
  test("every industry has unique question ids and all three languages", () => {
    for (const ind of INDUSTRIES) {
      const qs = questionsFor(ind);
      expect(new Set(qs.map((x) => x.id)).size).toBe(qs.length);
      for (const x of qs) for (const l of ["te", "hi", "en"] as const) expect(x.ask[l].length).toBeGreaterThan(5);
    }
  });
  test("questions only: no answers, prices or numbers are pre-filled", () => {
    for (const x of [...CORE, ...Object.values(EXTRA).flat()]) expect(/₹|\d{3,}/.test(x.ask.en)).toBe(false);
  });
  test("escalation contact is private (never public knowledge)", () => {
    expect(CORE.find((x) => x.id === "escalation")!.topic).toBeNull();
  });
  test("clinical guard covers hospitals and diagnostics", () => {
    expect(NO_CLINICAL_ADVICE).toEqual(["hospital", "diagnostic", "pharmacy"]);
  });
  test("industry from owner words", () => {
    expect(industryOf("Surya Hospital")).toBe("hospital");
    expect(industryOf("ఫంక్షన్ హాల్")).toBe("hotel");
    expect(industryOf("कोचिंग सेंटर")).toBe("education");
    expect(industryOf("tyre traders")).toBe("retail");
    expect(industryOf("xyz")).toBe("general");
    expect(industryOf("Mega Pharmacy")).toBe("pharmacy");
    expect(industryOf("మెడికల్ షాప్")).toBe("pharmacy");
  });
});

describe("training centre", () => {
  test("required gaps come first; next question in the owner's language", () => {
    const g = gaps("hospital", ["profile"]);
    const firstOptional = g.findIndex((x) => !x.required);
    expect(g.slice(firstOptional).every((x) => !x.required)).toBe(true);
    expect(nextQuestion("hospital", ["profile"], "te")!.id).toBe("address");
    expect(nextQuestion("general", questionsFor("general").map((x) => x.id), "en")).toBeNull();
  });
  test("progress counts only required questions", () => {
    expect(progress("hotel", []).ready).toBe(false);
    const req = questionsFor("hotel").filter((x) => x.required).map((x) => x.id);
    expect(progress("hotel", req)).toEqual({ percent: 100, ready: true, missingRequired: 0 });
  });
  test("customer words are never learned without owner verification", () => {
    expect(canLearn({ questionId: "faq", text: "free parking", source: "customer", verified: false })).toBe(false);
    expect(canLearn({ questionId: "faq", text: "free parking", source: "customer", verified: true })).toBe(true);
    expect(canLearn({ questionId: "faq", text: "free parking", source: "owner", verified: false })).toBe(true);
    expect(canLearn({ questionId: "faq", text: "  ", source: "owner", verified: true })).toBe(false);
  });
  test("answers go to public kb or the private store", () => {
    expect(placeAnswer("hospital", { questionId: "consult_fee", text: "₹300", source: "owner", verified: true }))
      .toEqual({ kind: "public", topic: "price", title: "consult_fee", body: "₹300" });
    expect(placeAnswer("hospital", { questionId: "escalation", text: "Ravi 98xxxx", source: "owner", verified: true })!.kind).toBe("private");
    expect(placeAnswer("hotel", { questionId: "consult_fee", text: "x", source: "owner", verified: true })).toBeNull();
  });
  test("missed questions grouped by frequency", () => {
    const m = missedTopics(["Parking?", "parking", "Do you have lift", "parking!"]);
    expect(m[0]).toEqual({ text: "Parking?", count: 3 });
  });
});

describe("negotiation", () => {
  const hall: PriceRule = { item: "Hall", standard: 50000, maxDiscountPct: 10, floor: 42000, ownerCanApproveLower: true };
  test("rule checks", () => {
    expect(checkRule(hall)).toBeNull();
    expect(checkRule({ ...hall, floor: 60000 })).toBe("floor");
    expect(lowestAllowed(hall)).toBe(45000);
  });
  test("full price accepted as a request, never a confirmed booking", () => {
    const d = decide(hall, 52000, 1, "en");
    expect(d).toMatchObject({ action: "accept", price: 50000 });
    expect(d.say).toContain("request");
  });
  test("first offer inside limits gets a counter, second is accepted", () => {
    expect(decide(hall, 46000, 1, "te")).toMatchObject({ action: "counter", price: 47500, final: false });
    expect(decide(hall, 46000, 2, "te")).toMatchObject({ action: "accept", price: 46000 });
  });
  test("below the limit: ask the owner, no promise; or final best price", () => {
    expect(decide(hall, 40000, 1, "en")).toMatchObject({ action: "owner", price: 45000 });
    expect(decide({ ...hall, ownerCanApproveLower: false }, 40000, 3, "hi")).toMatchObject({ action: "counter", price: 45000, final: true });
  });
  test("no reply ever reveals the floor, the percent or that a limit exists", () => {
    for (const l of ["te", "hi", "en"] as const)
      for (const offer of [10000, 30000, 42000, 44000, 45000, 47000, 49999, 50000, 90000])
        for (const round of [1, 2, 3])
          for (const owner of [true, false]) {
            const r = { ...hall, ownerCanApproveLower: owner };
            expect(leaksLimit(decide(r, offer, round, l).say, r, offer)).toBe(false);
          }
  });
  test("bad input is refused politely", () => {
    expect(decide(hall, Number.NaN, 1, "en").action).toBe("invalid");
  });
});

describe("owner voice update", () => {
  const today = "2026-12-07";
  test("English example from the job card", () => {
    const p = parseOwnerUpdate("Tomorrow the cardiologist is available only after 5 PM.", today);
    expect(p).toEqual({ subject: "cardiologist", date: "2026-12-08", status: "window", after: "17:00" });
    expect(readBack(p!, today, "en")).toBe("Tomorrow: cardiologist — only after 5:00 PM. Save? Yes / No");
  });
  test("Telugu", () => {
    const p = parseOwnerUpdate("రేపు కార్డియాలజిస్ట్ సాయంత్రం 5 తర్వాత మాత్రమే అందుబాటులో ఉంటారు", today);
    expect(p).toEqual({ subject: "కార్డియాలజిస్ట్", date: "2026-12-08", status: "window", after: "17:00" });
    expect(readBack(p!, today, "te")).toContain("సాయంత్రం 5:00 తర్వాత మాత్రమే");
  });
  test("Hindi", () => {
    const p = parseOwnerUpdate("कल कार्डियोलॉजिस्ट शाम 5 बजे के बाद ही मिलेंगे", today);
    expect(p).toEqual({ subject: "कार्डियोलॉजिस्ट", date: "2026-12-08", status: "window", after: "17:00" });
  });
  test("closed, before and between", () => {
    expect(parseOwnerUpdate("Dr Ravi on leave today", today)).toEqual({ subject: "Dr Ravi", date: today, status: "off" });
    expect(parseOwnerUpdate("ఈరోజు ఫంక్షన్ హాల్ సెలవు", today)).toMatchObject({ subject: "ఫంక్షన్ హాల్", status: "off" });
    expect(parseOwnerUpdate("Lab open before 11 am", today)).toMatchObject({ subject: "Lab open", before: "11:00", date: null });
    expect(parseOwnerUpdate("tomorrow OP between 10 am and 1 pm", today)).toMatchObject({ subject: "OP", after: "10:00", before: "13:00" });
  });
  test("nothing understood → null", () => {
    expect(parseOwnerUpdate("hello", today)).toBeNull();
    expect(parseOwnerUpdate("", today)).toBeNull();
  });
  test("only an authorised owner can save", () => {
    expect(confirmAnswer("అవును", true)).toBe("save");
    expect(confirmAnswer("हाँ", true)).toBe("save");
    expect(confirmAnswer("no", true)).toBe("cancel");
    expect(confirmAnswer("maybe", true)).toBe("ask");
    expect(confirmAnswer("yes", false)).toBe("refuse");
  });
});

test("feature flag is off by default", () => {
  expect(bizExecOn(undefined)).toBe(false);
  expect(bizExecOn({ VITE_BIZ_EXEC: "on" })).toBe(true);
});

test("live call words: only clean business words", () => {
  expect([...liveWords("demo, Surya ,no way,ab")]).toEqual(["demo", "surya"]);
  expect(liveWords(undefined).size).toBe(0);
});

test("database kinds map to industries", () => {
  expect(industryOfKind("clinic")).toBe("hospital");
  expect(industryOfKind("shop")).toBe("retail");
  expect(industryOfKind("pharmacy")).toBe("pharmacy");
  expect(industryOfKind("education")).toBe("education");
  expect(industryOfKind("odd")).toBe("general");
});
