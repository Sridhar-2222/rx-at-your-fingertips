import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { rxAiProblem, rxAiPrompt, rxAiUi, toRxLines, RX_AI_MAX_LINES } from "./rx-ai-read";

const line = (o: Record<string, unknown>) => toRxLines({ lines: [o] })[0]!;

describe("prescription AI reading: the answer is only a suggestion", () => {
  test("a clear line keeps its fields and is marked as an unverified AI suggestion", () => {
    const l = line({ raw: "Tab Dolo 650mg 1-0-1 x 5 days", medicine_name: "Dolo", strength: "650mg", formulation: "Tab", dosage: "", frequency: "1-0-1", duration: "5 days" });
    expect(l).toMatchObject({ raw_text: "Tab Dolo 650mg 1-0-1 x 5 days", medicine_name: "Dolo", strength: "650mg", formulation: "Tab", dosage: null, frequency: "1-0-1", duration: "5 days", source: "ocr" });
    expect(l.evidence.unreadable).toEqual(["dosage"]);
    expect(l.evidence.reader).toBe("google_ai");
    expect(l.field_confidence).toEqual({});
  });

  test('"?" anywhere in a field empties that whole field and lists it', () => {
    const l = line({ raw: "Tab Amlo? 5mg OD", medicine_name: "Amlo?", strength: "5mg", frequency: "?", duration: "" });
    expect(l.medicine_name).toBeNull();
    expect(l.frequency).toBeNull();
    expect(l.strength).toBe("5mg");
    expect(l.evidence.unreadable).toEqual(["medicine_name", "formulation", "dosage", "frequency", "duration"]);
  });

  test("an over-long field is dropped, never cut down", () => {
    const l = line({ raw: "x", medicine_name: "Dolo", strength: "5".repeat(41) });
    expect(l.strength).toBeNull();
    expect(l.evidence.unreadable).toContain("strength");
  });

  test("a name needs at least 3 letters", () => {
    expect(line({ raw: "T1 5mg", medicine_name: "T1" }).medicine_name).toBeNull();
    expect(line({ raw: "పారాసిటమాల్ 650", medicine_name: "పారాసిటమాల్" }).medicine_name).toBe("పారాసిటమాల్");
  });

  test("non-text values, empty lines and junk are ignored", () => {
    expect(toRxLines({})).toEqual([]);
    expect(toRxLines({ lines: "Dolo" })).toEqual([]);
    expect(toRxLines({ lines: [null, 5, [], { raw: "", medicine_name: "?" }, { medicine_name: 650 }] })).toEqual([]);
  });

  test("raw text falls back to the readable fields and is capped", () => {
    expect(line({ medicine_name: "Dolo", strength: "650mg" }).raw_text).toBe("Dolo 650mg");
    expect(line({ raw: "a".repeat(400), medicine_name: "Dolo" }).raw_text.length).toBe(300);
  });

  test("at most 60 lines", () => {
    const many = Array.from({ length: 80 }, (_, i) => ({ raw: `Tab Dolo ${i}`, medicine_name: "Dolo" }));
    expect(toRxLines({ lines: many }).length).toBe(RX_AI_MAX_LINES);
  });
});

describe("prompt and texts", () => {
  test("the prompt forbids guessing and asks to leave the patient's details out", () => {
    const p = rxAiPrompt();
    expect(p).toContain("NEVER guess");
    expect(p).toContain('"?"');
    expect(p).toContain("patient's name");
    expect(p).toContain("ONLY one JSON object");
  });

  test("the consent names Google and the done message asks for a check", () => {
    expect(rxAiUi.consent.en).toContain("Google");
    expect(rxAiUi.consent.te).toContain("Google");
    expect(rxAiUi.done.en).toContain("confirm");
    for (const v of Object.values(rxAiUi)) { expect(v.en.length).toBeGreaterThan(0); expect(v.te.length).toBeGreaterThan(0); }
  });

  test("each failure has its own plain message", () => {
    expect(rxAiProblem("not_configured")).toBe(rxAiUi.notSetUp);
    expect(rxAiProblem("quota")).toBe(rxAiUi.quota);
    expect(rxAiProblem("bad_input")).toBe(rxAiUi.photosOnly);
    expect(rxAiProblem("timeout")).toBe(rxAiUi.failed);
    expect(rxAiProblem(undefined)).toBe(rxAiUi.failed);
  });
});

describe("the server route keeps the rules", () => {
  const src = readFileSync(new URL("../routes/api/rx-read.ts", import.meta.url), "utf8");
  test("acts as the caller, needs consent, Google's free chain only", () => {
    expect(src).toContain("userClient(request)");
    expect(src).toContain("body.consent !== true");
    expect(src).toContain("callBestFree(");
    expect(src).not.toMatch(/service_role|RXF_SERVICE_KEY|OPENAI|ANTHROPIC|LOVABLE_API_KEY/);
  });
  test("the screen asks for the patient's agreement before calling it", () => {
    const page = readFileSync(new URL("../routes/_authenticated/rx-reading.tsx", import.meta.url), "utf8");
    expect(page).toContain("rxAiUi.consent");
    expect(page).toContain("if (!aiOk)");
    expect(page).toContain('source: "ocr"');
  });
});
