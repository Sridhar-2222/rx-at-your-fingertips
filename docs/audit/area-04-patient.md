# Area 04 audit — Patient health, medicines, shops, records, and pre-orders

**Repository:** `/home/ubuntu/rx-at-your-fingertips`  
**Audit date:** 2026-11-06  
**Scope:** Patient health home, patient medicines/card, chemist-shop links, patient records/vault and sharing, shop-side patient pre-orders, and the specified shared-file receiver.  
**Method:** Read `AGENTS.md`, `supabase/AGENTS.md`, the requested routes/components/libraries, related route-tree and supporting vault/share code, migrations and SQL tests. Ran the focused Bun unit suite. No application code was modified. No live Supabase project, real account, device share sheet, storage object, or shop/pharmacist workflow was available for an end-to-end run; therefore “verified” below means backed by source plus automated evidence, not live production success.

## Executive classification

| Service | Status | Evidence and limitation |
|---|---|---|
| Patient health home `/my-health` | **Partial** | Route and authenticated gate are present; it composes search, vault, Vital Check, refills, reorder/pickup notices and optional help. It renders loading/failure states. It still depends on an authenticated Supabase session for private content and on the separate directory, browser APIs and optional integrations. Rendering was not treated as E2E success. |
| Patient medicine/refill tracker | **Verified (logic/security), partial E2E** | `patient_medicines` reads/inserts/updates/deletes are owner-scoped by RLS; client validates name/dose/cycle/date and has due/refill/remove actions. `my-health` has the compact tracker and `/my-medicines` has a printable/shareable card. No live database mutation was executed. |
| Printable/shareable medicine card `/my-medicines` | **Partial** | Reads the patient’s medicines and own profile, sorts and formats them, and uses Web Share or clipboard fallback plus `window.print()`. The query assumes `u.user!` after `getUser`; the authenticated route should provide that, but no live session/browser test was performed. |
| Patient search and directory handoff | **Partial / external dependency** | `PatientSearch` delegates mic/search behavior to `WebSearch`, opens fixed Google/ChatGPT destinations without appending patient details, and routes hospitals/emergency to `/directory` with a sanitized query. Google results are explicitly not verified stock or medical advice; directory data/service is an application/Supabase dependency and external search is outside app control. |
| Private prescription/report vault | **Verified (logic/security/tests), partial E2E** | `PatientVault` enforces explicit consent, file checks/compression, user-scoped authorization, content-derived idempotent IDs, upload/insert reconciliation, signed 60-second views, metadata correction, delete and retry UI. RLS/storage policies and `patient-vault` migration evidence enforce owner-only access. Focused tests pass, but actual Supabase storage and browser upload were not run. |
| Vault sharing with a joined chemist | **Verified (logic/security/tests), partial E2E** | Patient selects an active joined shop, 1/3/7 days and explicit consent; RPCs share/revoke/list. Shop uses `open_shared_record`, audited two-minute read window and 60-second signed URL. Dedicated SQL tests cover isolation, expiry, revoke, leave-shop, audit and per-viewer access. No live signed URL or two-person workflow was exercised. |
| Optional shop join / leave | **Verified (logic/security/tests), partial E2E** | `/my-shops` loads `list_my_shops`, only opens the join form on demand, requires valid normalized 8-character code plus consent, calls `join_shop`, supports leave and refresh. `/join/$code` is public and preserves a pending code through sign-in. SQL tests cover code ownership, normalization, consent, rotation, isolation and leave behavior. Actual sign-in/code scan was not run. |
| Patient pre-orders | **Verified (logic/security/tests), partial E2E** | Patient submits up to 20 free-text medicine lines (whole quantities 1–1000), optional 300-character note, idempotent request UUID, views statuses and cancels requested/ready orders. Database RPCs enforce joined-shop, five-open-order, item/status/length rules and omit medicine names/notes from audit details. SQL test 10 covers patient/other-patient/other-shop isolation and lifecycle. No live shop notification/pickup was proven. |
| Chemist pre-order inbox / response | **Verified (logic/security/tests), partial E2E** | `/patient-orders` selects only chemist memberships, restricts QR code generation/rotation to owner/admin, lists via `list_shop_preorders` every 60 seconds, and exposes requested→ready/unavailable→collected actions with optional reply. SQL tests cover staff access and legal transitions. It depends on an actual chemist membership and production RPCs. |
| Patient shared-file receiver `/share-receive` | **Partial / browser dependency** | Service-worker/IndexedDB logic is tested: supported files stay local for one hour and are routed by account type to `/my-health` (patient) or chemist invoice pages. The receiver loads local files and profile account type and offers discard/destination buttons. It is not a server upload itself; PWA/service-worker, IndexedDB, auth and subsequent destination workflows require browser/device validation. |

