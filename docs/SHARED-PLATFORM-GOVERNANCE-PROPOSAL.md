# Shared platform integrity and interchangeable AI agents

Status: PROPOSED — requires Claude review and owner approval before adoption.

## Mission
Maintain one coherent Rx Fingertip ecosystem comprising the existing pharmacy/chemist/distributor/patient/hospital application, Universal Customer Vault and AI in the Racks stock-photo pilot. Preserve live Sai Stock separately until ownership and migration dependencies are verified. No parallel replacement application or database by default.

## Confirmed anchors
- Main GitHub: Sridhar-2222/rx-at-your-fingertips
- Vault GitHub: Sridhar-2222/universal-customer-vault
- Main Supabase: fsftbvchnifshndssowe (includes customer_vault schema)
- Sai Stock Supabase: zpbpacxsmztxtgnvigto — owner email UNKNOWN, not visible to current Supabase connector; DO NOT TOUCH
- Primary GitHub identity: Sridhar-2222; Manus currently sees separate empty account fingertrip1926
- Hostinger VPS srv1982295.hstgr.cloud hosts Paperclip; preserve pending internal inspection
- Existing handover docs/HANDOVER.md is authoritative for active task/baton. Claude holds coding baton for simple screens as of 13 Nov 2026.

## Universal AI authorization
ChatGPT, Claude, Codex, Manus and future approved agents are eligible for ANY task: architecture, coding, review, tests, deployment preparation, Supabase, GitHub, Hostinger, integrations, support. No permanent specialty-based division. Eligibility does not confer credentials, bypass protections or authorize destructive actions.

## Coordination and continuity
1. Read docs/HANDOVER.md, docs/DIFFICULTIES.md and AGENTS.md before work.
2. Respect current coding baton; do not edit files owned by active agent. If switching, obtain explicit handover or follow existing stale-baton procedure.
3. Work on a separate branch and PR, never directly on main. Run applicable tests, build, typecheck and security checks. No merge or publish without review and owner-approved release gate.
4. Update existing handover and difficulties logs at task completion: scope, files, tests, unresolved risks, next step, baton release. Do not create duplicate trackers.
5. Agents can substitute for one another after a handover; no simultaneous conflicting writes. Paperclip coordinates tasks, not exclusive specialties.
6. Limit secrets and permissions to task needs, use test identities and RLS, never share credentials in logs. Production deployment, deletion, database reset, credentials changes, account/domain transfers and paid purchases require explicit owner approval for that action.
7. Keep pharmacy, Vault and AI in the Racks integrated by shared identifiers and consent-scoped interfaces; do not bulk-copy patient data into general business Vault. Human verification for OCR-driven stock and orders.
8. Preserve AI in the Racks/AppSheet and 33/Mega pilot records while testing integration. Preserve Sai Stock as an independent live system.
9. Account consolidation: aim for one accountable primary owner per application, with delegated per-agent identities; never share a single login. Verify owners before transferring accounts or deleting duplicates.
10. No deletion based only on 24-hour inactivity. Check callers, dependencies, backups, live users, rollback and owner approval.

## Claude review requested
- Confirm this governance aligns with the current simplified-screen work and docs/HANDOVER.md.
- Identify contradictions with AGENTS.md or CI/deployment practices.
- Confirm Sai Stock isolation, Vault schema, and AI in the Racks retention.
- Suggest changes as PR review comments or a separate branch; do not overwrite the active coding baton.
- Owner and Claude confirmation are PENDING; do not describe this proposal as adopted.
