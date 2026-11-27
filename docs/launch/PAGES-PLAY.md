# Fingertip Pages on Google Play (personal account)

Owner decision 27 Nov 2026: publish the jobs pages first on a **personal** Play account. Rx Fingertip (medicines,
patient records) is a health app and must later go on an **Organization** account (D-U-N-S number), per Google's
developer account policy. Fingertip Pages is a jobs board, not a health app, so it must stay jobs-only: no medicine
screens are linked from /p (the medicine voice assistant is hidden there).

The Android app is a Trusted Web Activity: a thin shell that opens `https://rx-fingertip.lovable.app/p`. Web
updates reach Play users automatically; a new upload is needed only when the shell changes.

## Ready in the repo
| Item | File |
|---|---|
| Web app manifest (name, icons, start `/p`) | `public/apps/pages.webmanifest` (set on /p pages by useAppManifest) |
| Icons 192 / 512 / maskable | `public/icons/pages-*.png` |
| Play icon 512 | `docs/launch/pages-play-icon-512.png` |
| Feature graphic 1024×500 | `docs/launch/pages-feature-graphic-1024x500.png` |
| Bubblewrap config | `docs/launch/pages-twa-manifest.json` (package `com.rxfingertip.pages`) |
| Privacy policy (jobs only) | `https://rx-fingertip.lovable.app/pages-privacy` (`src/lib/pages-legal.ts`) |
| Account deletion | `https://rx-fingertip.lovable.app/delete-account` |

## Owner steps
1. **Play Console**: https://play.google.com/console → Personal account → one-time fee → identity check.
2. **Make the app file** (no computer setup needed): https://www.pwabuilder.com → enter
   `https://rx-fingertip.lovable.app/p` → Package for stores → Android → set:
   - Package ID `com.rxfingertip.pages` (cannot be changed after the first upload)
   - App name `Fingertip Pages`, launcher name `Fingertip Pages`
   - Start URL `/p?source=app`, theme colour `#1F6E60`, background `#F5FCF9`
   - Signing key: **New** → download the zip. Keep the `.keystore` file and its passwords in your own Google
     Drive. Never send them to anyone. Losing them means asking Google to reset the upload key.
   (Alternative with a computer: `bubblewrap update` + `bubblewrap build` using `pages-twa-manifest.json`.)
3. **Create the app** in Play Console: name Fingertip Pages, default language English (India), App, Free.
4. **Testing → Closed testing** → create track → upload the `.aab` → accept Play App Signing.
5. **Setup → App integrity → App signing**: copy the **SHA-256** of the App signing key and of the Upload key and
   give both to Claude (they are not secret). Claude adds them to `public/.well-known/assetlinks.json` (one file for
   every Fingertip app) and publishes, so the app opens without a browser address bar.
6. **Testers**: a list of at least 12 Gmail addresses; share the opt-in link; they install from Play and stay opted
   in for 14 days in a row. Then apply for production.

## Store listing
- **App name (30):** Fingertip Pages
- **Short description (80):** Jobs pages for every trade: post a job, apply in one tap. Telugu and English.
- **Full description (EN):**
  > Fingertip Pages gives every trade its own jobs page, run by a local admin.
  >
  > Employers: post a job by speaking one line, see who applied, call, shortlist or hire.
  > Job seekers: make your card with one spoken sentence, find jobs by voice, apply in one tap, and mark "free today".
  > Page admins: add the roles your page is for, approve members, and forward the page link to WhatsApp groups and status.
  >
  > Your phone number is shared only with the employers you apply to. Employers' numbers are shown only after they shortlist you. Works in Telugu and English.
- **Full description (TE):**
  > ఫింగర్‌టిప్ పేజీలు — ప్రతి వృత్తికి స్థానిక అడ్మిన్ నడిపే ఉద్యోగాల పేజీ. యజమానులు ఒక మాటతో ఉద్యోగం పోస్ట్ చేస్తారు; ఉద్యోగార్థులు ఒక వాక్యంతో కార్డ్ తయారు చేసి, ఒక్క నొక్కుతో దరఖాస్తు చేస్తారు. మీ ఫోన్ నంబర్ మీరు దరఖాస్తు చేసిన యజమానికి మాత్రమే కనిపిస్తుంది.
- **Category:** Business. **Contact email:** the support email. **Privacy policy:** `https://rx-fingertip.lovable.app/pages-privacy`.
- **Screenshots:** take 4–8 phone screenshots on a real page (page list, jobs feed, join card, post a job, admin screen).

## App content forms
- **App access:** "All or some functionality is restricted". Reviewer note: open
  `https://rx-fingertip.lovable.app/p/<WORD>` to see jobs without signing in; to post or apply, sign in with the test
  account (owner creates one with Password sign-in, details entered only inside Play Console).
- **Ads:** No. **Target audience:** 18+. **Content rating:** questionnaire (no violence, user-generated job posts
  moderated by page admins).
- **Health apps declaration:** none (jobs app).
- **Financial features:** none (any fee is paid by UPI outside the app).
- **Data safety:**

| Data type | Collected | Shared | Purpose | Optional? |
|---|---|---|---|---|
| Email address | Yes | No | Account management | Required |
| Name, Phone number | Yes | No* | App functionality | Required to join a page |
| Photos (profile photo, firm logo), Files and docs (experience certificate) | Yes | No* | App functionality | Optional |
| User IDs | Yes | No | Account management | Required |
| Other user-generated content (job posts, card note) | Yes | No* | App functionality | Optional |
| App interactions, Crash logs, Diagnostics (hosting) | Yes | No | Analytics, App functionality | Required |

  *Shown to other users only by the user's own action (applying, posting); Play does not count user-initiated
  transfers as sharing. Encrypted in transit: Yes. Deletion: Yes, at `/delete-account`. Not sold, no ads.

Resume, codes and certificate shipped 27 Nov 2026 (20261127120000_match_resume); keep `src/lib/pages-legal.ts` and this table in step with any change.
