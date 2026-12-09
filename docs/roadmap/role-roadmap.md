# Bharose role roadmap (durable feature library)

Recorded 8 Dec 2026 on the supervisor's instruction (PR #743, comment 7534227186; owner requested). **Docs only.** Nothing here is approved for building. Temple Circles is the only current gate; no role below is implemented in parallel. After Temple PSS-01 acceptance the supervisor proposes the next role gate and its evidence requirements. No-spend and no-production-change rules stand.

Rule for every role: recover the approved earlier spec first (sources below), reuse the proven canonical navigation contract (`src/lib/temple-entry.ts` pattern: one canonical home, forwarding for legacy addresses, no loops, resume after sign-in) and shared services with role-specific permissions and workflows. Each gate must show button → feature → sub-feature → micro-feature → operation → verified result, with no dead ends.

| # | Role / department | Approved spec found in repo (recover before building) | Current state per repo | Gap to resolve first |
|---|---|---|---|---|
| 1 | Chemist | `docs/requirements/APPROVED.md` "Chemist AI"; `docs/audit/PHASE1-CHEMIST-HOSPITAL-AUDIT.md`; `docs/ai-intelligence/`; Rx Desk entries in AGENTS.md | Built in parts (Rx Desk, /today, stock book); not walked through end to end | Quadrant names differ between sources (Sales/Inventory/Accounting/Tools vs the Rx Desk quadrants): owner to confirm |
| 2 | Hospital | `APPROVED.md` "Hospital AI"; `docs/PLAN-HOSPITAL-WA.md`; AGENTS.md "Hospital desk" | Hospital desk built; five-workspace plan partly | Which of the five workspaces is first |
| 3 | Doctor | `docs/PLAN-5-APPS.md`; role registry `docs/architecture/registry/roles.csv` | Profile/announce/videos/referrals buttons exist | No separate approved purpose sheet found |
| 4 | Patient / File Bank | `docs/DAILY-COMPANION-PLAN.md`; AGENTS.md "Patient Companion", "File Bank"; `APPROVED.md` Circles and Bharose Store | Companion, readings, appointments, vault built | Naming (File Bank vs Bharose Store) conflicts between sources |
| 5 | Distributor | `docs/PLAN-5-APPS.md`; `roles.csv` | Orders/dues/stock/returns buttons exist | No separate approved purpose sheet found |
| 6 | Business / self-editable websites | `APPROVED.md` "Business" (additional sales, Today's Spotlight); `docs/PLAN-NEXT.md` (business templates) | Business app and catalog exist; business dashboard hidden by owner decision | **Self-editable websites: no approved spec found in the repo**; must be recovered from the owner or the earlier thread, not invented |
| 7 | Jobs / Works | `APPROVED.md` "Jobs and Employers"; `src/lib/roadmap.ts` (one tree, 42 pages) | Door A live, B and C still old pages | Rebuild B and C to the same layout |
| 8 | Travel | `APPROVED.md` "Travel" | **Paused** (3 Dec 2026) until RTA permission and deposit | Owner must lift the pause |
| 9 | Hotel / Restaurant | `docs/PLAN-5-APPS.md` ("later, keep out of screens for now"); `docs/PLAN-NEXT.md` (Hotel template); `docs/whatsapp-first-role-contract.md` (Hotel row) | Not built | No purpose sheet; treat as a template of Business unless the owner says otherwise |
| 10 | Remaining approved community roles | `APPROVED.md` Circles and Bharose Store; Groups, Learn & Teach, Kids' Corner in AGENTS.md | Built in parts | The list of "remaining approved roles" is not enumerated anywhere I found: owner to name them |

Not in scope anywhere: astrology (excluded for Temple by the owner); medicine orders, lists, bills, receipts or payments in WhatsApp (hard rule, `APPROVED.md` §4).

Open questions for the owner are the "Gap" column. Nothing on this page has been tested.
