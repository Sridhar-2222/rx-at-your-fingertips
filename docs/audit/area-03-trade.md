# Area 03 audit — Distributor, orders, fulfilment, billing, and analytics

**Audit date:** 2026-11-06  
**Repository:** `/home/ubuntu/rx-at-your-fingertips`  
**Scope:** Distributor trade links and stock sharing, chemist/distributor orders, fulfilment/receiving, bills/payments/ledger, patient pre-orders, distributor stock import, and business analytics.  
**Evidence reviewed:** `AGENTS.md`, `supabase/AGENTS.md`, the requested route/component/library files, route tree and navigation references, relevant migrations and SQL/unit tests, local unit-test/typecheck/build output, and a local browser render attempt. No application code was modified.

## Executive assessment

The area is substantially implemented in code with a strong RPC/RLS design and good pure-logic test coverage. The repository contains an end-to-end synthetic SQL acceptance test for the core flow (chemist requests, distributor confirms short supply, distributor prices/bills, chemist receives into stock, and both parties see the ledger) plus separate stock-sharing/import safety tests. The implementation is therefore **verified at code/unit-test and migration-test level**, but not verified as live production end-to-end in this audit: no authenticated real shop accounts, production transaction, uploaded bill, or real distributor/chemist pair was available. The local browser opened `/orders` but rendered a blank viewport with no detected elements, consistent with the authenticated route/backend/session environment not being available; this is not evidence that the live feature works or fails.

The repository itself explicitly keeps pending/manual items for this area (`orderFile`, `tradeTest`, `desktop`, `receiptBatch`, `importTest`), and `AGENTS.md` says authenticated feature screens must not be called working from previews alone. Those pending items are treated as **partial/pending**, not as live success.

## Routes and access

| Route | Intended users / gate | UI and workflow evidence | Classification |
|---|---|---|---|
| `/orders` | Authenticated chemist or distributor member; the page filters `business_members` to `chemist`/`distributor`. `src/lib/auth-content.ts` allowlists it for private access. | `OrdersPage` selects a shop, then renders `ChemistView` or `DistributorView`. Back-home, loading and retry states are present. | **Partial**: route is registered and builds, but authenticated live render/transaction was not demonstrated. |
| `/patient-orders` | Authenticated chemist members; only chemist workspaces are selectable. Owner/admin-only QR-code management. | QR code/code display, WhatsApp share, rotate code, incoming preorder list, patient phone link, reply field, and Ready/Unavailable/Collected actions. | **Partial**: implementation and SQL tests exist; live authenticated workflow was not demonstrated. |
| `/stock-import` | Authenticated distributor owner/admin only (`useMyShops` filters kind and role). | CSV/XLSX picker, template download, mapping, validation/merge preview, Publish button, freshness warning and import history. | **Partial**: code and security tests exist; real file import was not performed. |
| `/business-analytics` | Authenticated distributor and hospital members via `useReachKinds` + `canOpenAnalytics`; other roles receive `NotMember`. | Browser-only CSV/XLSX upload, column mapping, validation, period selection, expense completeness confirmation, stock inputs, report tables/cards. | **Partial/verified logic**: pure calculations are unit-tested and build; no live user journey was demonstrated. |
| `/join/$code` (adjacent dependency) | Public join entry point for patient-to-chemist QR/code flow; not one of the requested source files but required by the patient preorder workflow. | `patient-orders` generates the join URL and shares it. | **External/owner dependency for full flow**: requires auth/session, deployed route, and real patient/chemist test accounts. |

Route registration is present in `src/routeTree.gen.ts` for all four requested private routes. Dashboard/content navigation points chemists and distributors to `/orders`, distributors to `/stock-import`, and the feature registry includes `/patient-orders` and `/business-analytics`.

## Services and detailed findings

### 1. Distributor–chemist linking and stock sharing — **partial, code/security verified; live trade test pending**

**UI/workflow:** On `/orders`, a chemist owner/admin enters a distributor shop UUID in “Link a distributor” and presses “Send link request”. The distributor sees “Linked chemists” and can press “Accept” or “Decline”. Distributor owners/admins see the shop code with “Copy code”, and a stock-sharing panel (in the remainder of `orders.tsx`) controls hidden/availability/exact sharing per active chemist link. Chemist order search uses “Only items your distributor chose to share” and labels stock as reported/app-tracked rather than real-time.

