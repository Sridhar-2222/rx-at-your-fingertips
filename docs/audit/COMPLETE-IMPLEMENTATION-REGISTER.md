# Fingertip Complete Implementation Register

**Repository:** `/home/ubuntu/rx-at-your-fingertips`  
**Audit date:** 2026-11-06  
**Source audits:** `area-01-public-roles.md` through `area-08-security-platform.md`  
**Register status:** authoritative implementation baseline; not a production certification

## 1. Reading this register

This register consolidates all eight functional-area audits without converting source/build/test evidence into production claims. **Verified** means the bounded repository claim is supported by focused tests, source inspection, migration evidence, typecheck, or build output. **Partial** means implementation exists but live data, authenticated read-after-write, browser/device behavior, storage, provider delivery, or deployment state remains unverified. **Pending / Not built yet** means the route, control, data path, permission model, or acceptance evidence is absent or intentionally disabled. **Impossible now** records claims that cannot be made with the current tools, credentials, runtime, or external services.

A route existing in `routeTree.gen.ts`, a link existing in a catalogue, a component rendering, or a successful build is not sufficient to claim a business workflow works. No item below should be marked complete until the stated acceptance evidence exists.

## 2. Executive decision register

| Decision | Current authoritative position |
|---|---|
| Production readiness | **Not certified.** No connected production Supabase session, representative authenticated accounts, live browser read-after-write run, or provider delivery run was available. |
| Code/build health | Strong. Focused suites passed in every area; TypeScript and production build passed where audited. |
| Security posture | Strong intended design: RLS, security-definer RPCs, private buckets, signed URLs, audit logs, owner/member checks, and local SQL tests. **Deployment parity and live isolation remain open.** |
| Public/catalogue surfaces | Implemented at source/test level. Visual browser verification was blocked by the missing `dist/server/server.js` preview artifact. |
| Chemist stock/capture | Substantial implementation, but live storage, RPC, read-after-write, device, and large-shop acceptance remain open. |
| Trade/fulfilment | Strong synthetic SQL and unit evidence; live two-party trade, storage, receipt, payment, return, and import acceptance remain open. |
| Patient workflows | Strong logic/security evidence; live two-account, storage, device, shop, pickup, and pharmacist acceptance remain open. |
| Hospital operations | Public profiles/directories/announcements are partial; OPD, IPD/wards, pharmacy, laboratory, radiology, nursing, and operational workflows are **not built**. |
| OCR and communications | Prescription OCR and automatic handwritten sales OCR are intentionally disabled/not built. WhatsApp, PWA, video playback, audio/location delivery, and Gemma are externally dependent and unverified. |
| Owner register | Local guest and persistent owner-observation paths exist; production migration, owner identity/allow-list, SQL behavior tests, and live isolation remain open. |

## 3. Inventory totals

Counts are inventory entries from the eight supplied audit result sets, preserving duplicate route references where the source audit listed them as separate area inventory entries. They are not claims of unique URL count.

- **Routes / route groups:** 89
- **Services / service groups:** 72
- **Open work packages:** 41 grouped pending items, excluding impossible claims and individual test cases

## 4. Department/service register

### Area 01 — Public, roles, demos, and landing pages

**Routes and status**

- `/` — **Verified, source-level public shell; visual/live rendering pending.** Bilingual landing, role cards, invitation banner, WebSearch, guest-demo CTA.
- `/roles/$role` — **Verified catalogue/slug validation; linked workflows partial.** Five role slugs; invalid slugs rejected.
- `/dashboards` — **Verified source-level preview shell.** Six dashboard preview cards.
- `/dashboards/$role` — **Partial.** Status/link integrity passes; “Working” is not secure-role or live business proof.
- `/demo` — **Verified static demo index; rendered UI pending.** Five synthetic-data role demos.
- `/demo/$role` — **Verified static/no-real-data behavior; auth handoff partial.** Safe-next routing passes; sign-in/persistence not live-tested.
- `/directory` — **Partial/external dependency.** Public hospital/lab/emergency data, filters, calls, verification states, editor link; live rows/RLS/network not verified.
- `/doctors` — **Partial/external dependency.** Public profiles, filters, calls, verification, owner editor; live reads/saves/owner isolation not verified.
- `/learn` — **Partial/external dependency.** Published video catalogue, signed player, owner/admin management; no live object, signed URL, upload, publish, or delete run.
- `/auth?next=<path>` — **Pending external dependency.** Safe-next logic passes; auth-code exchange and session establishment require provider and credentials.
- Private linked destinations (`/shop-stock`, `/purchase-invoice`, `/sales-bill`, `/stock-records`, `/orders`, `/stock-moves`, `/shortages`, `/rx-reading`, `/stock-import`, `/my-health`) — **Partial.** Auth gate and route links exist; authenticated role/workspace E2E not run.

