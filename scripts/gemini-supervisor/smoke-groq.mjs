// LIVE synthetic smoke test of the automatic exchange: a fixed SYNTHETIC Claude report goes through the real runner logic
// (review()) to the real Groq API once, and the result is printed here only (never posted to GitHub).
// Prints: reachable or not, model, advisory decision, token counts. Never the key, the prompt or the model's own words.
// Refuses unless GROQ_FREE_PLAN_CONFIRMED=true (owner confirmed the Groq organisation is on the free plan, no billing).
import { groqProvider } from "./providers.mjs";
import { review } from "./run.mjs";

const body = [
  "[CLAUDE→SUPERVISOR] #0 [SYNTHETIC-TEST]",
  "",
  "**Implementation status:** synthetic smoke test; a made-up feature was built on a test branch. Contains no real data.",
  "",
  "**Evidence**",
  "- made-up unit test run: 12 pass, 0 fail",
  "",
  "**Blockers:** none (synthetic).",
  "",
  "**Pending work:** No real device test; this is only a connectivity check.",
].join("\n");
const event = { action: "created", issue: { number: 743, pull_request: {} }, comment: { id: 1, body, user: { login: "Sridhar-2222", id: 326398722, type: "User" } } };
const p = groqProvider({ apiKey: process.env.GROQ_API_KEY, model: process.env.GROQ_SUPERVISOR_MODEL, freeConfirmed: process.env.GROQ_FREE_PLAN_CONFIRMED });
const r = await review({ event, comments: [], providers: [p] });
if (r.skip) {
  console.log(`groq smoke: FAILED (${r.skip})`);
  process.exitCode = 1;
} else {
  const decision = (r.body.match(/\*\*Advisory decision:\*\* `([a-z_]+)`/) ?? [])[1];
  const usable = !r.body.includes("deterministic checks only");
  console.log(`groq smoke: reachable, model=${p.model}, reply ${usable ? "valid JSON decision" : "NOT usable (fallback)"}, advisory=${decision}`);
  if (r.usage) console.log(`groq smoke: tokens ${r.usage.total} (prompt ${r.usage.prompt}, completion ${r.usage.completion})`);
  process.exitCode = usable ? 0 : 1;
}
