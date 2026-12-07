// Shared AI plan format for Bharosa AI (issues #672 Personal AI, #673 voice engine, #674 Business Executive).
// One format for every department. The model proposes a plan; this file decides what is allowed.
// Pure logic: no network, no database. Version of this contract: PLAN_VERSION.

export const PLAN_VERSION = "plan-2026-12-07.1";

export const LANGS = ["te", "hi", "en"] as const;
export type Lang = (typeof LANGS)[number];

export const DEPTS = ["patient", "hospital", "function_hall", "education", "business"] as const;
export type Dept = (typeof DEPTS)[number];

export const URGENCY = ["emergency", "urgent", "normal"] as const;
export type Urgency = (typeof URGENCY)[number];

/** Every action the AI may propose. Each one must exist in the backend before it is used (see docs). */
export const TOOLS = [
  "open_screen",
  "search_pharmacies",
  "request_pharmacy_quote",
  "check_availability",
  "create_booking_request",
  "create_lead",
  "escalate_human",
] as const;
export type ToolName = (typeof TOOLS)[number];

/** Tools that change something for a person. They always need a confirmation tap. */
export const WRITE_TOOLS: ReadonlySet<ToolName> = new Set<ToolName>([
  "request_pharmacy_quote",
  "create_booking_request",
  "create_lead",
]);

/** Allowlist per department. A tool not listed here is dropped, whatever the model says. */
export const DEPT_TOOLS: Record<Dept, readonly ToolName[]> = {
  patient: ["open_screen", "search_pharmacies", "request_pharmacy_quote", "escalate_human"],
  hospital: ["open_screen", "check_availability", "create_booking_request", "escalate_human"],
  function_hall: ["open_screen", "check_availability", "create_booking_request", "create_lead", "escalate_human"],
  education: ["open_screen", "create_lead", "escalate_human"],
  business: ["open_screen", "check_availability", "create_lead", "create_booking_request", "escalate_human"],
};

export type ToolCall = {
  tool: ToolName;
  args: Record<string, string | number | boolean>;
  requires_confirmation: boolean;
};

export type Intent = { kind: string; slots: Record<string, string> };

export type Plan = {
  lang: Lang;
  urgency: Urgency;
  intents: Intent[];
  /** Details still needed before an action can run. The AI asks only for these. */
  missing: string[];
  /** Short reply to be spoken and shown. Must not claim any action happened. */
  reply: string;
  tools: ToolCall[];
};

export type ParseResult = { plan: Plan; dropped: string[] };

const str = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

/**
 * Strict clean-up of the model's JSON answer. Unknown fields are ignored, unknown tools are dropped,
 * write tools are forced to need confirmation, and anything unreadable becomes a safe default.
 */
export function parsePlan(raw: unknown, dept: Dept): ParseResult | null {
  if (!raw || typeof raw !== "object") return null;
  const o: Record<string, unknown> = raw as Record<string, unknown>;
  const dropped: string[] = [];

  const langRaw = str(o["lang"], 8);
  const lang: Lang = (LANGS as readonly string[]).includes(langRaw) ? (langRaw as Lang) : "en";
  // Unknown urgency is treated as urgent, never as normal (the safer reading).
  const urgencyRaw = str(o["urgency"], 12);
  const urgency: Urgency = (URGENCY as readonly string[]).includes(urgencyRaw) ? (urgencyRaw as Urgency) : "urgent";

  const intents: Intent[] = [];
  const rawIntents = Array.isArray(o["intents"]) ? (o["intents"] as unknown[]) : [];
  for (const item of rawIntents.slice(0, 8)) {
    if (!item || typeof item !== "object") continue;
    const it: Record<string, unknown> = item as Record<string, unknown>;
    const kind = str(it["kind"], 40);
    if (!kind) continue;
    const slots: Record<string, string> = {};
    const rawSlots = it["slots"];
    if (rawSlots && typeof rawSlots === "object") {
      for (const [k, v] of Object.entries(rawSlots as Record<string, unknown>).slice(0, 12)) {
        const val = str(v, 120);
        if (val) slots[str(k, 30)] = val;
      }
    }
    intents.push({ kind, slots });
  }

  const rawMissing = Array.isArray(o["missing"]) ? (o["missing"] as unknown[]) : [];
  const missing = rawMissing.map((m) => str(m, 60)).filter(Boolean).slice(0, 5);
  const reply = str(o["reply"], 400);

  const tools: ToolCall[] = [];
  const rawTools = Array.isArray(o["tools"]) ? (o["tools"] as unknown[]) : [];
  for (const item of rawTools.slice(0, 4)) {
    if (!item || typeof item !== "object") continue;
    const t: Record<string, unknown> = item as Record<string, unknown>;
    const name = str(t["tool"], 40);
    if (!(TOOLS as readonly string[]).includes(name) || !DEPT_TOOLS[dept].includes(name as ToolName)) {
      dropped.push(name || "(empty)");
      continue;
    }
    const args: Record<string, string | number | boolean> = {};
    const rawArgs = t["args"];
    if (rawArgs && typeof rawArgs === "object") {
      for (const [k, v] of Object.entries(rawArgs as Record<string, unknown>).slice(0, 10)) {
        if (typeof v === "string") args[str(k, 30)] = str(v, 120);
        else if (typeof v === "number" && Number.isFinite(v)) args[str(k, 30)] = v;
        else if (typeof v === "boolean") args[str(k, 30)] = v;
      }
    }
    const write = WRITE_TOOLS.has(name as ToolName);
    tools.push({ tool: name as ToolName, args, requires_confirmation: write || t["requires_confirmation"] === true });
  }

  return { plan: { lang, urgency, intents, missing, reply, tools }, dropped };
}