**Data calls:** `list_trade_links`, `request_trade_link`, `respond_trade_link`, `list_distributor_stock_for_chemist`, `list_distributor_stock_sharing`, and `set_distributor_stock_visibility`. Orders use `orders` plus `list_order_items_for_party`.

**Permissions/data model:** `supabase/AGENTS.md` and migrations state that link/order changes are security-definer RPC-only, audited, and partner names come from `list_trade_links`; raw partner shops and distributor stock are not directly exposed. `20261031200850_distributor_stock_sharing_safety.sql` revokes direct table access to raw distributor stock, inventory, sharing and reservations, and only allows RPC-mediated views. Visibility defaults to hidden; exact quantity is opt-in per active link.

**Evidence:** `src/lib/orders.test.ts` covers shop-code validation, line states, bilingual copy and stock-sharing state labels. `supabase/tests/85_distributor_stock_safety.sql` covers default hidden sharing, availability-only redaction, exact quantities, unlinked denial, reservation safety, duplicate request idempotency, and import/reservation conflicts.

**Gap/owner:** `page-pending.ts` marks `/orders` with `tradeTest` and `desktop`; distributor role pending items also include `tradeTest` and `desktop`. Application owner/developer must perform a real two-account/two-shop acceptance test on the deployed environment, including link request/accept, per-chemist sharing modes, stale snapshot messaging, and concurrent reservation behavior. AI coding agent can add/maintain automated coverage if failures are found; it cannot certify production connectivity without credentials and real test accounts.

### 2. Chemist order submission and distributor response — **partial, implementation and SQL acceptance verified**

**UI/workflow:** Chemist `NewOrder` selects an active distributor, searches shared stock as the product name is typed, can choose a catalogue item or submit a manual line, adds quantity/note, and presses “Send order”. Client validation requires at least one named line, positive quantity, max 100 lines, max product length 200, and quantity up to 100,000. Sent orders show status, requested/confirmed quantities, export button, cancellation where allowed, and later bill/receipt state. Distributor `IncomingOrder` (called from `DistributorView`) presents confirmation/short-supply controls through `respond_order`.

**Data calls:** `submit_order` with a client request UUID (idempotency); `respond_order`; `cancel_order`; order reads from `orders` with bills/receipts and items from `list_order_items_for_party`.

**Permissions/data model:** Direct inserts into `orders`, `order_items`, and link tables are revoked by migrations. `submit_order`/`respond_order` enforce membership, active links, valid quantities, and stock reservation rules; audit logs record actions. Catalogue-linked lines can reserve only after distributor confirmation; manual lines remain unlinked.

**Evidence:** `supabase/tests/60_order_fulfilment.sql` proves synthetic order 10 Dolo + 4 Azee, distributor confirmation 7 + 4 resulting in `part_fulfilled`, direct writes denied, and audit coverage. `85_distributor_stock_safety.sql` proves oversell prevention, reservation release on cancellation, retry idempotency and exact shared-inventory binding. Targeted unit tests pass.

**Gap/owner:** No live order was sent or answered in this audit. `page-pending.ts` marks `orderFile`, `tradeTest`, and `desktop` pending for `/orders`; these indicate the owner still needs a real file/desktop/trade acceptance pass. The application owner/developer owns live-account setup and acceptance evidence; AI coding agent owns fixes if the test exposes UI/RPC defects.

### 3. Fulfilment and receipt into chemist stock — **verified by local logic and synthetic SQL; live receipt pending**

**UI/workflow:** Distributor `PriceAndBill` exposes rate, GST (0/5/12/18/28), optional batch/expiry, computed subtotal/tax/total, bill number, file picker/`DocumentPicker`, and “Save prices and bill”. Chemist `ReceiveOrder` loads the chemist’s own stock rows, requires a received quantity from 0 through confirmed quantity, requires an explicit existing-row or “New stock row (to check later)” choice for same-name products, accepts an optional note, and presses “Mark as received”. A received order shows date and received/released quantities.

**Data calls:** `set_order_item_rates`, private `bill-files` upload, `record_bill_from_order`, `receive_order`, and stock read from `shop_stock_entries`. On success, relevant order/stock/date-report queries are invalidated.

