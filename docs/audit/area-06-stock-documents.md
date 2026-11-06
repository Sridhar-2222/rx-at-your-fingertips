# Area 06 audit — Stock book, purchases, sales, prescriptions, OCR, and special drugs

**Repository:** `/home/ubuntu/rx-at-your-fingertips`  
**Audit date:** 2026-11-06  
**Scope requested:** `/stock-book`, purchases, sales, prescription reading, OCR/label reading, and special-drug records.  
**Method:** Read `AGENTS.md`, `supabase/AGENTS.md`, the requested routes and libraries, shared capture/invoice/special-drug components, relevant migrations, SQL/security tests, release-pending notes, and ran the focused pure-logic tests. No application code was modified.

## Executive conclusion

This area contains substantial implemented functionality, but a rendered component is not treated as live end-to-end proof. The strongest evidence is deterministic logic and SQL/RLS test coverage. The app has real Supabase reads/writes and RPC calls for signed-in chemist members, but this audit did not have a browser session, production test shop, real purchase/sales documents, or credentials for a live end-to-end run. Accordingly, the report marks live workflows as **partial** or **pending** where appropriate.

The focused test command was:

```text
bun test src/lib/stock-statement.test.ts src/lib/ocr.test.ts src/lib/special-drugs.test.ts src/lib/chemist-capture.test.ts
```

Result: **58 passed, 0 failed, 776 expectations**. These tests establish pure parsing, calculation, validation, and some security-fixture behavior; they do not establish that a deployed UI can upload, read, save, refresh, reopen, and reconcile records against a live Supabase project.

## Routes and workflows audited

| Route | Intended workflow | Evidence-based status |
|---|---|---|
| `/stock-book` | Select a chemist shop; load stock entries, stock movements, and unconfirmed capture drafts; view today/yesterday/month/custom statement; search, download CSV, print; links to opening stock, purchases, and sales | **Partial**: real queries and tested statement logic; live authenticated flow and data completeness remain unverified |
| `/purchase-invoice` | Shared `ChemistCaptureWorkspace kind="purchase"`: select shop, capture/upload invoice photos or documents, review typed/local/cloud suggestions, confirm details, record purchases | **Partial / pending**: persistence and confirmation RPCs exist; photo-reader setup, recovery, real-document testing, and live E2E remain outstanding |
| `/sales-bill` | Shared `ChemistCaptureWorkspace kind="sale"`: save sales-slip photos, manually enter and confirm lines against stock, record sales | **Partial**: sale OCR is intentionally not used; manual confirmation path exists; automatic handwritten-sales reading is pending and live E2E is unverified |
| `/stock-moves` | Manual purchase/sale/adjust movement entry, invoice reader, stock history, non-moving alerts, counter calculator | **Partial**: direct movement RPC and invoice text reader are implemented; query limits and live save/refresh/reopen are not proven here |
| `/rx-reading` | Save private or shop-scoped prescription pages, manually transcribe lines, edit/save/confirm/unreadable, mark prescription reviewed, open signed page URLs | **Partial**: real tables/RLS and manual workflow exist; automatic prescription OCR is disabled and live privacy/upload flow was not run |
| `/special-drugs` | Chemist watch list, manual purchases, billed/returned reconciliation, open/settled history, optional purchase-capture attachment, WhatsApp share link | **Partial / pending**: real data reads/writes and tests exist; reminder automation is not connected and real chemist testing is explicitly pending |

## Service-by-service findings

### 1. Daily stock book — `/stock-book`

**Implemented workflow and buttons**

