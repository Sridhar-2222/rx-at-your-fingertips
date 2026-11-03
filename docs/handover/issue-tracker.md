# Rx Fingertip issue tracker

Generated from `src/lib/page-issues.ts` (run `bun scripts/issue-tracker.ts`). The same sentences appear at the bottom of each page under "Issue list for this page". Tick an item when it is solved and remove or reword it in the source file.

## Feature still to build

- [ ] **salesReader**: Handwritten sales bills cannot be read automatically; this needs an approved AI provider and real sample bills.
  - Alternative before launch: Keep sales entry as a quick typed form, or record only the day's total sales.
  - Pages: `/sales-bill`, chemist role
- [ ] **patientFiles**: A shop-held patient file vault stores health data, so it needs a privacy review before launch.
  - Alternative before launch: Use the patient's own vault with time-limited sharing instead of a separate shop vault.
  - Pages: `/patient-orders`, chemist role, doctor role
- [ ] **searchAi**: In-app AI answers need the Google AI key and checked hospital information, and may still be wrong.
  - Alternative before launch: Keep the Google and ChatGPT shortcuts and add a fixed hospital FAQ page.
  - Pages: `/my-health`, `/directory`, patient role
- [ ] **prescription**: Doctor handwriting cannot be read automatically yet, and any future reading must be checked by a pharmacist.
  - Alternative before launch: Keep typed prescription entry with pharmacist confirmation of each line.
  - Pages: `/`, `/pharmacy`, `/demo`, `/dashboards`, `/my-health`, `/rx-reading`, chemist role, patient role
- [ ] **location**: There is no live delivery tracking; the shop sees one location pin only.
  - Alternative before launch: Patients share a location pin or call the shop; delivery is arranged by phone.
  - Pages: `/my-health`, `/my-shops`, `/my-medicines`, patient role
- [ ] **reminders**: Reminders reach the patient only when they open the app; phone notifications need an SMS or WhatsApp provider.
  - Alternative before launch: Show refill reminders inside the app only, without SMS or WhatsApp messages.
  - Pages: `/my-health`, `/my-medicines`, `/patient-orders`, chemist role, patient role
- [ ] **departments**: Separate lab, OP, IP, radiology and admin workspaces are a large build and need a hospital to pilot with.
  - Alternative before launch: Start with one hospital pharmacy workspace and add other departments later.
  - Pages: `/`, `/pharmacy`, `/demo`, `/dashboards`, `/doctors`, hospital role
- [ ] **hospitalReports**: Hospital reports depend on department workspaces, which are not built yet.
  - Alternative before launch: Export department records to Excel and build reports there for the pilot.
  - Pages: hospital role
- [ ] **doctorWorkflow**: Consultation records are medical records and need doctor consent, retention rules and legal review.
  - Alternative before launch: Doctors keep a public profile only, and patients share files with them through the vault.
  - Pages: `/doctors`, doctor role
- [ ] **otp**: Phone OTP sign-in needs a paid SMS provider (for example MSG91 or Twilio) and DLT registration in India.
  - Alternative before launch: Keep email sign-in and the shop QR join code until an SMS provider is chosen.
  - Pages: `/`, `/pharmacy`, `/demo`, `/dashboards`, `/my-shops`, `/patient-orders`, `/shop-poster`, `/welcome`, `/auth`, `/reset-password`, distributor role, hospital role, doctor role
- [ ] **contact**: Messages sent outside the app are not recorded, so follow-up history is lost.
  - Alternative before launch: Shops call or WhatsApp customers directly from the phone number shown in the app.
  - Pages: `/my-health`, `/my-shops`, `/patient-orders`, `/shop-poster`, distributor role, patient role, hospital role, doctor role
- [ ] **hospitalInfo**: Most of the 473 hospital listings are unverified and may have old phone numbers.
  - Alternative before launch: Show only verified phone numbers and the 108 ambulance line until details are checked.
  - Pages: `/doctors`, `/directory`, `/directory-admin`, hospital role

## Account setup needed

- [ ] **vitalNative**: Steps and heart data from Health Connect or HealthKit cannot be read until a signed Android/iOS app is built.
  - Alternative before launch: Launch Vital Check as web-only with manual entry, and add phone health data in a later app update.
  - Pages: `/my-health`
- [ ] **vitalDelivery**: Daily WhatsApp reports need an n8n workflow, Google Sheets access and a Meta-approved message template.
  - Alternative before launch: Show the daily summary inside the app only, and skip WhatsApp delivery until the template is approved.
  - Pages: `/my-health`
- [ ] **reader**: Cloud photo reading stays off until the Google AI key is saved in Lovable app Secrets.
  - Alternative before launch: Launch with typed or pasted label text only, and turn on photo reading after the Google key is added.
  - Pages: `/shop-stock`, `/purchase-invoice`, `/stock-review`, `/stock`, `/stock/checklist`, `/stock/status`, chemist role

## Manual testing needed

- [ ] **vitalCamera**: Camera pulse readings are experimental and can be wrong in poor light or on some phones.
  - Alternative before launch: Hide the camera pulse estimate at launch and keep only manual pulse entry.
  - Pages: `/my-health`
