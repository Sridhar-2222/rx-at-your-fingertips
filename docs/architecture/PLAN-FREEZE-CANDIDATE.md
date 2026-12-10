# Plan freeze candidate — architecture rearrangement (v1.1) · for supervisor acceptance
Status: CANDIDATE. Not frozen until the supervisor (ChatGPT) accepts it in a PR #743 comment AND the owner/decision-maker confirms. Source-only evidence; no live evidence. Nothing is deleted, replaced, deployed or applied.
Assumption: "this plan" = the architecture rearrangement plan (REARRANGEMENT-PLAN-1.md + COMPLETE-REEVALUATION-TE.md). If another plan was meant, say so.

## Frozen scope (what the plan IS)
1. One entry rule: every department has a permanent direct link; every bot button opens the right department in one tap; a signed-in person is never bounced back to WhatsApp.
2. One allowlist source for "which pages a bot link may open / which stay visible", with a drift test against the database function.
3. Shared login: existing PIN-first sign-in kept; Temple public entry and Temple device-key login kept as they are; no forced PIN, no auth migration without an owner decision.
4. Destinations are allowlisted and never confer access (page and RLS still decide).

## Frozen order (each block needs its own review before the next; revert-per-commit rollback)
| Block | What | Status |
|---|---|---|
| 1 | Characterization tests + 236-route appendix (no behaviour change) | DONE (ba8faf61), awaiting final review |
| 1b | Browser/fixture link tests: preview GET, replay, expired, malformed, cross-role, session loss, Back/Home | NOT STARTED |
| 2 | /go fallback to the person's own department; hidden-page redirect for signed-in users | NOT APPROVED (defect pinned in a test) |
| 3 | Entry resolver /enter, bot links switched (after the live bot source is reconciled) | NOT APPROVED |
| 4 | Single allowlist source (+ SQL list; owner applies) | NOT APPROVED |
| 5 | Remove hidden routes from navigation | NOT APPROVED; owner supplies the list |

## Frozen exclusions (what the plan does NOT do)
No retirement, archival or deletion. No DB schema change in blocks 1–3. No change to Temple public entry, Temple device-key login, paused driver/passenger, medicine-on-WhatsApp rule, consent/RLS/privacy. No new spending. No merge/deploy by this session.

## Open facts that can change the plan (must be re-checked before block 2/3)
- Live bot is reported as v108 (version 168), source on main; v107 was the earlier record. Confirm by reading main and the loader, then re-run the 14 hidden-GO_PATHS check against v108's actual link paths.
- Whether v108 "Hi" role list mints links to hidden pages (the 14) is UNPROVEN.
- My entry branch (single "Open Bharose AI" button) conflicts with v108's role list: SUPERSEDED, not to be deployed.

## Acceptance (real Android + WhatsApp, synthetic accounts; NOT yet run)
New number / returning with session / expired session / used button / each department: right home in ≤2 taps, no WhatsApp→page→WhatsApp bounce, Back returns to the chat.

## Decisions still needed
Owner/decision-maker: approve block 2 and 3 in principle; hidden-route list; Temple keeps its own login (assumed yes). Supervisor: accept this freeze candidate; Z/coordinator: confirm v108 source and checksum.
