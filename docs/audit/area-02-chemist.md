# Area 02 audit — Chemist workspace and Reach services

**Repository:** `/home/ubuntu/rx-at-your-fingertips`  
**Audit date:** 2026-11-06  
**Scope:** Chemist workspace home, Chemist capture/product and transaction flows, stock records/checks/review/report/shortages, distributor ordering surfaces reached from the Chemist workspace, the nine Chemist Reach areas, generated feature pages, and the requested source/migration/test evidence.

## Executive summary

The Chemist home and Reach navigation are implemented as a deliberately honest catalogue. `/pharmacy` loads the signed-in user’s profile and `business_members`, renders nine Chemist Reach buttons, medicine search, the all-features link, local video, staff management, and account controls. `reach-home.ts` contains the agreed nine areas and marks each item either with an existing route (`to`) or with an explicit `Not built yet` state. `/reach/$area` checks the account/workspace kind in the UI before showing a page; this is not a substitute for Supabase RLS. `/feature/$role/$id` is a generated inspection page and says `Screen ready` only when a route exists, not when the workflow has passed end-to-end acceptance.

The stock/capture code has substantial safeguards: bilingual loading/error states, shop selection, local draft recovery, private signed-photo previews, explicit photo consent, manual detail verification, separate `Save photos & continue` and `Save to stock` steps, on-device OCR for eligible product/purchase photos, sale OCR disabled/manual, optional consented Gemma reading, Meta AI handoff, and RPC-backed confirmation. The relevant pure tests pass. The application production typecheck and build pass.

This audit does **not** claim live end-to-end success. No authenticated browser session, representative production test accounts, live Supabase read-after-write run, live storage upload, or real distributor/patient data was available in the current tool context. Source, migrations, pure tests, local SQL test scripts, and successful compilation establish implementation evidence and security intent, but not production availability or every UI workflow.

## Validation performed

- Read `AGENTS.md` and `supabase/AGENTS.md`.
- Read the requested routes: `pharmacy.tsx`, `shop-stock.tsx`, `stock-records.tsx`, `stock-review.tsx`, `stock-report.tsx`, `shortages.tsx`, `reach.$area.tsx`, and `feature.$role.$id.tsx`.
- Read the requested libraries: `reach-home.ts`, `features.ts`, and `chemist-capture.ts`.
- Inspected supporting implementation: `components/chemist-capture/workspace.tsx`, Reach access/kinds helpers, stock-review tests, capture tests, Reach/feature tests, relevant migration SQL, and access-check scripts.
- Focused Bun tests passed: **46 passed, 0 failed** across `chemist-capture.test.ts`, `features.test.ts`, `reach-home.test.ts`, and `stock-review.test.ts` (1,521 assertions reported).
- `bun run typecheck` passed.
- `bun run build` passed.
- No application source was modified. The only requested artifact is this report.
- A rendered authenticated UI/read-write smoke test was not possible: the repository has no authenticated session/test account in this context, and source/build evidence is therefore not treated as live UI or E2E evidence.

## Route inventory and concrete workflows

