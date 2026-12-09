// Gemini free-tier technical-supervisor pilot: runner (see core.mjs and docs/supervisor-channel/gemini-pilot.md).
// Reads the issue_comment event from the file GitHub provides (never from a shell string), checks every rule, makes one
// request per provider (Groq free plan first, then Gemini free tier; a local model only in a manual loopback
// evaluation), and posts ONE advisory comment. No retries, no paid path.
// DRY_RUN=1: nothing is sent to Gemini or GitHub; the model reply comes from MOCK_MODEL_REPLY and the comment is printed.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import {
  PR_NUMBER, DAILY_CAP, SYSTEM_PROMPT, budget, isAllowlistedSynthetic, buildPrompt, decide, eligible, extractSections, gateRules, renderComment, utcDay, validateDecision,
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

/** Counts every real attempt today: each non-skipped run of this workflow counts once per run_attempt (so reruns count). Fails closed on incomplete API data. */
export function countAttempts(pages, today) {
  const bad = () => new Error("attempts_incomplete");
  if (!Array.isArray(pages) || pages.length === 0) throw bad();
  let n = 0, total = null;
  const ids = new Set();
  for (const j of pages) {
    if (!j || !Array.isArray(j.workflow_runs) || !Number.isInteger(j.total_count) || j.total_count < 0) throw bad();
    if (total !== null && total !== j.total_count) throw bad(); // total changed while paging
    total = j.total_count;
    for (const r of j.workflow_runs) {
      if (!r || !Number.isInteger(r.id) || ids.has(r.id)) throw bad(); // missing or duplicate run id
      ids.add(r.id);
      if (!Number.isInteger(r.run_attempt) || r.run_attempt < 1) throw bad();
      const t = Date.parse(r.created_at);
      if (!Number.isFinite(t)) throw bad();
      if (!new Date(t).toISOString().startsWith(today)) continue;
      if (r.conclusion === "skipped") continue;
      n += r.run_attempt; // the current (in-progress) run is included; conservative: queued/in-progress runs count too
    }
  }
  if (ids.size !== total) throw bad(); // not every run was read, or more were read than reported
  return n;
}

/** Cap boundary: the count already includes the current run, so run number DAILY_CAP is allowed and DAILY_CAP+1 is stopped. */
export const attemptsAllowed = (attempts) => Number.isInteger(attempts) && attempts >= 1 && attempts <= DAILY_CAP;

async function attemptsToday() {
  const day = new Date().toISOString().slice(0, 10);
  const pages = [];
  for (let page = 1; page <= 5; page++) {
    const j = await gh(`/actions/workflows/gemini-supervisor.yml/runs?created=%3E%3D${day}&per_page=100&page=${page}`);
    pages.push(j);
    if (j.workflow_runs.length < 100) break;
  }
  return countAttempts(pages, day);
}

async function allComments() {
  const out = [];
  for (let page = 1; page <= 20; page++) {
    const batch = await gh(`/issues/${PR_NUMBER}/comments?per_page=100&page=${page}`);
    out.push(...batch.map((c) => ({ id: c.id, body: c.body ?? "", created_at: c.created_at, user: { login: c.user?.login, id: c.user?.id, type: c.user?.type } })));
    if (batch.length < 100) break;
  }
  return out;
}

