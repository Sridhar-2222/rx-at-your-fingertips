# Architecture assessment and rearrangement plan — version 1 (for owner + supervisor review)

Status: SOURCE-ONLY. Branch claude/architecture-audit, docs only. No live bot decode (v167/v107 unavailable), no device test, no live logs. Nothing is deleted, replaced or deployed. Waiting for review before any next block.

## 1. Evidence level
| Claim | Evidence |
|---|---|
| 207 page routes, 29 API routes in src/routes | counted from files (source) |
| In bot-only mode 132 page routes stay open, 75 show the WhatsApp landing | computed by running pageStays() over the route list (source) |
| /go/<code>: used/expired or malformed code opens /work, whatever the person wanted | src/routes/go.$code.tsx (source) |
| Bot menus mint /go links via wa_go_create; paths limited to GO_PATHS (~45) | handler.ts, wa-go.ts (source) |
| Live bot (v167/loader v107) shows the Work card for "Hi" | owner screenshot (live); cause UNPROVEN, needs v107 decode |

## 2. Current architecture (source)
- Front door: WhatsApp bot. Menus send one-time /go links (10 min, single use). /go signs in (magic-link token made server-side) → path from the bot.
- Landing logic is spread over FIVE "homes": / (bot-only landing), /screens (role cards), /work (jobs home, also the fallback for bad /go codes), /chemist-home, /hospital-home, plus /pharmacy, /vault, /business-app, /rx-desk, /driver, /passenger…
- Bot-only mode (BOT_ONLY=true) hides pages by allowlists: KEPT_PATHS, KEPT_SECTIONS, RX_DESK_SECTIONS, TESTER_SECTIONS. A hidden page shows a "chat on WhatsApp" screen with a link back to WhatsApp.
- Auth: PIN (number+PIN), email code, password, /go. Session gate on /_authenticated sends to /auth?next=.

## 3. Evidence-backed causes of wrong screens / loops (source-level)
1. /go fallback is fixed to /work: an expired/used button lands on the Jobs home for a chemist or patient.
2. Hidden-page screen sends people back to WhatsApp, which sends a new /go link: a WhatsApp → page → WhatsApp loop for any department whose pages are not on the allowlists.
3. Several competing "home" pages and role pickers (/screens, /work, *-home) mean the destination depends on which bot version/menu row sent the link.
4. Bot-only allowlists live in 4 lists plus GO_PATHS plus the SQL function wa_go_path_ok; they can drift (a test checks only GO_PATHS vs SQL).
5. Live behaviour differs from repo: live bot is v167/loader v107, repo has v106/v36, so some live behaviours cannot be explained from source. (UNPROVEN)

## 4. Proposed architecture
- One entry resolver: /enter?to=<role> (public). Order: valid session → role home; else PIN/number sign-in with `next`; else bot. Every bot link and direct URL uses it.
- Permanent direct routes per department (do not change): /chemist, /distributor, /patient, /doctor, /hospital, /work, /temple, /driver, /passenger, /business-app, /vault, /kids, /learn-teach.
- /go fallback goes to the person's own department home (from the link's intended path prefix / their membership), not /work.
- Hidden pages: show "open from WhatsApp" only for signed-out users; a signed-in user is sent to their department home (breaks the loop).
- One allowlist source file consumed by bot-only, wa-go and a generated SQL list; test fails on drift.
- Shared login: PIN first; session kept; no email detour; one `next` handling.

## 5. Inventory decisions (first pass; detail list by route in the appendix to be generated)
| Group | Decision | Reason |
|---|---|---|
| /go, /auth, PIN, /resume-edit | KEEP (REPAIR fallback) | working sign-in chain; fallback wrong |
| /screens, /work, /chemist-home, /hospital-home | REPAIR → one resolver | competing homes |
| Role department pages (chemist/distributor/patient/doctor/hospital desks) | KEEP | data/RLS preserved |
| 75 hidden routes (old reach/health/business screens) | KEEP code, RETIRE from navigation until approved | bot-only owner decision |
| Paused departments (driver/passenger) | KEEP paused | owner decision |
| Legacy pilot/code sign-in flows | RETIRE (already retired in docs) | confirm no references |
| Four allowlists + SQL | REPLACE with one source | drift risk |

## 6. Preservation
Data, RLS, storage, consent, privacy rules and paused departments unchanged. No schema change in blocks 1-3.

## 7. Migration sequence (each block waits for review)
1. Test-only: write route/redirect map tests (no behaviour change).
2. /go fallback → department home; signed-in hidden-page redirect.
3. /enter resolver behind direct routes; bot links switch to it (needs v107 reconciliation).
4. Single allowlist generator + drift test (SQL migration drafted, applied only by owner).
5. Retire unused navigation after review.
Rollback: each block is a separate commit; revert it; old routes stay.

## 8. Acceptance (real Android / WhatsApp — NOT yet run)
New number, returning with session, expired session, used /go button, each of 6 departments: lands on its own home in ≤2 taps, no WhatsApp→page→WhatsApp bounce, back button returns to WhatsApp chat.

## 9. Per-feature status (done / missed / blocked)
- Route inventory by source: done. Route-by-route appendix: missed (next).
- Live decode of v167/v107: BLOCKED (Z).
- Android/WhatsApp walks: BLOCKED (no device).
- Telugu explanation for owner: see PR comment.

## 10. Decisions needed
Owner: (a) approve one resolver /enter and fallback to department home; (b) confirm which 75 hidden routes may be retired from navigation; (c) keep drivers/passengers paused.
Supervisor: authorise blocks 1–2 (tests + fallback) as the first block; Z to supply v107 source.