## Concrete routes and workflows

- `/my-health` (`src/routes/_authenticated/my-health.tsx`) is the patient home. It shows patient Reach buttons where `useReachKinds`/`canOpenReach` allow them, `PatientSearch`, and after session readiness `WaLinkedNotice`, compact `PatientVault`, `VitalCheck`, and expandable “More / help.” The expanded area links to `/my-shops` and `/my-medicines`, mounts communication/pickup alerts, and contains the refill tracker. A missing/failed session shows shared loading/failure UI.
- `/my-medicines` (`my-medicines.tsx`) reads `patient_medicines` and the own `profiles` row, renders a printable card, and offers Share plus Print. It is not a medical prescription or clinical decision tool; it displays user-entered data.
- `/my-shops` (`my-shops.tsx`) calls `list_my_shops`, links back to `/my-health` and `/directory`, shows pickup/location controls, and keeps joining optional. The join form calls `join_shop` and then `preview_join_code`; each active shop can be left through `leave_shop`. Active shops unlock the pre-order form and the patient’s pre-order list. The form calls `submit_preorder`; list/cancel call `list_my_preorders`/`cancel_preorder`.
- `/patient-orders` (`patient-orders.tsx`) is the chemist-side inbox. `useMyShops` filters to `businesses.kind === "chemist"`; owner/admin users get `shop_join_code`, QR/code display, WhatsApp share and rotation; all members get `list_shop_preorders` and `respond_preorder`. `SharedWithShop` is also mounted here for vault shares.
- `/share-receive` (`share-receive.tsx`) reads browser-local shared files through `listShared`, loads the signed-in profile’s `account_type`, routes to destinations from `destinationsFor`, and clears the local queue with Discard. It does not claim a file has been persisted until the destination page performs its own flow.
- Public `/join/$code` exists in the generated route tree and source; it previews a code, preserves it in session storage, and sends an unauthenticated visitor through `/auth?next=/my-shops` before completing the optional join.

## Data sources, permissions and security evidence

### Health, medicines and profile

`my-health` directly queries `patient_medicines` for refill rows and inserts/updates/deletes through the browser Supabase client. The base migration creates owner-only `pm_own` RLS for all operations and a trigger constraining name (1–120), dose (≤60), and interval (1–365). `my-medicines` separately reads only medicine display fields and the caller’s own profile. `AGENTS.md` states authenticated pages use the browser client with RLS and no server functions yet; this is important because the application depends on the deployed RLS/grants, not merely client filtering.

### Vault and records

`patient_records` has owner-only select/insert/delete policies; insert additionally requires the first storage path segment to equal `auth.uid()`. Metadata updates are separately granted only for `title` and `record_date` by the 20261101053742 migration, with owner policy and validation trigger. The private `patient-vault` bucket has owner-folder insert/read/delete policies and allowed MIME types. `PatientVault` uses `fetchAllExact` ordered reads, local per-user consent, SHA-256-derived record IDs, pre-upload authorization checks and reconciliation before cleanup. Its view path performs a fresh auth check and creates a 60-second signed URL.

### Shop links and pre-orders

The 20261029152020 migration makes join-code rows RPC-only; patient link rows are readable only by the patient, while pre-order tables are SELECT-readable to the patient or business members. All writes are security-definer RPCs: `shop_join_code`, `rotate_shop_join_code`, `join_shop`, `leave_shop`, `submit_preorder`, `cancel_preorder`, `respond_preorder`. The SQL checks independently enforce caller identity, chemist kind, membership, consent, item bounds, open-order cap, and legal status transitions. Shop names and patient identity are deliberately returned through scoped RPCs because normal business RLS hides other shops; after a patient leaves, name/phone are nulled in the shop list and open orders are cancelled.

### Time-limited record shares

`patient_record_shares` and `patient_record_share_opens` have no direct client table access. `share_record` requires that the patient owns the record, is actively joined to the shop, chooses 1/3/7 days, and gives consent. `open_shared_record` requires shop membership and a live share, increments view count, writes an audit row and creates an opener-specific two-minute storage window. The app then obtains a 60-second signed URL. Revoke, expiry, leaving a shop, and record deletion are covered by SQL logic/triggers. A previously issued signed URL can remain usable until its 60-second expiry; this is documented in the migration and is a residual expected limitation, not a missing UI control.

### Shared files and external search

The share-target service worker stores files only in browser IndexedDB for one hour; `shared-files.ts` validates supported MIME/size and routes by account type. Google and ChatGPT shortcuts are fixed URLs; patient text is not appended to those shortcuts. The medicine link generated after a query is an external Google results URL, while hospital/emergency links go to the app directory. The source copy correctly warns that Google results are not verified stock or medical advice and directory listings retain their own verification labels.

## Tests and evidence actually observed