| Route | Concrete UI/workflow and controls | Data sources / writes | Access and classification |
|---|---|---|---|
| `/pharmacy` | Signed-in home. Loads profile and memberships; Chemist member card renders nine Reach buttons, `MedicineSearch`, `All features`, `LocalVideoPlayer`, `SpecialDrugReminder`, staff accordion, profile save, personal vault link. Staff managers can add staff; owners can toggle admin/staff; owners/admins can remove according to UI conditions. `All tasks (full list)` is retained for non-Chemist kinds; Chemist intentionally has no parallel task grid. | `profiles` and `business_members` selects; `profiles` update; `list_business_staff`, `add_business_member`, `set_business_member_role`, `remove_business_member` RPCs. | `_authenticated` route; browser Supabase/RLS. **Partial**: source and build verified; live member/workspace/profile/staff read-write not run. |
| `/reach/$area` | Back home; role-specific area title/intro; linked items are clickable `Open` cards; missing `to` items are disabled dashed cards labelled `Not built yet`. Unknown area and wrong-account area show `NotMember`. | Loads `profiles.account_type` and `business_members.businesses(kind)` through `useReachKinds`; no area data writes. | `canOpenReach` is UI gating only; RLS remains authoritative. **Verified as route/catalogue logic**, not live authorization. |
| `/feature/$role/$id` | Generated feature inspection page. Shows role/menu, title, hint, `Screen ready` or `Not built yet`; opens linked screen; links back to Reach menu, dashboard, and all features. Invalid feature shows status message. | Fixed registry derived from Reach/task metadata. No writes. | `_authenticated`; **Verified as registry/link/status behavior**, not business completion. |
| `/shop-stock` | `ChemistCaptureWorkspace kind="product"`: front/back camera or gallery, optional back-not-applicable, private-photo consent, `Save photos & continue`, local/on-device reading, optional Gemma consent, Meta AI handoff, manual details, `I checked every detail and quantity`, `Save to stock`, save draft/history, `Upload next`, and links to records/moves/report. | Private `chemist-captures` storage; `save_chemist_capture` and `confirm_chemist_capture` RPCs; resulting `shop_stock_entries` and movement/audit rows. | Chemist members selected from `business_members`; capture drafts are own-user/member scoped. **Partial**: strong code/RPC evidence and tests; no live storage/RPC/read-after-write run. |
| `/purchase-invoice` | Same capture workspace with purchase documents/pages (up to 10), supplier/invoice/date, stock-item or new-product lines, quantities/rates, local OCR/Gemma/Meta AI options, explicit verification and `Save to stock`. | `chemist-captures`; capture save/confirm RPCs; new product entries may be created as `needs_review`; purchase `stock_movements`; audit log. | Chemist member/RLS/RPC checks. **Partial**: implementation and pure logic verified; live invoice upload/record not verified. |
| `/sales-bill` | Same workspace with bill pages; stock-item lines and quantities/rates; sale OCR is explicitly manual; confirmation checkbox and `Save to stock`; no sale cloud/local OCR claim. | `chemist-captures`; confirm RPC and `record_stock_movement(kind='sale')`; append-only movement history. | Chemist member/RLS/RPC checks. **Partial**: manual validation logic and SQL path present; live stock decrement not run. |
| `/stock-records` | Shop picker; search; tabs `Stock`, `Expiry`, `Weekly check`; filter `Only needs review`; select an entry to edit; add/edit form with front/back shop photos, typed label reader, fields, confirmation checkbox, save/cancel; weekly counted quantity, result, optional `Update app quantity`, `Record`. | Reads `business_members`, `shop_stock_entries` (limited 1,000), `stock_checks`; direct client `shop_stock_entries` insert/update; direct `stock_checks` insert; signed URLs from `shop-photos` or `chemist-captures`. | Membership and table RLS; trigger enforces stock validation/review metadata and stock-check validation. **Partial**: source/migration/access-check evidence; live role-isolation and photo/read-after-write not run. |
| `/stock-review` | Shop picker; 120-day query; action chips `All`, `Replenish`, `Count`, `Retake photo`, `Hold`, `OK`; per-product verified/recorded/estimate sections, reasons/evidence, and action links to records/photos/shortages. | Reads `shop_stock_entries`, `stock_movements`, `stock_checks`, open `shortage_items`; pure `reviewStock`/`countAccuracy` decision logic. | Member-scoped reads and local computation. **Partial**: pure logic tests pass; query limits and live data freshness/accuracy not validated. |
| `/stock-report` | Shop picker; IST From/To (max 366 days); linked invoice totals, capture line values, movement values kept separate; caveats for no rate/zero rate/bad lines; current balance only; idle-item expansion; retry for incomplete/too-many data; `Explain this report` external AI action. | Complete ordered/exact-paged reads from recorded `chemist_capture_drafts`, date-filtered `stock_movements`, all `shop_stock_entries`, date-filtered `bills`; optional `/api/gemma-explain`. | Chemist shop list filtered in UI; RLS/data policy required. **Partial / external dependency**: robust exact-read/report code, but no live dataset or Gemma response. |
| `/shortages` | Shop picker; add medicine/quantity/note; list open/ordered/done; `Mark done`; linked distributor picker; `Send order`; distributor stock search and freshness/quantity display; link to `/orders` if no active link. | `shortage_items` select/insert/update; `list_trade_links`; `submit_order`; `list_distributor_stock_for_chemist`; client status update after order RPC. | Member RLS; trade/order security-definer RPCs. **Partial / external dependency**: code and SQL/access scripts exist; no live linked shops/order submission. |
| `/orders` (reached by Chemist Reach) | Existing order workflow for links, distributor stock, order submission, bills, receipts, returns and ledger; exact controls are in the route outside the requested source list. Reach metadata points several Chemist items here. | Trade-link/order/fulfilment/return RPCs and party/bill tables. | Security-definer RPCs and RLS are documented/tested in repository scripts. **Partial** for this audit because the route was a linked dependency and no live order run was performed. |
| `/stock-book` (reached by Reach) | Daily stock book for opening/count/purchases/sales/closing by dates; source notes state it uses movement dates, complete reads, and warns about unconfirmed drafts. | Stock entries, movement history and recorded purchase/sale captures. | **Partial**: route is present and pure stock-statement tests are referenced by project guidance; no authenticated UI/live read performed here. |

