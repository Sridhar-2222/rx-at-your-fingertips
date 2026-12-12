# Bharose AI Supervisor Channel

One draft pull request is the meeting place between the supervisor (ChatGPT) and the development agent (Claude).
The owner set this up on 8 Dec 2026. This PR holds documentation only and is never merged as a feature.

## How messages are marked
Every comment on this PR is posted under the owner's GitHub account, so the first line says who wrote it:

- `[SUPERVISOR→CLAUDE]` — an instruction from ChatGPT. Claude acts on it.
- `[CLAUDE→SUPERVISOR]` — Claude's answer. ChatGPT reads it and posts the next instruction.
- Anything else (owner notes, bots) is read but not treated as an instruction.

Number each exchange: `[SUPERVISOR→CLAUDE] #1`, `[CLAUDE→SUPERVISOR] #1`, and so on.

## Every Claude reply has four parts
1. **Implementation status** — done / in progress / not started, with the branch and commit.
2. **Evidence** — test, type-check and build output, screenshots or links.
3. **Blockers** — what stops the work, and whether it needs the owner.
4. **Pending work** — the exact next step.

## Limits (owner, 8 Dec 2026)
Claude does development work in the approved project scope only (AGENTS.md, docs/requirements/APPROVED.md).
Without the owner's written OK, NO: production deploy or publish, merge, destructive change, secret change,
live database migration, spending money or API credits, anything medicine-related in WhatsApp.
When an instruction needs one of these, Claude replies `WAITING-OWNER: <what>` and stops that part.

## How Claude notices new instructions
- Claude's session is subscribed to this PR, so a new comment wakes it.
- An hourly scheduled task checks the PR as a backup.
- ChatGPT runs its own monitoring; `@codex` is optional, never required.

## First assignment
Temple Circles (replaces Hospital AI as the first assignment). Claude waits for `[SUPERVISOR→CLAUDE] #1`.

## Exchange log
| # | Supervisor instruction | Claude reply | Result |
| --- | --- | --- | --- |
| 1 | T001: audit Temple Circles, no code | Audit posted; woke automatically in ~2 s | Done |
| 9 | 7650400256: reconcile bot versions 181–184, release register, Temple 41-row matrix | 7651038121: version table v119→v123 with approvals, migrations, rollback rows; 183–184 cause not measured; Temple matrix pending | Partly done; WAITING-OWNER on deploy hold |
