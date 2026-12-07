import { describe, expect, test } from "bun:test";
import { runTurn, extractJson } from "./turn";
import type { LibraryModule } from "./library";

const now = new Date("2026-12-07T10:00:00Z");
const reviewedCommon: LibraryModule = {
  id: "common", version: "2026.12.07.1", status: "reviewed", reviewed_by: "owner", reviewed_at: "2026-12-07",
  files: ["instructions.md"], text: "COMMON RULES",
};
const base = {
  dept: "hospital" as const, lang: "en" as const, tenant: "hosp-a", now, modules: [reviewedCommon],
  facts: [{ tenant_id: "hosp-a", topic: "fees", text: "OP consultation 300 rupees", approved: true, valid_until: null }],
  allowedTools: ["open_screen", "check_availability"] as const,
};

describe("runTurn with a stand-in model (no network, no spend)", () => {
  test("a good answer is parsed; the tool the user may not use is removed", async () => {
    const r = await runTurn({ ...base, userText: "OP fee?", call: async () => JSON.stringify({
      lang: "en", urgency: "normal", reply: "OP fee is 300 rupees.",
      tools: [{ tool: "open_screen", args: { screen: "fees" } }, { tool: "create_booking_request", args: {} }],
    }) });
    expect(r.ok).toBe(true);
    expect(r.plan.tools.map((t) => t.tool)).toEqual(["open_screen"]);
    expect(r.plan.reply).toContain("300");
    expect(r.version).toContain("common@2026.12.07.1");
  });

  test("text around the JSON is tolerated", async () => {
    const r = await runTurn({ ...base, userText: "fee", call: async () => "Here: {\"lang\":\"en\",\"urgency\":\"normal\",\"reply\":\"ok\",\"tools\":[]} done" });
    expect(r.ok).toBe(true);
  });

  test("an unreadable or failing model gives a safe escalation, never an invented answer", async () => {
    const bad = await runTurn({ ...base, userText: "fee", call: async () => "no json here" });
    expect(bad.ok).toBe(false);
    expect(bad.plan.tools[0]?.tool).toBe("escalate_human");
    const failing = await runTurn({ ...base, userText: "fee", call: async () => { throw new Error("quota"); } });
    expect(failing.ok).toBe(false);
  });

  test("an emergency is escalated even when the model says it is normal", async () => {
    const r = await runTurn({ ...base, userText: "chest pain since morning", call: async () => JSON.stringify({
      lang: "en", urgency: "normal", reply: "Book a doctor visit.", tools: [{ tool: "create_booking_request", args: {} }],
    }) });
    expect(r.plan.urgency).toBe("emergency");
    expect(r.plan.tools.map((t) => t.tool)).toEqual(["escalate_human"]);
    expect(r.plan.reply).toContain("108");
  });

  test("an invented price is replaced; a price from the organisation's facts is kept", async () => {
    const invented = await runTurn({ ...base, userText: "MRI cost?", call: async () => JSON.stringify({ lang: "en", reply: "MRI is 4500 rupees.", tools: [] }) });
    expect(invented.plan.reply).not.toContain("4500");
    const sourced = await runTurn({ ...base, userText: "OP fee?", call: async () => JSON.stringify({ lang: "en", reply: "OP is 300 rupees.", tools: [] }) });
    expect(sourced.plan.reply).toContain("300");
  });

  test("another tenant's facts cannot justify a number", async () => {
    const r = await runTurn({ ...base, facts: [{ tenant_id: "hosp-b", topic: "fees", text: "Scan 999", approved: true, valid_until: null }],
      userText: "scan?", call: async () => JSON.stringify({ lang: "en", reply: "Scan is 999.", tools: [] }) });
    expect(r.plan.reply).not.toContain("999");
  });

  test("extractJson returns null for unusable text", () => {
    expect(extractJson("nothing")).toBeNull();
  });
});