**Services and ownership classification**

- Bilingual public landing page with role cards, invitation banner, WebSearch, and guest-demo CTA — **Verified source-level; live visual pending; application owner/developer owns preview and acceptance.**
- Five public role catalogues with slug validation and working/coming-soon labels — **Verified catalogue; linked business workflows partial; owner/developer must validate claims.**
- Six fixed-content role dashboard previews with status pills and route links — **Verified catalogue integrity; Working labels partial until secure role acceptance.**
- Five-role guest demo with synthetic stats/rows and optional auth handoff — **Verified isolation/routing logic; live auth return pending; owner/developer.**
- Public hospital/labs/emergency directory workflows — **Partial/external; owner seeds data and tests anonymous reads.**
- Public doctor/hospital profile directory and conditional signed-in owner editor — **Partial/external; owner assigns test accounts and directory editor.**
- Public learning-video catalogue, signed URL player, and authenticated owner/admin management — **Partial/external; owner publishes rights-cleared objects and runs storage tests.**
- Authenticated route gate and safe-next redirect for private destinations — **Verified client logic; production authorization partial; owner/developer must run direct-access and RLS tests.**

**Exact open work**

1. Run authenticated acceptance for every dashboard feature marked Working, with representative chemist, distributor, patient, hospital, and doctor/workspace accounts, including cross-shop/cross-patient denial.
2. Run anonymous/authenticated smoke tests for all routes, invalid slugs, auth return paths, offline/5xx behavior, and safe-next rejection.
3. Seed/confirm representative directory, profile, listing, verification, and published video records; test loading, empty, error, filter, call, signed playback, and mutation states.
4. Exercise profile save/publish and verification-staleness behavior with owner/non-owner accounts; exercise video upload/publish/unpublish/delete and private storage boundaries.
5. Decide whether public `/directory` should expose discoverable `/directory-admin`.
6. Fix the local preview artifact mismatch or provide staging/deployed URL; `vite preview` failed because `dist/server/server.js` was missing even though production build passed.

**Dependencies/impossible claims:** Supabase project/migrations/Auth/RLS/storage/signed URLs/network; pilot credentials; directory editor and published data; browser media support; Google search destination; hosting runtime. Cannot claim live public route success, secure role isolation, video playback, invitation/auth-code exchange, or visual UI success with current evidence.

### Area 02 — Chemist workspace and Reach services

**Routes and status**

- `/pharmacy` — **Partial.** Signed-in home, profile/membership/staff/profile controls; live member/workspace/profile writes unverified.
- `/reach/$area` — **Verified catalogue/UI gating; live authorization partial.** Exact nine-area order/count and Not built yet labels pass.
- `/feature/$role/$id` — **Verified registry/link/status behavior; business completion not proven.**
- `/shop-stock` — **Partial.** Private product capture, photo review, local/optional cloud reading, confirmation/RPC persistence; no live storage/read-after-write.
- `/purchase-invoice` — **Partial.** Invoice capture/recording path; live upload and stock effects unverified.
- `/sales-bill` — **Partial.** Manual handwritten sales capture; automatic sales OCR intentionally absent.
- `/stock-records` — **Partial.** Entries, expiry, photos, weekly checks; live isolation and reads/writes unverified.
- `/stock-review` — **Partial.** Replenish/count/retake/hold/OK logic tested; live data freshness/query completeness unverified.
- `/stock-report` — **Partial/external.** Exact-read report logic and optional Gemma explanation; live data/provider response unverified.
- `/shortages` — **Partial/external.** Shortage entry, distributor lookup, order submission; linked-party flow unverified.
- `/orders` — **Partial linked dependency.** Trade, fulfilment, billing, receipt, returns, ledger; no live order run.
- `/stock-book` — **Partial linked dependency.** Daily statement, CSV/print; no authenticated live read.
- `/stock-moves` — **Partial linked dependency.** Movement history/RPC; live run and >1,000-row completeness open.
- `/special-drugs` — **Partial linked dependency.** Records/reconciliation/attachments/manual share; live chemist testing open.
- `/rx-reading`, `/patient-orders`, `/doctors`, `/my-health`, `/learn` — **Partial linked dependencies.** Reach links are present; each underlying patient/prescription/directory/video workflow remains separately unverified.

