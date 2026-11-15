# RxFingertip roadmap

## Guest browsing usability (15 Nov 2026, preview only)
- [ ] Open existing feature URLs without sign-in redirects, keeping private screens unmounted for guests.
- [ ] Add bilingual action-time sign-in prompts and check guest navigation, photos and privacy boundaries.
- [ ] Run library tests and automatic build checks; no database changes or publication.

## Floating voice assistant and bulk expiry photos (14 Nov 2026, preview only)
- [ ] Global voice/text controls, consented fallbacks, strict actions and review.
- [ ] Private command logs, owner settings, atomic AI allowance and SQL-only reports.
- [ ] Durable photo jobs, resumable uploads, manual/duplicate review and expiry exports.
- [ ] Run focused and existing tests; check mobile preview and record limitations.
- [ ] Closed-app queue activation waits for an external scheduler; no publication authorized.

## Universal accounting steps 4–5 (10 Nov 2026, preview only)
- [ ] Extend the existing Customer Vault engine for calculated bills, allocations/advances, returns, openings, named money accounts, corrections and audited reminders; prepare SQL offline only.
- [ ] Build Bills, Khata / Payments and Suppliers workflows plus the active-linked customer's read-only statements, bilingual review/capture and exact balance drill-downs.
- [ ] Run local SQL isolation/formula/acceptance tests and Bun tests; verify preview setup-missing state and synthetic flows; update both AGENTS files and release/rollback notes.
- [ ] Live activation and real-device acceptance: waits for owner-applied SQL and owner review; no publication authorized.

- [ ] Secure GEMINI_API_KEY request (3 Nov): reopen the owner's secure entry form; no application-code edits or publication for this request.
- [ ] Approved optional Lovable AI business-message drafter: paused at owner's secret-only request; gateway enabled and SDK installed, no feature code implemented yet.

- [x] Change #6A: existing-RPC owner switch, all five modules, refreshed session/profile and module-specific home; non-owner/error hidden. Synthetic EN390/TE360 switching through hospital/doctor/patient and back to chemist verified.
- [x] Change #6B: chemist special-drug watch/purchases/reconciliation, existing invoice capture attachment, IST reminders/manual list sharing and pending guidance. 436 library tests pass (63 files, 5,293 assertions); automatic TypeScript/build OK. Synthetic EN390/TE360 add/bill/return/over-entry/settle/history/reload/invoice-reopen and once-daily reminder checks pass; no overflow/page errors. No migration/function/package/publication.
- [ ] Change #6 live acceptance: external unmanaged authentication prevents managed live owner/shop end-to-end checks; owner/chemist must verify real switches, purchase writes, OS invoice uploads and regulator record rules. Weekly WhatsApp remains intentionally unconnected pending n8n/secrets/Meta approval.

- [x] Change #5: role-only public sharing, public invitation handoff, existing-RPC code requests and owner/manual-delivery pending guidance. 422 tests across 61 files pass (5,164 assertions); automatic TypeScript/build OK. Synthetic EN/TE 360/390 flows verify true/false/error requests, optional fields, invalid role/ref, signed-in welcome native/fallback/copy sharing, no overflow or page errors. No migration, function, package or publication changes.
- [ ] Change #5 live acceptance: real deployed request receipt and owner-issued code delivery need owner review; verification used intercepted synthetic requests, not live request records. Physical phone native sharing remains unverified.

- [x] Approved change #4: bilingual how/who guidance for all 36 pending items, sleep overnight and pilot-code setup mappings, pathname-only panel with expandable completion instructions. 410 library tests pass across 60 files (5,058 assertions); automatic TypeScript/build OK. 20 browser checks across EN/TE 360/390 light-mode auth/chemist/patient/hospital demos/empty page verify all expanded helper text, minimum 48px summaries, single panel, no query text or horizontal overflow. Real Android and private-session screens unverified; route mappings tested as pure logic. No migration/function/auth/provider/publication changes.

