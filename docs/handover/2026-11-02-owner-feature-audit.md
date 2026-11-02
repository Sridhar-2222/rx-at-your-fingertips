# Fingertip — owner's full feature audit

Checked 2 November 2026 (India time). Source: main e9dabea, open PRs #54, #56, #60–65, Codex-Vault-Handover.pdf, and read-only live Supabase schema/counts. Status describes source and database evidence, not an end-to-end certification. No patient file contents were read. No live business data was changed.

## What this patch delivers

- Reuses PR #65 phone picker changes: existing phone gallery/files are selectable on capture, vault, prescription, stock and invoice attachment screens. Existing file type/size validation still applies. PDF and photo support varies by screen; this is not arbitrary Word/Excel support. Separate capture camera buttons remain where present. WhatsApp files must first be saved/shared to an available phone file provider.
- Adds an Excel-compatible CSV download to each loaded order, on both chemist and distributor sides: requested/confirmed quantities, rate, GST, batch, expiry, status, note and order ID. UTF-8 preserves Telugu. Quoting and formula neutralisation protect spreadsheet opening. This is a selected-order export, not a full account export or ERP import.
- Adds invoice-file download alongside the existing Open bill action, for both authorised parties, using existing authenticated private-storage access. A file can be saved on the current device; downloading on a desktop requires access to the same account/workspace. It does not pair two devices automatically.

Validation: TypeScript and production build passed; 320 existing src/lib tests passed; scripts/trade-export-check.mjs passed for Telugu, quoted/comma/newline fields, zero/missing values, formula injection, filenames and download cleanup. Real Android picker/provider selection, authenticated invoice downloads and two-party live trading remain unverified. No new database schema, secret or paid AI call is needed for this patch.

## Feature-by-feature status

