# Decisions log: Claude Code, issue #21

Assumptions and choices made during autonomous work, so the owner can review or reverse them.

## 30 Oct 2026
1. **Signed-in home shows task tiles per role.** Tiles link only to screens that already exist and are marked WORKING in `roadmap.md`. Hospital and doctor both use `/doctors`, where each manages their own profile.
2. **Home heading per role.** My pharmacy / My distribution business / My hospital / My clinic / My health home. The route stays `/pharmacy`, and the header and footer still say "My pharmacy"; those labels sit in `auth-content.ts`, which open PRs #12/#13 also change, so I left them for later.
3. **"Find a doctor" kept for patients** (owner instruction). While no profile is published, the page explains this and links to the hospital list. A search with no matches gets a separate message with a clear-search button.
4. **Doctor/hospital profile form is hidden from patients, chemists and distributors.** It shows only for doctor or hospital accounts, or anyone who already has a profile. This is UI only: database rules are unchanged, so any signed-in user can still create a profile through the API, exactly as before.
5. **Hospital role page:** Specialties, Emergency info and Insurance now say "Working now" and link to the hospital profile, which already has those fields and is tested. No other "coming soon" labels were changed.
6. **Dashboards updated (owner request, 30 Oct):** features marked "WORKING, TESTED" in `roadmap.md` now show **Working** with an **Open** button to the real screen: chemist shortage list and sales; distributor stock upload and party ledger; doctor profile and education videos; patient refills, vault and hospital directory; hospital admin services, specialties, emergency and insurance (all in the hospital profile). These stay not working: **GST bills** (blocked on GST rules), **medicine search** (no catalogue), **patient QR** (in unmerged PR #12), **patient questions**, and all of **Hospital Chemist** (not built). The banner no longer says "nothing is live"; it says the page itself shows no data and that working features open their own screen. A test keeps every Working item linked to a real screen and keeps the blocked items non-working.
7. **Offline bar sits at the bottom of the screen**, so it never covers the sticky header.
8. **Network defaults unchanged.** I tried longer caching and turning off refresh-on-focus, then reverted both, because distributors waiting for new orders need refresh-on-focus.
9. **Coordination:** files changed by #12–#20 were left alone, except two one-line text changes in `auth-content.ts` (`patientBody`) and `site-shell.tsx` (`AccountButton` and the header logo line). None is near the lines those PRs edit (#12 adds footer links).