**Services and status**

- Chemist signed-in home with nine Reach buttons, medicine search, all-features link, video, staff management, and profile controls — **Partial.**
- Reach area pages with role-specific linked and explicitly Not built yet items — **Verified catalogue/UI; not authorization proof.**
- Generated feature inspection pages for every Chemist Reach item — **Verified registry only.**
- Product photo capture/private storage/manual confirmation/save-to-stock — **Partial; owner/developer live device/storage/RPC acceptance.**
- Purchase invoice capture and recording — **Partial; owner/developer live document and stock acceptance.**
- Handwritten sales-bill capture and stock movement — **Partial; manual only; automatic OCR pending/not built.**
- Stock records, expiry grouping, photo editing, typed label reading, and weekly shelf checks — **Partial.**
- Stock review recommendations — **Verified pure logic; partial live data.**
- Date-range stock report — **Partial/external Gemma dependency.**
- Shortage list, stock lookup, and linked-distributor order — **Partial/external.**
- Distributor order/bill/return/ledger destinations — **Partial/external.**
- Daily stock book — **Partial.**
- Prescription, patient pre-order, doctor/hospital, personal vault, and learning-video destinations — **Partial linked dependencies.**
- Planned patient registration/history/reminders/follow-up/WhatsApp/Rx matching; stockist directory/WhatsApp; GST/customer/print invoice; business documents; fast-moving/profit/download reports; expenses/profit — **Not built yet.** No route/control/schema/RPC/permission/acceptance path was inspected.

**Exact open work:** run live authenticated read-after-write and cross-shop/cross-role denial tests; verify profile/membership/staff RPCs; test private storage, camera interruption, duplicate upload retry, session loss; verify movement/date-report semantics; exercise shortage/order edge cases; retain all Not built yet labels until implemented. Dependencies: Supabase/Auth/RLS/RPC/storage/network, Gemma/Gemini optional secret, browser camera/gallery/share/Tesseract, distributor link, patient consent/data, staging host. Impossible: real OCR quality, AI behavior, camera, signed URLs, distributor settlement/delivery, WhatsApp, patient outcomes, or unbuilt services cannot be claimed.

### Area 03 — Distributor, orders, fulfilment, billing, and analytics

**Routes and status**

- `/orders` — **Partial.** Chemist/distributor trade, orders, fulfilment, bills, ledger, returns, sharing; no live transaction.
- `/patient-orders` — **Partial.** Chemist QR/code and incoming preorder response; live cross-role flow pending.
- `/stock-import` — **Partial.** Distributor owner/admin CSV/XLSX import, merge, publish/history; real files not run.
- `/business-analytics` — **Partial/verified logic.** Browser-local CSV/XLSX analytics; no live journey or confirmation that live analytics is desired.
- `/join/$code` — **External/owner dependency.** Required public patient shop-join handoff.

**Services and status**

- Chemist-distributor link requests/acceptance/decline — **Partial; SQL/unit evidence, live two-shop test pending.**
- Distributor stock visibility hidden/availability/exact — **Partial; security tests, live redaction pending.**
- Chemist order submission, short supply, cancellation, reservation, idempotent retry — **Partial; synthetic SQL verified, live pending.**
- Fulfilment pricing, GST, private bill upload/access, chemist receipt, stock movement/audit — **Partial; calculations/SQL verified, live storage/receipt pending.**
- Bills, append-only payments, accepted-return credits, bilateral ledger — **Partial; live reconciliation pending.**
- Patient QR/code join and chemist preorder response — **Partial; live OTP/contact/QR/cross-role flow pending.**
- Distributor CSV/XLSX import, SHA dedupe, validation, merge, transactional publish, freshness/history — **Partial; representative mobile/desktop files pending.**
- Browser-only business analytics — **Verified calculation logic; partial operational product; owner must decide local-only vs live analytics.**