- `StockBookPage` filters `useMyShops()` to `businesses.kind === "chemist"`, shows `ShopPicker`, and renders `Book` for the selected business.
- The page displays a three-step navigation: `/shop-stock` (Opening stock), `/purchase-invoice` (Purchases), and `/sales-bill` (Today's sales).
- Period controls are buttons for Today, Yesterday, This month, and Choose dates. Custom dates use `input type="date"` with `max=today`; invalid ranges show an alert.
- The statement provides product search, `Download (Excel / CSV)`, and `Print` buttons. It flags below-zero opening/closing rows and shows later-counted products and hidden idle products in the remaining UI section.
- A warning counts draft purchase/sale captures. The warning is intentionally conservative: drafts are not treated as stock.

**Data sources and permissions**

- `shop_stock_entries`: selected columns `id, product_name, batch, quantity, mrp, created_at`, filtered by `business_id`, fetched via `fetchAllExact` with exact count and ordered pagination.
- `stock_movements`: selected columns `id, entry_id, kind, qty, moved_on`, filtered by `business_id`, fetched via `fetchAllExact`.
- `chemist_capture_drafts`: head/count query for `status='draft'`, operations `purchase` or `sale`.
- The app uses the authenticated browser Supabase client. `supabase/AGENTS.md` says stock history is append-only/read-only to members and quantity changes go through the member-only security-definer `record_stock_movement` RPC.

**Logic evidence**

`buildStatement` reconstructs a count from current quantity minus all signed movements, then applies movements by `moved_on`; it does not rely on `qty_after`. It distinguishes products first counted during the period (`counted`) and after the period (`countedLater`), computes MRP value, and flags negative balances. `stock-statement.test.ts` covers date ranges, backdated movements, range totals, negative checks, missing MRP, CSV output, and Telugu text.

**Classification: partial, with verified subcomponents.** The calculation and CSV behavior are **verified by 10 focused unit tests**. The route's data calls, loading/retry handling, pagination, and controls are implemented. However, there is no evidence in this audit of a live shop session proving that all rows load from the deployed database, that a newly recorded movement is reflected after refresh, or that the complete stock-book workflow succeeds on real account data. The report must not call the whole service verified merely because the component renders.

**Owner/action:** Application owner/developer should run a signed-in chemist pilot test covering opening count → purchase → sale → backdated movement → stock book refresh, including CSV and print. The AI coding agent can add/maintain automated route/component coverage if requested.

### 2. Purchase invoice capture — `/purchase-invoice`

**Implemented workflow**

The route delegates to `ChemistCaptureWorkspace kind="purchase"`. The shared flow supports shop selection, camera/file/document picking, local draft persistence, history, photo review, typed corrections, local on-device reading, optional consented Gemma reading for purchase photos, and a final confirmation step. The confirmation path calls `confirm_chemist_capture` with `p_verified: true`; the database then records stock movements as purchases and marks the draft `recorded`.

The separate `InvoiceReader` embedded in `/stock-moves` supports typing/pasting invoice rows one per line, entering supplier/invoice number, clicking `Read rows`, editing each suggestion, selecting an existing matching stock row or `New stock row`, ticking `I checked this row`, and clicking `Add checked rows as purchases`. It calls `record_stock_movement` for each ready row; free quantity is included in stock at the billed rate.

**Data sources and permissions**

- Capture drafts are written only through `save_chemist_capture` and confirmed through `confirm_chemist_capture`; direct authenticated table insert/update/delete is not granted.
- Draft photos use private `chemist-captures` storage. Path checks require the business ID and draft ID; signed URLs are short-lived.
- Confirmation requires a chemist member, at least one photo, explicit verification, required invoice/supplier for purchases, 1–60 lines, positive quantities, and a stock entry belonging to the shop. New purchase products are created with `needs_review`; the shared product flow creates verified stock only after confirmation and required details.
- `InvoiceReader` directly inserts a new `shop_stock_entries` row when the user selects a new row, then records movement through the RPC. This is a real persistence path but was not executed live here.

**OCR/reader status**

- The generic `getOcrAdapter()` is disabled (`provider: none`, `enabled: false`) pending owner approval of provider, cost, and patient-data terms.
- Purchase photo reading is not wholly absent: the shared capture flow uses on-device OCR for supported image captures and has optional, explicitly consented `/api/gemma-read` for purchase photos. Meta AI handoff is also documented as a user-controlled share/paste workflow, not an app AI call. These paths still require real-device and real-document validation.
- The release-pending snapshot lists `reader` (reader setup/real medicine packs and invoices), `recovery` (prepared but not yet shipped refresh recovery), `captureNext` (incomplete/failed upload navigation), `phone` (Android file sources), and `stockTest` (real save/refresh/reopen) for the purchase page.

**Classification: partial; reader setup and live E2E pending.** Capture-domain tests verify “drafts are not stock,” typed values are not overwritten by suggestions, missing-field checks, duplicate photo handling, picker race guards, and safe error categories. The SQL migration gives strong implementation evidence, but no live browser run proves upload/storage/RPC/refresh behavior in this audit.

**Owner/action:** Application owner/developer supplies a signed-in chemist account, real or approved synthetic invoice photos, and runs the pending phone/reader/stock tests. AI coding agent owns any required recovery/navigation/test fixes. External service is responsible only for optional approved cloud AI availability/configuration; it is not proof of purchase capture success.

### 3. Sales bills — `/sales-bill`

**Implemented workflow**

The route uses `ChemistCaptureWorkspace kind="sale"`. Photos can be saved privately, but the shared reader explicitly branches `kind === 'sale'` to manual-only mode. The user must enter and confirm sales lines, select/match stock entries, and complete the review before `confirm_chemist_capture` records `sale` movements. The stock-book page links here as the sales-slip step.

**Safety and data behavior**

- Sale lines must refer to an existing shop stock entry; unlike purchase, the database does not create a new product for a sale.
- Confirmation goes through `record_stock_movement`, which rejects insufficient stock and future dates according to the SQL/RPC evidence.
- Sales photos remain private capture records. No prescription or sales bill is sent to the Gemma reader according to repository guidance.

**Classification: partial.** The manual route and persistence contract are implemented, and `chemist-capture.test.ts` verifies sale matching/unmatched-name handling and readiness rules. Automatic handwritten sales-bill OCR is explicitly **pending**, listed as `salesReader`; the release text says sales details currently need a person to enter and confirm them. No real sales-slip save/refresh/reopen was run.

**Owner/action:** Application owner/developer should test with real handwritten slips and verify stock reduction, insufficient-stock errors, backdated dates, and reopening. AI coding agent can implement a future approved reader, but should not represent that as present. No external OCR service is currently connected.

### 4. Manual stock movements and invoice text reader — `/stock-moves`

**Implemented workflow**

- Loads up to 1,000 stock entries and up to 1,000 movements for the selected chemist shop.
- Movement buttons: Sale, Purchase, Adjust. Fields include item, quantity, rate, purchase invoice, party, and date. `Save` calls `record_stock_movement`; validation rejects invalid quantities/dates and the server handles insufficient stock.
- Shows current quantity, movement history (up to the first 100 displayed), non-moving stock, and a multi-line counter calculator with Add line, Clear, and a live Total.
- `InvoiceReader` is available above the movement form and supports manual invoice text extraction and per-row confirmation.

**Classification: partial.** The direct RPC is real and security evidence is strong: `scripts/moves-profiles-check.ts` covers purchase, sale, correction, over-sale rejection, negative sale rejection, future-date rejection, read-after-write, cross-shop isolation, anonymous denial, append-only history, and audit rows. That script was inspected but not run against a live project here. The route itself uses hard `limit(1000)` rather than `fetchAllExact`, so large shops can have incomplete lists without an explicit completeness error. This is a concrete application limitation for full-history use.

**Owner/action:** Application owner/developer should run the live security/profile script and test >1,000-entry behavior or replace limits with exact pagination. AI coding agent can add route tests and complete pagination.

### 5. Prescription storage and manual reading — `/rx-reading`

**Implemented workflow and controls**

- Scope selector: “My private space (only me)” or an available chemist shop. Shop choices come from `useMyShops()` filtered to chemists.
- New prescription requires title, 1–10 accepted files, quality feedback, and a patient-consent checkbox. It hashes original files for duplicate detection, inserts `prescriptions`, uploads compressed pages to `rx-scans`, and inserts `prescription_pages`.
- List shows status and an `Open` button. Detail opens signed page URLs, permits typed one-medicine-per-line transcription, `Add lines`, per-line `Save`, `Confirm line`, `Mark unreadable`, `Remove`, and `Back to list`.
- A prescription can be marked `Reviewed` only when every line is `confirmed` or `unreadable`; it can be reopened to `Needs review`. Private prescriptions can be deleted after confirmation; shop prescriptions display a no-delete note.
- Confirmed medicine lines can link to stock search or Google search, but this is lookup/navigation, not prescribing or dispensing.

**Data sources, permissions, and SQL evidence**

- Tables: `prescriptions`, `prescription_pages`, `prescription_lines`; storage bucket `rx-scans`.
- Private records are keyed to the authenticated user; shop records require shop membership. RLS policies and `can_access_prescription` enforce this. Shop prescriptions cannot be deleted through the client policy, preserving audit history.
- Database triggers force new prescriptions to `needs_review`, require consent, force OCR-inserted lines to `unverified`, require a medicine name for confirmation, stamp `confirmed_by/confirmed_at`, and allow matched products only from the verified catalogue. Audit rows omit medicine text.
- `supabase/tests/70_prescriptions.sql` tests consent, duplicate file hashes, forced review status, OCR unverified state, confirmation rules, verified catalogue matching, confirmed-line deletion protection, private isolation, shop-member access, cross-shop isolation, and audit redaction.

**Classification: partial, with data-safety controls verified by fixtures/tests.** The manual parser and review logic are well covered by `ocr.test.ts`; SQL policy behavior is covered by the inspected prescription test. However, this audit did not upload a real page, create a live record, open a signed URL, or test a second account. Also, the route’s loading branch uses a bare `…` rather than the shared loading component, contrary to the repository guidance; this is a UX/consistency issue, not proof of data failure.

**Owner/action:** Application owner/developer should perform a live two-account privacy test and consented upload/review/delete test on Android and desktop. AI coding agent can replace the bare loading marker and add route-level tests. Clinical owner remains responsible for review of every line; this feature must not be presented as clinical OCR or prescribing.

### 6. OCR and label/invoice reading

**Prescription OCR**

`src/lib/rx-reading.ts` defines an adapter contract, confidence threshold `0.85`, field-level unreadable handling, script detection, conservative parsing, and catalogue matching limited to verified products. `getOcrAdapter()` returns `disabledOcr`; `read()` throws `ocr_disabled`. In the UI, the `Read automatically (OCR)` button is disabled and displays “Automatic reading is not connected yet. Type the lines below.”

**Label and invoice parsing**

`src/lib/label-reading.ts` parses typed/pasted product labels and invoice rows. It only extracts labelled batch/expiry/MRP values, turns month expiry into the last day of the month, flags missing fields, skips summary rows, and requires product name + positive whole-number quantity + valid rate before an invoice row is ready. The invoice UI is manual text input today; it displays OCR-off status and does not call an external provider.

**On-device capture reading**

The chemist capture workspace separately calls local phone OCR for product and purchase images (and explicitly skips automatic sale reading). It is not the same as the disabled prescription/invoice `OcrAdapter`. The repository guidance states this is Tesseract/on-device and transient, while optional cloud Gemma requires explicit opt-in and is limited to product/purchase photos.

**Classification: verified pure logic; OCR service itself external-dependency/owner-pending.** `ocr.test.ts` passed 25 focused tests covering disabled adapter behavior, parsing, confidence isolation, unreadable handling, quality checks, paths, labels, and invoice rows. Fixture OCR proves the pipeline shape only; it is not a production provider. Prescription automatic OCR and the generic invoice OCR button remain impossible with current app configuration until the owner approves/configures a provider. Real on-device reader quality remains pending real phones and documents.

**Responsible parties:** Application owner/developer must approve data terms/cost and provide any required provider key/configuration. An external OCR/cloud service would be responsible for availability and model quality once approved. AI coding agent can wire only an approved service under the existing safety rules; it must not silently enable OCR or claim fixture tests are production OCR.

### 7. Special-drug records — `/special-drugs`

**Implemented workflow and buttons**

- Loads chemist memberships, allows shop selection when there is more than one shop, and renders `SpecialDrugRecords`.
- Watch-list form: product name, category (`schedule_h`, `schedule_h1`, `schedule_x`, `narcotic`, `other`), `Add`, and per-item `Remove`.
- Purchase form: watched product, invoice, supplier, date, quantity, optional attachment to an existing purchase capture, `Save purchase`, and link back to `/purchase-invoice` to upload a document.
- Open purchases show bought, billed, returned, and unaccounted quantities. `Mark billed`, `Mark returned`, and `All` open a confirmation form. Settled history is expandable. Attachments open via a 60-second signed URL.
- Open items have a `Share` link using `wa.me/?text=` with a plain-text list; this is user-initiated sharing, not automated messaging.

**Data sources and permissions**

- `special_watch_items`, `special_watch_purchases`, and read-only `special_watch_open` view are loaded with `fetchAllExact` and business filters.
- Writes use authenticated Supabase table operations subject to member RLS. Stable UUID plus read-after-write reconciliation prevents duplicate purchase rows when a response is lost. Compare-and-set updates prevent concurrent reconciliation overwrites.
- The 20261105001507 grant migration revokes anon/public rights and removes write privileges from the view while retaining authenticated member table operations. `supabase/AGENTS.md` records the same live grant intent.
- Attachments reference existing `chemist_capture_drafts` IDs only; the special-drug feature does not create a second storage path.

**Classification: partial / pending.** The pure validation/reconciliation/reminder/share logic passed 10 focused tests, including decimal quantities, over-entry rejection, India-time weekend/overdue reminders, once-per-day stamps, safe text sharing, and capture-ID validation. Database permissions and UI mutations are implemented. However, the release-pending snapshot explicitly requires real chemist testing of purchase reconciliation, invoice attachments, and schedule record-keeping (`specialTest`). Weekly special-drug WhatsApp reminders are **not connected** (`specialWhatsapp`): n8n access, server secrets, Meta-approved template, and recipient consent are missing. The current `wa.me` action is manual and must not be described as automated reminders.

**Responsible parties:** Application owner/developer runs the real chemist and schedule tests. Owner supplies approved reminder workflow access, secrets, template, and recipient consent. External messaging/provider infrastructure is responsible for delivery after approval. AI coding agent can implement the separately approved automation but cannot verify delivery with current tools.

## Cross-cutting security and evidence assessment

- Authenticated routes are client-side gated; the Supabase browser client and RLS are the intended security boundary. No server functions are used for these ordinary reads/writes except the security-definer RPCs documented above.
- The inspected SQL tests are synthetic/local-database tests. They are valuable evidence of policy intent and trigger behavior but do not prove the production project has every migration applied unless the live migration ledger is separately checked.
- `AGENTS.md` says the live ledger has the core stock/prescription/capture-related migrations applied and `supabase/tests/pending-migrations.txt` is empty at the documented snapshot. This is repository evidence, not a live query performed in this audit.
- The repository had only the pre-existing untracked `docs/audit/` directory before this report was written; no application source file was changed.

## Classification summary

### Verified (limited to code/tests/evidence)

1. Stock statement arithmetic, date-range reconstruction, backdated movement treatment, negative checks, MRP totals, idle/count-later handling, CSV generation, and Telugu strings — `stock-statement.test.ts` passed.
2. Conservative prescription/label/invoice parser logic, confidence/unreadable handling, file/path constraints, image-quality checks, and invoice readiness — `ocr.test.ts` passed.
3. Special-drug quantity/category/date/reconciliation/reminder/share logic — `special-drugs.test.ts` passed.
4. Capture-domain safety logic: typed-value preservation, sale matching, draft-not-stock state, missing-field gating, duplicate photo classification, picker race guards, and error categorization — `chemist-capture.test.ts` passed.
5. SQL/RLS intent for prescription isolation/confirmation/audit redaction and stock movement isolation/append-only behavior — supported by inspected SQL tests and migrations, not a live production E2E run.

### Partial

1. `/stock-book` live data-backed page: implemented queries and controls, but no live end-to-end proof and no evidence of complete behavior on a production account.
2. `/purchase-invoice`: capture, private storage, local/cloud reading paths, and confirmation RPC are present, but real phone/document and live persistence tests are pending.
3. `/sales-bill`: manual capture and sale RPC path are present; automatic handwriting reading is not.
4. `/stock-moves`: manual movement/invoice-reader paths are present; hard 1,000-row limits and unrun live testing prevent full verification.
5. `/rx-reading`: manual private/shop-scoped storage and confirmation workflow are present; live two-account privacy/upload test is pending.
6. `/special-drugs`: records/reconciliation/attachments are present; real chemist schedule testing is pending.

### Pending / owner action

- Run the release-pending real-device tests (`phone`, reader setup, capture recovery/navigation, stock save-refresh-reopen, special-drug reconciliation/attachments).
- Test purchase, sale, and shelf quantities together and reopen records after refresh.
- Complete or explicitly accept capture recovery/navigation gaps identified in the page-pending snapshot.
- Test real prescription privacy with separate patient/shop accounts and real signed URLs.
- Decide whether/when to approve a prescription/invoice OCR provider and patient-data terms.
- Configure approved special-drug reminder automation if automatic WhatsApp reminders are required.
- Address `/stock-moves` completeness for shops exceeding 1,000 entries/movements.

### External dependencies

- Supabase project/auth/storage/RLS/RPC availability for all live persistence.
- Optional approved cloud AI/Gemma configuration for purchase/product photo reading; not used for prescriptions or sales bills.
- Any future approved OCR provider for prescription/invoice automatic reading; currently disabled.
- Optional n8n/Meta WhatsApp workflow, secrets, approved template, and recipient consent for automated special-drug reminders.
- Real Android/desktop devices and representative medicine packs, printed invoices, handwritten sales slips, and prescription documents for acceptance testing.

### Impossible with current tools

- Claiming production live end-to-end success without a signed-in test account, live shop data, real files, and a browser/session run.
- Claiming prescription OCR works: the configured adapter is deliberately disabled and its test asserts `ocr_disabled`.
- Claiming automatic handwritten sales-bill OCR works: the code explicitly takes the manual-only branch.
- Claiming automatic special-drug WhatsApp reminders work: only a manual `wa.me` share link exists and the release notes say no automatic messages are sent.
- Verifying production migration application, production RLS isolation, or provider delivery from repository inspection alone.

## Recommended next acceptance sequence

1. Application owner supplies a disposable signed-in chemist account with one shop and approved synthetic/real test documents.
2. On Android, test `/shop-stock` → `/purchase-invoice` → `/sales-bill` → `/stock-book`, including a backdated purchase/sale, refresh, reopen, CSV, and print.
3. Run the stock movement isolation/security script against the intended environment, then test a shop above the current 1,000-row limits.
4. Test `/rx-reading` with two users and both private/shop scopes; verify consent, signed page access, line confirmation, reviewed gating, and deletion rules.
5. Test `/special-drugs` for each applicable category, attachment viewing, decimal reconciliation, concurrent update behavior, and manual sharing; separately approve/configure automation before testing delivery.
6. Only after these checks should an owner mark the relevant service as working in release documentation. Pure unit-test passes should remain evidence for subcomponents, not substitute for live E2E sign-off.
