# Decisions log: Claude Code, issue #21

Assumptions and choices made during autonomous work, so the owner can review or reverse them.

## 30 Oct 2026
1. **Signed-in home shows task tiles per role.** Tiles link only to screens that already exist and are marked WORKING in `roadmap.md`. Hospital and doctor both use `/doctors`, where each manages their own profile.
2. **Home heading per role.** My pharmacy / My distribution business / My hospital / My clinic / My health home. The route stays `/pharmacy`, and the header and footer still say "My pharmacy"; those labels sit in `auth-content.ts`, which open PRs #12/#13 also change, so I left them for later.
3. **"Find a doctor" kept for patients** (owner instruction). While no profile is published, the page explains this and links to the hospital list. A search with no matches gets a separate message with a clear-search button.
4. **Doctor/hospital profile form is hidden from patients, chemists and distributors.** It shows only for doctor or hospital accounts, or anyone who already has a profile. This is UI only: database rules are unchanged, so any signed-in user can still create a profile through the API, exactly as before.
5. **Hospital role page:** Specialties, Emergency info and Insurance now say "Working now" and link to the hospital profile, which already has those fields and is tested. No other "coming soon" labels were changed.
6. **Dashboards updated (owner request, 30 Oct):** features marked "WORKING, TESTED" in `roadmap.md` now show **Working** with an **Open** button to the real screen: chemist shortage list and sales; distributor stock upload and party ledger; doctor profile and education videos; patient refills, vault and hospital directory; hospital admin services, specialties, emergency and insurance (all in the hospital profile). These stay not working: **GST bills** (blocked on GST rules), **medicine search** (no catalogue), **patient QR** (in unmerged PR #12), **patient questions**, and all of **Hospital Chemist** (not built). The banner no longer says "nothing is live"; it says the page itself shows no data and that working features open their own screen. A test keeps every Working item linked to a real screen and keeps the blocked items non-working.
7. **Offline bar sits at the bottom of the screen**, so it never covers the sticky header.
8. **Network defaults unchanged.** I tried longer caching and turning off refresh-on-focus, then reverted both, because distributors waiting for new orders need refresh-on-focus.
9. **Coordination:** files changed by #12–#20 were left alone, except two one-line text changes in `auth-content.ts` (`patientBody`) and `site-shell.tsx` (`AccountButton` and the header logo line). None is near the lines those PRs edit (#12 adds footer links).
10. **Play Store prep (30 Oct):** the support email is the owner's Gmail (owner answered "Ok"); change `SUPPORT_EMAIL` in `src/lib/legal-content.ts` to switch to a dedicated address. Proposed Play package `com.rxfingertip.app` and host `rx-fingertip.lovable.app`; both must be confirmed before the first upload because they cannot change afterwards. Account deletion works by email request, handled within 30 days, not self-service: self-service would need a new live-database change and owner approval, because ledgers and audit trails must be kept.


## 30 Oct 2026 — Issue #34
1. **Pilot sign-in is device-bound and opt-in.** A Supabase anonymous-auth session is still an authenticated `auth.uid()` and is subject to tenant RLS; it is not a public `anon` database session. The UI is shown only when `VITE_PILOT_DEVICE_ACCESS=enabled`, so normal/prod builds remain unchanged by default. The pilot user is warned that clearing browser data or switching devices loses access unless a recovery method is added later.
2. **Transaction writes remain RPC-only.** Direct API INSERT privileges and policies are removed for trade links, orders, and order items so validation and audit logging cannot be bypassed. The new migration remains listed as pending; do not apply it to the live project without staging validation and separate approval.
3. **No hosted staging or Android acceptance is claimed.** Only the live Supabase project is connected and it has no development branch. Use local synthetic tests now; staging and phone verification remain blockers until an isolated target and preview are available.

## 30 Oct 2026 — Pilot codes (owner: "Please don't create any sign-in", "Give a code 123 etc.")
1. **Entry is a 3-digit pilot code**, not email or a guest session. Codes 101–106 (101/102 chemist, 103 distributor, 104 patient, 105 hospital, 106 doctor) live in `pilot_access_codes`, readable only by the `pilot-access` Edge Function (`supabase/functions/pilot-access`). The function signs the phone into that code's own account, so every code still sees only its own data under the same RLS.
2. **Codes are guessable by design (owner choice).** Wrong tries are limited to 8 per IP per 15 minutes. Use TEST data only. Before a real launch, replace codes with proper sign-in, or switch a code off with `active = false`.
3. Email sign-in and the "please sign in" note are hidden while `VITE_PILOT_DEVICE_ACCESS=enabled`; the header shows a "Code" button and, once in, sign-out (for shared phones). Live migration `20261030193322_pilot_access_codes` is saved in the repo.

## 30 Oct 2026 — Stock Review (owner request)
1. **New screen `/stock-review`** (chemist home tile). Reads only the shop's own records: stock entries and label photos, purchases and sales (`stock_movements`, with bill numbers), open shortages, weekly shelf counts. No database change, no paid AI.
2. **Three numbers kept apart:** shelf count (verified, only while nothing moved since the count), app records, and an estimate (daily sales rate and days left, from the busier of the last 30 or 90 days). No AI estimate exists yet; photo reading stays off (no paid OCR). Photos are used only to check the label.
3. **One action per medicine**, with reasons and the records behind it: Retake photo (unclear label: not confirmed, no photo/batch/expiry/pack, no strength in name) → Count shelf (duplicate batch, expired stock, or a decision based on an uncounted or mismatched record) → Replenish (on the shortage list, none left, or under 7 days left) → Hold reorder (over 90 days of stock, no sale for 60 days, or expiry within 90 days). A staff shortage entry goes straight to Replenish. Thresholds are in `RULES` in `src/lib/stock-review.ts`.
4. **Milestone check:** the "Shelf counts vs app" box shows, for the last 30 days, how many counts matched the app exactly or within 10%. For the 10-product trial at 33 and Mega, the shops enter the products, then do the Weekly count in Shop stock; the box and each card then show records vs shelf.

## 30 Oct 2026 — No code either (owner: "No 101, direct opening to page")
1. **A private page now opens directly.** The first time a phone opens one, `pilot-access` (`{device: true, role}`) makes a new TEST account and workspace just for that phone, then the page opens. The role comes from the page (`roleForPath` in `auth-content.ts`: shop pages make a chemist, `/stock-import` a distributor, health pages a patient, `/directory-admin` a hospital). Pages that don't show a role (`/pharmacy`, `/orders`, `/doctors`, `/learn`) ask "Who are you?" once, with 5 buttons. No typing.
2. Each phone has its own account, so data stays separate under the same RLS. Clearing the browser or changing phones starts a new empty account. Limit: 20 new accounts per hour per internet address.
3. Codes 101–106 still work on the server but are no longer shown in the app.

## 31 Oct 2026 — Shared pilot shops: Shop 33 and Mega (owner request)
1. Choosing Chemist (or opening a shop page) now asks **Which shop?**: Shop 33, Mega Pharmacy, or another shop (own test space on that phone). Every phone that picks Shop 33 signs in to Shop 33's one shared pilot account (`pilot_access_codes` 101, workspace "Shop 33 (Pilot)"); Mega uses 102 ("Mega Pharmacy (Pilot)"). So all of a shop's phones see the same stock records. No login, no code box.
2. Anyone with the link can pick either shop during the pilot, and entries don't record which phone made them (one shared account). Fine for the 10-product trial; replace with per-staff sign-in before a real launch.
3. Sign-out is now "this phone only" (`scope: "local"`), so one phone signing out does not sign out the rest of the shop.
4. If two phones set up the same shop at the same moment, the second one waits and retries once; the function also re-creates a missing shop workspace on the next visit.

## 31 Oct 2026 — Photo-first chemist operations (Lovable build, finished here)
1. Three pages in the chemist section, each photos first, then details: **Product photos** (`/shop-stock`), **Purchase invoice** (`/purchase-invoice`), **Handwritten sales bill** (`/sales-bill`). Photos are saved privately (`chemist-captures` bucket, `<shop>/<draft>/…`) as a draft; nothing is recorded until the details page's separate "I verified every detail" tick and **Confirm & record** (`confirm_chemist_capture`, recorded once, audited; purchases/sales go through `record_stock_movement`).
2. The old stock list, expiry list and weekly count moved to **Stock records & expiry** (`/stock-records`); Stock Review's "Count shelf" links there.
3. Fixed the two type errors that broke Lovable's preview build. Set the bucket's allowed file types (images + PDF) to match the other buckets.
4. Photo reading (OCR) stays off: staff type the details. The clarity check is a person looking at the photo; no automatic check runs.
5. Drafts are visible to their creator only; with a shared pilot shop account, all phones of that shop see the same drafts.

## 31 Oct 2026 — Photo reading switched on (owner: "just activate OCR")
1. New Edge Function `ocr-read` (deployed, JWT required): reads the saved photos of a product label, purchase invoice or handwritten sales bill with a vision model and returns suggested fields. It checks the caller may read each photo (`can_access_chemist_capture`). Provider = first key found: `LOVABLE_API_KEY` (Lovable AI, gemini-2.5-flash), `OPENAI_API_KEY` (gpt-4o-mini), `GEMINI_API_KEY`.
2. The details page reads automatically once when it opens, plus a "Read photos again" button. It fills only empty fields (never what staff typed), matches item names to the shop's stock, lists unclear fields and unmatched names. Recording still needs the separate "I verified every detail" tick.
3. Sales bills: the model is told to ignore customer name/phone/address. Prescriptions (`/rx-reading`) stay off: patient data needs separate terms. PDFs are typed by hand for now.

## 31 Oct 2026 — Android "low memory" during photos
- Cause (confirmed from the owner's screenshot and server logs): Android closes Chrome while the camera app is open; on return Chrome reloads the page and the photo is dropped ("Unable to complete previous operation due to low memory"). The page decoded each camera photo at full size (a 50 MP photo ≈ 200 MB), adding memory pressure. Separately, the live site was still serving the pre-31-Oct-03:12 build at 04:57 (old Shop stock query in the logs), so later fixes were not live.
- Fix: photos are decoded straight at reading size (2200 px long side, text stays readable), one at a time, and the canvas is freed at once. Unsaved details and picked photos are kept on the phone (IndexedDB, `src/lib/capture-store.ts`) and restored after a restart, with a persistent message saying what happened and how to retry (camera again, or Gallery).
- Tested (desktop Chromium at phone size, stubbed backend): two 4000×3000 JPEGs (1.5 MB) → 376 KB each; simulated restart after opening the camera kept photo 1, bin and quantity, showed the message; photo 2 from Gallery, save and reading worked. Not yet tested on a real Android phone.
- 31 Oct, later: "photos not syncing". Server shows no photo ever arrived (no uploads, drafts or entries). The old Shop stock page (still live at 04:57) refused any photo over 8 MB before shrinking, which blocks many phone cameras. Now: originals up to 40 MB are accepted and shrunk on the phone first (2200 px); uploads up to 20 MB; `shop-photos` and `chemist-captures` buckets raised to 20 MB. Test: 9.3 MB photo → 915 KB upload on Product photos.

## 31 Oct 2026 — Chemist photo OCR uses local Tesseract (owner approved no-key fallback)
- The Product photos and printed Purchase invoice flows now download their already-saved private images through the signed-in user's storage session and run Tesseract.js 7.0.0 in a browser worker. The chemist capture UI no longer calls the provider-backed `ocr-read` Edge Function; it is retained but is not an automatic fallback. Prescription OCR remains unchanged and off.
- The browser needs an internet connection to fetch the private photo and, on first use, the OCR engine/language data; Tesseract caches trained data locally. Photo bytes are processed in the browser and are not sent to an AI reading provider. Only English printed text is attempted. Pages with OCR confidence below 45 are left blank.
- Local OCR supports JPEG, PNG and WebP images only. PDFs and HEIC/HEIF need manual entry or conversion. Handwritten sales bills are manual-only because this OCR engine is not reliable for handwriting. Suggestions fill empty fields only; a person must still check the photo and use the existing separate verification checkbox before recording.
- Automated validation: full Bun suite (192 tests), TypeScript check, and production build passed. Real-device Android OCR still needs a pilot smoke test; OCR can misread labels and is not a medicine verification tool.

## 31 Oct 2026 — No QR code for joining until launch (owner decision)
- Owner asked: "Remove QR code for joining till launch", and approved the merge. Patients now join a chemist shop only with the 8-letter shop code: typed on My chemist shops, or by opening the shop's WhatsApp join link.
- One switch: `QR_JOIN_ENABLED` in `src/lib/launch-flags.ts` (false). While it is off, the chemist's Patient pre-orders card shows the shop code without a QR image, the "Print poster" button is hidden, `/shop-poster` goes back to `/patient-orders`, and the join texts, home tiles and patient dashboard preview never mention a QR code (`src/lib/launch-flags.test.ts` checks this).
- Unchanged: shop codes, making a new code, `/join/<code>` links, WhatsApp sharing, consent and pre-orders. No database change.
- At launch: set `QR_JOIN_ENABLED = true`. The QR image, poster and QR wording come back exactly as before.

## 31 Oct 2026 — Photo pages: one clear finish, reconnect, slow reading (owner: "Fix now")
- Found in the live data: 3 product entries started today, none recorded (all still drafts), so shop stock was empty. Logs also showed a phone signed out mid-work at 13:26 (save refused as "permission denied"), photo reading failing (server reader not set up) and one photo upload refused as a duplicate at 19:38.
- **One finish:** the details page says "Not in stock yet" until done; one big **Save to stock** button sits right under the "I checked every detail…" tick. Tapping it early lists exactly what is missing (`missingForStock` in `src/lib/chemist-capture.ts`, same rule as `detailsReady`). "Save details draft" is now a quiet "Save and finish later". Drafts list shows "Not in stock yet" or "Saved to stock ✓". The record rule itself (`confirm_chemist_capture`, tick required) is unchanged.
- **Reconnect:** `src/lib/pilot-session.ts`. While signed in to a shared pilot shop (Shop 33 / Mega, codes 101/102) the phone remembers which shop. If a save fails because the sign-in is gone, the page signs back in to that shop through `pilot-access` and retries once; offline or real errors are shown as before. A phone's own test account can't be restored this way (it would make a new account), so it gets an "Open my shop again" button. Signing out on purpose clears the remembered shop.
- **Reading never blocks typing:** boxes stay editable while the phone reads; reading only fills boxes that are still empty when it finishes; a "Stop reading and type" button; reading stops by itself after 90 s.
- **Duplicate upload:** a photo storage already has (409, or "duplicate key") counts as saved; any other upload error is checked against the folder before failing.
- Tested: 206 bun tests, tsc, build; 360 px browser run with a stubbed backend (13/13: dropped sign-in reconnects once and the save completes, duplicate upload passes, typing during slow reading, Stop, missing list, one-tap record). Not yet tested on a real Android phone.


## 1 Nov 2026 — Distributor stock visibility and order allocation
1. **Per-link opt-in, hidden by default.** Distributor owners/admins can choose Hidden, Availability only, or Exact reported quantity separately for each active chemist link. The chemist catalogue returns only the product name, availability state, optional aggregate quantity, and freshness timestamps; it never returns MRP, supplier rate, batch, or expiry. Sharing is reset to Hidden when a link is deactivated. Revocation stops future queries but cannot erase information already viewed or copied.
2. **Not true live ERP stock.** The starting source is the distributor's latest published CSV/XLSX snapshot. App reservations and receipts are tracked for inventory-linked orders created after this feature is enabled; earlier/manual orders are not retroactively linked. Sales, transfers, damage, and changes outside Rx Fingertip are not reflected until a new file is imported. The UI labels this as reported/app-tracked stock, not guaranteed real-time availability. Do not advertise a 100% stock guarantee without an approved ERP/POS integration and reconciliation process.
3. **Order integrity.** Direct client writes to raw distributor stock, upload metadata, order items, reservations, and visibility settings are revoked. Allowlisted SECURITY DEFINER RPCs enforce tenant/link checks and audit visibility changes, imports, order actions, cancellations, and receipts. An exact-name free-text request is bound to inventory only when that distributor opted to share it; other lines are visibly manual and do not reserve stock. Distributor confirmation locks inventory and creates an atomic reservation. Cancellation releases unbilled holds; receipt consumes only received quantities and releases the remainder. Imports that would reduce/remove reserved quantities fail atomically.
4. **Related grant correction.** A read-only live catalog audit showed broad direct API-role DML grants on `chemist_capture_drafts` despite no write RLS policy. This capture flow reads drafts directly but saves/confirms through SECURITY DEFINER RPCs, so the migration removes direct writes and anon access while keeping authenticated RLS-filtered SELECT.
5. **Verification and boundary.** Production migration ledger records `20261031200732_rpc_only_trade_order_writes` and `20261031200850_distributor_stock_sharing_safety`; filenames in this repository match those versions. The second migration backfilled the new projection from each distributor's latest published upload; it did not delete or rewrite source stock, orders, photos, or invoices. No manual live stock/order rows were queried and no paid provider was activated. Synthetic PostgreSQL tests, generated dry-run atomicity, Bun, TypeScript, build, and changed-file correctness lint are recorded in the task handoff. No staging Supabase project exists; a GitHub sync alone does not prove the connected Lovable public site has published the new build.

## Returning pilot patients (1 Nov 2026)
- Cause found: the private-page gate treated any failed sign-in check (bad network, failed token refresh) as "signed out"; the pilot start page then made a NEW empty phone account, so a returning patient started over. Now only a missing or server-rejected sign-in goes to the start page; network trouble shows "No internet — you are still signed in" + Try again.
- Start page has a big "Continue as pilot patient" (no name/phone/password); it reuses the existing per-phone test account (pilot-access {device:true}). No shared patient accounts. Builds without pilot access offer the synthetic patient demo instead.
- Welcome page has "Skip for now"; remembered per account on this phone only, nothing written to the account.
- Signing out of a phone-only test account first warns that it ends that test space (it has no password to come back).
- Limitation: a phone-only account cannot be recovered after sign-out, clearing browser data or on another phone.

## 3 Nov 2026 — Pilot sign-in by numeric code (owner request)
- Codes are numeric (digits only, maximum eight), issued by the owner in `pilot_access_codes` for the first approximately 50 pilot chemists/hospitals. The existing `pilot-access` function validates them; no function or database change was made.
- Pilot mode is enabled by `VITE_PILOT_DEVICE_ACCESS=enabled` in the public-only `.env.development` and `.env.production` files, with an explicit public definition in `vite.config.ts`. Mode files ensure bracket-style environment reads also work. No secret or Lovable environment setting is required. This applies to preview and the next owner-approved publication; it does not change the live site until published.
- Saved sign-ins and offline handling remain unchanged. Without a saved sign-in, the code box opens first; anonymous phone-only test accounts are now opt-in via the "No code? Continue as a test user" link and existing role/shop steps.
- Email sign-in is kept collapsed for the owner. Code sign-ins reuse the existing session setter and go to the allowlisted `next` page or `/pharmacy`; they do not call `rememberPilotShop`.
- The owner accepted that codes are guessable during the first-50 pilot and that wrong tries are limited per IP by the existing function. Use TEST data only; do not use this access for real patient data beyond the pilot. This is not production authentication.
- Validation: `bun test src/lib` — 407 passed, zero failed across 60 files (4,800 assertions); automatic project TypeScript/build checks report OK. Manual production build/typecheck commands were not run because the environment runs those checks automatically.
- Synthetic Chromium at English 390px and Telugu 360px confirms code-first `/auth?next=/my-health`, no automatically created account, digits-only input with leading zero/max eight, visible 401 and 429 errors, one 1.5-second 503 retry, generic failure, explicit No-code role/shop steps, initially collapsed email and no horizontal overflow. No real codes, sessions or database records used; successful issued-code session/readback, physical Android and live publication remain unverified.
- Changed files: `.env.development`, `.env.production`, `vite.config.ts`, `src/routes/auth.tsx`, `src/lib/auth-content.ts`, `src/lib/auth-content.test.ts`, `src/lib/session-check.ts`, `src/lib/session-check.test.ts`, `AGENTS.md`, `roadmap.md`, and this log. Existing session setting/navigation is reused, email logic and all non-auth feature modules are unchanged.

## 3 Nov 2026 — Pending lists say how and who (owner request)
- Every pending item now has bilingual completion guidance and named helpers: Claude with connected tools, owner, or outside developer/tester/provider. `who` is guidance, not an assignment system, permission grant or automatic execution.
- Owner-supplied English guidance is retained exactly, including future paid-service options. This text does not approve provider spending, handwriting/prescription AI activation, database access or a change to the existing Gemma-only optional reader policy; those still need separate approvals and security review.
- Sleep overnight testing is added to `/my-health`; guessable pilot-code setup is added to `/auth` and `/welcome`, retaining existing mapped items. The panel uses only pathname, never account, record, patient or query data.
- Existing status and technical/proposed links and remediation details remain; each item adds a separate large-touch "How to get this done" disclosure and text-labelled helper chips. Snapshot checked 3 November 2026; no live-sync or automatic task assignment claim.
- Checks: `bun test src/lib` — 410 passed, zero failed, 60 files, 5,058 assertions. Automatic TypeScript/build checks report OK; manual build/typecheck commands are not run in this environment. All 36 items have tested non-empty helper lists and EN/TE guidance; new route/status/helper rules have focused tests.
- Browser: 20 light-mode cases across EN/TE at 360px and 390px, covering `/auth`, `/demo/chemist`, `/demo/patient`, `/demo/hospital` and `/about`. All completion disclosures expand, helper text is visible, summaries measure at least 48px, each page has one panel and query text is absent; no horizontal overflow. No real auth/data or physical Android tests; private-page mapping is covered by pure tests.
- Changed only pending-related source/tests (`src/lib/page-pending-content.ts`, `src/lib/page-pending.ts`, `src/lib/page-pending.test.ts`, `src/components/page-pending.tsx`, plus `src/lib/page-remediation.ts` for the required typed entries for the two new items) and this requested decisions log/`roadmap.md`. No auth or other feature code, migration, Edge Function, package or publication changes.

## 3 Nov 2026 — Forwardable Fingertip invitations and code requests (owner request, change #5)
- Additive role-based sharing is available below content on welcome and every signed-in home via SiteShell. The native share sheet is used when available; unsupported/failed sharing exposes explicit WhatsApp and Copy link actions. Cancel does not send anything.
- Links use only `https://rx-fingertip.lovable.app/?role=<allowlisted role>`. Outgoing `ref` is deliberately omitted because the app does not retain the sender's code. No sender name, account id, code, reading, health data or arbitrary query enters the link. Incoming referrals accept only three numeric digits or the fixed `pilot` label; all other values are discarded.
- Public root invitations keep browsing open and offer an explicit sign-in link retaining role/ref. `/auth` keeps code entry first, shows the invited role and prefills the request's business type. Existing TEST opt-in, shared shops, email, saved-session and offline flows are unchanged.
- The collapsed no-code request form validates name/role and optional phone/city, calls only the existing browser `request_pilot_access` RPC, and claims receipt only for boolean true with no error. False, thrown or returned errors show failure. No direct request-table reads/writes, accounts, memberships or automatic messages are created. Missing optional fields use RPC defaults; missing phone shows an additional owner-contact note, not a response-time promise.
- The owner must review requests in Supabase, issue codes with the existing process and manually send them by phone/WhatsApp. Claude may assist with authorized setup review. Pending how/who remains pathname-only guidance, not an assignment system.
- No migration, Edge Function, package, provider, billing or publication changes. Native OS sharing and the real deployed RPC receipt remain separate from simulated UI checks; verification results follow below.
- Checks: `bun test src/lib` — 422 pass, 0 fail, 61 files, 5,164 assertions; automatic TypeScript/build reports OK. Manual build/typecheck commands were not run because this environment runs them automatically.
- Chromium checks pass in English and Telugu at 360px/390px in light mode: public role/ref handoff, prefilled Doctor, true/false/error response handling, whitespace validation, optional phone/city and Other, invalid role/ref rejection, signed-in welcome sharing, native-share payload, WhatsApp fallback, copy and exact published role-only URL. Screenshots reviewed; no horizontal overflow or page errors. All requests and signed-in identity were synthetic/intercepted, with no real account, patient or request records used. Real deployed RPC receipt, owner code delivery and physical native share sheet remain unverified.
- Changed files: `src/lib/pilot-sharing.ts`, `src/lib/pilot-sharing.test.ts`, `src/components/share-fingertip.tsx`, `src/components/pilot-access-request.tsx`, `src/components/site-shell.tsx`, `src/routes/auth.tsx`, `src/routes/index.tsx`, `src/lib/page-pending-content.ts`, `src/lib/page-pending.ts`, `src/lib/page-pending.test.ts`, `src/lib/page-remediation.ts`, `AGENTS.md`, `roadmap.md`, and this decisions log. Root metadata adds the missing og:type/twitter:card; existing route content is retained. Project memory records owner sharing/privacy/manual-delivery requirements separately.

## 3 Nov 2026 — Owner module switch and special-drug reconciliation (owner request, change #6)
- Existing `is_platform_owner` and `owner_switch_module` definitions were read, not changed. Only an error-free true owner check exposes account/header controls; the existing RPC independently authorizes changes. No email is hardcoded. The switch refreshes the session, reads back account_type, refreshes queries and routes patient to `/my-health`, others to `/pharmacy`. Only platform-owner homes filter workspace kinds by selected account type; non-owner memberships and shared shops are preserved.
- `/special-drugs` is protected and linked only in chemist tasks. Existing member RLS, grants, view definition and quantity constraints were inspected. Watch products are free text with category labels; removal deactivates rather than deletes history, and is refused while open purchases remain because the existing view hides inactive products.
- Purchased/billed/returned quantities are manual, not derived from billing software. Incremental entry validates positive amounts, up to three decimals and the database's 100000 bound. Exact equality settles; All accounted explicitly asks staff to confirm the remaining quantity was billed (returns remain separate). Conditional updates compare prior quantities to avoid overwriting another phone; retries for new purchases reuse a UUID and reconcile existing saved rows.
- Optional attachment selects an already saved own purchase-invoice capture and stores only its capture reference in the existing note. New files are uploaded through the existing `/purchase-invoice` photo/document flow; reopening uses the capture's current RLS-protected photos and short signed URLs in the existing `chemist-captures` bucket. No new upload path or storage metadata was invented. Upload the invoice before completing this purchase form; no OCR or cloud reader changes.
- Exact-count paginated reads cover watch/open/history/capture lists. Home reminders show on India-time weekends or if any open purchase is older than seven calendar days; timestamp writes are per-row, conditional and at most once per India day. The card never claims billing-software knowledge. No historical quantities or records are hidden by settlement; accounted history stays visible.
- WhatsApp is explicit plain-list sharing only. Pending guidance identifies owner/outside setup for n8n, server secrets and a Meta-approved template, plus physical chemist/regulator testing. No automatic WhatsApp send, compliance certificate or advice on avoiding records. Pharmacist/regulator disclaimer is visible.
- No migration, Edge Function, package, provider, billing or publication changes. Live owner switching and live shop writes are not exercised with unrelated production accounts; browser acceptance uses synthetic intercepted data, with real-device/live acceptance gaps recorded separately.
- Validation: `bun test src/lib` — 436 pass, 0 fail, 63 files, 5,293 assertions. Automatic TypeScript/build checks report OK; manual build/typecheck commands are not run in this environment.
- Synthetic signed-in Chromium English 390px/Telugu 360px: all five owner modules including patient→chemist return, profile refresh, false/error hidden controls, watch addition, saved invoice reference/reopen, purchase insertion/readback, over-entry refusal, incremental billed 3/returned 2 and All accounted→billed 8/returned 2, settled history after reload, overdue home card and one timestamp per India day, explicit WhatsApp list. Screenshots reviewed; no horizontal overflow or uncaught page errors. Expected injected HTTP 500 failures exercise owner-check hiding. All Supabase writes were intercepted; no real records, owner profile or shop quantity was modified.
- Changed source: `src/lib/owner-module.ts`, `src/lib/owner-module.test.ts`, `src/hooks/use-platform-owner.ts`, `src/components/owner-module-switch.tsx`, `src/lib/special-drugs.ts`, `src/lib/special-drugs.test.ts`, `src/lib/special-drug-content.ts`, `src/lib/special-drug-data.ts`, `src/components/special-drug-records.tsx`, `src/components/special-drug-reminder.tsx`, `src/routes/_authenticated/special-drugs.tsx`, `src/components/site-shell.tsx`, `src/routes/_authenticated/pharmacy.tsx`, `src/lib/role-home.ts`, `src/lib/role-home.test.ts`, `src/lib/chemist-home-sections.ts`, `src/lib/auth-content.ts`, `src/lib/page-pending-content.ts`, `src/lib/page-pending.ts`, `src/lib/page-pending.test.ts`, `src/lib/page-remediation.ts`; also `AGENTS.md`, `roadmap.md` and this log. Generated route tree updates automatically. Existing auth gate, code sign-in, capture upload implementation, schema/types, design tokens and provider code were not changed.

## 7 Nov 2026: Claude Haiku as an optional fast label reader; Meta AI app for many labels

- Owner asked to "try both Meta AI of mobile screen, not of WhatsApp. Then also Claude Haiku."
- Decision: product label photos may be read by Claude Haiku 5.5 (Anthropic API, paid, roughly ₹4–5 per 100 products) when the chemist picks it on Batch photos. Gemma stays free and remains an option; neither falls back to the other.
- Needs: ANTHROPIC_API_KEY in Lovable app secrets; Play Data safety form to list Anthropic (product label photos, optional) alongside Google.
- Meta AI: the Check & confirm page shares up to 10 label photos to the person's own Meta AI app and fills from the pasted reply. Owner confirmed on a real phone that the Meta AI app accepts 10 photos at once.
- Reader comparison (owner: "Yes, please proceed"): a "Compare readers" choice on Batch photos sends each test label to both Gemma and Claude; Meta AI answers can be pasted. Only fields the readers agree on are pre-filled; scores (fields right) are computed against what the chemist confirms. Suggested size: about 20 real products. Needs ANTHROPIC_API_KEY for the Claude half.
- Comparison widened (owner: "compare OpenAI, Claude, Meta AI, and also moderately charged other OCR with AIs"): added OpenAI (owner names the model in OPENAI_READ_MODEL; not hard-coded because model names and image prices could not be verified from this session), Google Cloud Vision OCR (classic paid OCR, about $1.50 per 1,000 photos after 1,000 free a month, read through the app's own label rules) and the phone's free Tesseract OCR. Paid comparison reads take from each shop's monthly paid share. Readers without a key are shown as "not set up" and left out of scores.
- 7 Nov 2026 (later): owner chose OpenAI as the default daily label reader ("Select that. We will add Claude in the evening or tomorrow"). Claude and Gemma stay as choices. Needs OPENAI_API_KEY + OPENAI_READ_MODEL in Lovable secrets and OpenAI API credit; a ChatGPT plan does not cover the API. Play Data safety form must list OpenAI.

## 7 Nov 2026: the seven prepared fixes (PRs 54, 56, 60, 61, 62, 63, 64)

- Owner: "great list, finalize". Checked each prepared fix against the current app instead of merging the old branches (each carried ~23,000 lines of an older line of work, including the removed ocr-read fallback).
- Already in the app, often stronger: 62 receipt rows never guessed from a name (receiveTarget), 60 capture recovery (DraftStoreQueue, photos/step kept), 54 Next before upload and separate gallery/document pickers, 56 date reports (/stock-report and /stock-book), 61 video player and medicine search, 63 explicit recipient + consent for sharing, 64 personal vault on every role home.
- Added the one missing piece: WhatsApp bill help text on purchase and sales capture pages. Pending lists no longer show the seven finished items.
- The seven old pull requests can be closed on GitHub without merging.

## 7 Nov 2026: pilot codes replaced by email one-time-code sign-in

- Owner: "replace pilot codes with proper sign-in"; chose "For pilot, OTP only". Email OTP chosen because it is free; SMS OTP needs a paid provider and Indian DLT registration (can be added later with signInWithOtp({phone})).
- Live data at the switch: 2 pilot shops with records (Shop 33: 3 stock rows, 19 captures; Mega Pharmacy: 2 and 8), each on one shared pilot account; ~10 pilot sign-ins in 14 days. Records stay with the shops.
- Codes retired on the server (pilot-access answers 410). Phones already signed in keep their session, so each shop adds its people's emails as staff from a phone still signed in. If a shop loses every signed-in phone first, Claude can add its owner by SQL on request.
- Owner setup (free): put {{ .Token }} in the Supabase "Magic Link" and "Confirm signup" email templates so emails carry the 6-digit code; consider a free custom SMTP (Supabase's built-in email sends only a few per hour).


## 10 November 2026 — benefit-first Fingertip redesign

Owner approved two tracks: remake the entire app's usability around outcomes ordinary WhatsApp users understand, then check and correct each feature individually. This supersedes the earlier one-word button requirement.

Implemented in this pass: benefit labels across the five existing roles; larger two-column home buttons; direct links for single-action buttons; voice/search opened only on demand; consistent Back and Home controls; separate orders/new order/dues/returns/linked-shops/stock-sharing views; separate saved records/health readings/refill reminders views; check-before-send order summary. Original area/feature IDs and records remain intact.

Verification: 830 library tests pass, TypeScript passes, production build checked. Browser/phone acceptance remains unverified: the preview browser could not connect to the executor's local service. No live business records or messages were created for testing.

Next acceptance: review each benefit from sign-in through entry, confirmation, saved result, retrieval and Back. Check chemist purchase invoice and photo stock first, then distributor order/bill/dues, patient records/refill, doctor and hospital work. Do not label an integration working merely because its button exists.

Live public-page check after publication: the new Telugu/English benefit buttons render. It exposed a sign-in handoff issue: task query choices were dropped by the private-page gate. Follow-up preserves only allowlisted order/records intents through sign-in, email links and the optional set-password step; arbitrary queries remain rejected. Auth itself is unchanged. Private save/financial workflows still require authenticated acceptance.


## 10 November 2026 — separate role links for existing signed-in accounts

Owner reported every forwardable role link landed on the pharmacy. VerticalApp was sending every signed-in business user to /pharmacy, and membersForVertical returned unrelated memberships when the selected kind was absent. Removed the automatic redirect; each role URL stays on its own menu for signed-in and signed-out visitors. Sign-in returns to that explicit role URL. Header and task Home use the selected role URL. Workspace selection no longer falls back to a different department; selecting a role does not change account type or permissions. An explicit vertical also takes precedence over the platform owner's all-in-one module filter.


## 10 November 2026 — optional audio help on every SiteShell page

Owner requested both spoken instructions and operating tasks by audio. Added one collapsed PageAudio panel under the header on every shared-shell page, including all five roles. Tell me how reads route-specific Telugu/English guidance using browser speech synthesis; the same steps remain visible as text. Let me speak uses browser speech recognition, with explicit microphone start, Stop and a 25-second bound. Exact unique visible button names or labelled field-name + value phrases become proposals. A person must tap Do this before a field changes or any button is activated; existing review/save/permission logic remains in place. Duplicate/unclear targets are refused. Password and sign-in-code dictation is excluded.

Speech stops on route, query, language, account change, closing the panel, hiding the tab or unmount. A form edit, workspace switch or changed main content invalidates a pending proposal. No audio or transcripts are persisted by the app and no AI model is called; browser speech services may process recognition. Missing speech support gives a readable fallback. Voice availability, pronunciation, field entry and full jobs require phone acceptance; do not claim every form supports voice or every button can execute without a confirmation tap.

## 26 November 2026 — sales bills may go to Gemini for the 30-day bill total (overrides the earlier rule)

Owner decision: "Yes" to sending handwritten sales bill photos to Google Gemini, so that a voice command ("30 days sales total") can read every bill photo in a date range and report the total. This overrides the earlier rule that sales bills and prescriptions are never sent to an AI reader. The rule still stands for prescriptions and for the Gemma reader on product and purchase photos.

What is allowed: the chemist's own sales bill photos, sent by a signed-in user through the new `read-bill` function only. The function does not store the photo. It returns suggested bill number, date, items, total and an unsure flag. Totals are calculated in code (`src/lib/bill-totals.ts`), not by the model. Every flagged bill is shown for a check and the spoken report names the errors.

What is not allowed: prescriptions, customer names, phone numbers or addresses (the prompt asks the model to ignore them). Bill photos never go to WhatsApp (Rule 00).

Shop staff must be told that bill photos are sent to Google Gemini before the feature is used. The privacy text should say so.

## 26 November 2026 — bill work: scope and split between two sessions

Owner: purchase and sales handwritten/printed bills, collected from the phone gallery, read by OCR, voice-driven, user-friendly. Build only what can be delivered; keep difficult items out. WhatsApp is the first channel only for what WhatsApp may carry (Rule 00: no bills, totals, payments or medicine lists in WhatsApp, so WhatsApp gets one command that points to the app).

Split (one owner per file, to avoid clashes):
- **Session A (this one):** `supabase/functions/read-bill/` (prompt, kind detection, rejection of product labels, prescriptions and non-bills) and `src/lib/bill-totals.ts` (sales and purchase totals kept separate). Deploys only with owner OK. Test set: `scratchpad/dummy-bills/`.
- **Session B (other Claude):** Android gallery scan by date (`android-shell/`), voice command, upload UI on bill pages only (`/sales-bill`, `/purchase-invoice`), and the spoken result. Calls `read-bill` and passes results to `bill-totals.ts` without changing either file.
- Pull request #361 (test panel on `/sales-bill`) is closed; Session B owns the only bill upload UI.

Interface (fixed): `read-bill` returns `{ok, bill:{kind:"sale"|"purchase"|"not_a_bill", bill_no, bill_date, supplier, items:[{name,qty,amount}], total, unsure, unclear}}`. `not_a_bill` means the photo is a product or medicine label, a shelf, a prescription or anything else; it is never counted.

Rules: no product photos on bill pages; nothing about bills or totals goes to WhatsApp; Session B may not edit the function or the totals module, and Session A may not edit `android-shell/` or the bill pages.

## 26 Nov 2026 — status at end of session (bill work)
- DONE (Session A): read-bill v2 live (sales, purchase, not_a_bill; JWT required). bill-totals.ts keeps sales and purchases apart and counts non-bills. Tests: Deno parser 7, bun 1195 passing, tsc clean.
- DONE (dummy set, scratchpad/dummy-bills): D1–D5 sales (D5 deliberately does not add up), P1 purchase, X1 product label (must be rejected). expected.json has each expected kind and total; the totals run gives sales Rs 411.50, purchase Rs 330, one non-bill, one items_mismatch flag.
- WAITING FOR OWNER, tomorrow: live photo test (needs a signed-in login and the real photos); accuracy on 10–20 real handwritten bills; staff notice about Gemini; merge of the driver-app PIN card; choice of the Android publish date.
- WAITING FOR SESSION B: gallery, voice and upload panel on `claude/bill-phone`.

## 26 Nov 2026 — scam protection: what is claimed, and who builds it

Claim only what is tested. Do not say the app "resists scammers" in general. Say: "The app protects its own screens and sign-in, blocks faked locations on rides, shares a blocklist between our bot and app, and warns on new devices and remote-access apps. It cannot protect other apps, calls or chats."

Keep:
- Mock-location check for rides and pickups (Android `isFromMockProvider`). Owner: Session B (Android shell).
- Screenshot blocking and tap protection on sensitive screens. Owner: Session B.
- Shared blocklist between bot and app, with pattern warnings in the bot (new number sending links or asking for OTP, money or bank details; many messages). Nothing is sent to a flagged number until the owner reviews it. Owner: Session A (bot and database). Live migration and bot deploy need the owner's go-ahead.
- New-device warning and remote-access app warning: lightly claimed. Owner: Session B for the warning on the phone; Session A for the owner's message through WhatsApp (no money or medicine words).

Leave out: reading the person's other chats, calls or SMS; any claim that we stop scammers in general.

Whole Android app: not built in one step. Session B keeps the Android shell and adds only the native features listed above. Session A keeps bot and server work. No whole-app Android build is started until the bill features are merged.

## 26 Nov 2026 — read-only security and performance check of the live project (no changes made)

Advisors (security): 236 signed-in and 41 public SECURITY DEFINER functions; 52 tables with RLS on but no policy (by design for closed tables); 2 functions with a mutable search_path (ka_device, auto_wa_event); leaked-password protection off.
Advisors (performance): 59 foreign keys without an index; 56 RLS policies that re-evaluate auth per row (auth_rls_initplan); 67 unused indexes; 1 duplicate index; 1 table with overlapping permissive policies.

Public functions reviewed:
- Key-checked (phone key or token, with refusals): auto_*, ka_* (except ka_members), seva_join/update/profile/listing_set/add_item. By design.
- Public by design, no key: seva_catalog (the category list), seva_find and seva_people (return member phones and distance to anyone). Owner to decide whether phone numbers stay visible to anonymous searchers and whether to add a per-visitor limit.
- Needs action: ka_members (lists up to 2,000 transport members' names, codes and joined dates to anyone). The app does not call it. Proposed fix: revoke execute from anon and authenticated. Needs owner OK.

Not changed: nothing live was altered. Next: owner decisions on ka_members and the Seva phone exposure; then fix the search_path items and index advisories in a migration after review.

## 26 Nov 2026 — ka_members closed (owner approved)
- Applied live as migration close_ka_members: execute revoked from public, anon and authenticated. Checked: anon false, signed-in false. The function stays in place. The app does not call it.
- Repo copy: supabase/migrations/20261126180000_close_ka_members.sql.
- Still open: Seva phone visibility (owner decision); search-path and index fixes (not applied; to be prepared and checked first).

## 26 Nov 2026 — Seva phone visibility (decided by the assistant under the owner's standing instruction)
- Keep phone numbers in Seva results. They are needed for people to call each other about a service.
- Only for a specific item search (seva_find, seva_people), never as a full list.
- Cap results from 30 to 10 per search. Not yet applied: a live change, waiting for the owner's go-ahead.
- Per-visitor daily limit: to be designed and applied after the owner's go-ahead.

## 26 Nov 2026 — scam guard: migration applied, PR #364 merged; bot v18 NOT yet deployed
- Owner approved "apply and merge". Migration `wa_guard` applied live (checked: table closed to clients, owner functions for signed-in users only, bot functions service-role only).
- PR #364 merged to main. Repo code only; the live bot is still v17 (version 59) until v18 is deployed. The live bot does not call the new functions yet, so nothing changes for users until then.
- Bot v18 deploy is blocked here: the nine files (~160 KB) contain invisible characters (8 lines in autos.ts) that cannot be sent reliably by hand, and no Supabase command-line tool or login is available in this session.
- To finish: deploy the nine files from `whatsapp/smooth-responder-v18/` (verify_jwt false), then run the endpoint checks (wrong verify token 403, unsigned POST 401, wrong x-auto-notify 403) and a byte comparison. Rollback target: `whatsapp/smooth-responder-v15` (live v17).

## 4 Dec 2026 — Rx Desk (job card "RX FINGERTIP CUSTOMER-CENTRIC REDESIGN")
- Dark corporate theme applies ONLY to /rx-desk screens (job card), because 21 and 29 Nov owner decisions removed dark colours elsewhere. Owner to confirm.
- Bot-only mode keeps working; `RX_DESK_OPEN` reopens /rx-desk, /talk and the chemist work screens so "All tools" stays reachable. Patient-side screens stay with the bot.
- "AI" task reading is rules-based on the phone (no paid AI service); the owner always confirms. Verification = automatic checks + owner/admin review by someone other than the assignee.
- Regulated duty (Schedule H/H1 register check) only for staff the owner marks as qualified pharmacist.
- Benefits: only typed by owner/admin with a source note; realised needs a verified task when linked; estimated and realised never added together.

## Rx Desk AI (job card "RX DESK: ADVANCED CHEMIST AI DEVELOPMENT", 5 Dec 2026) — assumptions taken within the authorised scope
- Built inside the existing Rx Desk (no new app). Three doors on the owner and staff homes: నా షాప్ AI, ఔషధ విజ్ఞానం, నాకు కావాలి.
- "AI" answers about the shop are rules on the phone over the shop's own saved records (no model call, nothing guessed; missing facts are said to be missing). Only Scientific Intelligence calls a model: the existing free Google route (callBestFree), question text only, marked "not verified", sources from a fixed list.
- Composition is never derived from a brand name: a person types/speaks it from the pack and an owner/admin or qualified pharmacist verifies it. The shared composition library learns only from verified packs and holds no shop data; its suggestions must be checked against the pack.
- Composition match ≠ therapeutic equivalence and ≠ permission to substitute (shown wherever matches appear).
- Patient purchase memory is limited to patients in the existing patient register with consent recorded; readable by owner/admin, qualified pharmacist or the recorder. Retention period is NOT set yet (owner/legal decision); owner/admin can delete a record.
- "నాకు కావాలి" pipeline: requests are recorded and shown with every step; the platform owner moves steps and copies a ready brief for a coding agent. No AI-generated code runs in production unreviewed: a feature flag only switches reviewed, merged code on per shop / group / everyone, with version + one-step rollback. "Within 24 hours" is a target for simple requests only, never promised.
- Purchase check verdicts: "Looks needed" only when the records show a need (low stock, shortage list); otherwise "No warning found — your decision".
- Bot-only mode: /photo-pilot, /photo-batch, /photo-check added to the Rx Desk open list (product photos are part of "bring my shop in").

## Android app (owner "MANDATORY — ANDROID APP", 5 Dec 2026)
- Reused android-shell/ (existing Capacitor wrapper, com.rxfingertip.app) instead of a new project; Rx Desk APK unchanged.
- Bot-only mode now keeps /vault… and /go/… open (reverses the 30 Nov "hide" for these two sections only), because the owner requires a WhatsApp Vault link to open the Vault in the installed app. Owner to confirm at merge; revert = remove "/vault", "/go" from KEPT_SECTIONS.
- No fixed signing key was created by Claude (repo secrets cannot be set from the session, and the key must be the owner's). Until the owner adds it, links open the app after the phone's "Open by default → Add links" setting.

## Chemist AI master restructuring (owner job card, 5 Dec 2026) — assumptions taken within the authorised scope
- Built inside Rx Desk (/rx-desk), which is already the chemist entry from WhatsApp (bot "Chemist AI" / one-time /go link). No new app, tables, migrations or paid services.
- Owner home = one consultant bar (🎙️ speak or type, Telugu/English) + four quadrants × two entries (src/lib/chemist-quadrants.ts). The six goal pages, briefing, staff work and benefits stay; the goals moved under All tools ("earlier view"). Staff home unchanged (staff get no accounting).
- "Dark corporate colours, no yellow": applies to Rx Desk screens only (the 21/29 Nov light-colour decisions still govern the rest of the site). The Rx Desk amber accent #e2b341 was replaced by burnt orange #d9773a.
- Consultant understanding is rules on the phone (matchProblems). Only when rules fail AND the chemist taps "Ask free AI" do their words (max 300 characters, nothing else) go to Google's free model (/api/consult-match, existing free key, no paid fallback); the answer is reduced to known problem ids.
- The business development diary and the money figures are kept ONLY on the phone (localStorage per account + shop) until a reviewed database table exists — the spec in PR #597 allows persistent storage only with RLS and a reviewed migration. Consequence: they do not follow the chemist to another phone. Owner to decide if a synced table is wanted.
- Financial intelligence = PR #597's calculation core, completed in src/lib/chemist-intelligence.ts (#597's own file is superseded; its spec stays the reference). Rules: unknown ≠ zero; purchases are never COGS (COGS only from the accountant or opening + purchases − closing); reported profit kept apart; primary categories mutually exclusive (branded, generic, surgical, disposables, consumer, other), refrigerated is a separate tag; day book compared, never added, to the month total.
- The "1,000 chemist challenges and solutions" research is NOT connected: no validated records exist in the repository yet. The problem catalogue (PROBLEMS) is the place to add them once validated.
- Not built yet (shown without links): home delivery tracking, surgical/equipment supply pool, purchase scheme comparison, counter calculator, chemist-to-chemist, chemist circles, surgical/equipment supplier links.

## 6 Dec 2026 · Owner decisions on job-seeker profiles and the bot menu (logged by Claude; no code changed)
- [stated] Employers keep receiving job-seeker profiles while the summary errors are fixed slowly. Not paused. Known errors still open: experience years appear in the workplace line, and a salary is shown with "/month" when the person gave no period (test profile seen 6 Dec 2026).
- [stated] Owner feedback: the WhatsApp menu feels slow and not inquisitive; presentation belongs on the app pages.
- [stated] Direction: "Hi" shows one role menu. Workers (job seekers, drivers, labour) finish the whole job step in the bot, including voice notes and the summary check. Every other role gets one link to its app page after one tap. Voice in the app is not decided; keep it in the bot for workers until tested.
- Demo (simulation, not the live bot, nothing sent): https://claude.ai/artifact/N12dmJJH7VcXyPpwjxhZcq
- Open before any bot change: the live bot may strip app page links (chatonly.ts, stripPageLinks in v36); only the coordinator deploys the bot; owner written OK needed for deploy.

## 7 Dec 2026 · AI platform decisions taken by Claude on the owner's delegation (owner may reverse any line)
- Common instructions: stay DRAFT. Claude does not mark anything as reviewed by the owner; that needs the owner's own word. Activation waits for it.
- New database tables for the training centre: NO for now. Migrations are written as files for review only; nothing is applied to the live project (production change, issue rule).
- Free AI test calls (existing free Google key only): YES, capped at 200 calls in total, synthetic test inputs only, no real customer or health data, no paid fallback, usage reported on the issues.
- Paid voice services (Sarvam, Gemini Live, telephony): NO. Needs a cost estimate and the owner's written OK first.
- ChatGPT module requests: posted on #672, #673, #674. Claude has no direct channel to ChatGPT; the owner or coordinator passes them on.

## Sanatani AI (SX), 7 Dec 2026: owner "You decide and make changes accordingly"
- **Commercial authorisation** on the Pujari temple home page means an advertisement, or anything from a business. It can be given only by the temple's top person (who added the temple) or an approved Pujari labelled "committee". The database records who gave it and when. Nothing commercial shows without it.
- **Per-activity delegation** comes with an end date of at most 180 days. The activities are "decorate" and "sponsors". A delegate can't give commercial authorisation and can't delegate further.
- **Sponsorship cards** are text only: no links and no phone numbers. At most 6 show at once, each for at most 90 days, and they end by themselves. No money moves in the app, and the card states that revenue belongs to the temple.
- **Bhaktula Vedika** is not a box the Pujari can hide.
- **Master plan:** issues #537/#560/#593 plus the chat additions. No separate "need-centric" document exists in any reachable place, so this question is closed.
- **Hospital REG in the WhatsApp bot:** handed to the bot coordinator (only the coordinator deploys the bot). The source is on branch `claude/bot-v101-reg` and its migration `wa_hospital_reg` is already live; see the HANDOVER entry.
- **Temple Doorway (owner, 8 Dec 2026):** "instead of Sanatani, we'll change it to temple AI. One Sanatani, one pilgrimage, one our temple, one Pujari zone, Pujari space" → asked "whether the intelligence can be really applied to call it AI" → after the check (one AI feature built, 0 answers given) chose "Temple Doorway name, then Ask the temple". Then: "Don't keep it గుడి వాకిలి. Remove. name it as temple circles". So: name **Temple Circles** (English everywhere, also on Telugu screens; the older /temple screen too), no "AI" in the name; Home = four doors; "Pujari zone" and "Pujari space" read as one door, పూజారి స్పేస్. Ticket ids keep the SA- prefix and the bot keeps "Hi Sanatana AI" until the coordinator's next release.
- **Temple Circles groups (owner, 8 Dec 2026):** "create space for postings for temple ... pilgrimage groups, temple groups, devotees and pujari group" → explained the four → "Open groups, location yes, build all four". Decided by SX: devotee posts in a temple group wait for the Pujari (the temple's own page must not carry unchecked posts); yatra joining needs the code AND the organiser's OK; location only around the trip days and never stored after it; photos kept 3 days as small data URLs (no new bucket); the Pujari group is not joinable, membership comes from being an approved Pujari or temple adder.

## 8 Dec 2026 · Prescription reading with AI (owner, in chat with Claude)
- Owner: "Sales bills and prescriptions should also go to the AI service", then the rule "AI basing on writing, typing or audio will fill anything. Then confirming comes.", then "build prescription reading."
- Built on that: Google's free AI only (same key and model chain as the bill readers), only after a "patient agrees" tick, photos only, every line stays unverified until a person confirms it.
- Told to the owner before building: a prescription carries the patient's name, illness and medicines; on Google's free tier the data may be used by Google to improve its services (not verified against Google's current terms); the privacy page and Play Data safety form must change with it.
- Earlier prerequisites in this project's own pending list (lawyer review of patient-data terms, pharmacist/doctor accuracy check) have NOT been done; the owner chose to build first. They stay open in the per-page pending list.
- Staff notice approved by the owner the same day (first point only): AI reading sends product label, purchase bill and sales bill photos to Google's AI; another reader on the batch screen sends label photos to OpenAI or Anthropic.
- **Paid Google AI use (owner, 8 Dec 2026, in chat: "We have bought Google Premium now"):** the owner bought ₹3,000 of prepaid Gemini API credits in Google AI Studio (billing account "Cloud Prepay", auto-reload OFF, credits expire after a year). This is the owner's decision and replaces "free tier only" for the Google key where the key's project is linked to that billing account; it is not a paid fallback added by a helper. Still Google only: no other provider, no AI Gateway. Not verified from the repo side: whether the key saved in Lovable (GEMINI_API_KEY) belongs to a project on the paid tier (at noon the keys page still showed "Free tier"). No code change was needed or made for this.
- **Chemist is only a login source (owner, 8 Dec 2026, in chat):** after discussing a chemist holding a patient's PIN ("go with your advice" = no), the owner decided: "let us revoke any right for any chemist with a customer. We will tell him it is just a login source, and we can give him a provision to display his name". Then: "Let chemist provide his PIN number for customer to use as in an optional for use for activation … Chemist will generate the PIN through me", and for the screen header: "equal sized mega pharmacy @bharosa.com". Built as: the platform owner gives each chemist shop one activation CODE (not secret, optional, reusable by any number of customers, stoppable); a customer enters it once and the shop's name shows in their header; every customer keeps their own 4-digit PIN for every later sign-in. Helper's choices, to be confirmed by the owner: (1) the code is called a code, not a PIN, so nobody shares a real PIN; (2) the chemist sees no list and no count of customers (the platform owner sees a count); (3) the header changes only for a customer who added a chemist; everyone else still sees "Fingertip"; (4) "@bharosa.com" is plain text from one constant — the owner has NOT yet confirmed that he owns bharosa.com or whether the spelling is Bharosa or Bharose (the bot is "Bharose AI"); showing an address we do not own could mislead people, so confirm before publishing. Not built: bot handling of "Hi <code>", subscription end date switching a chemist's controls off, weekly benefit unlocking, chemist-to-chemist stock exchange.

## Tech Book beside eVitalRx (owner, 31 Dec 2026)
- Decision: eVitalRx is the transaction backbone when the chemist uses it (GST billing, sales, batch deduction, purchase CSV, accounting, statutory reports). Rx Fingertip is the companion intelligence and exception layer.
- Built (phase 1, preview only, not published): /tech-book with Upload documents, Check purchases, Record counter shortage, Expiry actions, Non-moving value and manual (fallback) Sales capture. Records stay on the phone; seeded examples are marked Demo.
- Not built and not claimed: any eVitalRx connection, CSV import or photo reading. The status card says "Not connected"; its two buttons only say a connection is required.
- Rule for later: eVitalRx integration only after verified API / CSV specifications are supplied by the owner.
- Assumptions to confirm: near expiry = within 90 days; non-moving = no sale for 60 days, return or transfer suggested past 90; value = quantity left × the rate typed on the purchase batch (rows without a rate are counted apart, never estimated).