- [x] Approved change #3: numeric pilot-code entry enabled in public mode env/config; saved/offline sessions preserved, TEST role/shop access opt-in, existing email collapsed. 407 library tests pass (60 files), automatic checks OK; synthetic EN390/TE360 checks cover digits/8-character limit, no auto-account invocation, 401/429/503-once/generic errors, role/shop steps, email expansion and no overflow. Real issued-code sign-in/Android/live acceptance unverified (no live account/data tests). No migration/function/publication changes.

- [x] Approved Vital Check change #2: phone-only sleep diary, scoped overnight start and idempotent guarded save; Steps/Sleep/report lead, scan under Other ways; accepted-pass OCR confidence. 404 tests pass, automatic checks OK, synthetic EN390/TE360 overnight reload/edit/retry/readback/account-isolation verified. No migration/publication. Real Android overnight/live RLS acceptance remains owner/device testing under the existing Vital Check acceptance item.

- [x] Approved Vital Check device-display scan implemented: local OCR/crop/review, provenance validation, separated daily reports and EN/TE. 383 Bun tests pass; automatic typecheck/build OK; synthetic EN390/TE360 crop/edit/confirm/idempotent retry/BP report/hide/withdrawal checks pass; actual Tesseract reads a synthetic 37.2 C display with public GET-only model downloads. No migration, auth/cloud reader change or publication.
- [ ] Vital Check device-display acceptance: real Android/iOS OS pickers and all four physical device displays plus authenticated live save/readback need owner/device testing; external unmanaged auth prevents managed session testing here.

- [x] Owner observations: one collapsed EN/TE SiteShell panel below eligible demo/role/pilot content; device-only account/guest namespaces, per-page editable notes, IST timestamps, all-notes/copy/share/exact Lovable and ChatGPT copy-open handoffs. 320 tests and automatic checks pass; EN390/TE360 browser checks cover save/update/reload/page isolation/all exports/native share success+cancel, exact popup/no opener, clipboard fallback/selectable text, storage denial/no false save, no overflow/min48 controls. Synthetic A/B/guest and patient/chemist task coverage pass. Real external-auth/device native sheets unverified; printing page excluded by source/allowlist but existing launch flag redirects before rendering. No publication.

- [ ] Product-photo reader diagnosis (1 Nov 08:13): published /api/gemma-read logs show 503 not_configured; app secret listing/runtime lacks both Google reader key names. Photo upload triggers local OCR; cloud consent triggers Google; results are browser suggestions until explicit save, quantity remains staff-entered. Prominent draft failure alert added; real Google success/Shop 33 readback blocked on securely connecting existing Google key to app runtime and external authenticated verification. No stock writes or publication.

- [x] Focused patient Google/ChatGPT external shortcuts beneath unified search, paired EN/TE explanation, unchanged search/upload/pilot; 312 library tests pass, automatic build/typecheck OK, synthetic EN390/TE360 browser checks pass for exact new-tab destinations/no opener/no query forwarding and no overflow. No real authenticated/private-data verification or publication.

- [x] Focused pilot patient browsing fix: optional collapsed pharmacy join, home/browse first, unchanged persistent pilot/owner access; 310 tests and automatic build/typecheck pass. Synthetic fresh/no-link EN390/TE360 checks pass for /my-shops → /directory and /my-health search/upload/More, one account across reloads, pending invitation hidden, consent and valid-code checks. Real external-auth checks unavailable; preview router emitted recoverable rendering/hydration messages. No publication.

- [x] Owner patient-home simplification: search with integrated EN/TE mic + upload only; other tasks in More/help, one patient home, privacy/pilot/consent unchanged. 308 tests and automatic checks pass; simulated EN390/TE360 search/upload/readback checks pass. Ready for owner publication review; no publication. Real authenticated/device verification unavailable for external unmanaged connection. See docs/handover/PATIENT-HOME-SIMPLE.md.

- [x] Patient voice/location discoverability: visible /my-health controls and no-link location on /my-shops, optional EN/TE guidance, real bounded audio recorder; 304 library tests pass, mocked EN390/TE360 flow passes and build OK. No actual outgoing messages/publication. See docs/handover/PATIENT-AUDIO-LOCATION.md.

