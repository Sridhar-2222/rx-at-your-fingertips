# Gemini free-tier technical supervisor — pilot (OFF until the owner activates it)

Owner-approved on PR #743 (supervisor comment 7534379339, 8 Dec 2026): a zero-additional-cost technical supervisor on Google's Gemini **free** tier, built on a separate infrastructure branch, in parallel with Gate 1 only. It does **not** authorise any Temple feature work and it changes no app code.

## What it does
When Claude posts a report on PR #743 (first line `[CLAUDE→SUPERVISOR]`), a GitHub Action reads it, sends **four redacted sections** (implementation status, evidence, blockers, pending work) to one free-tier Gemini request, and posts one `[GEMINI-ADVISORY]` comment: a decision (`accept`, `needs_evidence`, `blocked`, `escalate_to_owner`), short reasons, and evidence still wanted. The decision is **advisory**. It is never a gate acceptance and never an instruction; only `[SUPERVISOR→CLAUDE]` comments are.

Files: `.github/workflows/gemini-supervisor.yml`, `scripts/gemini-supervisor/core.mjs` (pure rules), `scripts/gemini-supervisor/run.mjs` (runner), `src/lib/gemini-supervisor.test.ts` (19 tests, run by the existing `bun test src/lib`).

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
- GitHub Actions (docs.github.com, billing): GitHub Free includes **$12 of compute per month, about 2,000 Linux minutes** for private repositories. This repository is private; the owner should confirm the plan under Settings → Billing. Each run is capped at 3 minutes and should take well under 1; worst case 20 runs × 3 min = 60 min a day only if every run hit the cap.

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
`bun test src/lib/gemini-supervisor.test.ts`: 19 pass, 0 fail, covering eligibility, dedup, daily cap, exchange limit, redaction, allow-list, gate rules (including prompt injection), strict schema and neutralising, comment shape, and a dry-run of the real runner with a mocked model. `bun test src/lib` (1,879 tests) passes. **Not tested:** a real Gemini request, a real GitHub Actions run, wake-up on a github-actions comment, the actual free quota. Those need the owner's key and activation.

## Limits
The advisory can be wrong; its quality on this task is unmeasured. Free-tier quotas can change without notice. Redaction is pattern-based, not a guarantee: the owner should read the first advisories and the four sections' content before trusting it.