**Exact open work:** deployed two-shop link/share/order/cancel/reservation tests; real PDF/photo bill, signed access, partial receipt and stock reconciliation; bilateral payment/return ledger; QR join → preorder → response; malformed/duplicate/reserved-stock import tests; confirm generic `BillForm` versus computed `record_bill_from_order` boundary. Dependencies: Supabase Auth/Postgres/RLS/Storage, real accounts, file APIs, WhatsApp/Web Share/telephone, external ERP/POS intentionally out of scope. Impossible: production E2E, tenant isolation, ERP-real-time inventory, OTP/WhatsApp/native-share/device-picker behavior cannot be certified now.

### Area 04 — Patient health, medicines, shops, records, and pre-orders

**Routes and status**

- `/my-health` — **Partial.** Patient home composition and private data require live session/data.
- `/my-medicines` — **Partial E2E; logic/security evidence verified.** Medicine CRUD/card logic passes; browser/session not run.
- `/my-shops` — **Verified logic/security; partial E2E.** Join/leave and shop listing depend on deployed RPCs/accounts.
- `/patient-orders` — **Verified logic/security; partial E2E.** Patient ordering and chemist inbox need live two-party flow.
- `/share-receive` — **Partial/browser dependency.** Local IndexedDB receiver; destination upload is separate.
- `/join/$code` — **Verified route handoff logic; live code/auth pending.**

**Services and status**

- Patient health home with search, vault, Vital Check, refills, reorder/pickup, optional help — **Partial.**
- Patient medicine/refill CRUD and printable/shareable medicine card — **Logic/security verified; E2E partial.**
- Patient search with Google/ChatGPT shortcuts and directory handoff — **Partial/external; not medical advice or verified stock.**
- Private prescription/report vault upload/list/view/metadata/delete — **Logic/security/tests verified; storage/browser E2E partial.**
- Time-limited patient-to-chemist record sharing — **Logic/security/tests verified; live signed URL/two-account E2E partial.**
- Optional chemist-shop join/leave — **Logic/security/tests verified; live auth/code flow partial.**
- Patient medicine pre-order submit/list/cancel — **Logic/security/tests verified; pharmacist receipt/fulfilment partial.**
- Chemist preorder inbox and status response — **Logic/security/tests verified; production membership/RPC partial.**
- Browser-local shared-file receiver — **Logic verified; PWA/device/destination completion partial.**

**Exact open work:** controlled live sign-in/join/leave/preorder/response; vault upload/view/delete and share/revoke/expiry; medicine card print/share; migration/RPC/grant/bucket verification; Android/PWA/device QA; directory/verification/helpline maintenance; pharmacist acceptance for free-text items and pickup. Dependencies: Supabase/Auth/Storage/RLS/RPC, Google/ChatGPT, HTTPS service worker/IndexedDB/Web Share/camera/clipboard/print, directory operators, optional WhatsApp/phone/location. Impossible: live E2E, medical correctness, real stock/pickup, physical fulfilment, and device behavior cannot be claimed.

### Area 05 — Hospital, doctor, profiles, departments, directory, and announcements

**Routes and status**

- `/doctors` — **Partial/external.** Public profiles and owner controls; live data/RLS/save not verified.
- `/directory` — **Partial/external.** Telangana hospitals, labs, emergency; live rows/network not verified.
- `/directory-admin` — **Partial/external/owner action.** Editor workflows exist; editor assignment and live publish not verified.
- `/announcements` — **Partial/external.** Publish/feed/withdraw code and SQL tests; live role behavior not verified.
- `/reach/$area` — **Verified routing/configuration; linked behavior partial.** Hospital department items remain Not built yet.

**Services and status**

