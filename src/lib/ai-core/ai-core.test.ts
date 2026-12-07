import { describe, expect, test } from "bun:test";
import { parsePlan, type Plan } from "./plan";
import { applySafety, isEmergencyText, ungroundedNumbers, EMERGENCY_REPLY } from "./safety";
import { buildInstruction, PROMPT_VERSION } from "./prompt";
import { forSpeech, TTS_LANG } from "./speak";

const base = (over: Partial<Plan> = {}): Plan => ({
  lang: "te", urgency: "normal", intents: [], missing: [], reply: "సరే", tools: [], ...over,
});

describe("parsePlan", () => {
  test("drops tools outside the department allowlist", () => {
    const r = parsePlan({ lang: "en", urgency: "normal", reply: "ok", tools: [
      { tool: "create_lead", args: {} }, { tool: "request_pharmacy_quote", args: {} },
    ] }, "education");
    expect(r?.plan.tools.map((t) => t.tool)).toEqual(["create_lead"]);
    expect(r?.dropped).toEqual(["request_pharmacy_quote"]);
  });

  test("drops unknown tool names, including raw SQL-like names", () => {
    const r = parsePlan({ lang: "en", tools: [{ tool: "run_sql", args: { q: "drop table" } }] }, "patient");
    expect(r?.plan.tools).toEqual([]);
    expect(r?.dropped).toEqual(["run_sql"]);
  });

  test("write tools always need confirmation, even if the model says no", () => {
    const r = parsePlan({ lang: "en", tools: [{ tool: "create_lead", args: {}, requires_confirmation: false }] }, "business");
    expect(r?.plan.tools[0]?.requires_confirmation).toBe(true);
  });

  test("unknown urgency is treated as urgent, never normal", () => {
    expect(parsePlan({ urgency: "whenever" }, "patient")?.plan.urgency).toBe("urgent");
  });

  test("unknown language falls back to English; non-object input is rejected", () => {
    expect(parsePlan({ lang: "fr" }, "patient")?.plan.lang).toBe("en");
    expect(parsePlan("text", "patient")).toBeNull();
    expect(parsePlan(null, "patient")).toBeNull();
  });

  test("caps intents, slots and missing items", () => {
    const many = Array.from({ length: 20 }, (_, i) => ({ kind: `k${i}`, slots: { a: "x" } }));
    const r = parsePlan({ intents: many, missing: Array.from({ length: 9 }, (_, i) => `m${i}`) }, "patient");
    expect(r?.plan.intents.length).toBe(8);
    expect(r?.plan.missing.length).toBe(5);
  });
});

describe("safety rules", () => {
  test("emergency words in Telugu, Hindi and English are detected", () => {
    expect(isEmergencyText("మా అమ్మకు ఛాతీ నొప్పి వస్తోంది")).toBe(true);
    expect(isEmergencyText("सीने में दर्द हो रहा है")).toBe(true);
    expect(isEmergencyText("My father is unconscious")).toBe(true);
    expect(isEmergencyText("మందు కావాలి")).toBe(false);
  });

  test("an emergency overrides the model: only escalation, fixed emergency line, urgency emergency", () => {
    const out = applySafety(base({ lang: "hi", urgency: "normal", tools: [
      { tool: "search_pharmacies", args: {}, requires_confirmation: false },
    ] }), "सीने में दर्द", []);
    expect(out.urgency).toBe("emergency");
    expect(out.tools.map((t) => t.tool)).toEqual(["escalate_human"]);
    expect(out.reply).toBe(EMERGENCY_REPLY.hi);
  });

  test("a number with no source is replaced by a safe reply; a sourced number is kept", () => {
    const unsafe = applySafety(base({ reply: "₹450 కు దొరుకుతుంది" }), "మందు ఎంత", []);
    expect(unsafe.reply).not.toContain("450");
    const grounded = applySafety(base({ reply: "₹450 కు దొరుకుతుంది" }), "450 రూపాయల మందు", []);
    expect(grounded.reply).toContain("450");
    const fromTool = applySafety(base({ reply: "3 pharmacies" }), "near me", ["found 3 pharmacies"]);
    expect(fromTool.reply).toBe("3 pharmacies");
  });

  test("ungroundedNumbers lists only numbers missing from every source", () => {
    expect(ungroundedNumbers("12 and 40", ["12 units"])).toEqual(["40"]);
  });
});

describe("prompt and speech", () => {
  test("instruction carries the version and only the department's tools", () => {
    const text = buildInstruction("education", "en");
    expect(text).toContain(PROMPT_VERSION);
    expect(text).toContain("create_lead");
    expect(text).not.toContain("request_pharmacy_quote");
  });

  test("speech: rupee sign spelled out, markdown and links removed, capped at a sentence", () => {
    expect(forSpeech("**₹450** [Shop](https://rx-fingertip.lovable.app/x)", "en")).toBe("rupees 450 Shop");
    const long = "a".repeat(100) + ". " + "b ".repeat(200);
    const out = forSpeech(long, "te");
    expect(out.length).toBeLessThanOrEqual(280);
    expect(out.endsWith(".")).toBe(true);
  });

  test("TTS language tags for the three languages", () => {
    expect(TTS_LANG).toEqual({ te: "te-IN", hi: "hi-IN", en: "en-IN" });
  });
});
