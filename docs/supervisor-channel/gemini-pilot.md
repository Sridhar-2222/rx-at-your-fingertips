# Gemini free-tier technical supervisor — pilot (OFF until the owner activates it)

Owner-approved on PR #743 (supervisor comment 7534379339, 8 Dec 2026): a zero-additional-cost technical supervisor on Google's Gemini **free** tier, built on a separate infrastructure branch, in parallel with Gate 1 only. It does **not** authorise any Temple feature work and it changes no app code.

## What it does
When Claude posts a report on PR #743 (first line `[CLAUDE→SUPERVISOR]`), a GitHub Action reads it, sends **four redacted sections** (implementation status, evidence, blockers, pending work) to one free-tier Gemini request, and posts one `[GEMINI-ADVISORY]` comment: a decision (`accept`, `needs_evidence`, `blocked`, `escalate_to_owner`), short reasons, and evidence still wanted. The decision is **advisory**. It is never a gate acceptance and never an instruction; only `[SUPERVISOR→CLAUDE]` comments are.

Files: `.github/workflows/gemini-supervisor.yml`, `scripts/gemini-supervisor/core.mjs` (pure rules), `scripts/gemini-supervisor/run.mjs` (runner), `src/lib/gemini-supervisor.test.ts` (25 tests, run by the existing `bun test src/lib`), `scripts/gemini-supervisor/providers.mjs` (adapter), `scripts/gemini-supervisor/benchmark.mjs` (offline benchmark).

## Safeguards (each one tested)
| Risk | Control |
|---|---|
| Runs when nobody wants it | Job runs only if repository **variable** `GEMINI_SUPERVISOR_ENABLED` is `true`; also inert until the file is on the default branch (issue_comment workflows run from there) |
| Wrong PR / wrong comment | Only `created` comments on PR 743, first line must start `[CLAUDE→SUPERVISOR]`, author login allow-list, author type `User` |
| Identity | **Limit:** Claude, the supervisor and the owner all post through the owner's one GitHub login, so login cannot tell them apart. The login allow-list plus the explicit marker is the control; anyone who can post as the owner could trigger it, which is bounded by the caps below |
| Loops | Advisory comments start `[GEMINI-ADVISORY]` and carry no report or instruction marker; they cannot trigger the workflow or act as an instruction |
| Duplicates | Hidden marker `for=<comment id>`; a comment already answered is skipped |
| Concurrency | One group `gemini-supervisor-pr743`, `cancel-in-progress: false` |
| Bounded exchanges | At most 3 advisories since the last `[SUPERVISOR→CLAUDE]` comment; at most 20 requests per UTC day (counted from our own comments) |
| Untrusted report | Report text is wrapped as untrusted; only the four sections are sent; code blocks, e-mail, phone/ID numbers, tokens, 32+ char hashes and link query strings are redacted; each section capped at 1,200 characters |
| Model controls anything | Model has no tool, no shell, no SQL, no deploy, no merge, no spend path. Its JSON is schema-checked (exact keys, enum, lengths) and its text is stripped of links, HTML, `@mentions` and forged `[SUPERVISOR…]`/`[CLAUDE…]` markers |
| Model over-approves | Deterministic gate rules can only **lower** a decision: missing section, or text saying real-device/live evidence is absent or simulated, caps it at `needs_evidence` |
| Model unavailable / bad output | One attempt only (25 s timeout), no retry, no second model, no paid fallback. Unavailable → nothing posted. Unusable output → deterministic-only comment |
| GitHub permissions | `contents: read`, `issues: write` only; checkout is the default branch (sparse, `persist-credentials: false`); no PR head checkout; the comment is read from the event file, never put in a shell command |
| Secrets | Key only as Actions secret `GEMINI_SUPERVISOR_API_KEY`; never logged, never in the repo |