- Focused command: `bun test src/lib/patient-home.test.ts src/lib/patient-shops.test.ts src/lib/patient-vault.test.ts src/lib/vault-share.test.ts src/lib/shared-files.test.ts src/lib/refill-reorder.test.ts`.
- Result: **50 passed, 0 failed, 593 expectations**. Passing coverage includes code normalization/consent, pre-order validation/status transitions, QR SVG generation, vault idempotency/cleanup/account-switch/unmount behavior, IST date handling, share expiry/count formatting, local share-target TTL/MIME behavior, and patient-home search URL safeguards.
- SQL evidence present but not executed against a live project in this audit: `supabase/tests/10_patient_qr_preorders.sql`, `20_patient_record_shares.sql`, `40_patient_module_grants.sql`, plus the aggregate `live-dry-run.sql`. These tests cover synthetic local throwaway Postgres accounts and explicitly test cross-patient, cross-shop, anonymous, expiry, revoke, audit, grants and storage access cases.
- Route tree evidence: `src/routeTree.gen.ts` includes `/my-health`, `/my-medicines`, `/my-shops`, `/patient-orders`, `/share-receive`, and public `/join/$code`.
- Working-tree check before report writing showed only the pre-existing/untracked `docs/audit/` directory; no application source was changed by this audit.

## Missing work, caveats and responsible party

1. **Live end-to-end acceptance is still pending (application owner/developer).** Create or provide a safe test patient and chemist account in the deployed environment; verify sign-in gate, join code, join/leave, pre-order submit/cancel, chemist response, record upload/view/delete, share/revoke/expiry and the printable medicine card on real browsers. Do not infer this from component rendering or unit tests.
2. **Supabase deployment/ledger must be confirmed by the application owner or external Supabase service.** The repository guidance says patient migrations are live and `supabase/tests/pending-migrations.txt` is empty, but this audit did not connect to the real project. Confirm exact RPC signatures, grants, RLS policies, storage bucket MIME/size settings and production data independently.
3. **Directory/search availability is an external/application dependency.** Google/ChatGPT can change, be unavailable, return inaccurate stock/medical content or require their own policies. The app cannot verify external Google stock results; the owner must maintain directory data and verification labels.
4. **Browser/PWA behavior needs device QA (application owner/developer).** Validate Android share target, service-worker registration on the published HTTPS origin, IndexedDB failure handling, camera/gallery/document picker, Web Share, clipboard, popup blocking and print. These are impossible to prove with the current non-browser audit tools.
5. **Real operational pickup/communication is outside this area’s proven boundary (external service/application owner).** Pickup alerts, optional patient communication, WhatsApp share/linking and location share have UI/RPC or browser paths in adjacent components, but this audit did not prove delivery, pharmacist awareness, phone-call outcome or location receipt in a live shop.
6. **Free-text pre-order names remain intentionally unverified (application owner/product decision).** The UI and migration say a pharmacist checks each item; there is no verified catalogue or drug-interaction/clinical validation. This is not an AI coding defect, but must remain clearly communicated and must not be marketed as a confirmed sale or medical advice.
7. **No live SQL test runner or production credentials were used (impossible with current tools/authorization).** A future authorized environment run should execute the local SQL suite and a controlled production smoke test; this report must not be read as a production availability certification.

## Final status lists

**Verified with repository evidence:** owner-scoped medicine CRUD design; refill due/reorder pure logic; patient vault upload/idempotency/consent/cleanup logic; vault sharing authorization model; join/pre-order validation and state-machine logic; shop inbox authorization/state transitions; route registration; browser-local shared-file validation; focused 50-test unit suite.

**Partial:** patient home composition; printable medicine card; search/directory handoff; vault actual browser/Supabase behavior; shop join/leave actual sign-in flow; patient and chemist pre-order operational workflow; record-share signed URL workflow; shared-file receiver; pickup/communication/location-adjacent flows.

**Pending:** live E2E smoke test, production migration/RLS/storage verification, browser/PWA/device QA, external directory/search availability and real pharmacist/patient operational acceptance.

**External dependencies:** Supabase Auth/Database/Storage/RLS/RPC deployment; Google Search; ChatGPT; published HTTPS service worker/IndexedDB/Web Share/camera/print/clipboard; directory data and helpline operators; optional WhatsApp/phone/location capabilities.

**Owner actions:** supply a controlled test environment and accounts; run live smoke tests; confirm production migrations/policies/buckets; perform device/browser QA; maintain directory/verification copy; validate shop staff operational process and user-facing privacy/medical disclaimers.

**Impossible now:** claim live end-to-end success, confirm actual production data isolation without connecting to the project, verify an external Google result or a shop’s physical stock, or prove a pharmacist received/fulfilled a pre-order without a live shop workflow.
