# CLAUDE 3 | Technical Maintenance and Pending Jobs — report, 9 Dec 2026

Owner: pending PRs 733, 735, 736, 737, 738, 740 (examine, rollback-only database checks); Gemini connectivity with existing
resources; Cloudflare build dependencies; security and authentication defects. Reports go to PR #743 (supervisor channel).
No merge, publish, deploy, spend or production migration was done by this session. Temple Circles work stays with Session X.

## 0. Correction to my earlier report (8 Dec evening / 9 Dec morning)

My earlier report said the production publish was held and that the rollback reference was unknown. That is out of date.
Current facts from the channel and the GitHub record:

- main is `6471d970` (PR #745 merged, PR #747 merged at `101643e0`, PR #741 merged at `193049be`).
- A Lovable publish was started under the owner's 9 Dec message. Deployment `3016517d` (from `101643e0`) and then
  deployment `e41f1e0e` (from `6471d970`) were started. Neither is confirmed live: the reviewer's cache-busted checks
  have not yet shown the #745 marker. This is open, not resolved.
- Rollback reference recorded by Session X: Lovable History "Published, 8 Dec 2026 9:21 PM" = deployment `2ebf5d86`,
  main `54d26b6`. Eleven non-doc files changed between `54d26b6` and `193049be`; a revert drops them too.
- The publish went to the normal public address, which is a deviation from the "controlled" wording. Recorded in the
  supervisor thread; not a new decision.

## 1. PR readiness (each PR merged onto current main `6471d970` in a throwaway tree, not pushed)

| PR | What it is | Merges cleanly onto main | Local database checks (CI mirror) | Verdict |
| --- | --- | --- | --- | --- |
| 733 | Register docs (universal Hi) | yes | baseline only | Ready on checks; docs only |
| 735 | Exit button, shared site shell, tests | yes | baseline only | Ready after one phone check; code reviewed, no defect found |
| 736 | Trade circles, migration `20261208120000` | yes | baseline + 3 defects proven (below) | NOT READY |
| 737 | Read bills to computer, migration `20261208130000` | yes | baseline + 7 checks pass | Ready for owner decision on two items (section 3); not merge-ready until those are decided |
| 738 | Chemist codes, migration `20261208140000` | yes | baseline + 5 checks pass | NOT READY until attempt limits exist (section 3) |
| 740 | Records, docs only | yes | baseline only | Ready on checks; docs only |

"Baseline" = the three failures that `scripts/ci-local.sh` already excludes (`every bucket is private`, `99b_photo_desk_review`,
`99zd_security_followup`). They also fail on main itself, so they are not caused by any PR.

## 2. Database dry runs (isolated, local only)

- Server: local PostgreSQL 16.15 on localhost port 54329, a throwaway cluster. No Supabase project was touched.
- Method: the repo's own CI steps (`scripts/ci-local.sh db`, the `db_checks` function): stubs appended, pg_cron/pg_net
  lines removed, migrations applied, `supabase/tests/*.sql` run, run both without and with staged migrations.
- Results (PASS / FAIL / ERROR):
  - 733: 1951 / 1 / 2 (baseline only)
  - 735: 1951 / 1 / 2 (baseline only)
  - 736: 1986 / 1 / 2 (baseline only; 99zzl trade-circle tests pass)
  - 737: 1981 / 1 / 2 with probe (1974 without)
  - 738: 1984 / 1 / 2 with probe
  - main (6471d970): 1951 / 1 / 2 (baseline only)
- Every FAIL/ERROR line is one of the three known baseline lines. No new failure in any PR.
- Probe files (rollback-only in effect: each database is thrown away by the harness): `docs/register/work-reports/session3-probes/`.
  They assert the SAFE behaviour, so a FAIL means the defect exists.

## 3. Defects found (security, authentication, technical)

### PR 736 (trade circles) — NOT READY

- **D736-1 (high): a circle connect activates a PENDING distributor request.** `tc_connect` only refuses `revoked`; `pending`
  becomes `active` with no answer from the distributor. Proven: probe S3-1 and S3-1b FAIL (the link became active).
  Fix: refuse anything except `none`/`active`-already, and never change `pending`; a pending request must be answered by the distributor.
- **D736-2 (high): shop STAFF can open a company trade link.** `tc_connect` checks `is_business_member`; joining a circle
  needs `is_business_admin`. Proven: probe S3-2 FAILS (staff call succeeded). Fix: `is_business_admin(p_business)` in `tc_connect`.
- **D736-3 (medium): a shop removed from a circle can ask again.** `tc_request_join` resets a `removed` row to `pending`
  (cap 5 pending/active). Static reading. Owner decision: keep or block re-request after a circle-admin removal.
- **D736-4 (low): licence number is free text** (3–60 characters, no format check). Static. Wording should say it is
  declared, not verified, until a verification step exists.

### PR 738 (chemist codes) — NOT READY until attempt limits exist

- **D738-1 (medium): no attempt limit on code entry.** Codes are `WORD-NNNN` (4 digits, 10,000 per shop). `cc_activate` and
  `cc_preview` have no attempt counter, lockout or rate limit. Static reading (SQL cannot show absence of a limit well).
  Effect: any signed-in account can enumerate valid codes and learn shop names with `cc_preview`, and mass-activate.
  Fix: a per-user attempt table with a short lockout, plus a per-IP or per-account rate limit at the route; abuse tests.
- **D738-2 (low): `cc_preview` discloses the shop name** for any valid code to any signed-in person. Acceptable by design
  only if D738-1 is fixed.
- The migration does not touch the customer PIN table (`wa_pins`). The "customer's own PIN" in the PR title is not a
  dependency of the SQL. Probes S3c-1, 3, 4, 5, 6 pass: codes unreadable by customers, cancelled codes refused, no customer list for shops.

### PR 737 (read bills) — ready for the owner's two decisions

- All seven probe checks pass: staff may save, dedupe works, a non-boolean `unsure` is refused, staff cannot read or delete,
  non-members cannot save, non-object item lines are dropped.
- **D737-1 (medium, owner decision): retention.** Sale and purchase item lines are kept in the database with no retention
  period. The photo and customer identity are not kept. Owner to decide retention and whether sale item names are kept.
- **D737-2 (low): the 50,000-row cap is checked without a lock**, so concurrent calls can exceed it slightly. Static.
- Session X's earlier review (`docs/register/work-reports/PR737-review-and-owner-options.md`) covers the UI and CSV; not repeated here.

### PRs 733, 735, 740

- No defect found. 735's exit button never signs anyone out and redirects only to the public bot link or the front page.
  Its only code overlap (`voice-journey-run.ts`) is already fixed on main by #741.

### Cross-cutting

- Live unauthenticated route probes (`/api/gemma-read`, `/api/vault-bill-read`, `/api/rx-read`, `/api/temple-ask`, and others)
  were NOT possible from this session: the egress policy returns 403 for `rx-fingertip.lovable.app`. Not worked around.
  These probes need an allowed environment or the owner's browser.

## 4. Gemini connectivity (existing resources only)

- **Status: BLOCKED.** This session has no Gemini or Google key (`GEMMA_API_KEY` / `GEMINI_API_KEY` are not present), and
  secrets are kept in Lovable. I did not read or request any secret.
- The unit tests use fake keys and mock `fetch`. The two test files that mention Gemini (`rx-ai-read.test.ts`,
  `temple-ask.test.ts`) only check source text, not the network. No CI test calls Google.
- The client (`src/lib/gemma.server.ts`) tries `gemini-3.8-flash`, then `gemini-3.5-flash-lite`, then Gemma, on the same free key.
- **Safe test to run (owner or a signed-in test account, on the deployed site):** Temple Circles → "Ask the temple" with a public
  synthetic question. Record the exact answer or error text. No spend: free-tier key only, and "Read with AI" makes no paid call.
- Paid tier: not tested, not activated. No new billing.

## 5. Cloudflare build dependency

- The failing check `Workers Builds: tanstack-start-ts` is a Cloudflare dashboard Git integration. It is not
  `.github/workflows/cloudflare.yml`. Its log is only in the Cloudflare dashboard, which this session cannot reach.
- **Reproduced locally:** on a clean checkout with no build step, `npx wrangler@4 deploy --dry-run` fails with
  `Missing entry-point to Worker script or to assets directory`. This matches the failure class.
- **Control:** after `bun run build` on current main, the same dry run succeeds (with and without `.wrangler/deploy/config.json`).
- **Conclusion (likely, not confirmed):** the dashboard integration runs the deploy step without a working build step.
  The repo's build is fine. The root `wrangler.json` has no `main`, and hosting is on Lovable, so the integration is not needed.
- It does not block GitHub checks or the Lovable site.
- **Owner action (not taken by me):** open the failing build log in the Cloudflare dashboard, or set the build command to
  `bun run build` (deploy `npx wrangler deploy`), or disconnect the integration. Session X's instruction: do not disconnect without owner OK.

## 6. Blockers and owner asks (consolidated, no repeats)

1. Cloudflare: one dashboard action (log, or build command, or disconnect). Not urgent for the site.
2. Gemini: one synthetic "Ask the temple" call by a signed-in tester, with the exact result text.
3. 736: owner decision that D736-1/2 must be fixed before any merge (recommended: yes) and on D736-3 (re-request after removal).
4. 738: owner decision on attempt limits (recommended: per-user lockout + route rate limit before merge).
5. 737: owner decision on retention and sale item names.
6. Android and live-site checks remain with Session X and the reviewer; not repeated here.

## 7. Next steps (permitted, no merge, publish, deploy or spend)

- Post exact fix patches for D736-1/2 and D738-1 to the author sessions for their branches (no push by me to their branches).
- Re-run the probes after each fix on the same isolated database.
- Keep this report and the probe files current on branch `claude/session3-maintenance` (no pull request opened).
- Production migrations stay held until the owner approves each one separately.

Commit trailers:
Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01491UTmuFpPX9YxiFqBN6GL
