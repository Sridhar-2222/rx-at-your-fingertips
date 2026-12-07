// One conversation turn, end to end, with the model call injected (so it can be tested with no model and no spend):
// composeInstruction -> model -> parsePlan -> applySafety. Nothing here is deployed or connected to a route yet.
import { composeInstruction, type LibraryModule, type VerifiedFact } from "./library";
import { parsePlan, type Dept, type Lang, type Plan, type ToolName } from "./plan";
import { applySafety } from "./safety";

export type TurnInput = {
  dept: Dept;
  lang: Lang;
  tenant: string;
  now: Date;
  userText: string;
  modules: LibraryModule[];
  facts: VerifiedFact[];
  allowedTools: readonly ToolName[];
  /** The model call. Returns the raw text; must not throw on bad output (a bad answer becomes a safe plan). */
  call: (instruction: string, userText: string) => Promise<string>;
};

export type TurnResult = {
  plan: Plan;
  version: string;
  dropped: string[];
  ok: boolean;
  ms: number;
};

const SAFE_PLAN = (lang: Lang): Plan => ({
  lang,
  urgency: "urgent",
  intents: [],
  missing: [],
  reply: lang === "te" ? "మీ అభ్యర్థనను సిబ్బందికి పంపుతున్నాం." : lang === "hi" ? "आपका अनुरोध स्टाफ को भेजा जा रहा है।" : "I am passing your request to our staff.",
  tools: [{ tool: "escalate_human", args: { reason: "unreadable_model_answer" }, requires_confirmation: false }],
});

/** Parse a raw model answer that may contain text around the JSON. */
export function extractJson(raw: string): unknown {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try { return JSON.parse(raw.slice(start, end + 1)); } catch { return null; }
}

export async function runTurn(input: TurnInput): Promise<TurnResult> {
  const t0 = Date.now();
  const composed = composeInstruction({
    dept: input.dept, lang: input.lang, tenant: input.tenant, now: input.now,
    modules: input.modules, facts: input.facts, allowedTools: input.allowedTools,
  });
  let raw = "";
  try {
    raw = await input.call(composed.text, input.userText);
  } catch {
    raw = "";
  }
  const parsed = parsePlan(extractJson(raw), input.dept);
  const base = parsed ? parsed.plan : SAFE_PLAN(input.lang);
  // Only tools the user may use this turn survive, even if the model asked for others.
  // Escalation to a human is always allowed: it is the safety exit and never needs extra rights.
  const allowed = new Set<ToolName>([...composed.tools, "escalate_human"]);
  const withRights: Plan = { ...base, tools: base.tools.filter((t) => allowed.has(t.tool)) };
  const sources = facts(input.facts, input.tenant);
  const plan = applySafety(withRights, input.userText, sources);
  return {
    plan,
    version: composed.version,
    dropped: parsed ? parsed.dropped : ["unreadable_answer"],
    ok: parsed !== null && raw !== "",
    ms: Date.now() - t0,
  };
}

/** The organisation's own fact texts, used as sources for the number check. */
function facts(all: VerifiedFact[], tenant: string): string[] {
  return all.filter((f) => f.tenant_id === tenant && f.approved).map((f) => f.text);
}