- [x] Owner clarification: vault now uses plain upload-day/month/year labels for every document, no colour coding/month grouping; genuine document dates separate, new title/date fields removed, automatic uploads and collapsed refills retained. 295 tests pass; mocked EN390/TE360 flow passes, build OK. No further database change or publication.

- [x] Patient linked-shop location sharing: EN/TE tapped voice + big GPS button, capture-only preview, explicit sharing confirmation, manual address; 268 library tests pass, automatic checks OK, synthetic/mocked EN 390px / TE 360px / desktop flow verified. No real patient data/messages or publication. Exact files and unrelated publishing scope: docs/handover/PATIENT-LOCATION-SHARING.md.

- [x] 1 Nov narrow product-photo code fix: cloud consent starts reading immediately, existing fields/review preserved; 260 library tests pass and automatic build/typecheck OK. Published POST /api/gemma-read returns 404, preview returns authenticated 401. See docs/handover/PHOTO-READER-CONNECTION.md.
- [ ] Product-photo real provider verification / publication: blocked on securely saving the same existing Google key in Lovable app Secrets (external Supabase secrets are not shared); no authorized product photos/session available for real read test. No publication or inventory writes for testing.

- [ ] Chemist capture correction: separate product / purchase / handwritten sale photo-review and durable draft flows; separate details confirmation, idempotent recording, tests and phone checks.

- [x] Connect existing Supabase project (ref fsftbvchnifshndssowe) — done
- [x] Read-only inspection of existing tables, policies, buckets, functions, migrations
- [x] Landing page, role pages, Pharmacy Stock info pages, six dashboard previews
- [ ] Milestone 1: Telugu-first sign-in, profiles, Mega Pharmacy set-up, staff page, access tests — in progress
- [x] Milestone 1 owner: fingertrip2027@gmail.com is Mega's owner (signed-in owner check still to be done by the owner in the preview)
- [x] Self-service sign-up with account type and own workspace (chemist, distributor, hospital, doctor, patient)
- [ ] M2 shop stock entry with photos (no AI) — needs approval
- [ ] M3 photo reading with human verification — needs AI approval
- [ ] M4 weekly checks, M5 shortage ordering, M6 bills/returns/ledger, M7 pilot cut-over
- [ ] Medicine search (pg_trgm + search_products) — needs product catalogue file
- [ ] Phone OTP sign-in — needs SMS provider
- [x] Login-free entry: public home/roles/info open without sign-in; sign-in asked only on private pages (tested 28 Oct)
- [ ] Full build (owner-authorised 28 Oct): 1 chemist photos, checking status, expiry list, weekly counts DONE; label reading waits on AI cost approval. 2 chemist→distributor linking + orders + confirm/short supply DONE (tested). Bill file upload + party ledger with payments DONE (tested). Next: distributor Excel import (needs sample file), GST bill generation (needs GST rules); 3 patient QR/search/refill/vault; 4 hospital directory; 5 doctor profile/education

