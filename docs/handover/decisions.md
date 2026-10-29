# Decisions log: Claude Code, issue #21

Assumptions and choices made during autonomous work, so the owner can review or reverse them.

## 30 Oct 2026
1. **Signed-in home shows task tiles per role.** Tiles link only to screens that already exist and are marked WORKING in `roadmap.md`. Hospital and doctor both use `/doctors`, where each manages their own profile.
2. **Home heading per role.** My pharmacy / My distribution business / My hospital / My clinic / My health home. The route stays `/pharmacy`, and the header and footer still say "My pharmacy"; those labels sit in `auth-content.ts`, which open PRs #12/#13 also change, so I left them for later.
3. **"Find a doctor" kept for patients** (owner instruction). While no profile is published, the page explains this and links to the hospital list. A search with no matches gets a separate message with a clear-search button.
4. **Doctor/hospital profile form is hidden from patients, chemists and distributors.** It shows only for doctor or hospital accounts, or anyone who already has a profile. This is UI only: database rules are unchanged, so any signed-in user can still create a profile through the API, exactly as before.
5. **Hospital role page:** Specialties, Emergency info and Insurance now say "Working now" and link to the hospital profile, which already has those fields and is tested. No other "coming soon" labels were changed.
6. **Not changed:** the **Dashboards** preview pages still show many features as "coming soon" or "not connected", although several now work (shortages, ledger, stock import, refills, vault). AGENTS.md says previews must never overstate, so whether to update or retire `/dashboards` is **the owner's decision**.
7. **Offline bar sits at the bottom of the screen**, so it never covers the sticky header.
8. **Network defaults unchanged.** I tried longer caching and turning off refresh-on-focus, then reverted both, because distributors waiting for new orders need refresh-on-focus.
9. **Coordination:** files changed by #12–#20 were left alone, except two one-line text changes in `auth-content.ts` (`patientBody`) and `site-shell.tsx` (`AccountButton`). Neither is near the lines those PRs edit.
