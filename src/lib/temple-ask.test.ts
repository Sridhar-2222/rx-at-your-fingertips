import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { askFacts, makeDailyLimit, overlap, questionOk, readingFacts, templeFacts, words } from "./temple-ask";
import { buildPrompt, checkReply, scopeOf } from "./sanatana-ask";
import type { SpacePublic } from "./temple-space";

const NOW = new Date("2026-12-08T04:00:00Z");
const pub = {
  temple: { id: "11111111-1111-1111-1111-111111111111", name: "శ్రీ రామాలయం", town: "కరీంనగర్", deity: "శ్రీ రాముడు", about: "ఊరి పాత గుడి.", timings: "ఉదయం 6 నుండి 12, సాయంత్రం 5 నుండి 8", festivals: "శ్రీరామనవమి" },
  sevas: [{ id: "s", at: "2026-12-01T00:00:00Z", name: "Lakshmi" }],
  posts: [
    { id: "p1", kind: "notice", sub: null, title: "రేపు అభిషేకం", body: "అందరూ రండి", place: null, starts_at: "2026-12-09T00:30:00Z", temple: "t", temple_name: "x", going: 0, created_at: "2026-12-07T00:00:00Z" },
    { id: "p2", kind: "notice", sub: null, title: "పాత ప్రకటన", body: null, place: null, starts_at: "2026-11-01T00:30:00Z", temple: "t", temple_name: "x", going: 0, created_at: "2026-10-30T00:00:00Z" },
  ],
  live: [],
  media: [],
  stories: [{ id: "h", kind: "history", body: "1850 లో కట్టారు.", source: "ఊరి పెద్దలు" }],
} as unknown as SpacePublic;

describe("Ask the temple", () => {
  test("temple facts come only from the public page: details, history and upcoming notices", () => {
    const f = templeFacts(pub, NOW);
    const all = JSON.stringify(f);
    expect(f.map((x) => x.id)).toEqual(["T1", "T2", "T3", "T4", "S1", "P1"]);
    expect(all).toContain("ఉదయం 6 నుండి 12");
    expect(all).toContain("రేపు అభిషేకం");
    expect(all).not.toContain("పాత ప్రకటన"); // a past notice is left out
    expect(all).not.toContain("Lakshmi"); // devotees' names never go to the model
    expect(templeFacts(null)).toEqual([]);
  });
  test("reading-list facts match the question's words and stay within 12 facts in all", () => {
    expect(words("Hello, ప్రపంచం!")).toEqual(["hello", "ప్రపంచం"]);
    expect(overlap("దశావతారాలు ఏవి", "దశావతారాలు: మత్స్య, కూర్మ")).toBeGreaterThan(0);
    const k = readingFacts("ద్వాదశ జ్యోతిర్లింగాలు ఏవి", 4);
    expect(k.length).toBeGreaterThan(0);
    expect(k[0]!.source).toContain("జ్యోతిర్లింగాలు");
    expect(askFacts(pub, "జ్యోతిర్లింగాలు", NOW).length).toBeLessThanOrEqual(12);
    expect(readingFacts("zzzz qqqq", 4)).toEqual([]);
  });
  test("health, personal predictions and distress never reach the model", () => {
    expect(scopeOf("జ్వరానికి ఏ మందు వాడాలి")).toBe("medicine");
    expect(scopeOf("నా జాతకం చెప్పండి")).toBe("personal");
    expect(scopeOf("I want to die")).toBe("distress");
    expect(scopeOf("రేపు అభిషేకం ఎప్పుడు")).toBe("ok");
    const route = readFileSync("src/routes/api/temple-ask.ts", "utf8");
    expect(route.indexOf("scopeOf(question)")).toBeLessThan(route.indexOf("callBestFree("));
  });
  test("a reply is shown only when every citation is a fact we supplied", () => {
    const f = askFacts(pub, "అభిషేకం", NOW);
    expect(buildPrompt("అభిషేకం ఎప్పుడు", "te", f)).toContain("[P1]");
    expect(checkReply("రేపు ఉదయం అభిషేకం ఉంది [P1].", f).ok).toBe(true);
    expect(checkReply("రేపు అభిషేకం ఉంది.", f).ok).toBe(false); // no source
    expect(checkReply("అభిషేకం ఉంది [K9].", f).ok).toBe(false); // a source we did not give
    expect(checkReply("NO_ANSWER", f).ok).toBe(false);
  });
  test("no phone numbers or links in a question; at most 300 letters", () => {
    expect(questionOk("రేపు అభిషేకం ఎప్పుడు?")).toBe(true);
    expect(questionOk("call 98765 43210")).toBe(false);
    expect(questionOk("see https://x.y")).toBe(false);
    expect(questionOk("a".repeat(301))).toBe(false);
    expect(questionOk(" ")).toBe(false);
  });
  test("20 questions a day per person, a new count each India day", () => {
    const ok = makeDailyLimit(2);
    expect(ok("k", NOW)).toBe(true);
    expect(ok("k", NOW)).toBe(true);
    expect(ok("k", NOW)).toBe(false);
    expect(ok("other", NOW)).toBe(true);
    expect(ok("k", new Date("2026-12-09T04:00:00Z"))).toBe(true);
  });
  test("the server reads only the public temple page and the free model, never facts from the browser", () => {
    const route = readFileSync("src/routes/api/temple-ask.ts", "utf8");
    expect(route).toContain('"temple_space_public"');
    expect(route).toContain("callBestFree(");
    expect(route).not.toMatch(/body\.facts|service_role|RXF_SERVICE_KEY|anthropic|openai/i);
  });
});
