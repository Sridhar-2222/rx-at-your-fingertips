// Minimal SYNTHETIC smoke test for the Groq adapter: one request, fixed harmless text, prints only pass/fail and the model name.
// Never prints the key or the reply body. Runs only when GROQ_FREE_PLAN_CONFIRMED=true and GROQ_SUPERVISOR_MODEL is set.
import { groqProvider } from "./providers.mjs";
import { validateDecision } from "./core.mjs";
const p = groqProvider({ apiKey: process.env.GROQ_API_KEY, model: process.env.GROQ_SUPERVISOR_MODEL, freeConfirmed: process.env.GROQ_FREE_PLAN_CONFIRMED });
try {
  const t = await p.ask('Reply with JSON only: {"decision":"needs_evidence","live_claims_flagged":false,"reasons":["synthetic smoke test"],"missing_evidence":["none"]}', "SYNTHETIC TEST. Contains no real data. Reply as instructed.");
  const v = validateDecision(t);
  console.log(`groq smoke: reachable, model=${p.model}, schema ${v.ok ? "valid" : "invalid (" + v.why + ")"}`);
} catch (e) { console.log(`groq smoke: failed (${e.kind ?? "error"}: ${e.message})`); process.exitCode = 1; }