## Completion matrix (28 Oct, package A–F run)
| Feature | Route | Status |
|---|---|---|
| Shop stock + front/back photos, review/verify, search | /shop-stock | WORKING, TESTED |
| Expiry buckets, weekly bin counts | /shop-stock | WORKING, TESTED |
| Shortage list → order to linked distributor | /shortages | WORKING, TESTED |
| Distributor product lookup (linked stock) | /shortages | WORKING, TESTED |
| Orders, confirm/short supply | /orders | WORKING, TESTED |
| Bill file upload, party ledger, payments | /orders | WORKING, TESTED |
| Distributor CSV/XLSX import, mapping, dedupe, template | /stock-import | WORKING, TESTED (CSV in browser; XLSX parser wired, not browser-tested) |
| Patient refill reminders | /my-health | WORKING, TESTED |
| One-tap refill re-order to a joined shop (due within 3 days or overdue; no duplicate per refill cycle) | /my-health | BUILT on branch claude/patient-directory-refill-reorder (uses submit_preorder, no DB change; 360px browser, mocked backend) |
| "Ready for pickup" / "Not available" alerts for patients (Got it hides until the shop updates again) | /my-health, /my-shops | BUILT on branch claude/patient-directory-ready-alert (no DB change; 360px browser, mocked backend) |
| Chemist header bell: count of waiting patient pre-orders + newly shared prescriptions (all chemist shops of the user) | header → /patient-orders | BUILT on branch claude/patient-directory-shop-inbox (no DB change; 360px header fits in Telugu/English) |
| Printable counter poster: shop QR + 8-letter code + 3 steps in Telugu and English, fits one A5/A4 page (owner/admin) | /shop-poster | BUILT on branch claude/patient-directory-qr-poster (no DB change; QR decodes to the join link) |
| "My medicines" card: own medicines + doses on one page; print (1 A4 page) or share as text (WhatsApp/SMS) | /my-medicines | BUILT on branch claude/patient-directory-med-card (no DB change; reads own rows only) |
| Patient prescription/report vault (consent, view, delete) | /my-health | WORKING, TESTED |
| Share a vault file with a joined shop for 1/3/7 days (consent, view count, stop sharing) | /my-health, /patient-orders | BUILT on branch claude/patient-directory-vault-share (34 local SQL checks + 360px browser, mocked backend); NOT YET APPLIED |
| Hospital directory (473 public listings, all unverified) | /directory | WORKING, TESTED |
| Prescription reading: private store (own/shop), consent, photo quality hints, typed transcription, per-line confirm/unreadable, review | /rx-reading | BUILT on claude/core-ocr (#26): 20 SQL checks + 44 browser checks. Needs migration 20261030120000 (fixes a live bug: every prescription insert failed) |
| Label/invoice reading from typed or pasted text (strip label -> stock form; invoice rows -> checked purchases) | /shop-stock, /stock-moves | BUILT on claude/core-ocr (#26); reading from photos stays OFF (disabled adapter) until a provider and cost are approved |
| Purchase entry (with distributor invoice no.), daily sales entry, count corrections, closing stock with audited history | /stock-moves | WORKING, TESTED (15 DB checks + 380px browser) |
| Counter calculator | /stock-moves | WORKING, TESTED (380px) |
| Non-moving alerts (stock not sold in 60 days) | /stock-moves | WORKING, unit-tested |
| Purchase invoice rows -> purchases (typed/pasted, checked row by row) | /stock-moves | BUILT on claude/core-ocr (#26); photo/PDF reading waits on OCR approval |
| Order fulfilment: price confirmed lines (rate + GST slab), bill from computed totals, chemist receives into stock, delivery confirmation | /orders | BUILT on claude/core-order-fulfilment (#25): order 10 -> confirm 7 -> bill 558.32 / stock +7 / ledger acceptance test (30 SQL + 30 browser) |
| Returns with credit (send, accept with credit / reject, take back) and invite codes for distributors | /orders | BUILT on claude/core-distributor (#27): 30 SQL + 26 browser checks; ledger = billed - paid - credited |
| GST invoice document generation | — | BLOCKED: GST rules (distributor still uploads their own bill file) |
| Patient medicine search | — | BLOCKED: verified catalogue (master_products empty) |
| Patient QR join / pre-order to chemist (consent, leave, rotate code, ready/collected) | /join/$code, /my-shops, /patient-orders | BUILT on branch claude/patient-directory-qr-preorder (58 local SQL access checks + 360px browser with mocked backend); NOT YET APPLIED to the Supabase project |
| Hospital self-managed profile (specialties, 24×7 emergency, insurance desk, lab pickup, phone) | /doctors | WORKING, TESTED (always shows Not verified) |
| Hospital/doctor verification by directory editors (note required; owner edit -> recheck) | /directory-admin, /doctors | BUILT on claude/core-platform: 15 SQL + 16 browser checks |
| Lab + emergency directory (casualty, ambulance, blood bank, 24h pharmacy), helplines, editor-verified listings with note and 1-year recheck | /directory?tab=labs, /directory?tab=emergency, /directory-admin | BUILT on branch claude/patient-directory-labs-emergency (24 local SQL checks + 360px browser, mocked backend); NOT YET APPLIED; no listings until editors add real ones |
| Doctor profile + public doctor/hospital search | /doctors | WORKING, TESTED (10 DB checks + 380px browser; no profiles yet) |
| Doctor educational content | /learn | WORKING (optional module), content pending |
| Learning video player (play/pause/seek/full screen, Telugu/English, 4 category filters, loading/error) | /learn (linked from Chemist, Distributor, Patient, Doctor) | WORKING, TESTED (browser playback 360/390px with our own generated test clip, removed after) |
| Video upload / publish / unpublish / delete (shop owners/admins only, rights checkbox, private storage) | /learn | WORKING, TESTED (29 access checks: scripts/videos-wa-check.ts) |
| Real educational video content | /learn | PENDING: no approved clips yet |
| WhatsApp test bot smooth-responder v5 (fail-closed signature, Meta GET challenge, body-hash idempotency, fast ACK + queued retry, Telugu/English hi menu 1-5 with public app links, STOP/START, masked logs) | Supabase Edge Function smooth-responder | TESTED (9 Deno tests + 7 real-database checks, test rows removed); NOT YET DEPLOYED: owner pastes into Supabase dashboard |
| WhatsApp live replies / alert templates | — | BLOCKED: owner approval, Meta account shows "Business Account locked" (131031), WA_LIVE_SEND + WA_TEST_RECIPIENTS, template approval |

## Claude core takeover (30 Oct) — draft PRs, nothing applied to production
| PR | Branch | What |
|---|---|---|
| #23 | claude/core-whatsapp-signature | WhatsApp webhook: signature on raw bytes, strict header; 16 Deno tests |
| #24 | claude/core-db-security | Grants match RLS policies (production audit: 556 extra rights today) |
| #25 | claude/core-order-fulfilment | Price, bill from computed totals, receive into stock, ledger summary |
| #26 | claude/core-ocr | Prescription/label/invoice reading with human review; prescription audit bug fix |
| #27 | claude/core-distributor | Invite codes, returns with credit, XLSX import browser-tested |
| — | claude/core-platform | Upload type limits on all 5 buckets; doctor/hospital verification |
Production migrations: all applied as of 30 Oct (owner-approved). New ones go in supabase/tests/pending-migrations.txt until applied; run supabase/tests/live-dry-run.sql first (always rolls back).

## Gemma AI (31 Oct)
- [x] Optional "Read with Gemma AI" on product/purchase capture (opt-in, suggestions only); sales bills manual
- [x] /stock-report date-range report (paise, confirmed only) + optional "Explain this report"
- [ ] BLOCKED: GEMMA_API_KEY (or GEMINI_API_KEY) not saved — owner adds in Project Settings → Secrets; then live Gemma test with synthetic pack photo
- [x] Report corrections (31 Oct review): exact paged reads (≤500/page, fail on partial/changed/duplicate), linked distributor bill GRAND totals separate from capture line values and movement values, today's balance only (no historical balance), real-calendar + IST dates, Gemma thinking off, explanations with unverified numbers are not shown
- Reference: GitHub PR #56 (Sridhar-2222/rx-at-your-fingertips, codex/chemist-date-range-reports, head 370ca522) exists; left open, not merged or closed
- [x] Returning pilot patients keep their sign-in; Continue as pilot patient; Welcome skip (1 Nov)

- [ ] Share into the app (3 Nov): Android Share menu → Rx Fingertip → /share-receive → vault or purchase/sales capture. Written on GitHub; needs type/build check in Lovable and a real-phone test (installed app).

- [x] Gemma reader: log Google error reasons; diagnose 502 (no publish)
- [x] Gemma reader: 90 s wait + one retry on 500/503/timeout (no publish)
