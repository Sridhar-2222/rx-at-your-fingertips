# WhatsApp bot → Android app: App Links (common framework)

Owner, 14 Dec 2026: the bot sends a web link; when the Bharose app for that service is installed, the same link must
open that app at the right screen; when it is not installed, the link opens the website as today.

```
Bot button (https link) ──► app installed and link verified?  ── yes ──► Android app, same page (MainActivity loads the link)
                                         └──────────────────── no ───► website in the phone's browser (unchanged)
```

Android does this with **verified App Links**: an `autoVerify` intent filter in the app, plus the file
`https://<host>/.well-known/assetlinks.json` on the website listing the app's package name and the SHA-256 of the key it
is signed with. All three must match, or Android falls back to the browser (or asks).

## The framework (one script for every app)

- `android-shell/native/patch_manifest.py <android dir> <package> <app>`: run in each APK workflow after
  `npx cap add android`. Takes the app's entry from the `APPS` registry in that file and writes:
  - the intent filter (`autoVerify`, https, that app's host and paths) into AndroidManifest.xml;
  - MainActivity from `MainActivity.java.tmpl`: a link to one of those pages is loaded **inside** the app at that page;
    anything else is left to Capacitor (wa.me, phone calls and other sites leave the app as before).
  - camera/microphone/speech permissions only for apps that use them (`media`).
- **Wrong-app routing is prevented** three ways: the script refuses an app name whose package differs from the
  registry; the intent filter and MainActivity come from the same list so they cannot disagree; each workflow checks the
  built APK claims only its own host (Health Jobs also checks on an emulator that an Rx Fingertip link is not claimed).
- **Back and Home**: a cold start from a link opens the start page and then the linked page, so Back returns to the
  app's home, and Back again leaves the app. A link while the app is open (singleTask) opens in the same app; no second copy.
- **Sign-in is kept**: the web view keeps its cookies and storage between openings. The bot's one-time sign-in links
  (Rx `/go/<code>`, Health Jobs `?wl=`) work inside the app exactly as in the browser.

## Registry (what is built today)

| App | Package | Host | Pages that open it | Bot buttons that use it |
|---|---|---|---|---|
| Rx Fingertip | `com.rxfingertip.app` | rx-fingertip.lovable.app | /vault, /vault/…, /go/…, /rx-desk, /rx-desk/… | Vault, signed-in /go links |
| Rx Desk | `com.rxfingertip.rxdesk` | rx-fingertip.lovable.app | /rx-desk, /rx-desk/…, /go/… | Chemist AI /go links |
| Bharose Health Jobs | `com.rxfingertip.healthjobs` | karimnagar-health-connect.lovable.app | the whole site | HEALTH JOBS: Bharose Jobs, Post a job, one-tap sign-in |

Known overlap (existing, not new): Rx Fingertip and Rx Desk both claim `/go/…` and `/rx-desk` on the same host. With
both installed Android asks which app to use. To be settled by the Rx lane (one owner per path) before the Play release.

## Proposed routes (examples only, NOT active bot commands)

| Bot service | Destination | Status |
|---|---|---|
| HEALTH JOBS | Health Jobs app | built (this file) |
| RESUME | Resume Studio | proposed |
| CHEMIST | Pharma app (Rx Desk) | built for /go and /rx-desk |
| STOCK | Inventory screen | proposed |
| BILLING | Billing screen | proposed |
| TEMPLE | Temple Circles | proposed — Temple lane, owner-gated |
| BUSINESS | Business app | proposed |
| STORE | Bharose Store | proposed |

To add one: give the app its own package, add an `APPS` entry (host + paths it alone owns), run the script in its
workflow, and add its line to that host's `assetlinks.json`. One path, one app.

## What makes links open without asking (needs the owner)

1. **A fixed signing key.** Debug builds get a new key every run, so Android cannot verify them. The workflows already
   sign with the key in the repository secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`,
   `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` when they exist. 17 Dec 2026: the 14 Dec key was lost (never stored);
   a new Bharose key was made (alias `bharose`, SHA-256 FA:33:E0:6A:…:8D:D9:8F). The Health Jobs workflow needs only
   the first two secrets; the owner adds them in GitHub (the session's proxy cannot write Actions secrets). The key stays with the owner; never in
   chat, the repo or a log. Each run prints the SHA-256 in its summary.
2. **assetlinks.json on each host.** Health Jobs: `public/.well-known/assetlinks.json` in the Health Jobs project
   (template below), then Publish. The Health Jobs build copies it to `/.well-known/assetlinks.json` (checked locally
   14 Dec); that the published site serves it as JSON is checked after the first publish. Rx host:
   `docs/launch/assetlinks.template.json`.
3. For a Play Store release, also add Google's app-signing SHA-256 (Play Console → App integrity) to the same list.

Health Jobs `assetlinks.json` (fill in the SHA-256 from the workflow summary):

```json
[
  {
    "relation": ["delegate_permission/common.handle_all_urls"],
    "target": {
      "namespace": "android_app",
      "package_name": "com.rxfingertip.healthjobs",
      "sha256_cert_fingerprints": ["REPLACE_WITH_SIGNING_KEY_SHA256"]
    }
  }
]
```

## Until then (test builds)

On the phone: Settings → Apps → the app → **Open by default** → **Add link** → tick the site. Then WhatsApp links open the app.

## Real-phone test (required; an emulator has no WhatsApp)

1. App installed: tap the bot's HEALTH JOBS → Bharose Jobs button → the app opens at the jobs page, signed in.
2. Press Back → the app's home; Back again → WhatsApp.
3. Tap the button again with the app already open → same app, new page, still signed in.
4. Uninstall the app → the same button opens the website.
5. With Rx Fingertip also installed, a Health Jobs link never opens Rx Fingertip, and a Vault link never opens Health Jobs.
