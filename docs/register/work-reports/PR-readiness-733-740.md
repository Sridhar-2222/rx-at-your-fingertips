# Readiness of open PRs 733, 735, 736, 737, 738, 740 (9 Dec 2026; read-only, nothing merged or applied)
All six: mergeable with main (state "unstable" = the stray Cloudflare Workers check fails on every commit; app/database checks pass). Base = main as of 193049be.
| PR | What | Size | Migration | Readiness | Risks / dependencies |
|---|---|---|---|---|---|
| 733 | Release register line "universal Hi live + publish" | docs 1 file | none | READY (docs) | none |
| 740 | Release records 8 Dec | docs 2 files | none | READY (docs) | none; text overlaps 733 in RELEASE-REGISTER.md — merge one, rebase the other |
| 735 | Exit button replaces Back-to-WhatsApp strip | 9 files, src/components + lib, 1 SQL test | none | READY after a phone check | touches site-shell.tsx, also touched by 738; docs conflicts trivial |
| 736 | Trade circles (chemist–distributor one-to-one) | 18 files +1543 | 20261208120000_trade_circles.sql NOT applied | NOT READY: needs dry run + review of RLS and WhatsApp/medicine rule | overlaps 737/738 in auth-content, chemist-quadrants, routeTree.gen.ts, pending-migrations.txt, live-dry-run.sql |
| 737 | Bills to the computer (read saved bills + download) | 20 files +1148 | 20261208130000_read_bills.sql NOT applied | NOT READY: dry run + bill-data privacy review | same overlaps |
| 738 | Chemist activation code, customer PIN, shop name in header | 22 files +1347 | 20261208140000_chemist_codes.sql NOT applied | NOT READY: security review of PIN/code handling first | same overlaps + site-shell.tsx with 735 |
## Merge order proposed
733 or 740 (docs) -> 735 -> then 736, 737, 738 ONE AT A TIME, each rebased on main (routeTree.gen.ts must be regenerated, not hand-merged), each with its migration dry run in a rolled-back transaction on the live project and a separate owner OK before the real migration.
## Not done
No dry runs were run (they need the Supabase project; production migrations need separate approval). No code of these PRs was read line by line yet; the table is from file lists and PR text. Independent review not yet requested.
## Reviewer diff findings (9 Dec 2026, against main 101643e0; reviewer read 735, 736, 738 only)
- All three merge cleanly with main individually. NOT READY for 736 and 738 confirmed; 735 fine after a phone check.
- 736: tc_connect checks is_business_member (staff can open an active link with a distributor) while joining a circle needs is_business_admin. It also reactivates any link whose status is not 'revoked', so a link the distributor declined under another status could reopen. Confirm the full status list of distributor_chemist_links before the dry run.
- 738: cc_preview and cc_activate have no rate limit, so a signed-in script can walk WORD-0000..9999 and learn shops' legal names; add an attempt limit before the owner OK. PR text says "customer's own PIN" but the files contain no PIN code (it reuses wa_pins): fix the text.
- 735: its voice-journey-run.ts change duplicates what PR 741 fixed (now merged); re-run tsc after merging main.
- After any merge: regenerate live-dry-run.sql and routeTree.gen.ts for the next PR.
- Not read by anyone: 733, 737, 740 (737 still needs a bill-privacy review).
## Update 9 Dec 2026 (reviewer Y finished all reads)
- 733 and 740: documentation only (RELEASE-REGISTER.md; HANDOVER.md); merge cleanly with main and each other; no keys/emails/phones; fine to merge in any order. Their claims (migration live, deployments c8f301ae / 2ebf5d86 succeeded, live checks) are other sessions' reports, NOT verified evidence. Not merged (no authority).
- 735, 736, 738: reviewed earlier (see above). 737: reviewed (PR737-review-and-owner-options.md). All six PRs on the list have now had an independent read. 746 (Gemini supervisor pilot, now conflicting with main) is not on the list and unreviewed.