/** One full review, no I/O of its own: event + existing comments + providers -> {skip} or {body}. Used by main() and the loop test. */
export async function review({ event, comments, providers, now = new Date().toISOString(), syntheticOnly = true }) {
  const el = eligible(event);
  if (!el.ok) return { skip: el.why };
  const c = event.comment;
  // Initial live phase: synthetic payloads only (regex redaction cannot guarantee confidentiality).
  if (syntheticOnly && !isAllowlistedSynthetic(c.body)) return { skip: "synthetic_only" };
  const b = budget(comments, c.id, now); // hard quota, checked before any model request
  if (!b.ok) return { skip: b.why };

  const { sections, missing } = extractSections(c.body);
  const gate = gateRules(sections, missing);
  const num = (String(c.body).split("\n", 1)[0].match(/#(\d+)/) ?? [])[1];
  const base = { commentId: c.id, reportNumber: num, day: utcDay(now), model: "none" };
  const prompt = buildPrompt(sections);
  const got = await askChain(providers, SYSTEM_PROMPT, prompt);
  if (!got.ok) return { skip: `no_model (${got.tried.join(", ")})`, prompt }; // no retry, no paid path
  base.model = `${got.provider}:${got.model}`;
  const verdict = validateDecision(got.text);
  const body = verdict.ok
    ? (() => { const d = decide(verdict.value, gate); return renderComment({ ...base, decision: d.decision, notes: d.notes, reasons: verdict.value.reasons, missing: verdict.value.missing_evidence }); })()
    : renderComment({ ...base, decision: gate.cap === "accept" ? "needs_evidence" : gate.cap, notes: gate.reasons, fallback: true });
  const usage = providers.find((p) => p.name === got.provider)?.lastUsage ?? null;
  return { body, provider: got.provider, tried: got.tried, usage, prompt };
}

async function main() {
  const event = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, "utf8"));
  const el = eligible(event);
  if (!el.ok) return log(`skip (${el.why})`);
  const syntheticOnly = dry ? false : env.GEMINI_SUPERVISOR_SYNTHETIC_ONLY !== "false"; // opt out only with "false"
  if (syntheticOnly && !isAllowlistedSynthetic(event.comment.body)) return log("skip (synthetic_only)");
  // Exactly ONE provider per eligible attempt, no fallback, and it must be SELECTED explicitly (variable SUPERVISOR_PROVIDER):
  // "groq" (needs GROQ_FREE_PLAN_CONFIRMED=true + key) or "gemini" (needs GEMINI_FREE_CONFIRMED=true + key). Nothing is chosen silently.
  const choice = env.SUPERVISOR_PROVIDER;
  const providers = dry
    ? [mockProvider({ reply: env.MOCK_MODEL_REPLY ?? null, throwKind: env.MOCK_THROW || undefined })]
    : env.MANUAL_LOCAL_EVAL === "1" && !env.GITHUB_ACTIONS && env.LOCAL_SUPERVISOR_URL
      ? [localProvider({ baseUrl: env.LOCAL_SUPERVISOR_URL, model: env.LOCAL_SUPERVISOR_MODEL })] // manual loopback evaluation only
      : choice === "groq" && env.GROQ_FREE_PLAN_CONFIRMED === "true" && env.GROQ_API_KEY
        ? [groqProvider({ apiKey: env.GROQ_API_KEY, model: env.GROQ_SUPERVISOR_MODEL, freeConfirmed: env.GROQ_FREE_PLAN_CONFIRMED })]
        : choice === "gemini" && env.GEMINI_FREE_CONFIRMED === "true" && env.GEMINI_SUPERVISOR_API_KEY
          ? [geminiProvider({ apiKey: env.GEMINI_SUPERVISOR_API_KEY, model: env.GEMINI_SUPERVISOR_MODEL })]
          : null;
  if (!providers) return log("skip (provider_not_selected)");
  const comments = dry && env.MOCK_COMMENTS ? JSON.parse(env.MOCK_COMMENTS) : await allComments();
  const attempts = dry ? Number(env.MOCK_ATTEMPTS ?? 1) : await attemptsToday(); // fails closed: a read error stops the run before any model request
  if (!attemptsAllowed(attempts)) return log(`skip (attempt_cap ${attempts}/${DAILY_CAP})`);
  const r = await review({ event, comments, providers, syntheticOnly });
  if (r.skip) return log(r.skip.startsWith("no_model") ? `${r.skip}; nothing posted` : `skip (${r.skip})`);
  if (r.usage) log(`tokens used: ${r.usage.total} (prompt ${r.usage.prompt}, completion ${r.usage.completion})`);
  if (dry) return console.log(r.body);
  await gh(`/issues/${PR_NUMBER}/comments`, { method: "POST", body: JSON.stringify({ body: r.body }), headers: { "content-type": "application/json" } });
  log("advisory posted");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch((e) => { console.error(`gemini-supervisor: failed (${String(e.message).slice(0, 60)})`); process.exitCode = 0; });
