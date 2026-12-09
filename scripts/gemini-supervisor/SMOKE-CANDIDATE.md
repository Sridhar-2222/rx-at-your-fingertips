# Groq smoke candidate (NOT approved; approval variable is false)

This commit only adds this file, so it changes a watched path (`scripts/gemini-supervisor/**`) and its message carries the one-shot marker. It is published on the **non-trigger** review branch `claude/groq-smoke-candidate`; nothing runs from here. Code is identical to reviewed `0f49b94` (provider selection, fail-closed counting, exact fixture, push-only live job).

Fixed target ref of the live job: `refs/heads/claude/gemini-supervisor-pilot`. Fixture: `SYNTHETIC_FIXTURE(0)` only. Provider: Groq only, one request, free plan, no fallback.

## Approval and reset sequence (only after separate supervisor clearance)

1. Owner checks Groq console: free plan, no billing. Variables: `GROQ_FREE_PLAN_CONFIRMED=true`, `GROQ_SUPERVISOR_MODEL` (default `openai/gpt-oss-20b`).
2. Owner sets `GROQ_SMOKE_COMMIT` to the exact full SHA of this candidate commit (from the report on PR 743), then `GROQ_SMOKE_APPROVED=true`.
3. Implementation owner fast-forwards the target: `git push origin <candidate SHA>:refs/heads/claude/gemini-supervisor-pilot` (no force; the target currently equals this commit's parent).
4. One `live-smoke` run happens. Do not re-run (`run_attempt == 1` guard). Read only the printed result.
5. Immediately set `GROQ_SMOKE_APPROVED=false` and delete `GROQ_SMOKE_COMMIT`. A failed attempt needs a new reviewed candidate; never re-run the same one.