**Permissions/data model:** `20261030023536_order_fulfilment.sql` makes rate setting distributor-member-only and only for accepted/part-fulfilled orders. `order_bill_totals` is readable to either party; `record_bill_from_order` delegates to existing audited `record_bill`; receipt tables are read-only to both parties and receipt writes are RPC-only. `receive_order` requires a billed order, chemist membership, one receipt, 0..confirmed quantities, and an own-shop stock row or new `needs_review` row; positive quantities use `record_stock_movement` with bill number and distributor.

**Evidence:** `src/lib/fulfilment.test.ts` passes database-matching GST rounding (`498.50 + 59.82 = 558.32`), validation, receipt bounds and explicit stock-row matching. SQL test 60 proves the full synthetic path, including 7 Dolo received into an existing row, 4 Azee into a new needs-review row, movement provenance, receipt visibility and duplicate-receipt rejection.

**Gap/owner:** The component renders only confirmed positive lines; a full rejection/zero-confirmed order has no receive form by design. Live file upload, bill creation and receipt were not performed. `receiptBatch` remains pending for `/orders`; application owner/developer must verify real bill-file MIME/size behavior, signed access, mobile file selection, partial receipt display, and distributor-side delivery confirmation in a deployed environment.

### 4. Billing and bill-file access — **partial, calculation/RPC path verified; external storage/live billing pending**

**UI/workflow:** Existing orders display bill number and grand total, with “Open bill” (120-second signed URL) and download/export buttons. Distributor billing is the computed fulfilment form above. `BillForm` remains available for the generic typed `record_bill` path in `bills-ledger.tsx`, with bill number, subtotal, tax and required file validation; the main fulfilment route uses computed `record_bill_from_order` so the total cannot be typed.

**Data calls:** `record_bill_from_order` or `record_bill`; upload to `bill-files`; `storage.download` and `createSignedUrl` for retrieval.

**Permissions/data model:** Bill files are private and stored under `<distributor_id>/<order_id>/<file>`. `supabase/AGENTS.md` states only distributor members write bills/payments, both bill parties can read via signed URLs, files are never replaced, and ledger writes are append-only audited RPCs. The SQL test checks that the storage object exists and that computed totals persist.

**Evidence:** `orders.test.ts` passes bill amount/file validation and deterministic `distributor/order/file.ext` paths. SQL 60 proves chemist cannot bill, billing waits for pricing, computed totals, and access controls.

**Gap/owner:** The generic `BillForm` accepts typed subtotal/tax, while the primary order fulfilment path correctly forbids typed total; owner/developer should confirm whether generic `record_bill` is intentionally retained and clearly separated from order fulfilment. Live Supabase Storage configuration, MIME policy, signed URL opening, and production upload were not verified. Storage/Supabase is an external dependency; app owner/developer must supply and validate production configuration.

### 5. Payments and party ledger — **partial, pure ledger and SQL acceptance verified**

**UI/workflow:** `/orders` renders `LedgerSection` for both sides. A chemist can select a linked distributor and sees billed, paid, balance and append-only rows; the chemist side is read-only. A distributor sees the same ledger plus `PaymentForm`: amount, paid date (not future), method (cash/UPI/etc.), reference, note, and “Save payment”. Returns are included as accepted credits in the ledger query.

**Data calls:** Direct read queries on `bills`, `party_payments`, `stock_returns` are scoped by both distributor and chemist IDs; payment writes call `record_payment`; pure `ledger()` computes running balance.

**Permissions/data model:** `record_payment` is distributor-member-only, audited and append-only. `party_ledger_summary` allows either party to read the summary and denies outsiders. Accepted return credits reduce the ledger.

**Evidence:** `orders.test.ts` passes validation and running-balance tests. SQL 60 proves billed ₹558.32, ₹300 payment, ₹258.32 outstanding from distributor and chemist views, outsider denial, and audit event coverage.

**Gap/owner:** No real payment or return was recorded. Application owner/developer must run a deployed two-party ledger acceptance test and confirm reconciliation against the source bill/payment records; AI coding agent can address deterministic calculation or UI defects found by that test.

### 6. Patient QR/pre-orders — **partial; SQL/security and UI paths present, live cross-role flow pending**

**UI/workflow:** `/patient-orders` selects a chemist shop, lets owner/admin view the join code and QR (when `QR_JOIN_ENABLED`), rotate it, print/share it, and view incoming pre-orders. Each row shows patient name/phone (while joined), free-text item names and quantities, note/reply, and available state buttons: “Mark ready”, “Mark unavailable”, “Mark collected”.

