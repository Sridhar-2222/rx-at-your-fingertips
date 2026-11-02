# Rx Fingertip: page-by-page diagnosis and repair plan

Reviewed 2 November 2026 against the connected source and the public release. This document distinguishes a code fix from a published, phone-tested feature. It is a dated review, not a live GitHub feed.

## What is wrong

The app mixes working manual tools, incomplete new modules and unmerged fixes. The previous page-bottom lists used short instructions and GitHub links without explaining the cause or the next action. Some were stale: the date-range report already exists in source. The published chemist page also called local photo reading both working and coming soon.

The first Lovable pass added explicit receiving-batch selection, recipient-bound sharing consent, and personal-vault links. It left two failing checks and did not finish the page notes. Lovable then ran out of credits. The follow-up source changes integrate draft recovery and visible search/video controls, preserve office-document uploads, remove the unsafe legacy reader fallback, fix the tests and replace the vague notes. No Meta change or live database migration is included.

## Page coverage

Each row names the precise issues below. Expand an issue at the bottom of its app page to read its diagnosis, solution and completion method in English or Telugu.

| Page | Issues and completion work |
| --- | --- |
| `/` | [The distributor cannot receive the original order photo or PDF in the order.](#orderfile) • [Automatic prescription handwriting reading is off.](#prescription) • [Hospital department workspaces are not built.](#departments) • [Production mobile OTP onboarding is not complete.](#otp) |
| `/pharmacy` | [The distributor cannot receive the original order photo or PDF in the order.](#orderfile) • [Automatic prescription handwriting reading is off.](#prescription) • [Hospital department workspaces are not built.](#departments) • [Production mobile OTP onboarding is not complete.](#otp) |
| `/demo` | [The distributor cannot receive the original order photo or PDF in the order.](#orderfile) • [Automatic prescription handwriting reading is off.](#prescription) • [Hospital department workspaces are not built.](#departments) • [Production mobile OTP onboarding is not complete.](#otp) |
| `/dashboards` | [The distributor cannot receive the original order photo or PDF in the order.](#orderfile) • [Automatic prescription handwriting reading is off.](#prescription) • [Hospital department workspaces are not built.](#departments) • [Production mobile OTP onboarding is not complete.](#otp) |
| `/orders` | [The distributor cannot receive the original order photo or PDF in the order.](#orderfile) • [The complete order-to-ledger workflow has not been demonstrated on the live release.](#tradetest) • [Phone and laptop download continuity is unverified.](#desktop) • [Receiving could add medicine into the wrong existing batch.](#receiptbatch) |
| `/shortages` | [The distributor cannot receive the original order photo or PDF in the order.](#orderfile) • [The complete order-to-ledger workflow has not been demonstrated on the live release.](#tradetest) |
| `/shop-stock` | [Automatic photo suggestions may be unavailable or inaccurate.](#reader) • [Corrections on the details step could disappear after refresh.](#recovery) • [An incomplete upload could block movement to the details page.](#capturenext) • [File selection still needs testing on the actual Android phone.](#phone) • [App stock must be reconciled with the shelf.](#stocktest) |
| `/purchase-invoice` | [Automatic photo suggestions may be unavailable or inaccurate.](#reader) • [Corrections on the details step could disappear after refresh.](#recovery) • [An incomplete upload could block movement to the details page.](#capturenext) • [File selection still needs testing on the actual Android phone.](#phone) • [App stock must be reconciled with the shelf.](#stocktest) |
| `/sales-bill` | [Handwritten sales bills are not automatically transcribed.](#salesreader) • [Corrections on the details step could disappear after refresh.](#recovery) • [An incomplete upload could block movement to the details page.](#capturenext) • [File selection still needs testing on the actual Android phone.](#phone) • [App stock must be reconciled with the shelf.](#stocktest) |
| `/stock-records` | [App stock must be reconciled with the shelf.](#stocktest) • [Reports must not silently omit rows or mix different money totals.](#datereports) • [File selection still needs testing on the actual Android phone.](#phone) |
| `/stock-moves` | [App stock must be reconciled with the shelf.](#stocktest) • [Reports must not silently omit rows or mix different money totals.](#datereports) |
| `/stock-review` | [App stock must be reconciled with the shelf.](#stocktest) • [Automatic photo suggestions may be unavailable or inaccurate.](#reader) • [Reports must not silently omit rows or mix different money totals.](#datereports) |
| `/stock-report` | [Reports must not silently omit rows or mix different money totals.](#datereports) • [App stock must be reconciled with the shelf.](#stocktest) |
| `/stock-import` | [Distributor file mapping and repeat uploads need acceptance tests.](#importtest) • [The complete order-to-ledger workflow has not been demonstrated on the live release.](#tradetest) |
| `/my-health` | [Private-file save, reopen and download need a real account test.](#vaulttest) • [A vault share used to preselect a chemist.](#sharerecipient) • [Automatic prescription handwriting reading is off.](#prescription) • [Search results are not a fact-grounded hospital assistant.](#searchai) • [Scheduled monthly refill and delivery reminders are missing.](#reminders) • [A joined customer relationship does not yet support scheduled communication.](#contact) • [A saved location pin is not delivery tracking.](#location) |
| `/my-shops` | [Production mobile OTP onboarding is not complete.](#otp) • [A joined customer relationship does not yet support scheduled communication.](#contact) • [A saved location pin is not delivery tracking.](#location) • [Voice and optional location need phone permission tests.](#locationtest) |
| `/my-medicines` | [Scheduled monthly refill and delivery reminders are missing.](#reminders) • [A saved location pin is not delivery tracking.](#location) |
| `/patient-orders` | [A business-owned patient document workspace is missing.](#patientfiles) • [Scheduled monthly refill and delivery reminders are missing.](#reminders) • [A joined customer relationship does not yet support scheduled communication.](#contact) • [Production mobile OTP onboarding is not complete.](#otp) |
| `/rx-reading` | [Automatic prescription handwriting reading is off.](#prescription) • [Medicine lookup and videos were difficult to find.](#searchaccess) • [File selection still needs testing on the actual Android phone.](#phone) |
| `/doctors` | [Doctor profiles do not yet provide a consultation workflow.](#doctorworkflow) • [Hospital department workspaces are not built.](#departments) • [Hospital information needs a maintained verification process.](#hospitalinfo) • [Patient enquiries and replies do not have a complete case workflow.](#feedback) |
| `/directory` | [Hospital information needs a maintained verification process.](#hospitalinfo) • [Search results are not a fact-grounded hospital assistant.](#searchai) • [Patient enquiries and replies do not have a complete case workflow.](#feedback) |
| `/directory-admin` | [Hospital information needs a maintained verification process.](#hospitalinfo) • [Patient enquiries and replies do not have a complete case workflow.](#feedback) |
| `/learn` | [Medicine lookup and videos were difficult to find.](#searchaccess) • [Video access and playback need Android verification.](#videotest) |
| `/shop-poster` | [Production mobile OTP onboarding is not complete.](#otp) • [A joined customer relationship does not yet support scheduled communication.](#contact) |
| `/welcome` | [Production mobile OTP onboarding is not complete.](#otp) • [Business home pages lacked a clear personal-vault link.](#allvaultbuttons) |
| `/auth` | [Production mobile OTP onboarding is not complete.](#otp) |
| `/reset-password` | [Production mobile OTP onboarding is not complete.](#otp) |
| `/stock` | [Automatic photo suggestions may be unavailable or inaccurate.](#reader) • [App stock must be reconciled with the shelf.](#stocktest) • [Reports must not silently omit rows or mix different money totals.](#datereports) |
| `/stock/checklist` | [Automatic photo suggestions may be unavailable or inaccurate.](#reader) • [App stock must be reconciled with the shelf.](#stocktest) |
| `/stock/status` | [Automatic photo suggestions may be unavailable or inaccurate.](#reader) • [App stock must be reconciled with the shelf.](#stocktest) |
| `/about` | No specific code defect established. Manually review published content, links and both languages; this is not a claim of complete acceptance testing. |
| `/contact` | No specific code defect established. Manually review published content, links and both languages; this is not a claim of complete acceptance testing. |
| `/privacy` | No specific code defect established. Manually review published content, links and both languages; this is not a claim of complete acceptance testing. |
| `/terms` | No specific code defect established. Manually review published content, links and both languages; this is not a claim of complete acceptance testing. |
| `/delete-account` | No specific code defect established. Manually review published content, links and both languages; this is not a claim of complete acceptance testing. |

## Role pages, demos and dashboards

| Role | Work still to complete |
| --- | --- |
| chemist | [orderFile](#orderfile), [tradeTest](#tradetest), [reader](#reader), [salesReader](#salesreader), [patientFiles](#patientfiles), [prescription](#prescription), [reminders](#reminders), [allVaultButtons](#allvaultbuttons) |
| distributor | [tradeTest](#tradetest), [desktop](#desktop), [importTest](#importtest), [otp](#otp), [contact](#contact), [allVaultButtons](#allvaultbuttons) |
| patient | [vaultTest](#vaulttest), [prescription](#prescription), [location](#location), [reminders](#reminders), [searchAi](#searchai), [contact](#contact) |
| hospital | [departments](#departments), [hospitalReports](#hospitalreports), [hospitalInfo](#hospitalinfo), [feedback](#feedback), [otp](#otp), [contact](#contact), [allVaultButtons](#allvaultbuttons) |
| doctor | [doctorWorkflow](#doctorworkflow), [patientFiles](#patientfiles), [otp](#otp), [contact](#contact), [allVaultButtons](#allvaultbuttons) |

The role lists apply to `/roles/:role`, `/demo/:role` and the mapped `/dashboards/:role` previews. Joining pages use the onboarding and customer-contact items. Public demos remain synthetic and do not grant access to real business records.

## Problems, diagnoses and exact solutions

### orderFile

**Status:** Future implementation required.

**Problem / feature gap:** The distributor cannot receive the original order photo or PDF in the order.

**Diagnosis:** Orders currently carry typed item rows; private order attachments are not implemented.

**Solution:** Add a private attachment linked to the order, readable only by its two parties.

**How to complete and acceptance criterion:** Code/Lovable: build storage, metadata and authorised RPCs; test both parties and an unrelated account in staging before applying the migration.

### tradeTest

**Status:** Manual acceptance test pending.

**Problem / feature gap:** The complete order-to-ledger workflow has not been demonstrated on the live release.

**Diagnosis:** Order, short-supply, invoice and receipt functions exist, but source checks do not prove a two-account phone journey.

**Solution:** Test one linked chemist and distributor through every stage and compare stock and balances.

**How to complete and acceptance criterion:** Manual: order 10, confirm 7, invoice, receive 7, record payment; both accounts must agree and retries must not duplicate stock.

### desktop

**Status:** Manual acceptance test pending.

**Problem / feature gap:** Phone and laptop download continuity is unverified.

**Diagnosis:** Downloads exist. A different device pilot account can show a different workspace.

**Solution:** Use the same authorised account and compare the order CSV and original bill file.

**How to complete and acceptance criterion:** Manual: download and open both files on Android and laptop; verify item quantities, file contents and account identity.

### phone

**Status:** Manual acceptance test pending.

**Problem / feature gap:** File selection still needs testing on the actual Android phone.

**Diagnosis:** Dedicated document selection and MIME normalisation support PDF, Word, Excel and CSV. Office documents are not automatically read.

**Solution:** Keep manual review available and use the document button for saved WhatsApp files.

**How to complete and acceptance criterion:** Manual: save a WhatsApp file to the phone first; select, upload, reopen and download each supported format, including a photo after camera restart.

### reader

**Status:** Account setup + manual validation.

**Problem / feature gap:** Automatic photo suggestions may be unavailable or inaccurate.

**Diagnosis:** Printed English photos use local OCR. Optional cloud reading needs a Google key in the app runtime and explicit consent; recognition quality is unverified.

**Solution:** Keep local/manual entry working; show a setup error rather than forwarding to another provider.

**How to complete and acceptance criterion:** Account setup: owner configures the approved Google key securely in Lovable app secrets. Manual: compare ten real pack/invoice samples field by field before recording.

### recovery

**Status:** Code prepared; release/device test pending.

**Problem / feature gap:** Corrections on the details step could disappear after refresh.

**Diagnosis:** The old device draft covered only the photo step and was cleared after uploading.

**Solution:** Persist both steps per person, shop and operation; reconcile saved drafts before retrying and reset verification on reopen.

**How to complete and acceptance criterion:** Code prepared. Manual: edit, refresh, reopen, switch shop and retry a lost confirmation response; edits must survive and stock must record only once.

### captureNext

**Status:** Code prepared; release/device test pending.

**Problem / feature gap:** An incomplete upload could block movement to the details page.

**Diagnosis:** Navigation used to depend on saving photos first.

**Solution:** Allow Next page without saving and Back without a server save. Keep pending files visible and block stock recording until upload completes.

**How to complete and acceptance criterion:** Code prepared. Manual: try no photo, failed upload and partial product labels; Back must preserve work and Save to stock must refuse incomplete photos.

### salesReader

**Status:** Future implementation required.

**Problem / feature gap:** Handwritten sales bills are not automatically transcribed.

**Diagnosis:** The local reader supports printed text; handwriting automation is not approved or validated.

**Solution:** Use the saved original bill and manual item/quantity entry. Treat handwriting reading as a separate future feature.

**How to complete and acceptance criterion:** Manual now: compare each line and stock movement. Future code: consented reader, uncertain-field flags and pharmacist review; never auto-confirm.

### stockTest

**Status:** Manual acceptance test pending.

**Problem / feature gap:** App stock must be reconciled with the shelf.

**Diagnosis:** Draft photos are not transactions; missing sales and uncounted shelves can explain differences.

**Solution:** Record only checked purchases/sales and keep physical counts separate from app balances.

**How to complete and acceptance criterion:** Manual: count ten products, record one purchase and one sale, reopen stock and compare every batch, pack and expiry.

### dateReports

**Status:** Code prepared; release/device test pending.

**Problem / feature gap:** Reports must not silently omit rows or mix different money totals.

**Diagnosis:** The current date-report source already reads exact paginated records with India date boundaries and separates invoices, captures and movements.

**Solution:** Keep this report, correct its outdated pending label, and show current balance as current, never historical shelf stock.

**How to complete and acceptance criterion:** Manual: compare a known month, both date boundaries and more than one result page with source records. Missing rates must be flagged, not invented.

### patientFiles

**Status:** Future implementation required.

**Problem / feature gap:** A business-owned patient document workspace is missing.

**Diagnosis:** The existing personal vault is owner-only; it must not become a shared shop vault by changing a button.

**Solution:** Build a separate consented shop vault with staff roles, private storage and audited access.

**How to complete and acceptance criterion:** Code/Lovable: review the existing branch, test migration and cross-shop isolation in staging, then obtain production migration approval.

### vaultTest

**Status:** Manual acceptance test pending.

**Problem / feature gap:** Private-file save, reopen and download need a real account test.

**Diagnosis:** Storage and metadata exist, but changing devices can change the pilot identity.

**Solution:** Verify recovery on the same authorised identity and confirm an unrelated account cannot open the file.

**How to complete and acceptance criterion:** Manual: upload a synthetic file, refresh, reopen, download on phone/laptop and test denied access with a different account.

### shareRecipient

**Status:** Code prepared; release/device test pending.

**Problem / feature gap:** A vault share used to preselect a chemist.

**Diagnosis:** The old form fell back to the first active joined shop.

**Solution:** Require an explicit recipient; bind consent to that shop and duration and check eligibility again before saving.

**How to complete and acceptance criterion:** Code prepared. Manual: change shop/duration and remove a joined shop before sharing. Consent must clear and ineligible sharing must fail.

### allVaultButtons

**Status:** Code prepared; release/device test pending.

**Problem / feature gap:** Business home pages lacked a clear personal-vault link.

**Diagnosis:** The private My health route existed but was listed only on the patient home.

**Solution:** Add a short personal-vault tile to every role home without changing file permissions.

**How to complete and acceptance criterion:** Code prepared. Manual: open from all five roles; each person must see only their own files or explicitly shared records.

### searchAi

**Status:** Future implementation required.

**Problem / feature gap:** Search results are not a fact-grounded hospital assistant.

**Diagnosis:** Current search opens Google or the app directory; it does not verify live services or stock.

**Solution:** Keep source labels and call-to-confirm guidance. Build any assistant against reviewed directory facts with dated sources.

**How to complete and acceptance criterion:** Code/Lovable future work: curate facts, show citations and uncertainty, test unsupported questions; no private patient text sent automatically.

### searchAccess

**Status:** Code prepared; release/device test pending.

**Problem / feature gap:** Medicine lookup and videos were difficult to find.

**Diagnosis:** The routes existed, but chemist task pages lacked direct controls.

**Solution:** Show medicine-name lookup, stock lookup, published videos and local video controls; external prescription searches use confirmed medicine fields only.

**How to complete and acceptance criterion:** Code prepared. Manual: check chemist home, role/demo, prescription line and video page; never submit the raw prescription or patient details to search.

### prescription

**Status:** Future implementation required.

**Problem / feature gap:** Automatic prescription handwriting reading is off.

**Diagnosis:** Private storage and manual line confirmation exist; an approved automatic reader does not.

**Solution:** Continue manual transcription and pharmacist confirmation; design automatic reading separately with patient consent and uncertainty handling.

**How to complete and acceptance criterion:** Manual now: confirm each medicine/strength against the original. Future build requires consent, provider approval and accuracy tests before enabling.

### location

**Status:** Future implementation required.

**Problem / feature gap:** A saved location pin is not delivery tracking.

**Diagnosis:** Only optional one-time location exists; there is no dispatch or rider workflow.

**Solution:** Build request, assignment and delivery status with explicit location consent and limited retention.

**How to complete and acceptance criterion:** Code/Lovable future work: agree delivery states and who can view them; test permission denial and stopping location sharing.

### locationTest

**Status:** Manual acceptance test pending.

**Problem / feature gap:** Voice and optional location need phone permission tests.

**Diagnosis:** Browser support and permissions vary; desktop source checks are insufficient.

**Solution:** Keep typing and manual location alternatives available.

**How to complete and acceptance criterion:** Manual on Android: allow and deny microphone/location, stop recording, switch account and confirm no old location or audio carries over.

### reminders

**Status:** Future implementation required.

**Problem / feature gap:** Scheduled monthly refill and delivery reminders are missing.

**Diagnosis:** A medicines list or refill date alone does not send a notification.

**Solution:** Add opt-in schedules, timezone, channel, retry and opt-out controls.

**How to complete and acceptance criterion:** Code plus account setup: implement a durable scheduler, dedupe deliveries and configure the chosen approved channel; test opt-out and missed runs.

### departments

**Status:** Future implementation required.

**Problem / feature gap:** Hospital department workspaces are not built.

**Diagnosis:** A public hospital profile is not an OP, IP, lab, pharmacy or radiology record system.

**Solution:** Build each department around its own records, staff roles and explicit cross-department sharing.

**How to complete and acceptance criterion:** Code/Lovable: start with one agreed department, stage schema and RLS tests, then extend; do not expose shared patient data through dashboard tiles.

### hospitalReports

**Status:** Future implementation required.

**Problem / feature gap:** Operational hospital reports have no department records to summarise yet.

**Diagnosis:** Hospital profiles cannot provide admission, lab or pharmacy transaction totals.

**Solution:** Define report measures after the department workflows exist; distinguish activity, revenue and patient counts.

**How to complete and acceptance criterion:** Code/Lovable after departments: validate totals against seeded records, permission boundaries and full pagination.

### doctorWorkflow

**Status:** Future implementation required.

**Problem / feature gap:** Doctor profiles do not yet provide a consultation workflow.

**Diagnosis:** Patient linking, consented consultation records and follow-up scheduling are separate missing modules.

**Solution:** Build appointments and patient consent before shared clinical records and reminders.

**How to complete and acceptance criterion:** Code/Lovable: define staff/patient access, audit and revocation, test one synthetic consultation end to end in staging.

### videoTest

**Status:** Manual acceptance test pending.

**Problem / feature gap:** Video access and playback need Android verification.

**Diagnosis:** Local files and published videos now have separate controls; codec support is device-dependent.

**Solution:** Play local MP4 without upload; select only current published videos and start playback by user action.

**How to complete and acceptance criterion:** Manual: test each role, low-data mode, category change, removed publication, unsupported file and sound/fullscreen on Android.

### otp

**Status:** Future implementation required.

**Problem / feature gap:** Production mobile OTP onboarding is not complete.

**Diagnosis:** Existing email access and shared/device TEST pilot identities are not production per-staff authentication.

**Solution:** Add approved OTP delivery, rate limits, recovery and per-person workspace membership while preserving pilot records.

**How to complete and acceptance criterion:** Code plus account setup: choose/configure provider, test abuse limits and recovery, then migrate pilot access deliberately before real patient use.

### contact

**Status:** Future implementation required.

**Problem / feature gap:** A joined customer relationship does not yet support scheduled communication.

**Diagnosis:** Shop membership is separate from permission to read private vault records or send reminders.

**Solution:** Build contact preferences, consent and opt-out without granting vault access.

**How to complete and acceptance criterion:** Code/Lovable: scope contact lists to the business and consent; test leaving a shop, opt-out and access after revocation.

### hospitalInfo

**Status:** Future implementation required.

**Problem / feature gap:** Hospital information needs a maintained verification process.

**Diagnosis:** Directory and profile fields exist, but doctor availability, insurance and emergency details cannot be assumed current.

**Solution:** Maintain source, verified date and responsible editor for each public listing; show stale or unverified labels.

**How to complete and acceptance criterion:** Manual/admin: contact the institution and verify permitted public facts; code future voice answers only from these reviewed facts.

### feedback

**Status:** Future implementation required.

**Problem / feature gap:** Patient enquiries and replies do not have a complete case workflow.

**Diagnosis:** A contact page is not an inbox with assigned staff, reply history and status.

**Solution:** Add consented enquiries, assignment, responses and closure with limited private-data visibility.

**How to complete and acceptance criterion:** Code/Lovable: stage an enquiry inbox with business/user RLS; test who can read, reply and close a synthetic case.

### importTest

**Status:** Manual acceptance test pending.

**Problem / feature gap:** Distributor file mapping and repeat uploads need acceptance tests.

**Diagnosis:** Client parsing and hash-deduped imports exist; each supplier file can use different columns and units.

**Solution:** Preview the mapping and rejected rows before importing, preserving previous uploads.

**How to complete and acceptance criterion:** Manual: import one known CSV and Excel file, retry the same file and verify quantity/pack mapping plus linked-chemist visibility.

### receiptBatch

**Status:** Code prepared; release/device test pending.

**Problem / feature gap:** Receiving could add medicine into the wrong existing batch.

**Diagnosis:** The old form automatically chose the first stock row with the same medicine name.

**Solution:** Require the matching batch or an explicit new-row choice when the name already exists.

**How to complete and acceptance criterion:** Code prepared. Manual: receive against two same-name batches; no default batch may be submitted and stock must change only in the chosen row.

## Implementation design: original order attachments

This is missing product work, not a broken upload button. Do not put order files in a public bucket or reuse a patient-vault permission.

1. Create a staging migration for private order-attachment metadata: stable attachment id, order id, uploader, storage path, original filename, detected MIME, byte size, checksum and upload state. The server derives parties from the order; it never trusts client-supplied party ids.
2. A member-only audited RPC reserves an attachment for an existing draft order. Use a private bucket and a deterministic order/attachment path. Authorised uploaders can create the reserved object; the server validates ownership, type and size before finalising it. Originals are immutable after sending.
3. Reading checks active membership of one of the order's two parties and the appropriate order state. Issue short signed URLs only after that check. Unrelated shops and anonymous users cannot list, download or sign a URL. A file is not shared merely because its path is known.
4. Keep upload progress, failure and retry visible. A stable id/checksum prevents a retry creating duplicate attachments; do not discard the original file or claim success before finalisation. Validate MIME and size on client, metadata RPC and bucket. PDFs/office files may be saved for manual review; do not pretend they have been OCR-read.
5. Add attach/preview/remove-before-send to Orders and Shortages. Distributor views show the original alongside typed order lines. Sending an attachment does not itself confirm quantities, create an invoice or record stock.
6. Staging acceptance: chemist uploads; only linked order distributor can view after sending; third shop is denied; retry after interrupted upload is idempotent; phone and laptop open the same immutable original. Test RLS, storage and RPC permissions before requesting production migration approval.

## Implementation design: business patient vault

Personal files on My health remain owner-only with explicit record-level expiring shares. A business vault is a separate module.

1. Review the existing shop-vault branch and reconcile its migration with current production schema; do not blindly merge or apply it. Define whether the patient or business is the record owner, permitted purposes, retention, deletion and export before implementation.
2. Use separate private metadata and storage paths scoped by business and record, never global patient search. Link a patient only through an authorised relationship and explicit consent. Account contact details alone never grant document access.
3. Restrict staff access by active business membership and role; enforce it in RLS, storage and audited security-definer RPCs, not just in hidden UI. Cross-shop access requires a separate explicit share. Staff removal, patient leaving and consent revocation must terminate access according to the agreed ownership model.
4. Upload/retry uses stable record ids and checksums; reconcile a lost insert response before deleting an uploaded object. Show pending, saved and failed states. Generate short signed URLs on explicit open; audit access without copying medical content into logs.
5. Staging acceptance: two patients, two unrelated shops and two staff roles; verify allowed access, denial, expiry, revocation, upload retry, staff removal, export and recovery. Apply the live migration only after these pass and the owner approves that concrete migration.

## Release sequence and ownership

1. **Code/manual work now:** finish capture persistence/navigation, receiving batch choice, consent, vault links, lookup/videos and page diagnoses; run tests, TypeScript and production build. Existing production data stays intact.
2. **Publish this tested source:** review the changes and update the existing Lovable publication. GitHub sync or a successful preview does not prove that the published URL runs this commit. Verify the rewritten page note and a known changed control on the public URL after publishing.
3. **Owner/account setup:** the owner securely supplies/configures any approved Google runtime key, production identity/OTP provider and later notification channel. Keys are never pasted into source or this plan. A Google reader key stored only in Supabase edge-function secrets does not configure the Lovable app server route.
4. **Real Android acceptance:** one known private TEST account; camera restart, documents from saved WhatsApp/Downloads, edit-refresh-reopen, confirmed stock update, batch receipt, explicit vault share/revoke and both language layouts. A fresh cloud browser currently reaches the email sign-in page for private tools; signed-in phone testing has not been completed here.
5. **New modules after staging:** order attachments and business vault, then production per-person onboarding and reminders. Hospital departments precede hospital operational reports; consented appointments/consultations precede full doctor workflows. Automatic prescription/handwriting reading needs a separately approved and validated design.

Meta business verification, phone registration and WhatsApp Cloud API connection remain paused. They do not block repairing the existing app frontend. SMS/WhatsApp delivery, identity verification and real-world document accuracy cannot be completed through UI code alone.

## Validation record

The accompanying implementation records the actual test, type-check and build results in the change description. Source tests do not establish live RLS deployment, Android camera stability, provider configuration, OCR accuracy, clinical correctness or a complete signed-in trade transaction. No real patient document was used for testing and no live stock, ledger or consent record was changed during this repair.

Validated in this repair: `bun test src/lib` — 347 passed, 0 failed; `tsc --noEmit` — passed; `npm run build` — passed. Tests include real IndexedDB draft round trips (fake-indexeddb), recipient/duration consent checks, safe medicine-row query construction, video selection and the existing date-report/pagination tests.