- Public doctor/hospital profile catalogue, filters, calls, owner editing, verification badges — **Partial/external.**
- Public Telangana hospital directory — **Partial/external.**
- Public labs/emergency directory and fixed helplines 108/112/100/101 — **Partial/external.**
- Directory-editor listing add/edit/verify/unverify/hide/show/profile review — **Partial; owner must assign `directory_editors`.**
- Doctor/hospital announcement publish/current-feed/history/withdraw — **Partial/external.**
- Hospital Reach dashboard with OPD, IPD/wards, pharmacy, laboratory, radiology, nursing items — **Routing verified; department services Not built yet.**

**Not built / exact pending scope:** OPD queue/consultations/prescriptions; IPD/wards beds/admissions/rounds; hospital pharmacy stock/issues; laboratory orders/reports; radiology orders/reports; nursing shifts/notes/handovers; department staff permissions/RLS; patient/visit/admission/discharge records; cross-department sharing; hospital accounting; consultation/appointment/registration/follow-up/enquiry; structured hospital facts/fact-grounded answers. Owner supplies requirements, facts, accounts, seed data, and directory editor; developer implements schema/RLS/workflow after scope. Also fix stale copy stating profile verification is unavailable and resolve the `doctors-view.ts` versus `core2.ts` documentation mismatch.

### Area 06 — Stock book, purchases, sales, prescriptions, OCR, and special drugs

**Routes and status**

- `/stock-book` — **Partial.** Tested statement logic; live refresh/completeness pending.
- `/purchase-invoice` — **Partial/pending.** Capture/RPC persistence; device/document/recovery/live E2E pending.
- `/sales-bill` — **Partial.** Manual capture only; automatic handwritten OCR Not built/disabled.
- `/stock-moves` — **Partial.** RPC and reader; the UI now discloses the 1,000-row history cap. Pagination and live security/read-after-write acceptance remain pending.
- `/rx-reading` — **Partial.** Manual review/storage/RLS; automatic prescription OCR disabled.
- `/special-drugs` — **Partial/pending.** Records/reconciliation/manual share; live chemist and reminder workflow pending.

**Services and status**

- Daily stock book with date statement, search, CSV, print, workflow links — **Partial; pure arithmetic verified.**
- Purchase invoice capture/private documents/local/optional consented cloud reading/confirmation — **Partial; live/device pending.**
- Sales bill capture/manual lines/stock movements — **Partial; manual-only.**
- Manual stock movements and invoice reader — **Partial; 1,000-row limitation explicitly disclosed in the UI, pagination remains open.**
- Prescription reading/private or shop-scoped uploads/signed pages/manual transcription/review — **Partial; OCR disabled.**
- OCR/label reading — **Partial bounded.** Conservative local product/purchase parsing exists; generic OCR adapter disabled; sales/prescription automatic OCR absent.
- Special-drug records/reconciliation/attachments/history/manual WhatsApp link — **Partial; automatic reminders not implemented.**

**Exact open work:** Android/desktop capture and real documents; save-refresh-reopen; recovery/failed-upload navigation; live two-account prescription privacy/signed URLs; special-drug reconciliation/attachments; add pagination if full `/stock-moves` history is required. The current 1,000-row cap is explicitly disclosed. Owner approves any OCR provider/data terms; clinical/pharmacy owner confirms each prescription line; automatic sales OCR and automatic WhatsApp reminders remain disabled/not built. Dependencies: Supabase/Auth/Storage/RLS/RPC, optional Gemma, future approved OCR provider, optional Meta/n8n secrets/template/consent, real devices/documents. Impossible: live production E2E, prescription OCR, automatic sales OCR, automatic reminders, production migration/RLS cannot be claimed.

### Area 07 — WhatsApp, sharing, videos, PWA, and patient communication

**Routes and status**

- `/learn` — **Partial/external.** Signed video playback and publishing not live verified.
- `/whatsapp-link` — **Partial/external/owner action.** App/database contract exists; owner Edge Function/Meta delivery not tested; live sending documented off.
- `/my-health` — **Partial.** Communication panel and local audio/location handoffs; no delivery confirmation.
- `/share-receive` — **Partial.** Browser-local receiver; destination flow unverified.
- `/share-target` — **Partial/browser/hosting dependency.** Service-worker POST target, not a React route.
- `/purchase-invoice`, `/sales-bill`, `/patient-orders`, `/orders` — **Partial linked destinations/consumers.**

**Services and status**

