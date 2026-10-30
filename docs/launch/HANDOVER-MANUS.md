# Rx Fingertip — Google Play launch handover (for Manus)

Prepared 30 Oct 2026 by Claude Code for the owner (Sridhar). This is everything needed to publish the existing web app on Google Play as a **Trusted Web Activity (TWA)**, a thin Android shell around the live website. Web updates reach Play users automatically; a new Play release is only needed when the Android shell itself changes.

## 0. Ground rules (from the owner)
- **Never** change the live Supabase database (`fsftbvchnifshndssowe`), its data or its migrations.
- **Never** send real WhatsApp messages or turn on paid services without the owner's written approval.
- Use test accounts only; never real patient data.
- Code changes go to a branch and a pull request. Merging to `main` publishes to the live site via Lovable, so it needs the owner's OK.

## 1. What is already done (on branch `claude/rx-at-your-fingertips-13x5ia`, PR to `main`)
| Item | Where | Status |
|---|---|---|
| Installable web app: manifest, icons 192/512 + maskable, theme `#043b4c`, portrait, standalone | `public/manifest.webmanifest`, `public/icons/` | Done, tested |
| Service worker: offline page, cached build files, never caches Supabase/API | `public/sw.js`, `public/offline.html`, `src/lib/pwa.ts` | Done, tested on the Cloudflare production build: activates, no installability errors, offline page works |
| Accurate privacy policy (Telugu + English) | `/privacy` | Done |
| Account deletion: public web page + in-app link (My details on the home screen) | `/delete-account` | Done (request by email, handled within 30 days) |
| Support email (one setting) | `src/lib/legal-content.ts` → `SUPPORT_EMAIL` | Currently the owner's Gmail |
| Bubblewrap config | `docs/launch/twa-manifest.json` | Ready (package `com.rxfingertip.app`, host `rx-fingertip.lovable.app`) |
| Website ownership file template | `docs/launch/assetlinks.template.json` | Needs the signing fingerprints (step 4) |
| Store graphics | `docs/launch/play-icon-512.png`, `play-feature-graphic-1024x500.png`, `screenshots/` (8 × 1080×1920) | Done (made with fake demo data) |
| Guest demo for reviewers and new visitors (added in Lovable, issue #32) | `/demo`, `/demo/$role` | Live on `main`. Five roles, made-up data only, no database access |

**Live app:** https://rx-fingertip.lovable.app. That is the address the Android app opens.

## 2. Decisions to confirm with the owner BEFORE the first upload (hard to change later)
1. **Package name**: proposed `com.rxfingertip.app`. It can never be changed after the first Play upload.
2. **Web address**: the app is tied to `rx-fingertip.lovable.app`. To use your own domain (e.g. `rxfingertip.in`), set it up in Lovable first, then change `host`, `iconUrl`, `maskableIconUrl`, `webManifestUrl` and `fullScopeUrl` in `twa-manifest.json`. Changing the domain after launch needs a new app release.
3. **Support email**: a dedicated address (e.g. `rxfingertip.support@gmail.com`) is better than a personal one. Change `SUPPORT_EMAIL` and redeploy.
4. **Play account type**: Personal or Organization. A **new personal developer account must run a closed test with at least 12 testers for 14 days** before it can publish to production. An Organization account needs a D-U-N-S number but skips that rule.

## 3. Build the Android app (AAB)
Prerequisites: Node 18+, JDK 17, Android SDK. Bubblewrap can download the last two for you.
```bash
npm i -g @bubblewrap/cli
mkdir rx-fingertip-android && cd rx-fingertip-android
cp <repo>/docs/launch/twa-manifest.json .
bubblewrap update         # generates the Android project from twa-manifest.json
bubblewrap build          # asks to create ./android.keystore (the UPLOAD key) → app-release-bundle.aab + app-release-signed.apk
```
- **Keep `android.keystore` and its passwords safe and backed up**, owned by the owner (e.g. their Google Drive). Losing the upload key means a support request to Google to reset it.
- Alternative without a terminal: https://www.pwabuilder.com → enter the site URL → Android → use the same package id and colours.
- The `.apk` can be shared directly (e.g. WhatsApp) with pilot chemists for testing before Play.

## 4. Play Console
1. Create the app: name **Rx Fingertip**, default language **English (India)**, App, Free.
2. **Release → Testing → Internal testing** → create a release → upload `app-release-bundle.aab`. Accept **Play App Signing**.
3. **Setup → App integrity → App signing**: copy the **SHA-256** of the *App signing key*, and also of the *Upload key*.
4. Put both into `public/.well-known/assetlinks.json` (copy `docs/launch/assetlinks.template.json`). Commit on a branch and open a PR. After the owner approves the merge, republish in Lovable. Then check that `https://rx-fingertip.lovable.app/.well-known/assetlinks.json` returns the JSON. (Local Cloudflare build test confirmed `/.well-known/` is served.)
5. Verify the link: `https://digitalassetlinks.googleapis.com/v1/statements:list?source.web.site=https://rx-fingertip.lovable.app&relation=delegate_permission/common.handle_all_urls`. It must list `com.rxfingertip.app`. If it doesn't, the app shows a browser address bar.
6. Install from internal testing on a phone. Check: no address bar, the icon is right, sign-in works, and airplane mode shows the offline page.

## 5. Store listing (Main store listing; add a Telugu translation too)
- **App name (30):** Rx Fingertip
- **Short description (80):** Medicines, stock and orders for chemists, distributors, patients and doctors.
- **Full description (EN):**
  > Rx Fingertip is one simple app for medical shops, distributors, patients, hospitals and doctors in Telangana, in Telugu and English.
  >
  > Chemists: enter stock with photos, see expiry lists, do weekly counts, record purchases and daily sales, keep a shortage list, and order from linked distributors. Bills, payments and returns stay in one place.
  > Distributors: invite chemists, upload stock files, confirm orders, price lines, create bills and track every chemist's balance.
  > Patients: keep your medicines and refill reminders, store prescriptions privately, join your chemist's shop by QR and send pre-orders.
  > Hospitals and doctors: publish your profile, timings, specialties and emergency details.
  >
  > Your health records are private to you. A shop sees one only if you share it, for a limited time. Works on slow networks.
- **Full description (TE), short form:**
  > Rx Fingertip — మెడికల్ షాపులు, డిస్ట్రిబ్యూటర్లు, రోగులు, ఆసుపత్రులు, డాక్టర్ల కోసం ఒకే సులభమైన యాప్, తెలుగు మరియు ఇంగ్లీష్‌లో. స్టాక్, గడువు, ఆర్డర్లు, బిల్లులు, రీఫిల్ గుర్తుచేతలు, ప్రైవేట్ ప్రిస్క్రిప్షన్లు — అన్నీ ఒకే చోట. మీ ఆరోగ్య రికార్డులు మీకు మాత్రమే.
- **App icon:** `docs/launch/play-icon-512.png`. **Feature graphic:** `docs/launch/play-feature-graphic-1024x500.png`.
- **Phone screenshots:** `docs/launch/screenshots/` (use the `te-` ones for the Telugu listing and the `en-` ones for English).
- **Category:** Medical (or Business). **Contact email:** the support email. **Privacy policy:** `https://rx-fingertip.lovable.app/privacy`.

## 6. App content forms (Policy → App content)
- **Privacy policy:** `https://rx-fingertip.lovable.app/privacy`
- **App access:** "All or some functionality is restricted". In the reviewer instructions, give both:
  1. **Guest demo, no login:** on the welcome screen tap the demo button, or open `https://rx-fingertip.lovable.app/demo`. It shows all five roles (chemist, distributor, patient, hospital, doctor) with made-up data marked DEMO, and never reads or writes real records. Its task tiles lead to sign-in.
  2. **Test login for the real screens:** the owner creates `…+rxf-review@gmail.com` (Chemist, workspace "TEST Review Medicals") and shares the password only inside Play Console.
- **Ads:** No ads.
- **Content rating:** answer the questionnaire (no violence etc.); a medical/reference app.
- **Target audience:** 18+.
- **Health apps declaration:** health features = medication management/reminders, personal health records, pharmacy ordering. The app is **not** a medical device, gives no diagnosis or treatment advice, and has no prescription-drug sales to consumers. Pre-orders go to a pharmacist who checks them.
- **Financial features:** none. Bills and payments are business records between shops, not payments made inside the app.
- **Data safety** (matches `/privacy`):

| Data type | Collected | Shared | Purpose | Optional? |
|---|---|---|---|---|
| Email address, Name, Phone number | Yes | No | Account management, App functionality | Name and phone are optional |
| User IDs | Yes | No | Account management | Required |
| Health info (medicines, prescriptions, reports) | Yes | No* | App functionality | Optional |
| Photos (stock photos), Files and docs (bills, prescriptions) | Yes | No* | App functionality | Optional |
| Purchase history (business orders, bills, payments) | Yes | No* | App functionality | Required for shop users |
| App interactions, Crash logs, Diagnostics (hosting) | Yes | No | Analytics, App functionality | Required |

  *Shown only to the linked shop the user chose. Play does not count user-initiated transfers as "sharing".
  Encrypted in transit: **Yes**. Users can request deletion: **Yes**, at `https://rx-fingertip.lovable.app/delete-account`. Data is not sold and not used for ads.

## 7. Go-live path
1. Internal testing (owner + 2–3 phones) → fix anything found.
2. Closed testing with **12+ testers for 14 days** (if this is a personal account). The pilot chemists are ideal.
3. Apply for production → Google review (a few days for a health app).
4. After launch, web changes need only a merge to `main` plus republishing in Lovable. Bump `appVersionCode` and rebuild the AAB only if the Android shell or settings change.

## 8. Clearly labelled as not finished (do not advertise these)
- Reading labels and prescriptions from photos (OCR): off. Only typed or pasted text works; the AI provider is not approved.
- GST bill generation rules, medicine search (no verified catalogue), patient questions to doctors, Hospital Chemist module: shown as "Coming soon".
- WhatsApp live replies: off (Meta account locked; owner approval needed).
- Push notifications: off (`enableNotifications: false`).

## 9. Where things are
- Code: GitHub `Sridhar-2222/rx-at-your-fingertips` (`main` = live). Project notes for agents: `AGENTS.md`. Decisions: `docs/handover/decisions.md`.
- Hosting: Lovable project "Rx Fingertip" (`f3e49536-7326-4203-921e-1eb222f08bb1`), published at `rx-fingertip.lovable.app`.
- Database: Supabase `fsftbvchnifshndssowe` (Singapore). All migrations applied; none pending.
