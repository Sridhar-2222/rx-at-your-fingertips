# Hosting / tooling cost plan — PLANNING ONLY (draft, 10 Dec 2026)
No switch, purchase, merge or deploy. Prices are NOT stated: I have no price data; check each vendor page before any decision.
Evidence tags: LIVE (seen 10 Dec 2026 via read-only calls) · SOURCE (repo files/records) · UNKNOWN.

## What is running today
| Service | Role | Evidence | Cost facts |
|---|---|---|---|
| Lovable | App hosting/publish + app secrets | SOURCE (release register: deployment 77332664, published 7 Dec). LIVE: workspace "sridhar's Lovable", plan **pro**, 24 projects, owner role (list_workspaces, 10 Dec) | Credits used by the Lovable editor AI chat. Whether publishing uses credits: owner says no (UNPROVEN by me). Credit usage report needs Business/Enterprise plan, so I cannot read usage: UNKNOWN |
| GitHub | Code, PRs, Actions CI | LIVE: Actions runs "Checks" succeeded 10 Dec 05:08–05:20 UTC; check runs `app` and `database` success on commit 41557e47 | **The 26 Nov "billing stopped CI" note in HANDOVER is OUTDATED** — CI runs today. Plan/billing state: UNKNOWN |
| Cloudflare Workers Builds `tanstack-start-ts` | Git-connected build, fails on every commit incl. main | LIVE: check run failed on 41557e47; logs not readable from here | Not required by anything; cause UNKNOWN (needs the build log). Supervisor: keep the integration for now |
| Cloudflare free Workers path | Prepared alternative hosting | SOURCE only (docs/hosting/CLOUDFLARE.md, `claude/cloudflare` workflow) | Never run live. NOT production-ready: recorded limits (100k requests/day, CPU limit) UNVERIFIED today |
| Hostinger VPS | Prepared alternative | SOURCE only (deploy/hostinger, workflow `deploy-hostinger.yml`) | Would be a paid subscription; scripts never exercised by this session |
| Supabase (project fsftbvchnifshndssowe) | DB, auth, bot function | LIVE: Edge Function `smooth-responder` version 168 ACTIVE | Plan/usage: UNKNOWN |
| AI providers | Photo/voice reading | SOURCE: Google free key chain; OpenAI/Claude/Vision need keys | Paid readers cost per use if keys are added |

## Free vs must-pay (today)
- Free path in use: GitHub (CI works), Lovable publish (owner says no credits), Google free AI key, local tests.
- Possible costs to check, not confirmed: Lovable pro subscription and credits, Supabase plan, GitHub plan.
- Paid only if chosen: Hostinger VPS, paid Cloudflare plan, paid AI keys.
- Avoid credit spend: do not use the Lovable editor AI chat.

## Future options (not approved)
1. Stay as is (recommended baseline).
2. If Lovable becomes a problem: test the Cloudflare free Workers path in a staging copy first. Needs: domain/redirect URLs in Supabase auth, secrets re-entered, bot link base address (`rx-fingertip.lovable.app`) changed, Android shell server.url changed.
3. Larger scale: VPS or paid plan.
Every move = a separate reviewed block with rollback; nothing is assumed production-ready.

## Open unknowns (owner/Z can answer from dashboards)
Lovable credits used per month and by what; Supabase plan and usage; GitHub plan/billing page; Cloudflare build log and why the git integration exists; actual price of any option.