- WhatsApp account linking and Phase 1 bot operations — **Partial/external/owner action.**
- Prepared WhatsApp sharing and native-share fallback — **URL/message construction verified; delivery partial.**
- PWA install/offline shell — **Partial/device/hosting dependent.**
- PWA file sharing into the app — **Partial; local retention logic verified, destination completion pending.**
- Learning videos and owner/admin publishing — **Partial/pending content/external storage.**
- Patient audio message handoff — **Partial local-only; no in-app delivery/persistence.**
- Patient location sharing handoff — **Partial browser API/local-only; no delivery confirmation.**
- Patient communication panel and linked-shop lookup — **Partial; loading and visible retry/error UI now exist, while live delivery remains unverified.**

**Exact open work:** deploy/configure/test Edge Function, Meta webhook, secrets, `WA_LIVE_SEND`, approved recipients, rollback; publish rights-cleared videos and run `videos-wa-check.ts`; real-device PWA install/offline/share-target/signed-out return/destination upload; verify `/offline` versus `/offline.html` hosting; decide whether audio/location remain OS handoffs or require true in-app messaging with persistence/audit/retry/recipient semantics. Dependencies: Meta/WhatsApp, owner Edge Function, Supabase, HTTPS host, browser/OS permissions. Impossible: live WhatsApp, signed playback, PWA/device behavior, and in-app audio/location delivery cannot be claimed.

### Area 08 — Authentication, permissions, database, owner register, and integrations

**Routes and status**

- `/auth`, `/reset-password` — **Partial.** UI/decision logic verified; live sign-in/email/reset not run.
- `/_authenticated` — **Verified client gate; production API authorization partial.**
- `/pharmacy`, `/improvement-register`, `/welcome`, `/whatsapp-link`, `/announcements`, `/business-analytics`, `/directory-admin`, `/features`, `/my-health`, `/my-medicines`, `/my-shops`, `/orders`, `/patient-orders`, `/purchase-invoice`, `/rx-reading`, `/sales-bill`, `/share-receive`, `/shop-poster`, `/shop-stock`, `/shortages`, `/special-drugs`, `/stock-book`, `/stock-import`, `/stock-moves`, `/stock-records`, `/stock-report`, `/stock-review`, `/reach/$area`, `/feature/$role/$id` — **Route wiring verified; each underlying authorization/business workflow remains area-classified partial unless separately accepted.**
- `/api/gemma-read`, `/api/gemma-explain` — **Partial/external.** Optional provider; no provider call evidence.
- `/demo`, `/demo/$role` — **Verified static demo behavior; live auth handoff partial.**

**Services and status**

- Supabase Auth email/password signup/sign-in/reset/session refresh/local sign-out — **Partial/external.**
- Pilot numeric-code/device authentication through `pilot-access` — **Partial/external/owner action.**
- Client authenticated route gate and safe-next — **Logic verified; production authorization partial.**
- Supabase browser client with RLS-oriented reads and security-definer RPC writes — **Design/evidence strong; deployed grants/isolation unverified.**
- Guest owner observation localStorage workflow — **Logic/security hygiene verified.**
- Persistent owner improvement register (`public.owner_observations`) — **Partial.** Migration/UI/CRUD, dedicated local SQL checks, live RLS/triggers, and immutable authorship exist; representative-account isolation and owner allow-list acceptance remain open.
- Platform-owner detection via `is_platform_owner` — **Partial.** Function/allow-list semantics not independently confirmed.
- Owner module switching via `owner_switch_module` — **Partial; live RPC/RLS pending.**
- Pilot access request via `request_pilot_access` — **Partial; owner must review and issue codes.**
- Supabase migrations/RLS/grants/SQL security tests — **Partial deployment evidence.** Owner-observation RLS, triggers, and hardening migration are now verified in the connected project; full deployment parity and representative-account isolation remain open.
- Optional Gemma AI server integration — **External/partial; secret/quota/network/provider pending.**
- WhatsApp/Meta/n8n integrations — **External/partial; deployment and delivery pending.**