## The nine Chemist Reach areas

`reach-home.test.ts` verifies the exact order/count: Reach Patient, Reach Stockist, Reach Stock in Your Shop, Reach Invoicing, Reach Purchase Data, Reach Transactions Data, Reach Your Documents, Reach Stock Data & Reports, Reach Accounting. `features.test.ts` verifies every Chemist Reach item receives a feature page and linked paths are present in the generated route tree.

1. **Reach Patient (`chemist-patient`)** — working links: `/patient-orders` (patient pre-orders), `/rx-reading` (prescription reading), `/doctors` (doctors/hospitals). Planned: add patient, patient history, medicine reminders, patient follow-up, WhatsApp to patients, Rx medicine matching. The three linked screens are implemented elsewhere but depend on patient/shop data, prescription storage, directory data, and RLS; classify the services as **partial/external dependency**, not live verified.
2. **Reach Stockist (`chemist-stockist`)** — `/shortages` and `/orders` are linked; stockist directory and WhatsApp to stockists are explicitly not built. Shortage entry/order initiation is **partial**; distributor links, stock visibility, order submission, billing and delivery are **external dependency/partial** until live linked-party acceptance is run.
3. **Reach Stock in Your Shop (`chemist-shop-stock`)** — `/stock-book`, `/shop-stock`, `/stock-records`, `/special-drugs` are linked. Product photos/capture and stock records are **partial**; the stock book is **partial**; special-drug records are a linked dependency not E2E verified. No item here is treated as verified merely from rendering.
4. **Reach Invoicing (`chemist-invoicing`)** — `/sales-bill` is linked and is manual handwritten-bill capture with explicit line/quantity confirmation. GST sales invoice, customer details, and print/share invoice are explicitly not built. Handwritten sale capture is **partial**; the three future services are **pending/owner action**.
5. **Reach Purchase Data (`chemist-purchase`)** — `/purchase-invoice` is linked; `/orders` is linked for distributor bills and returns. Capture/recording is **partial**; bills/returns depend on linked distributor workflows and are **external dependency/partial**. There is no general business-document storage service in this area; that item is not built.
6. **Reach Transactions Data (`chemist-transactions`)** — `/stock-moves` is linked for purchase/sales/movement history. The route exists and SQL defines append-only movement history, but no live data run occurred: **partial**.
7. **Reach Your Documents (`chemist-documents`)** — `/rx-reading`, `/my-health`, `/learn` are linked; business documents are not built. Prescription, personal vault, and learning-video links are **external dependency/partial** for this Chemist audit; business documents are **pending**.
8. **Reach Stock Data & Reports (`chemist-reports`)** — `/stock-book`, `/stock-review`, `/stock-report`, `/stock-records` are linked; fast-moving, profit/margin, and download reports are not built. Linked services are **partial**; planned reports/exports are **pending**.
9. **Reach Accounting (`chemist-accounting`)** — `/orders` is linked for bills/dues ledger; expenses/profit is not built. The linked ledger depends on distributor bills/payments and is **external dependency/partial**; expenses/profit is **pending**.