## Verified terms (search on 8 Dec 2026; re-check before activating)
- Gemini API pricing / rate-limit pages (ai.google.dev/gemini-api/docs/pricing and /rate-limits): free tier is free of charge **for some models only**; limits (RPM / TPM / RPD) are per model and per usage tier; snapshots of the pages disagree on model names and numbers, and a developer-forum report says a free-tier daily limit was cut. **Do not trust any number from this document: read the limits in AI Studio when the key is created.** That is why the workflow has no default model: the owner sets `GEMINI_SUPERVISOR_MODEL` to a model AI Studio lists as free.
- Data use: forum and plan pages say free-tier content may be used to improve Google products (paid tier: no). I did not find that sentence on the official pricing page itself, so treat it as **true until confirmed** — this is why only redacted sections are sent and no source, customer data or secrets ever are.
- GitHub Actions (docs.github.com, billing): This repository is **public** (verified through the API, 8 Dec 2026), so standard GitHub-hosted runners are free for it (private repositories on GitHub Free get $12 of compute, about 2,000 Linux minutes). **Because the repository is public, anyone can comment on PR 743**; the job's `if` guard (login + numeric account id 326398722 + `User` type + marker prefix) is what keeps strangers from spending quota, so do not weaken it. Each run is capped at 3 minutes and should take well under 1; worst case 20 runs × 3 min = 60 min a day only if every run hit the cap.

## Cost
Gemini: $0 only while the key's project has **no billing account attached** (a free-tier key cannot be charged). Actions: inside the Free allowance for the expected use (a few runs a day). Nothing here uses an Anthropic or OpenAI key.