**Exact open work:** run representative-account author isolation, platform-owner access, and direct-route/RLS smoke tests; verify `is_platform_owner` allow-list; test pilot deployment/rate limits/workspace/device behavior; test real email confirmation/password reset; verify environment variables, redirects, Edge Function deployment, secrets; owner decides observation retention/deletion. Dedicated local SQL checks and the owner-observation migrations are complete, including live RLS and immutable-author trigger verification. Dependencies: Supabase/Auth/PostgREST/RLS, pilot Edge Function/service role, email provider, hosted environment/redirects, Gemini/Gemma, Meta/n8n, browser share/clipboard/popup. Impossible: live auth, every role business authorization, code/email/Gemma/Meta/n8n delivery cannot be claimed now.

## 5. Cross-cutting security and operational risks

1. **Deployment parity risk:** repository migrations and local SQL tests do not prove the target Supabase project has the same schema, grants, policies, RPC definitions, buckets, or secrets.
2. **False “Working” risk:** catalogue links, route presence, rendered components, and passing pure tests can overstate business completion. Keep dashboard/role claims conditional until account-isolated acceptance is recorded.
3. **Tenant-isolation risk:** cross-shop, cross-patient, outsider, owner/non-owner, staff/admin, and directory-editor boundaries require live synthetic-account tests, not client gating alone.
4. **Private-file risk:** patient records, prescriptions, capture photos, bill files, and videos depend on private bucket paths, MIME/size rules, signed URL expiry, and storage-policy deployment. A signed URL may remain usable until its documented expiry after revoke.
5. **External-delivery risk:** WhatsApp, Meta webhooks, email, Google/ChatGPT, Gemma, native share, PWA, camera, microphone, geolocation, clipboard, print, and device pickers are not controlled by repository code.
6. **Clinical/medical risk:** free-text pre-orders are pharmacist-checked; medicine search is not verified stock or medical advice; prescription lines require human confirmation; no feature should imply prescribing, dispensing, or clinical correctness.
7. **Inventory correctness risk:** distributor inventory is an uploaded snapshot plus app reservations, not real-time ERP/POS truth. `/stock-moves` has a hard 1,000-row limit requiring resolution or explicit acceptance.
8. **OCR risk:** generic OCR is disabled; prescription and handwritten sales OCR are not implemented. Never market local parsing or optional Gemma reading as automatic clinical/document truth.
9. **Owner authorization risk:** platform-owner function/allow-list and owner-observation migration behavior need explicit SQL and live verification; persistent observations have no delete grant/UI by design.
10. **Content/verification risk:** stale profile copy says verification is unavailable although verification exists; directory and hospital facts require an accountable owner and recheck process.
11. **Hosting risk:** the production build passed while local `vite preview` failed for missing `dist/server/server.js`; visual claims remain blocked until runtime is corrected.
12. **Communication privacy risk:** prepared share links are intentionally minimal, audio/location are local OS handoffs, and shared files are browser-local with TTL; any move to server-side delivery needs consent, retention, authorization, audit, retry, and deletion design.

## 6. Owner/developer action register

**Application owner/developer** owns: staging/deployment access; representative synthetic accounts; migration/RLS/RPC/storage verification; live route and read-after-write acceptance; cross-tenant denial evidence; seed/public/editor data; directory editor and platform-owner assignment; pilot code issuance; email/Meta/WhatsApp/Gemma configuration; rights-cleared videos; device/PWA testing; clinical/pharmacy and hospital operational acceptance; product decisions for analytics, directory-admin discoverability, audio/location delivery, owner-observation retention, and hospital departments.

**AI coding agent/developer** owns: defects exposed by acceptance; add missing automated tests and local SQL owner-observation tests; fix preview artifact/runtime mismatch; correct stale verification copy and source-layout documentation; add pagination or explicitly document `/stock-moves` completeness; improve retry/error UX; implement only explicitly approved OCR, messaging, department, or analytics scope after owner requirements and security boundaries are defined.

**External/runtime owners** include Supabase/Auth/Storage/Postgres; email provider; Meta/WhatsApp and optional n8n; Google/ChatGPT; Gemini/Gemma; browser/OS/device APIs; hosting/HTTPS; directory and hospital fact operators. Their availability or delivery cannot be inferred from local code.

## 7. Phased build and acceptance order

### Phase 0 — Establish a trustworthy test foundation (blocking gate)

