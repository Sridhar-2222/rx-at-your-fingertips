// Gemini free-tier technical-supervisor pilot: runner (see core.mjs and docs/supervisor-channel/gemini-pilot.md).
// Reads the issue_comment event from the file GitHub provides (never from a shell string), checks every rule, makes AT
// MOST ONE free-tier Gemini request, and posts ONE advisory comment. No retries, no fallback model, no paid path.
// DRY_RUN=1: nothing is sent to Gemini or GitHub; the model reply comes from MOCK_MODEL_REPLY and the comment is printed.
import { readFileSync } from "node:fs";
import {
  PR_NUMBER, SYSTEM_PROMPT, budget, buildPrompt, decide, eligible, extractSections, gateRules, renderComment, utcDay, validateDecision,
} from "./core.mjs";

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

async function askGemini(prompt) {
  if (dry) return env.MOCK_MODEL_REPLY ?? null;
  const model = env.GEMINI_SUPERVISOR_MODEL;
  if (!model || !/^[A-Za-z0-9._-]+$/.test(model)) throw new Error("model_not_set");
  if (!env.GEMINI_SUPERVISOR_API_KEY) throw new Error("key_not_set");
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": env.GEMINI_SUPERVISOR_API_KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: "application/json", temperature: 0, maxOutputTokens: 600 },
    }),
    signal: AbortSignal.timeout(25000),
  });
  if (!r.ok) throw new Error(`gemini ${r.status}`); // 429/5xx: stop quietly, no retry, no other model
  const j = await r.json();
  return j?.candidates?.[0]?.content?.parts?.[0]?.text ?? null;
}

async function main() {
  const event = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, "utf8"));
  const el = eligible(event);
  if (!el.ok) return log(`skip (${el.why})`);
  const c = event.comment;
  const now = new Date().toISOString();
  const comments = dry && env.MOCK_COMMENTS ? JSON.parse(env.MOCK_COMMENTS) : await allComments();
  const b = budget(comments, c.id, now);
  if (!b.ok) return log(`skip (${b.why})`);

  const { sections, missing } = extractSections(c.body);
  const gate = gateRules(sections, missing);
  const num = (String(c.body).split("\n", 1)[0].match(/#(\d+)/) ?? [])[1];
  const base = { commentId: c.id, reportNumber: num, day: utcDay(now), model: dry ? "dry-run" : env.GEMINI_SUPERVISOR_MODEL };

  let verdict = null;
  try {
    verdict = validateDecision(await askGemini(buildPrompt(sections)));
  } catch (e) {
    log(`model unavailable: ${String(e.message).slice(0, 40)}`);
    return; // nothing posted; no retry. The supervisor continues without the advisory.
  }
  const body = verdict?.ok
    ? (() => { const d = decide(verdict.value, gate); return renderComment({ ...base, decision: d.decision, notes: d.notes, reasons: verdict.value.reasons, missing: verdict.value.missing_evidence }); })()
    : renderComment({ ...base, decision: gate.cap === "accept" ? "needs_evidence" : gate.cap, notes: gate.reasons, fallback: true });

  if (dry) return console.log(body);
  await gh(`/issues/${PR_NUMBER}/comments`, { method: "POST", body: JSON.stringify({ body }), headers: { "content-type": "application/json" } });
  log("advisory posted");
}

main().catch((e) => { console.error(`gemini-supervisor: failed (${String(e.message).slice(0, 60)})`); process.exitCode = 0; });
