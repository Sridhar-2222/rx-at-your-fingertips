# Issue #560: self-service operations and seven-day independence (status, 3 Dec 2026)

Status words: Live (in production, owner-visible), Drafted (merged, not yet published), Blocked, Awaiting Manual Action, Not Verified (no real-phone evidence).

## Inventory of what exists (reconciled, not duplicated)
| Area | Existing capability | Status |
|---|---|---|
| Sanatana | Home with A and I tiles, temples (local + nationwide), live darshan, recorded fallback labelled "రికార్డ్", daily and special programmes, announcements, Pujari admin (`temple_web_pj`), stories with photo rights, kshetra editor | Live; Not Verified on real phones |
| Sanatana | Stale-information label on announcements and programmes (14 days, or date passed) | Live after 3 Dec publish; Not Verified on real phones |
| Sanatana | One temple screen (Sanatana AI space); old Gudi Vakili and Nitya Bhakti screens moved to a Library list under /screens | Live after 3 Dec 22:03 publish |
| Sanatana | Nitya Chintana: 15-day daily contemplation in Jeevana Vidhanam, progress on the phone only | Live after 3 Dec 22:03 publish; Not Verified |
| Sanatana | Demo page with no fee or free-period text; wording in one block (`DEMO_COPY`) | Live after 3 Dec 22:03 publish |
| Ananda Vedika | 100-game catalogue, dashboard, 4 engines, first 10 games on one phone, remembered player names; entry card inside Jeevana Vidhanam | Live; Not Verified on real phones |
| Ananda Vedika | Private remote rooms, invite links, asynchronous play | Live (migration applied 3 Dec); two-phone test not yet reported |
| Ananda Vedika | WhatsApp keywords Games, Fun, ఆటలు, ఆనంద వేదిక | Live (bot v79, v80) |
| Identity | Device-key sign-in via bot link, role registry (`role-shell`) | Live |
| Circles | Circles v2 PR #535 (needs its migration applied) | Awaiting Manual Action |
| Control room | `/bot-activity`, improvement register, finish-verify board exist as separate pages | Needs one exception view (next batch) |
| Complaints | Go to help rows; no status, redaction or ticket queue | Gap |
| Backups | Supabase platform backups; recovery drill not documented or tested | Gap |

## Batches
1. (this PR) Stale-information labels, remembered names, this status page. No migration, no cost.
2. Ananda rooms and invites (migration shown to owner first), idempotent moves, resume, 24 h expiry.
3. WhatsApp keywords for Ananda (bot v79).
4. Complaint queue with status, redaction and exception dashboard (migration shown first).
5. Reviewed rotating content libraries (riddles, stories, humour) with a verification note per item.
6. Recovery drill and cost alerts documented.

## Costs (rough, unverified, to be checked against real usage)
No new paid services are used by batches 1 to 3. Storage and database load grow with users; at 100 users it stays inside the current plan, at 1,000 and 10,000 users the Supabase plan and WhatsApp conversation charges must be re-checked with real numbers before launch. Live audio and video is not built until approved.

## Pilot targets (design goals, not verified)
3 temples and 10 families; measure repeat voluntary use and founder minutes per day; target under 50 minutes routine work per day and seven days without routine founder intervention. Emergency support stays available.

## Paused (owner, 3 Dec 22:35)
Vehicle choice (car / auto / bike) and the "Travel / Driver" wording. The migration is drafted on branch `coord/vehicle-choice` and was NOT applied; bot v81 (passenger and employer cards also send the screen button) is built, stored as `v81_b64` and its PR #571 is open, not deployed. Live bot is v80.