1. Provide a staging/deployed URL and correct the preview artifact mismatch.
2. Confirm environment variables, redirects, Supabase project, migrations, grants, RLS, RPCs, private buckets, MIME/size policies, signed URLs, Edge Functions, and secrets.
3. Add/run owner-observation SQL tests and execute the complete local SQL suite; record deployment ledger evidence.
4. Create disposable accounts for anonymous, patient, chemist owner/staff, distributor owner/admin, doctor owner, hospital admin/clinic staff, directory editor, platform owner, second shop, and outsider.
5. Establish a test evidence template: route, actor, workspace, expected allow/deny, data mutation, read-after-write, audit event, screenshot/log, timestamp, and rollback.

### Phase 1 — Security and identity before business claims

1. Validate sign-in, signup/confirmation, reset, token refresh, pilot code/device auth, sign-out semantics, offline retry, safe-next, direct unauthenticated URL/API/table denial.
2. Run cross-shop/cross-patient/outsider tests for every existing RLS/RPC boundary, including storage and signed URLs.
3. Verify `is_platform_owner`, owner module switching, directory-editor assignment, owner register isolation, and immutable author behavior.
4. Only then reassess dashboard/role “Working” labels and public/private navigation claims.

### Phase 2 — Public trust surfaces and core Chemist stock

1. Seed and validate public directory, profiles, listings, verification, emergency helplines, and rights-cleared videos.
2. Fix stale verification copy; decide `/directory` → `/directory-admin` discoverability.
3. Run Chemist profile/staff, product capture, purchase capture, stock records, stock checks, stock review, stock report, stock book, and stock movement acceptance with read-after-write and device files.
4. Resolve `/stock-moves` 1,000-row behavior and capture recovery/navigation gaps.
5. Keep OCR claims bounded; preserve manual confirmation and needs-review states.

### Phase 3 — Trade, billing, fulfilment, and patient shop loop

1. Execute two-shop distributor link/share/order/short-supply/cancel/reservation/retry tests.
2. Execute bill upload/signed-open, computed GST, partial receipt, needs-review stock creation, movement provenance, payments, returns, and ledger reconciliation.
3. Execute patient join/leave → preorder → chemist response → pickup status with consent, redaction, QR/OTP, and cancellation.
4. Run patient medicines/card, vault, record-share/revoke/expiry, and shared-file destination flows on supported browsers/devices.
5. Confirm analytics product boundary: browser-local files versus operational live analytics.

### Phase 4 — Communications, PWA, and controlled integrations

1. Publish videos and run signed playback/owner-admin/non-owner storage tests.
2. Validate PWA HTTPS install, offline fallback, service-worker share-target POST, IndexedDB TTL, signed-out return, and destination upload on real devices.
3. Deploy WhatsApp Edge Function/Meta webhook in test mode with approved recipients, then test link, order, media, idempotency, unlink, audit, and rollback.
4. Decide and, if approved, implement server-backed audio/location delivery with consent, retention, recipient confirmation, retry, and audit. Otherwise label as OS handoff only.
5. Validate optional Gemma/Gemini only with approved data terms, secrets, quotas, timeout/error behavior, and no clinical overclaim.

### Phase 5 — Explicitly scoped expansion (do not start from route labels)

1. Prioritize one hospital department with owner-defined records, roles, consent, sharing, RLS, audit, and acceptance data; then extend to OPD, IPD, pharmacy, laboratory, radiology, and nursing.
2. Implement Chemist Not built yet services only after product owner requirements: patient registration/history/reminders/follow-up/Rx matching; stockist directory/WhatsApp; GST/customer/print invoices; business documents; fast-moving/profit/download reports; expenses/profit.
3. Obtain approval before any prescription or invoice OCR provider, automatic sales OCR, or automatic special-drug reminders.
4. Each new service must ship with route/component tests, SQL/RLS tests, failure/retry/offline behavior, representative data, owner/operator acceptance, and a status update in this register.

## 8. Completion rule

An item may move from **Partial** to **Verified/live accepted** only when the responsible owner records the requested staging/production evidence. An item may move from **Not built yet** only after a real route/control/data path, permission model, tests, and acceptance evidence exist. Until then, this register is the source of truth: implementation is substantial, but production success, security isolation, external delivery, and unbuilt work remain open.
