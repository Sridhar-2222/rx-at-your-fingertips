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
