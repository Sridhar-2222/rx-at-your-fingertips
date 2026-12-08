# భరోసే మెడిసిన్ · Bharose Medicine on Google Play (Organization account)

Owner decisions, 8 Dec 2026: go to the Play Store now ("Now today we will process for WhatsApp login, Play Store
app"); a medicine app goes on an **Organization** account (Google: health / medical apps must
register as an organization; organization accounts need a D-U-N-S number and do not run the 12-tester, 14-day
closed test that new personal accounts must run). Jobs (Bharosa AI Jobs) and Temple (AI for Sanatani) may go on
the same account later; each department packages its own app (`docs/workspace/play-store-plan.md`).
"Approve Bharose Medicine Play app" (8 Dec 2026) = this code only. Nothing is published, uploaded or paid here.

The Android app is a Trusted Web Activity (TWA): a thin shell that opens
`https://rx-fingertip.lovable.app/my-shops`. Web updates reach Play users automatically; a new upload is needed only
when the shell changes. It is the same site, sign-in and data as the home-screen app.

## Ready in the repo
| Item | File |
|---|---|
| Web app manifest (Telugu-first name, dark, start `/my-shops`) | `public/apps/medicine.webmanifest` (set on `/my-shops` and `/join/$code` by `useAppManifest(MEDICINE_MANIFEST)`) |
| Icons 192 / 512 / maskable | `public/icons/medicine-*.png` (dark #0E1B1F, mint భ with a plus; no yellow) |
| Play icon 512 | `docs/launch/medicine-play-icon-512.png` |
| Feature graphic 1024×500 | `docs/launch/medicine-feature-graphic-1024x500.png` |
| Bubblewrap / PWABuilder settings | `docs/launch/medicine-twa-manifest.json` (package `com.bharose.medicine`) |
| Install button first | `<AddToHome/>` at the top of `/my-shops` (hidden once installed and inside the Play app) |
| Privacy policy | `https://rx-fingertip.lovable.app/privacy` (`src/lib/legal-content.ts`) |
| Account deletion | `https://rx-fingertip.lovable.app/delete-account` |
| Tests | `src/lib/medicine-app.test.ts` |

The phone's top bar is dark for this app only: the owner's 7–8 Dec Bharose design (dark, no yellow) replaces the
29 Nov "light mint bar" rule here (common-workspace overlap H1). Other apps' manifests are unchanged.

## WhatsApp sign-in returns into the app
The bot's one-time links (`/go/<code>`) and shop links (`/join/<code>`) are on `rx-fingertip.lovable.app`. A TWA
claims that whole host, so once Android has verified our site (Digital Asset Links), tapping such a link in WhatsApp
opens it **inside** Bharose Medicine, not Chrome. Verification needs `public/.well-known/assetlinks.json` with the
app's two SHA-256 numbers from Play Console (step 7). Until then links open in Chrome and still work.
If several Fingertip apps that claim the same host are installed on one phone, Android may ask which to open.

## Owner steps
1. **Which business.** The website already names its operator as **Sri Vasudeva Medical Agencies** (GSTIN in
   `src/lib/business-identity.ts`, shown in the footer and on /contact, used for Meta business verification). Play
   shows the developer's legal name, D-U-N-S number and address publicly, so the D-U-N-S number should be for that
   same business unless the owner moves the site's operator line to another firm first. The owner decides; one
   business only. Its proprietor on the GST certificate applies.
2. **D-U-N-S number (free).** Dun & Bradstreet India, https://www.dnb.co.in → "Get a D-U-N-S
   Number" (look-up first: https://www.dnb.com/en-us/smb/duns/duns-lookup.html). Use the name and address exactly as
   on the GST certificate / drug licence; keep PAN and GST certificate ready. It is free; ignore agents who charge.
   It can take up to 30 days; answer any email from an @dnb.com address.
3. **Website.** Google asks the organization's website: `https://rx-fingertip.lovable.app` works; the own domain
   (bharosemedicine.in, ₹800–1,000 a year) is better once bought.
4. **Play Console** (when the D-U-N-S number arrives): https://play.google.com/console → **Organization** →
   the same business name, D-U-N-S number and address → one-time fee (USD 25) → verification.
5. **Make the app file** at https://www.pwabuilder.com (phone or computer): enter
   `https://rx-fingertip.lovable.app/my-shops` → Package for stores → Android → set:
   - Package ID `com.bharose.medicine` (can never be changed after the first upload)
   - App name `భరోసే మెడిసిన్`, launcher name `భరోసే మెడిసిన్`
   - Start URL `/my-shops?source=play`, theme and background colour `#0E1B1F`
   - Signing key: **New** → download the zip. Keep the `.keystore` file and its passwords in your own Google Drive.
     Never send them to anyone, including Claude.
   (With a computer instead: `bubblewrap update` + `bubblewrap build` using `medicine-twa-manifest.json`.)
6. **Create the app** in Play Console: name భరోసే మెడిసిన్ · Bharose Medicine, default language Telugu, App, Free.
   Upload the `.aab` to **Internal testing** first (your own phone and staff), then **Production**.
7. **Setup → App integrity → App signing:** copy the **SHA-256** of the App signing key and of the Upload key and give
   both to Claude (they are not secret). Claude adds them to `public/.well-known/assetlinks.json` (template
   `docs/launch/assetlinks.template.json`; one file for every Fingertip app) — that needs a publish approval.

## Store listing
- **App name (30):** భరోసే మెడిసిన్ · Bharose Medicine
- **Short description (80):** మీ కెమిస్ట్‌ని వెళ్ళే ముందే అడగండి: ఉందా, ధర, ఎప్పుడు. / Ask your chemist first.
- **Full description (TE):**
  > భరోసే మెడిసిన్ — మీ సొంత కెమిస్ట్ షాప్‌తో నేరుగా మాట్లాడే పేజీ.
  >
  > షాప్ కౌంటర్‌లోని QR స్కాన్ చేయండి లేదా మీ కెమిస్ట్ పంపిన లింక్ తెరవండి. ఆ తర్వాత షాప్‌కి వెళ్ళే ముందే
  > అడగండి: మందు ఉందా, ధర ఎంత, ఎప్పుడు తీసుకోవచ్చు. కెమిస్ట్ జవాబు ఇక్కడే వస్తుంది.
  >
  > మేము మందులు అమ్మము, డెలివరీ చేయము, డబ్బులు తీసుకోము. కొనుగోలు, చెల్లింపు మీ కెమిస్ట్ షాప్‌లోనే.
  > వైద్య సలహా ఇవ్వము; మీ డాక్టర్ మాట పాటించండి. తెలుగు మరియు ఇంగ్లీష్.
- **Full description (EN):**
  > Bharose Medicine connects you with your own chemist shop.
  >
  > Scan the QR at the shop counter or open the link your chemist sent. Then ask before you go: is it in stock,
  > what is the price, when can I collect it. Your chemist answers here.
  >
  > We do not sell, deliver or take payment for medicines. Buying and paying happen at your chemist's shop.
  > No medical advice; follow your doctor. Telugu and English.
- **Category:** Medical. **Contact email:** the support email. **Privacy policy:** `https://rx-fingertip.lovable.app/privacy`.
- **Screenshots:** take 4–8 phone screenshots with a real Mega account (join page, ask the chemist, my requests,
  chemist's answer). No patient names or medicine names of real people in screenshots.

## App content forms
- **App access:** "All or some functionality is restricted". Reviewer note: sign in with a test account the owner
  makes (password sign-in) and enters only inside Play Console, joined to the test shop.
- **Ads:** No. **Target audience:** 18+. **Content rating:** questionnaire (no violence; messages only between a
  customer and their own chemist).
- **Health apps declaration:** health / medical: connects customers with their own licensed chemist to ask about
  availability and price; no diagnosis, no treatment, no sale, delivery or payment of medicines in the app.
- **Financial features:** none.
- **Data safety:** answers must match `/privacy` (`src/lib/legal-content.ts`); read it again on the day of filling.
  Expected: email / phone / name (account), user IDs, the customer's own requests to their chemist and optional
  prescription photo shared with that chemist only by the customer's action (Play does not count user-initiated
  transfers as sharing), crash/diagnostic logs from hosting. Encrypted in transit: Yes. Deletion: Yes, at
  `/delete-account`. Not sold, no ads.

## Not done here (each needs the owner)
D-U-N-S request, Play Console account and fee, the signing key, uploads, `assetlinks.json` (after step 7) and
publishing the site so the new manifest and icons go live.