**Data calls:** `shop_join_code`, `rotate_shop_join_code`, `list_shop_preorders`, `respond_preorder`; QR join is completed through the public `/join/$code` route and patient-side `/my-shops` calls.

**Permissions/data model:** `supabase/AGENTS.md` specifies RPC-only code/link/preorder changes, patient consent, shop-member listing only while joined, and audited responses. `supabase/tests/10_patient_qr_preorders.sql` covers isolation, consent, shop listing, response, cancellation and redaction after leaving.

**Gap/owner:** The route is a chemist view, not a complete patient order entry screen; full acceptance requires a patient account to join and submit, then a chemist to respond. `page-pending.ts` flags `patientFiles`, `reminders`, `contact`, and `otp` for this route, and live OTP/contact/QR behavior is not verified. QR flag behavior also needs owner confirmation before claiming QR is enabled in production. Owner/developer owns the cross-role deployment test; OTP/WhatsApp/browser share are external dependencies.

### 7. Distributor stock import — **partial, parser and SQL safety verified; real import pending**

**UI/workflow:** `/stock-import` filters to distributor owner/admin shops, offers `rx-fingertip-stock-template.csv`, accepts `.csv`/`.xlsx`, computes SHA-256, guesses/matches fields, shows valid/merged/problem counts and sample rows, and presses “Publish”. It also shows the latest published snapshot freshness and up to 20 upload-history rows.

**Data calls:** Browser parsing uses `parseCsv` or `read-excel-file/browser`; publish calls `import_distributor_stock(p_distributor, p_file_name, p_sha, p_rows)`; history reads `stock_uploads` for that distributor.

**Permissions/data model:** `import_distributor_stock` is security-definer and owner/admin-only, hash-deduplicates, validates rows, rebuilds the canonical inventory transactionally, checks reservation conflicts, publishes only after validation, and audits. Raw stock/import write access is revoked from public/anon/authenticated except allowed reads/RPC paths.

**Evidence:** `src/lib/modules.test.ts` passes CSV parsing, header mapping, duplicate name+batch merging, expiry parsing and freshness/redaction logic. SQL 85 proves successful import, duplicate hash rejection, invalid-row atomicity, owner/admin boundaries, hidden/availability/exact modes, and reservation conflict protection.

**Gap/owner:** `page-pending.ts` flags `importTest` and `tradeTest` for `/stock-import`; no real CSV/XLSX was imported in the deployed UI. Application owner/developer must test large files, mobile/browser memory limits, malformed Excel, SHA duplicate behavior and reservation conflict messaging. The stock remains a snapshot, not a real-time ERP/POS feed; this is a product limitation, not a bug to silently remove.

### 8. Business analytics — **verified pure browser logic; operationally partial**

**UI/workflow:** `/business-analytics` gates distributors/hospitals, reads CSV/XLSX locally only, auto-guesses and allows manual mapping for Date/Type/Party/Product/Qty/Amount/Cost, reports invalid/duplicate rows left out, supports 3/6/12-month or custom periods, asks the user to confirm expenses are complete, optionally accepts opening/closing stock, and displays purchases, sales, returns, expenses, gross/net profit, outstanding, stock turnover, party-wise and product-wise tables.

**Data sources:** No Supabase read/write; file data stays in browser state. `src/lib/business-analytics.ts` parses dates and amounts, validates rows, filters by period, and computes the report. The UI explicitly says “nothing is uploaded or saved”.

**Evidence:** `src/lib/business-analytics.test.ts` passes header mapping, Indian date/amount parsing, invalid-row exclusion, duplicate detection, period resolution, cost-based vs estimate gross profit, expense-confirmed net profit, outstanding and turnover, and Telugu labels. Typecheck/build also pass.

**Caveats/gap:** This is an import-and-calculate report, not live analytics over application orders, bills, stock or ledger. Gross profit falls back to an estimate when every sale lacks cost; net profit remains hidden until expense completeness is confirmed; stock turnover requires opening and closing values. No export/save/report persistence exists in the reviewed route. Application owner/developer must confirm those limitations are acceptable and test representative distributor/hospital files. If live database analytics is required, that is new product work for the application owner/developer (AI coding agent can implement after requirements are approved).

## Automated checks run

