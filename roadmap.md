# RxFingertip roadmap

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
| Patient prescription/report vault (consent, view, delete) | /my-health | WORKING, TESTED |
| Hospital directory (473 public listings, all unverified) | /directory | WORKING, TESTED |
| Label reading (OCR) | — | BLOCKED: AI cost approval |
| Purchase entry (with distributor invoice no.), daily sales entry, count corrections, closing stock with audited history | /stock-moves | WORKING, TESTED (15 DB checks + 380px browser) |
| Counter calculator | /stock-moves | WORKING, TESTED (380px) |
| Non-moving alerts (stock not sold in 60 days) | /stock-moves | WORKING, unit-tested |
| Purchase invoice photo/PDF attachment | — | NOT STARTED (structured purchase entry works) |
| Returns / delivery confirmation, GST bill generation | — | BLOCKED: GST rules |
| Patient medicine search | — | BLOCKED: verified catalogue (master_products empty) |
| Patient QR join / pre-order to chemist | — | NOT STARTED |
| Hospital self-managed profile (specialties, 24×7 emergency, insurance desk, lab pickup, phone) | /doctors | WORKING, TESTED (always shows Not verified) |
| Hospital/doctor verification by Rx Fingertip | — | BLOCKED: verification process undecided |
| Doctor profile + public doctor/hospital search | /doctors | WORKING, TESTED (10 DB checks + 380px browser; no profiles yet) |
| Doctor educational content | /learn | WORKING (optional module), content pending |
| Learning video player (play/pause/seek/full screen, Telugu/English, 4 category filters, loading/error) | /learn (linked from Chemist, Distributor, Patient, Doctor) | WORKING, TESTED (browser playback 360/390px with our own generated test clip, removed after) |
| Video upload / publish / unpublish / delete (shop owners/admins only, rights checkbox, private storage) | /learn | WORKING, TESTED (29 access checks: scripts/videos-wa-check.ts) |
| Real educational video content | /learn | PENDING: no approved clips yet |
| WhatsApp bot logic: hi menu, Telugu/English, STOP/START, app links, duplicate-safe, status never downgrades, alert templates order_update/bill_ready | src/lib/wa-bot.ts | TESTED with mock store (no real messages) |
| WhatsApp bot receiver (Meta challenge + signature check, stores events/contacts/replies) | /api/public/wa-bot/webhook | PARTIAL: built, switched OFF (WA_BOT_ENABLED); not tested against the live database or Meta. Existing smooth-responder webhook untouched |
| WhatsApp live sends / alert templates approved in Meta | — | BLOCKED: owner approval, WA_LIVE_SEND, template approval, choosing which webhook Meta calls |
