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