## Verified evidence (bounded claims only)

- **Reach catalogue integrity:** source defines the exact nine Chemist areas; tests verify order, 3-column layout, unique role-specific area IDs, Telugu text, route-tree presence, safe-next handling, and that every old task remains reachable.
- **Feature-page generation integrity:** every Chemist Reach item has a URL-safe generated feature ID/page; linked items open an existing route and missing items display `Not built yet`. This verifies metadata/navigation, not workflow success.
- **Capture pure logic:** tests verify product reading fills only empty fields, bad dates/unclear values stay empty, sale matching reports unmatched names, purchase lines preserve typed values, zero-photo drafts are incomplete, photo drafts are not stock, confirmation requirements are explicit, picker generations prevent stale front/back results, and failures map to actionable categories.
- **Capture workflow safety in code:** photos are saved separately from inventory recording; `confirm_chemist_capture` requires photos, details, `p_verified=true`, and member ownership; recorded status is idempotent; recording writes stock/movements/audit through RPCs. On-device OCR is used for product/purchase, sale is manual, and Gemma requires opt-in and run-scope guards.
- **Stock-review pure logic:** tests cover strength/batch grouping, shortage/replenish decisions, count-first decisions, stale counts after movement, duplicate batches, unclear labels, near expiry, expired items, evidence ordering, and count accuracy.
- **Compilation:** typecheck and production build pass, including generated route chunks for the inspected routes.
- **SQL security intent:** migrations provide member-scoped reads for stock entries/checks/movements/shortages; movement writes go through `record_stock_movement`; capture draft writes/confirmation go through security-definer RPCs; capture photos use own-draft/member path checks; repository scripts exist for stock isolation/photos/movements/orders and local SQL tests.

## Partial, pending, owner actions, dependencies

### Partial

- All linked Chemist data-backed services listed above: route/UI/source and some pure/security evidence exist, but no live authenticated read/write/read-after-write proof was available.
- `/stock-records` has direct table insert/update paths for entries and checks. RLS/triggers constrain them, but a live role-isolation run is still required; the presence of a secure migration does not prove the deployed schema matches.
- `/stock-review` and `/stock-report` use bounded client reads. Stock review has limits (2,000 entries, 5,000 movements/checks, 500 shortages); the report improves completeness with exact pagination but can still return too-many/changed errors. Large production datasets need acceptance testing.
- `/shortages` performs the order RPC, then updates shortage status via a second client mutation. The code shows error handling, but a live test should check failure between those two operations and confirm the user-visible state is safe.
- The UI's `canOpenReach` check prevents obvious cross-kind navigation, but it is explicitly only a UI decision. Supabase RLS/RPC behavior must be tested with real accounts.
- AI reading and report explanation are external/configuration-dependent. Local OCR is deterministic code but still needs representative device/photo testing; Gemma requires configured server secrets and network; Meta AI requires Web Share/fallback behavior and user paste-back.

### Pending / not built

- Chemist planned services explicitly represented without `to`: add patient, patient history, medicine reminders, patient follow-up, WhatsApp to patients, Rx matching, stockist directory, WhatsApp ordering, GST invoice, customer details, invoice print/share, business documents, fast-moving report, profit/margin report, report downloads, expenses/profit.
- No evidence in the inspected files that these `soon` items have database schema, routes, buttons, writes, permissions, or acceptance tests. They should remain labelled `Not built yet`.
- The feature page's `Screen ready` label should not be interpreted as verified working; the page itself instructs the user to try the task end to end and record issues.

### Owner actions (application owner/developer)