| Requested feature | Evidence / existing work | Remaining work or obstruction | Action available now |
|---|---|---|---|
| Select existing phone photos/documents | Picker changes exist in #65 and pass the combined build | Physical Android test; supported formats only | Include #65 in working source |
| Upload original handwritten order and send it | Current /orders accepts typed medicine lines; /shortages has no original-file upload | Private order attachment storage, metadata, party access, send/retry/review UI and tests are missing | Build this next; do not describe picker changes as completing it |
| One-to-one distributor–chemist connection | Trade links, invitations and party-restricted orders exist in live schema and app | Live database has zero links; no practical two-party test | Establish a consenting pilot pair and test order → confirmation → invoice → receipt |
| Distributor receives order / short supply | submit_order/respond_order and inbox exist | Live behaviour and notifications need verification | Test typed order flow independently of OCR |
| Distributor downloads orders to desktop | Added selected-order CSV download in this patch | Actual desktop download; ERP-specific mapping/integration separate | Test with synthetic confirmed/partial order |
| Distributor attaches completed invoice | PriceAndBill / record_bill_from_order and private bill-files exist | Zero live bills; phone/desktop attachment test | Test photo and PDF invoice with pilot pair |
| Chemist receives/downloads invoice | Both parties have BillInfo; explicit download added here | Actual authenticated download and cross-device account continuity | Test both devices; do not assume anonymous phone accounts are the same account |
| Both parties retain purchases/payments | Bills, payments, returns, party ledger and receipt schema/RPCs exist | Zero live order/bill/receipt records; practical reconciliation needed | Test partial delivery and outstanding balance |
| Batch upload handwritten sales bills | Capture sale screen accepts multiple photos/PDFs; person-confirmed stock movements exist | Handwritten automatic extraction is manual-only in current local mapper; supported-file phone tests | Integrate picker; keep OCR suggestions and confirmed sales distinct |
| Shelf photos and purchase capture | Capture drafts, history and stock movement flows exist; 16 live drafts | Photo reader configuration/real extraction unresolved; #60 recovery fix unmerged | Integrate recovery and test 10 actual medicine packs |
| Purchase/sale/stock assimilation | Confirmed capture and movement code exists; draft is not stock | Complete-flow reconciliation and off-app sales/shelf-count uncertainty | Test purchase 10, sale 3, recorded balance 7; never infer unrecorded sales |
| Product/time-range retrieval | Stock records/report code exists; custom date report work in #56 and main date-report helpers | End-to-end ranges, complete pagination and exports need validation; not every arbitrary question exists | Validate product/date reports before AI answers |
| Chemist patient files / notes vault | Dedicated /shop-vault branch and migration reported tested in 2 Nov handover | Not in main; shop_patient_files absent from live public schema; arbitrary business notes not complete | Reconcile branch and apply only tested schema; personal vault remains private |
| Patient private vault / retrieval | PatientVault, patient_records, dated records, private storage and expiring consent shares exist; one live record | Real upload/open/download/revisit tests and cross-device continuity | Test with synthetic report/prescription |
| Medicine/hospital/emergency voice search | Google voice/text search and public directories exist; #61 exposes more entry points | OpenAI-backed answers are not implemented; public search does not verify stock or medicine suitability | Integrate #61; test voice on supported Android browser |
| Better prescription handwriting OCR | Prescription scan/line review data model exists | getOcrAdapter returns disabled; current cloud product/purchase reader excludes prescriptions | Implement and evaluate a prescription-specific reader with explicit patient consent |
| Location for delivery/contact | Patient-initiated GPS pin, address fallback and reviewed sharing exist | This is a point-in-time pin, not continuous live tracking; no persistent delivery workflow | Verify on phone; keep sharing patient-initiated |
| Next-month refill contact/delivery | Patient medicines, due-date calculation and linked-shop/preorder functions exist | Automatic service reminders, consented delivery request/status and actual sending need verification/implementation | Build explicit opt-in and due list; no automatic order |
| Hospital departments: lab/pharmacy/OP/IP/admin/radiology | Hospital profile/workspace kind and general membership exist | Department access model, shared patient/visit records, uploads and handoffs are not implemented | Build department workspaces within the same app, then role-isolation tests |
| Hospital operational and financial dashboard | General role preview exists | No hospital transaction/accounting model or verified live dashboard | Implement after department transactions exist |
| Individual doctor patient workflow | Doctor profile and clinic workspace kind exist | Full patient linkage/vault/reminders/consultation workflow not complete | Extend tested shared business-patient features to clinics |
| Video clips across roles | /learn and published-video storage exist; one published live clip; #61 adds visibility/local playback | All-role entry points and Android playback need testing; not a complete private consultation-video system | Integrate/test #61 |
| OTP customer onboarding under every role | Shop join codes/QR and patient links exist, mainly chemist-specific | Generic hierarchy and assisted patient OTP onboarding are not implemented; business-kind restrictions remain | Extend business linking while preserving customer consent and vault ownership |
| Service-provider communication without private-vault access | Owner-only vault RLS and explicit expiring file shares exist | Persistent communication channel, reminder inbox, permissions and all-role linking not complete | Separate relationship/inbox access from document access |
| Custom hospital website/info answers | Hospital profile supports specialty, insurance desk, emergency and lab details; directory listings exist | Structured doctor/department/service dataset, hospital-specific voice answers and publication workflow incomplete | Build verified hospital info pages, then retrieval from those facts |
| Patient hospital feedback/inquiries | No completed structured feedback/inquiry workflow identified | Consent, submission, routing, business response and moderation missing | Implement explicit inquiry and feedback records |
| Private vault plus business contact page | Personal vault exists; some patient communications and joining UI exist | Full universal two-part vault relationship layer still incomplete | Keep private files separate from provider-issued documents/messages |

## Key conclusions and acceptance order

A branch, screen, directory or schema is not proof of an operating feature. Current live counts: links 0, orders 0, bills 0, receipts 0, patient records 1, capture drafts 16, prescriptions 0, published videos 1. These counts do not prove absence of use in another project.

1. Phone files → review → confirmed order to one linked distributor, with original source attachment retained and readable by only the two parties.
2. Distributor accepts/marks short → downloads order → attaches invoice → chemist downloads and records receipt → both ledgers agree.
3. Purchase/stock/sales captures → review → save → reopen → date/product retrieval, with drafts and uncertain shelf quantities clearly separated.
4. Customer private vault + consented provider link/messages, then generalise to doctor/hospital/distributor without granting private-vault access by relationship alone.
5. Prescription reader, hospital department workflows and fact-grounded hospital voice inquiry are separate unfinished product work, not configuration toggles.

The owner's 2 Nov instruction authorises implementation of this scope. Keep tests and rollout statements precise. Do not claim these changes are published until deployment and the real user flow have been observed.