- `bun test src/lib/orders.test.ts src/lib/fulfilment.test.ts src/lib/business-analytics.test.ts src/lib/modules.test.ts`: **38 passed, 0 failed, 405 assertions**.
- `bun run typecheck`: **passed**.
- `bun run build`: **passed**; audited route bundles were generated, including orders, patient-orders, stock-import and business-analytics.
- SQL files reviewed: `supabase/tests/10_patient_qr_preorders.sql`, `60_order_fulfilment.sql`, `85_distributor_stock_safety.sql`, and related grants/security tests. `supabase/tests/pending-migrations.txt` is empty, and `supabase/tests/README.md` confirms these are local throwaway-Postgres tests, not production access tests. The SQL suite was not claimed as run against a real Supabase project in this audit.
- Browser check: local `/orders` navigation reached the route URL but rendered a blank viewport/no detected elements in the available unauthenticated/local environment. This is a **render-environment limitation**, not live feature evidence.

## Classification and responsibility summary

### Verified working (code/test/evidence-supported only)

1. Private route registration and buildability for `/orders`, `/patient-orders`, `/stock-import`, and `/business-analytics`.
2. Client-side order-line, billing-file, payment, fulfilment, stock-import and analytics validation helpers.
3. GST/bill-total parity between `src/lib/fulfilment.ts` and the SQL calculation, including per-line rounding.
4. Synthetic SQL acceptance design for order → short confirmation → bill → receive → stock movement → ledger.
5. RPC-only writes, membership checks, audit logging, raw-stock redaction, reservation and receipt protections as represented by migrations/tests.
6. Browser-only analytics parsing/report computation and its safety labels/guards.

### Partial / pending (not live-certified)

1. End-to-end chemist/distributor trade link, stock visibility, order submission/response, cancellation and concurrent reservation flow.
2. Real stock CSV/XLSX import and subsequent chemist catalogue search.
3. Real bill upload, signed open/download, computed billing and receipt into real stock.
4. Real payment/return ledger reconciliation.
5. Patient QR join → preorder → chemist response → patient status flow.
6. Authenticated visual/UI flows on deployed environment.
7. Desktop/mobile file picker and bill/receipt batch acceptance (`desktop`, `receiptBatch`).
8. Generic typed `BillForm` versus computed order-billing boundary requires owner confirmation.
9. Analytics operational use with representative owner files; analytics is not live database analytics.

### External dependencies

- Supabase Auth/session and RLS policies.
- Supabase Postgres migrations/RPCs and Storage `bill-files` bucket/policies.
- Real authenticated chemist, distributor, hospital and patient accounts for cross-role acceptance.
- Browser file APIs and `read-excel-file` for XLSX handling; device file picker/camera/document behavior.
- WhatsApp/Web Share/telephone links for patient sharing/contact workflows.
- Deployed environment configuration and network availability.

### Owner actions

1. Run and record a deployed two-shop acceptance test covering link request/accept, hidden/availability/exact stock sharing, stale snapshots, manual and catalogue-linked orders, short supply, cancellation, reservation release and retry idempotency.
2. Run a real billing/receipt test with a valid PDF/photo, signed open/download, partial receipt, new needs-review row and stock-movement reconciliation.
3. Run ledger/payment/return reconciliation from both parties and retain evidence of the resulting balances.
4. Run patient QR/preorder cross-role testing, including leave-shop redaction and the configured QR flag/OTP behavior.
5. Run representative CSV/XLSX imports on supported mobile/desktop browsers, including duplicate hash, malformed rows and reserved-stock conflict.
6. Confirm the product decision that business analytics is local-file reporting rather than live operational analytics, and document the expected limitations.
7. Keep the visible warnings that stock is reported/app-tracked rather than guaranteed real-time, and do not use demo/previews as production verification.

### Impossible with current tools/evidence

- Certifying live production end-to-end success, real tenant isolation, or real Supabase Storage/Auth behavior without an authenticated deployed environment and owner-provided test accounts/credentials.
- Certifying real-world distributor inventory accuracy: the implementation intentionally models the latest uploaded snapshot plus app reservations, not external ERP/POS/off-app movements.
- Certifying OTP, WhatsApp delivery, native share, or device-specific file-picker behavior from this repository-only/local unauthenticated audit.

## Final status

**Area 03 status: PARTIAL — strong implementation and automated security/business-logic evidence, but live cross-role workflows and external integrations remain unverified.** No claim of live end-to-end success is made merely because components compile or render in source/build output.