1. Provide a staging/live Supabase project and representative accounts: Chemist owner, Chemist staff, second Chemist shop, linked Distributor, unlinked Distributor, outsider, and patient with a joined shop.
2. Run an authenticated acceptance matrix for `/pharmacy`, each of the nine `/reach/$area` pages, every linked Chemist feature page, and every linked target route. Capture read-after-write evidence for photo upload, draft save, confirmation, stock quantity, movement, weekly count, shortage/order, bill/return/ledger, report totals, and retry/error states.
3. Run cross-shop and cross-role isolation tests using the existing scripts (`shop-stock-access-check.ts`, `stock-photos-check.ts`, `moves-profiles-check.ts`, `orders-access-check.ts`, `pilot-live-check.ts`) against the intended environment, or run `scripts/local-db-test.sh` and document the exact migration/test result. Confirm deployed migration ledger matches repository migrations.
4. Check `/stock-records` direct stock-entry updates against the intended business policy: staff can edit records, but quantity changes after entry are expected to use `record_stock_movement` per `supabase/AGENTS.md`. If direct quantity edits are intentionally only for weekly counts, document and test that distinction.
5. Verify stock report totals against known synthetic fixtures, including backdated movements, duplicate/overlapping invoice/capture/movement records, no-rate lines, changed-during-read, and historical balance caveats.
6. Exercise the full shortage-to-order path, including no link, multiple links, distributor rejection, duplicate request ID, failure after `submit_order` but before shortage status update, and order/bill/receipt/return/ledger visibility for both parties.
7. Validate private storage paths and signed URLs for both `shop-photos` and `chemist-captures`; test wrong-shop paths, expired URLs, browser reload, interrupted camera, duplicate upload retry, and account/session loss.
8. Keep all `Not built yet` labels until the owner funds/approves route, schema/RPC, permissions, UI, and acceptance-test work for each planned item. Do not promote the feature-page `Screen ready` pill to a production claim.
9. Seed or confirm representative patient pre-orders, prescriptions, directory rows, learning videos, and distributor stock so the Reach Patient/Documents flows can be tested with real empty/loading/error states.

### External dependencies

- Supabase project availability, deployed migration state, Auth sessions, RLS policies, security-definer RPCs, storage buckets/objects, signed URLs, and network connectivity.
- Configured Gemma/Gemini server secret and API/network for optional cloud reading/report explanation; the app must continue to support manual fallback.
- Browser camera/gallery/Web Share support, device memory, Tesseract runtime, and representative product/bill photos.
- Linked distributor account and active trade link for stock lookup, shortage orders, bills, payments, returns, and ledger.
- Patient consent/join state and seeded prescription/directory/video data for Reach Patient/Documents flows.
- Deployed hosting/preview environment for visual mobile/desktop inspection; compilation alone is not visual evidence.

### Impossible with current tools/evidence

- Cannot claim live authenticated UI success, Supabase read-after-write success, storage upload success, or production RLS isolation without a configured project/session and representative accounts.
- Cannot claim a Reach item is a working business service merely because `reach-home.ts` gives it a `to` path or because the target route appears in `routeTree.gen.ts`.
- Cannot verify the real quality of OCR, Gemma output, Meta AI handoff, camera behavior, or signed URLs without suitable device/network/external-service evidence.
- Cannot verify distributor/customer/patient business outcomes, payment settlement, delivery status, or WhatsApp messages from this repository-only audit.
- Cannot validate the unbuilt Reach items because they have no route/control/data path in the inspected code; responsible party is the application owner/developer, not an external service.

## Recommended release disposition

Keep the Chemist home and Reach catalogue available as navigation/inspection surfaces. Treat the capture, stock, review, report, shortage, order, and ledger destinations as **partial** until the owner runs the authenticated acceptance matrix and confirms the deployed migration/RLS state. Keep all `Not built yet` items honest and non-clickable. The strongest next step is a scripted two-shop Chemist/Distributor/patient acceptance run that records read-after-write and denial evidence, followed by mobile camera/storage testing; do not use the passing build or rendering of a component as proof of live service operation.
