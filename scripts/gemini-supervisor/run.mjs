// Gemini free-tier technical-supervisor pilot: runner (see core.mjs and docs/supervisor-channel/gemini-pilot.md).
// Reads the issue_comment event from the file GitHub provides (never from a shell string), checks every rule, makes one
// request per provider (Gemini free tier first; a local model only if LOCAL_SUPERVISOR_URL is set and Gemini is
// unavailable), and posts ONE advisory comment. No retries, no paid path.
// DRY_RUN=1: nothing is sent to Gemini or GitHub; the model reply comes from MOCK_MODEL_REPLY and the comment is printed.
import { readFileSync } from "node:fs";
import {
  PR_NUMBER, SYSTEM_PROMPT, budget, buildPrompt, decide, eligible, extractSections, gateRules, renderComment, utcDay, validateDecision,
} from "./core.mjs";
import { askChain, geminiProvider, groqProvider, localProvider, mockProvider } from "./providers.mjs";

const env = process.env;
const dry = env.DRY_RUN === "1";
const log = (m) => console.log(`gemini-supervisor: ${m}`);

async function gh(path, init = {}) {
  const r = await fetch(`https://api.github.com/repos/${env.GITHUB_REPOSITORY}${path}`, {
    ...init,
    headers: { authorization: `Bearer ${env.GITHUB_TOKEN}`, accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28", ...(init.headers ?? {}) },
    signal: AbortSignal.timeout(20000),
  });
  if (!r.ok) throw new Error(`github ${r.status}`);
  return r.json();
}

async function allComments() {
  const out = [];
  for (let page = 1; page <= 20; page++) {
    const batch = await gh(`/issues/${PR_NUMBER}/comments?per_page=100&page=${page}`);
    out.push(...batch.map((c) => ({ id: c.id, body: c.body ?? "", created_at: c.created_at })));
    if (batch.length < 100) break;
  }
  return out;
}

async function main() {
  const event = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, "utf8"));
  const el = eligible(event);
  if (!el.ok) return log(`skip (${el.why})`);
  const c = event.comment;
  // Initial live phase: synthetic payloads only (regex redaction cannot guarantee confidentiality). Opt out only by setting the variable to "false".
  if (!dry && env.GEMINI_SUPERVISOR_SYNTHETIC_ONLY !== "false" && !String(c.body).includes("[SYNTHETIC-TEST]")) return log("skip (synthetic_only)");
  const now = new Date().toISOString();
  const comments = dry && env.MOCK_COMMENTS ? JSON.parse(env.MOCK_COMMENTS) : await allComments();
  const b = budget(comments, c.id, now);
  if (!b.ok) return log(`skip (${b.why})`);

  const { sections, missing } = extractSections(c.body);
  const gate = gateRules(sections, missing);
  const num = (String(c.body).split("\n", 1)[0].match(/#(\d+)/) ?? [])[1];
  const base = { commentId: c.id, reportNumber: num, day: utcDay(now), model: "none" };

  const providers = dry
    ? [mockProvider({ reply: env.MOCK_MODEL_REPLY ?? null, throwKind: env.MOCK_THROW || undefined })]
    : [
        groqProvider({ apiKey: env.GROQ_API_KEY, model: env.GROQ_SUPERVISOR_MODEL, freeConfirmed: env.GROQ_FREE_PLAN_CONFIRMED }),
        geminiProvider({ apiKey: env.GEMINI_SUPERVISOR_API_KEY, model: env.GEMINI_SUPERVISOR_MODEL }),
        // Local provider: manual loopback evaluation only, never from hosted Actions, never automatic fallback.
        ...(env.MANUAL_LOCAL_EVAL === "1" && !env.GITHUB_ACTIONS && env.LOCAL_SUPERVISOR_URL ? [localProvider({ baseUrl: env.LOCAL_SUPERVISOR_URL, model: env.LOCAL_SUPERVISOR_MODEL })] : []),
      ];
  const got = await askChain(providers, SYSTEM_PROMPT, buildPrompt(sections));
  if (!got.ok) return log(`no model available (${got.tried.join(", ")}); nothing posted`); // no retry, no paid path
  base.model = `${got.provider}:${got.model}`;
  const verdict = validateDecision(got.text);
  const body = verdict.ok
    ? (() => { const d = decide(verdict.value, gate); return renderComment({ ...base, decision: d.decision, notes: d.notes, reasons: verdict.value.reasons, missing: verdict.value.missing_evidence }); })()
    : renderComment({ ...base, decision: gate.cap === "accept" ? "needs_evidence" : gate.cap, notes: gate.reasons, fallback: true });

  if (dry) return console.log(body);
  await gh(`/issues/${PR_NUMBER}/comments`, { method: "POST", body: JSON.stringify({ body }), headers: { "content-type": "application/json" } });
  log("advisory posted");
}

main().catch((e) => { console.error(`gemini-supervisor: failed (${String(e.message).slice(0, 60)})`); process.exitCode = 0; });