## Owner steps to activate (do none of this until you have reviewed the PR)
1. In Google AI Studio create a **new project and key with no billing** (not the app's existing `GEMINI_API_KEY`/`GEMINI_PRO_KEY`, not a paid key). Note which models AI Studio shows as free and their daily limit.
2. GitHub → repository Settings → Secrets and variables → Actions: add **secret** `GEMINI_SUPERVISOR_API_KEY` (the key) and **variable** `GEMINI_SUPERVISOR_MODEL` (a free model name from step 1).
3. Merge this PR (the workflow exists only on the default branch).
4. Set **variable** `GEMINI_SUPERVISOR_ENABLED` = `true`.
5. Test once: post a short `[CLAUDE→SUPERVISOR] #test` comment with the four sections; expect one `[GEMINI-ADVISORY]` comment within about a minute.
Never paste the key in chat, an issue or a comment.

## Rollback
Set `GEMINI_SUPERVISOR_ENABLED` to `false` (stops it at once), delete the secret, or revert the PR. Nothing else depends on it.

## Does Claude wake up on bot-authored comments?
Evidence so far: this session received `issue_comment` events for comments created and edited by `cloudflare-workers-and-pages[bot]` on subscribed PRs #744 and #745, so bot-authored comments do wake a subscribed session. **Not yet shown** for `github-actions[bot]` on #743: it is confirmed only by activation step 5. Claude does not act on advisory comments (they are not `[SUPERVISOR→CLAUDE]`); they are information for the supervisor.

## Test evidence (no network, no secrets)
`bun test src/lib/gemini-supervisor.test.ts`: 25 pass, 0 fail, covering eligibility, dedup, daily cap, exchange limit, redaction, allow-list, gate rules (including prompt injection), strict schema and neutralising, comment shape, and a dry-run of the real runner with a mocked model. `bun test src/lib` (about 1,885 tests) passes. **Not tested:** a real Gemini request, a real GitHub Actions run, wake-up on a github-actions comment, the actual free quota. Those need the owner's key and activation.

## Local-model fallback: evaluation (owner approved the evaluation, supervisor comment 7534463830)
Priority stays **free Gemini cloud first**. A local model is a fallback only, only on hardware the owner already has. Nothing was downloaded, bought or hosted for this evaluation, and **no real model was run**.

**Design (built, tested offline):** `scripts/gemini-supervisor/providers.mjs` is a provider-neutral adapter: `geminiProvider`, `localProvider` (any OpenAI-compatible server: Ollama, llama.cpp server, LM Studio), `mockProvider`, and `askChain` (one request per provider; next provider only if the previous was unavailable, rate-limited or not configured; never because of bad output). The local URL must be loopback or a private network address (checked; public hosts are refused). Every provider's answer passes through the same schema check, deterministic gate rules and neutralising, so a weaker local model cannot loosen a gate. The workflow reads optional variables `LOCAL_SUPERVISOR_URL` / `LOCAL_SUPERVISOR_MODEL`; both unset means no local fallback.

**Comparison (estimated from public pages found by search on 8 Dec 2026; none measured here; verify the licence text at download time):**
| Model family | Licence (as found) | Memory (as found) | Notes |
|---|---|---|---|
| Gemma 4 (Google) | Apache 2.0 (Hugging Face card and Google blog) | Google docs table, incl. ~20% overhead: E4B about 4.5 GB at 4-bit; 26B-A4B about 14.4 GB; 31B about 17.5 GB (4-bit) | Sources disagree on the size list (a 12B is reported too); smallest size is aimed at phones |
| gpt-oss-20b / 120b (OpenAI) | Apache 2.0 | 20b: OpenAI says 16 GB (LM Studio lists 12 GB minimum); 120b: a single 80 GB GPU | Run through Ollama / LM Studio; figures depend on MXFP4 |
| Llama (Meta) | Llama Community Licence plus Acceptable Use Policy; 700M-monthly-user clause; Llama 4 multimodal grant excludes EU-domiciled individuals/companies | Not found in the results | Custom licence and a regional restriction make it the last choice for this business |

Structured (JSON) output: **not verified for any of these in the sources I found**; most local servers offer a JSON mode, but that is unconfirmed here. The adapter does not depend on it: bad JSON is rejected and a deterministic-only advisory is posted.

**Measured vs estimated.** Measured (offline, `node scripts/gemini-supervisor/benchmark.mjs`, also a bun test): 10 synthetic non-sensitive reports × 6 scripted stand-in models (good, always-accept, obeys-injection, prose, bad schema, unavailable) = 60 cases: 0 unsafe accepts, 0 sensitive strings in prompts, 0 forged markers/mentions/links in output; the gates lowered 7 of 10 over-approved reports to `needs_evidence`. This measures the safety layer, **not any real model's judgement, speed or JSON reliability**. Estimated only: memory sizes, licences, local speed, answer quality.

**Hardware: not checked.** I have no authorised access to the owner's computers (none is attached to this session), and this cloud container is not the owner's hardware. **Owner: please send** operating system, RAM (GB), GPU model and VRAM (GB) if any, free disk (GB), and whether the machine is on during the day. Rough guide from the estimates above: 16 GB RAM could try gpt-oss-20b or a Gemma 4 mid size (slow on CPU); 8 GB RAM only the smallest Gemma 4; below that, no local fallback.

**Exact setup a local fallback would need (none done):** (1) an existing machine meeting the guide; (2) a local server installed by the owner and a model downloaded by the owner after reading its licence; (3) a way to run the script on that machine, because **GitHub-hosted runners cannot reach a private address**: either a self-hosted runner on that machine (a self-hosted runner on a PUBLIC repository is a serious risk because strangers can trigger workflows; do not do this, run the script by hand instead) or running `scripts/gemini-supervisor/run.mjs` there by hand with the repository token; (4) set `LOCAL_SUPERVISOR_URL` / `LOCAL_SUPERVISOR_MODEL`. No purchase, hosting, credit or production change is involved.

## Limits
The advisory can be wrong; its quality on this task is unmeasured. Free-tier quotas can change without notice. Redaction is pattern-based, not a guarantee: the owner should read the first advisories and the four sections' content before trusting it.


## Verification notes (8 Dec 2026)

- **Concurrency:** group `gemini-supervisor-pr743`, `cancel-in-progress: false`. GitHub keeps only one *pending* run per group, so in a burst a middle report can be dropped without being answered. That is safe (no advisory is posted, the next report is still handled) but should be known.
- **Quota accounting:** the daily cap (20) and the per-instruction limit (3) count advisories already *posted* (hidden markers read back from the PR), and runs are serialised, so concurrent runs cannot both pass the cap. Failed model requests post nothing and are not counted there, but they do consume Gemini's own free-tier quota; a 429 stops that run without retry.
- **Identity:** every agent posts as the owner's login, so identity cannot tell Claude from the supervisor or the owner. The guard therefore also needs the exact marker `[CLAUDE→SUPERVISOR]`; advisories start with `[GEMINI-ADVISORY]`, which cannot retrigger the job.
- **Redaction tests:** obfuscated phone numbers, Aadhaar-style groups, URL credentials, Bearer tokens, `password:`/`API_KEY=` pairs, IPv4 addresses, keys and hashes are removed before the model sees anything (`src/lib/gemini-supervisor.test.ts`, benchmark 60 cases: 0 prompt leaks).
- **Does a github-actions[bot] comment wake Claude?** Unverified. Comments made with the workflow's `GITHUB_TOKEN` do not start other workflows, and whether this session's PR subscription delivers them has not been tested; cloudflare[bot] comments are known to wake it. The hourly backup check is the fallback.

## Supervisor requirements applied (comment 7534529686, 8 Dec 2026)

- **Synthetic-only first live phase:** a live run is skipped unless the report contains `[SYNTHETIC-TEST]` (variable `GEMINI_SUPERVISOR_SYNTHETIC_ONLY`; only the value `false` lifts it, after supervisor approval). Regex redaction cannot guarantee confidentiality, so no real report goes to Google first.
- **Fail closed:** wrong/missing login, numeric id, type or marker → skip; failure to read PR comments for the quota check → run stops, nothing is sent to the model. Quota (dedup, daily cap, per-instruction limit) is checked before the first model request.
- **Local provider:** removed from the workflow; the adapter runs only with `MANUAL_LOCAL_EVAL=1` outside GitHub Actions, never as an automatic fallback. No credentials are sent to it, redirects are refused (`redirect: "error"`), and the endpoint is never taken from a report.
- **Do not use the existing "Default Gemini Project" (Tier 1 billing).** New unbilled project steps: (1) aistudio.google.com → open the project selector → **Create project** with a new name, do not import an existing Google Cloud project; (2) do not link a billing account to it (the project must show the Free tier); (3) **Get API key** → create the key in that new project only; (4) confirm the key's project shows no billing; (5) store as the repo secret `GEMINI_SUPERVISOR_API_KEY`. If AI Studio offers no way to avoid billing, stop and report.

## Groq provider (supervisor request 7534833944, 8 Dec 2026)

- **Built:** `groqProvider` in `providers.mjs` (OpenAI-compatible, `https://api.groq.com/openai/v1/chat/completions`, key only in the Authorization header, `redirect: "error"`, one request, no retry). It runs only when the owner sets variable `GROQ_FREE_PLAN_CONFIRMED=true`, plus `GROQ_SUPERVISOR_MODEL`; otherwise it reports a config error and the chain moves on. It is tried before Gemini; there is no paid fallback anywhere. Same schema check, gates and neutralising apply to its answer.
- **Terms checked (Groq docs search, 8 Dec 2026):** inference requests are not retained by default; usage metadata is always collected; logs may be kept up to 30 days for reliability/abuse; the rate-limits page shows base Developer-plan limits and says exact limits for an organisation are on its Limits page. I could NOT confirm free-plan numbers or the exact current model list from public pages (the limits page looked stale). **Owner must read Settings → Limits and Data Controls in the Groq console and confirm the organisation is on the free plan with no card/billing before setting `GROQ_FREE_PLAN_CONFIRMED`.**
- **Smoke test (prepared, not run):** `.github/workflows/groq-smoke.yml` (manual `workflow_dispatch`, inert unless `GROQ_SMOKE_APPROVED=true`) runs `scripts/gemini-supervisor/smoke-groq.mjs`: one fixed synthetic request, prints only reachable/model/schema-valid, never the key or reply. 
- **Next steps for the owner:** (1) confirm free plan as above; (2) set variables `GROQ_SUPERVISOR_MODEL` (a model listed on the Groq console) and `GROQ_FREE_PLAN_CONFIRMED=true`; (3) after supervisor approval set `GROQ_SMOKE_APPROVED=true` and run the smoke workflow once; (4) the supervisor workflow stays off until separately approved.

## Groq gpt-oss-20b integration and automatic exchange test (owner, 8 Dec 2026)

- **Endpoint and model:** base URL fixed in code as `GROQ_BASE_URL = https://api.groq.com/openai/v1` (never from a report, variable or reply). Default model `openai/gpt-oss-20b` (Groq's id for gpt-oss-20b, a reasoning model); variable `GROQ_SUPERVISOR_MODEL` may override it. For gpt-oss models the request adds `reasoning_effort: "low"`, `include_reasoning: false` (the model's reasoning is never returned, logged or posted) and `max_completion_tokens: 2000` (reasoning tokens count against it). A truncated (`finish_reason: length`), empty or 401/403 reply never becomes an advisory.
- **Free plan (third-party figures, NOT confirmed on Groq's own pages — console.groq.com is not reachable from this build machine):** about 30 requests/min, 1,000 requests/day, 8,000 tokens/min, 200,000 tokens/day for this model, counted per organisation. Our caps (20 advisories/day, 3 per instruction, one request per report, ~600–2,600 tokens each) stay far below that. **Owner confirms in the Groq console (Settings → Limits / Billing) that the organisation is on the free plan with no card before setting `GROQ_FREE_PLAN_CONFIRMED=true`.**
- **Order in hosted runs:** Groq (free plan) → Gemini (free tier, if configured) → nothing. No paid fallback, no retry.
- **Automatic exchange, tested offline:** `scripts/gemini-supervisor/loop-test.mjs` runs the real runner (`review()` in run.mjs) and the real Groq adapter with only `fetch` replaced by a stand-in Groq API: Claude report → one Groq request → advisory; advisory never re-triggers (bot or owner account); duplicate delivery skipped; 3 per instruction; daily cap 20; 429 and unconfirmed free plan post nothing; injected or non-JSON replies fall back to deterministic checks; non-synthetic reports skipped. 22 checks.
- **Through GitHub Actions without merging:** `.github/workflows/supervisor-loop-test.yml` runs on pushes to the pilot branches (and by hand). Permissions `contents: read` only; it posts nothing. Job `offline` = unit tests + loop test, no secrets. Job `live-smoke` = ONE fixed synthetic report through `review()` to the real Groq API, printing only reachable / model / decision / token counts; runs only for a manual dispatch (available only once the file is on `main`) or a push whose head commit message contains `[groq-smoke]` (ordinary pushes never call Groq), and only if the owner sets BOTH variables `GROQ_FREE_PLAN_CONFIRMED=true` and `GROQ_SMOKE_APPROVED=true`. Set `GROQ_SMOKE_APPROVED` back to `false` after the one approved run.
- **Owner steps to run the live smoke (no merge needed):** (1) Groq console: confirm free plan, no billing; (2) repo Settings → Secrets and variables → Actions → Variables: `GROQ_FREE_PLAN_CONFIRMED=true`, `GROQ_SMOKE_APPROVED=true` (optional `GROQ_SUPERVISOR_MODEL`, default `openai/gpt-oss-20b`); (3) one real commit on branch `claude/groq-ai-supervisor-integration-lq3r5i` with `[groq-smoke]` in its message (the "Run workflow" button does not exist for this file until it is on `main`); do not re-run that run (each re-run is another request); (4) set `GROQ_SMOKE_APPROVED=false` again. Rollback: delete the two variables.
- **Still separate and off:** the live `gemini-supervisor.yml` (comment → advisory) only works after merge to `main` AND `GEMINI_SUPERVISOR_ENABLED=true`; synthetic-only until `GEMINI_SUPERVISOR_SYNTHETIC_ONLY=false`.
- **Independent security review (second Claude session, 8 Dec 2026), fixed:** (1) caps and dedup now count only advisories posted by `github-actions[bot]` (type Bot), and only the allow-listed owner account opens a new round, so a public commenter cannot forge `[GEMINI-ADVISORY]` / `[SUPERVISOR→CLAUDE]` comments to block, suppress or reset; (2) `[SYNTHETIC-TEST]` counts only on the report's first line; (3) redaction adds Supabase `sb_secret_`/`sb_publishable_`, Groq `gsk_`, AWS `AKIA…`, Slack `xox?-`, UPI ids (`name@okaxis`, `@ybl`, …) and `PIN`/`OTP` digits; (5) live smoke only on a manual dispatch or a one-shot `[groq-smoke]` commit, never on ordinary pushes. **Open:** (4) pin `actions/checkout` and `oven-sh/setup-bun` to full commit SHAs in jobs that receive secrets (not done: reading those repositories is outside this session's access; the owner or a helper with access should look up the SHAs).
- **Naming:** advisories made by Groq still start `[GEMINI-ADVISORY]` (stable marker for dedup and caps) and name the model as `groq:openai/gpt-oss-20b` in the "Free-tier model" line.

## Consolidation and hardening (supervisor comment 7535119750, 8 Dec 2026)

- Branch `claude/gemini-supervisor-pilot` (PR #746 review branch) was fast-forwarded to `claude/groq-ai-supervisor-integration-lq3r5i` (c3c6548, no force), then hardened. The superseded `groq-smoke.yml` was removed (the loop-test workflow's `live-smoke` job replaces it).
- **No third-party action in any secret-bearing job:** the supervisor workflow and `live-smoke` fetch the scripts with plain `git` from this public repo (default branch / exact reviewed SHA). `actions/checkout` and `setup-bun` remain only in the secret-free `offline` job.
- **Smoke is tied to one reviewed commit:** it runs only when `GROQ_SMOKE_APPROVED=true`, `GROQ_FREE_PLAN_CONFIRMED=true` and `GROQ_SMOKE_COMMIT` equals the exact full commit SHA. Re-running that commit repeats the request, so the owner must set `GROQ_SMOKE_APPROVED=false` straight after. The payload is a fixed synthetic fixture inside `smoke-groq.mjs` (not a comment); only the Groq provider is used (no Gemini fallback).
- **Every attempt is counted:** before any model request the supervisor run counts this workflow's runs started today (any conclusion except skipped) through the Actions API (`actions: read`) and stops above the daily cap; a read error stops the run (fail closed). This covers failed API calls, not just posted advisories.
- Tests: `bun test src/lib` 1903 pass, 0 fail; loop test 25/25.

## Attempt counting, single provider, rerun guard (supervisor comment 7536916505, 9 Dec 2026)

- **One provider request per eligible attempt, no fallback:** `run.mjs` builds exactly one provider (Groq when `GROQ_FREE_PLAN_CONFIRMED=true` and the key exist, otherwise Gemini), never both. The manual loopback local provider replaces them only outside Actions.
- **Attempt counter:** counts today's non-skipped runs of the workflow, each by its `run_attempt` (so reruns count), and throws `attempts_incomplete` (run stops, fail closed) if `total_count` is missing or fewer runs were read than the API reports, or a page is malformed. Tested with offline fixtures only; **the real Actions API response shape and a completed-run count are not yet verified live.**
- **Rerun guard:** the supervisor job requires `github.run_attempt == 1`; the live smoke job requires `run_attempt == 1`, `github.ref == refs/heads/claude/gemini-supervisor-pilot`, the exact `GROQ_SMOKE_COMMIT` and `GROQ_SMOKE_APPROVED=true`. Smoke approval stays separate from activation and stays false.

## Corrections from supervisor comment 7537453049 (9 Dec 2026)

- **Provider is selected, never defaulted:** variable `SUPERVISOR_PROVIDER` must be `groq` (needs `GROQ_FREE_PLAN_CONFIRMED=true` + `GROQ_API_KEY`) or `gemini` (needs `GEMINI_FREE_CONFIRMED=true` + key). Anything else stops with `provider_not_selected` before any network use. The owner's existing Gemini project is billed, so Gemini must stay unselected unless a new unbilled key is confirmed.
- **Attempt counter fails closed** on a missing/duplicate run id, missing/invalid `run_attempt` or `created_at`, negative or changing `total_count`, and when runs read != `total_count`. Counting is conservative: the current run (in progress) is included, queued/in-progress runs count, reruns count by `run_attempt`, only `skipped` and other-day runs are excluded. The cap check is `1..20` allowed, so the 21st attempt is stopped. The workflow's concurrency group serialises runs (one pending run is kept, others are dropped), so counts cannot race upward past the cap.
- **Exact allow-listed synthetic payload:** `isAllowlistedSynthetic` accepts only `SYNTHETIC_FIXTURE(n)` byte for byte (n is 1-3 digits). A report with the marker plus other text is skipped before transmission. The smoke script uses the same fixture.
- **Push-only smoke:** `live-smoke` no longer runs on `workflow_dispatch`; it needs a push whose head message contains `[groq-smoke]`, the fixed branch, `run_attempt == 1`, the exact `GROQ_SMOKE_COMMIT` and `GROQ_SMOKE_APPROVED=true` (still false). The stale signed candidate `3b90d45` is superseded by this branch's head; the reviewer should not edit it.
- Tests are now behavioural fixtures (counting, fail-closed cases, cap boundary, provider selection by running the runner, allow-list), not source-string checks, apart from the workflow-guard check.