- [ ] **tradeTest**: Nobody has yet completed a full order, invoice, receipt and payment between two real accounts on phones.
  - Alternative before launch: Run the first week of orders in parallel with the paper register before relying on the app ledger.
  - Pages: `/orders`, `/shortages`, `/stock-import`, chemist role, distributor role
- [ ] **desktop**: A pilot account opened on a second device may land in a different empty workspace.
  - Alternative before launch: Use only one device per shop for downloads until cross-device checks are done.
  - Pages: `/orders`, distributor role
- [ ] **phone**: Some Android phones hide Downloads or WhatsApp folders in the picker, so a file may not appear.
  - Alternative before launch: Ask staff to save WhatsApp files to the phone first and pick them with the document button.
  - Pages: `/shop-stock`, `/purchase-invoice`, `/sales-bill`, `/stock-records`, `/rx-reading`
- [ ] **stockTest**: App stock will differ from the shelf if any sale or purchase is not entered.
  - Alternative before launch: Do a full shelf count once at launch and use it as opening stock.
  - Pages: `/shop-stock`, `/purchase-invoice`, `/sales-bill`, `/stock-records`, `/stock-moves`, `/stock-review`, `/stock-report`, `/stock`, `/stock/checklist`, `/stock/status`
- [ ] **vaultTest**: Opening a vault file on a second device has not been tested with a real account.
  - Alternative before launch: Ask patients to keep their own copy of every uploaded document during the pilot.
  - Pages: `/my-health`, patient role
- [ ] **locationTest**: GPS can be inaccurate indoors, and some phones block location in the browser.
  - Alternative before launch: Use a typed address field until GPS sharing is tested on real phones.
  - Pages: `/my-shops`
- [ ] **videoTest**: Video playback has not been checked on each role's Android phone.
  - Alternative before launch: Link to the same videos on YouTube so playback works everywhere.
  - Pages: `/learn`
- [ ] **importTest**: Each distributor's software exports different columns, so the first upload needs manual column mapping.
  - Alternative before launch: Use the provided CSV template so every distributor uploads the same columns.
  - Pages: `/stock-import`, distributor role

## Code ready; release test needed

- [ ] **orderFile**: An attached order photo is not read automatically; the distributor must still read it and confirm the rows.
  - Alternative before launch: Send the handwritten order photo to the distributor on WhatsApp and type the items in the app.
  - Pages: `/`, `/pharmacy`, `/demo`, `/dashboards`, `/orders`, `/shortages`, chemist role
- [ ] **recovery**: Saved review corrections live on the phone itself, so clearing browser data removes them.
  - Alternative before launch: Tell staff to finish one photo review before refreshing or switching apps.
  - Pages: `/shop-stock`, `/purchase-invoice`, `/sales-bill`
- [ ] **captureNext**: On slow networks a large photo can fail to upload and must be retried.
  - Alternative before launch: Allow skipping the photo entirely and entering stock by typing only.
  - Pages: `/shop-stock`, `/purchase-invoice`, `/sales-bill`
- [ ] **dateReports**: Report totals only show today's balance; past-date balances are not reliable because of backdated entries.
  - Alternative before launch: Download the records as a file and total them in Excel until report totals are checked.
  - Pages: `/stock-records`, `/stock-moves`, `/stock-review`, `/stock-report`, `/stock`
- [ ] **shareRecipient**: A shared file can still be photographed by shop staff while the share is open.
  - Alternative before launch: Allow sharing only with the one shop the patient joined most recently.
  - Pages: `/my-health`
- [ ] **allVaultButtons**: Business users may confuse their personal vault with shop records.
  - Alternative before launch: Keep the vault only on the patient home and link to it from the help menu.
  - Pages: `/welcome`, chemist role, distributor role, hospital role, doctor role
- [ ] **searchAccess**: Videos use mobile data; patients on small data packs may not be able to play them.
  - Alternative before launch: Put search and videos in one Help tab instead of on every page.
  - Pages: `/rx-reading`, `/learn`
- [ ] **feedback**: Someone at each hospital must read and reply to inquiries, and listed hospitals without a profile cannot receive messages yet.
  - Alternative before launch: Use a Google Form for patient feedback during the pilot.
  - Pages: `/doctors`, `/directory`, `/directory-admin`, hospital role
- [ ] **receiptBatch**: Staff can still choose the wrong existing batch by mistake when receiving stock.
  - Alternative before launch: Always create a new stock row for every received batch and merge later.
  - Pages: `/orders`

## Project-wide

- [ ] Three database changes were made directly on the live Supabase on 2 Nov (HEIC/20 MB uploads, connect-contacts search, Vital Check device display) and are not saved in GitHub, so a rebuild would lose them.
- [ ] Leaked-password protection is turned off in Supabase Auth; turn it on in the Supabase dashboard under Authentication settings.
- [ ] New features reach users only after this branch is merged and the app is published again from Lovable.
- [ ] Pilot test sign-in (Test ID abcde, code 12345) opens shared demo accounts for every role. Before launch, turn it off by setting VITE_TEST_LOGIN to off in Lovable; real email/OTP registration then takes over for each customer.
- [ ] Editable screen names (owner can rename every screen in English and Telugu) is planned for launch day and not built yet.

