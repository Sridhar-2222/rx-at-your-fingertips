# Fingertip implementation TODO

This is the working delivery list for the existing Rx Fingertip application. It is derived from `docs/audit/COMPLETE-IMPLEMENTATION-REGISTER.md` and must be updated whenever a work package is actually completed. A build, route, button, or unit test is not completion evidence for a live business workflow.

## Completed in this task

- Existing application, source repository, route tree, Supabase project, migrations, and security guidance audited.
- Persistent authenticated owner observations added with RLS and a private improvement register at `/improvement-register`.
- Guest local observation/export behavior retained.
- Owner-observation migration applied to the connected Supabase project.
- Source committed to `main`; tests, typecheck, build, and whitespace checks passed.
- Full functional audit written to `docs/audit/COMPLETE-IMPLEMENTATION-REGISTER.md` and eight area reports.

## Phase 1 — production parity and acceptance foundation

### Developer-owned

- [ ] Add dedicated SQL/security tests for `owner_observations`: anonymous denial, author isolation, platform-owner access, immutable author identity, constraints, updated timestamp, and delete behavior.
- [ ] Add a maintained `/manus-routes.json` route manifest covering public, authenticated, dynamic, and API-excluded page routes.
- [ ] Fix the local preview artifact mismatch so a clean preview can render the built application for visual inspection.
- [ ] Add visible retry/error handling where current data failures collapse into empty states, starting with PatientCommunication shop loading.
- [ ] Resolve the documented `/stock-moves` 1,000-row completeness limitation or clearly expose an accepted limitation in the UI.
- [ ] Correct stale verification copy and the `doctors-view.ts` versus `core2.ts` documentation mismatch.

### Owner/developer acceptance

- [ ] Confirm the deployed `20261106150000_owner_observations` migration, `is_platform_owner` implementation, owner allow-list, grants, and redirects.
- [ ] Provide controlled representative accounts: chemist owner/staff, second chemist/shop, distributor owner/staff, hospital/clinic owner/admin, doctor, patient, directory editor, and outsider.
- [ ] Run authenticated route, direct-access, safe-next, offline/5xx, session persistence, sign-out, and cross-role/cross-shop denial tests.
- [ ] Review retention/deletion requirements for persistent owner observations and approve the register administrator model.
- [ ] Seed representative public directory, doctor/hospital profile, care listing, announcement, and published learning-video records.

### External/owner dependencies

- [ ] Verify Supabase/Auth/PostgREST/RLS/storage configuration, deployed migration ledger, private buckets, signed URLs, and network availability.
- [ ] Verify pilot-access Edge Function, email confirmation/reset provider, environment variables, redirects, rate limits, and device-account behavior.

## Phase 2 — Chemist and trade workflows

### Developer-owned

- [ ] Close concrete defects discovered by live acceptance in pharmacy profile/membership/staff, product capture, purchase invoice, sales bill, stock records, stock review, stock report, shortages, stock book, stock moves, and special-drug pages.
- [ ] Implement the intentionally unbuilt Chemist services only after owner approval of their workflow: patient registration/history/reminders/follow-up/WhatsApp/Rx matching; stockist directory/WhatsApp; GST/customer/print-share invoice; business documents; fast-moving/profit/download reports; expenses/profit.
- [ ] Add data models, RLS/RPCs, route controls, tests, and status-register entries for every newly implemented service.

### Owner/developer acceptance

- [ ] Run live read-after-write and failure/retry/offline tests for stock entries, photos, invoices, sales, movements, reports, shortages, orders, returns, and special drugs.
- [ ] Run two-shop and two-role trade tests covering links, visibility modes, orders, short supply, cancellation, reservations, retries, bills, receipts, payments, returns, and ledger reconciliation.
- [ ] Test representative mobile/desktop files, camera/gallery/document picker, duplicate upload retry, session loss, and large-shop data.
- [ ] Decide whether browser-local business analytics remains local-only or becomes a live operational report.

### External/owner dependencies

- [ ] Configure/approve optional Gemma/Gemini access and data terms for permitted product/purchase reading only.
- [ ] Provide linked distributor, patient-consent, seeded stock, and representative document/photo data.
- [ ] Document that distributor inventory is an uploaded snapshot plus app reservations, not an external ERP/POS real-time feed.

## Phase 3 — Patient and clinical workflows

### Developer-owned

- [ ] Fix any live defects in patient home, medicines, vault, shop join/leave, pre-orders, record sharing, pickup, and shared-file receiver found by controlled acceptance.
- [ ] Keep automatic prescription OCR disabled unless the owner approves a provider, data terms, clinical review model, and implementation scope.
- [ ] Implement hospital/clinical workflows only from approved requirements; do not invent patient, visit, admission, or clinical schemas.

### Owner/developer acceptance

- [ ] Run controlled patient/chemist tests for sign-in, join/leave, pre-order, response, vault upload/view/delete, sharing/revoke/expiry, medicine card print/share, and pickup handling.
- [ ] Validate medical/privacy copy, free-text pre-order review by pharmacists, directory accuracy, verification labels, emergency helplines, and external-search disclaimers.
- [ ] Perform Android/PWA/device tests for camera, share sheet, clipboard, print, service worker, offline shell, and signed-out return.

### External/owner dependencies

- [ ] Confirm Google/ChatGPT handoff expectations, optional WhatsApp/phone/location behavior, and whether audio/location remain user-controlled OS handoffs or become true in-app messaging.
- [ ] If true messaging is approved, supply retention, authorization, audit, retry, recipient, and delivery-confirmation requirements.

## Phase 4 — Hospital and doctor platform

### Developer-owned after scope approval

- [ ] Build hospital department workspaces for OPD, IPD/wards, pharmacy, laboratory, radiology, and nursing.
- [ ] Add department staff permissions/RLS, patient/visit/admission/discharge records, cross-department sharing, and audit behavior.
- [ ] Add consultation, appointment, registration, follow-up, enquiry, and hospital operational/accounting workflows as separately approved outcomes.
- [ ] Add structured hospital facts and fact-grounded answers only from owner-supplied data and approved privacy rules.

### Owner/developer acceptance

- [ ] Define each department's screens, actors, permissions, records, lifecycle states, reports, and acceptance data.
- [ ] Assign and periodically review `directory_editors`.
- [ ] Confirm whether the public directory should expose a discoverable authenticated `/directory-admin` link.
- [ ] Provide hospital administrators and representative data for review.

## Phase 5 — Communications and external services

### Developer-owned after approval

- [ ] Add retry/error UI for patient communication and any other collapsed-empty-state paths.
- [ ] Add only explicitly approved WhatsApp, audio/location delivery, AI, or OCR integrations with consent, audit, failure, and rollback behavior.

### Owner/external dependencies

- [ ] Deploy/configure/test Meta WhatsApp/Graph webhook, Edge Function, secrets, `WA_LIVE_SEND`, approved recipients, templates, and rollback.
- [ ] Publish rights-cleared learning clips and test signed URLs, upload/publish/unpublish/delete and private storage boundaries.
- [ ] Verify production host routing for `/offline` and `/offline.html`, PWA install/offline/share-target behavior, and destination uploads.
- [ ] Supply any approved OCR/AI provider credentials, quota, data terms, and clinical review process.

## Completion rule

The application may be called production-ready only when each service has an evidence-backed status, all developer-owned work is implemented and tested, all owner-owned decisions/data/accounts have been supplied and accepted, external integrations have been exercised or explicitly excluded, and the impossible-now list is visible rather than silently promised.
