# Bharose Health Jobs — Android app

A thin Android shell (Capacitor 7) that opens the published Bharose Health Jobs site:
`https://karimnagar-health-connect.lovable.app/?source=android`.

- App id `com.rxfingertip.healthjobs` — installs next to Rx Fingertip, Rx Desk and AI for Sanatani; never replaces them.
- The app shows **whatever is published** in Lovable. Publish → Update first, then the app shows the new build. No new APK is needed for site changes.
- WhatsApp buttons (`wa.me`) and phone-call buttons leave the app and open WhatsApp / the dialer, as on a phone browser.
- **WhatsApp links open the app** (App Links): any `https://karimnagar-health-connect.lovable.app/…` link (the bot's
  Health Jobs buttons, one-tap sign-in included) opens inside this app at that page; not installed → the website.
  Common framework and the steps to make it work without asking: `docs/launch/ANDROID-APP-LINKS.md`. Until the fixed
  signing key and assetlinks.json exist: Settings → Apps → Bharose Health Jobs → Open by default → Add link.
- `www/index.html` is only an offline fallback page.
- Icon and splash come from `assets/` (teal #0F766E, the site's own icon).

## Build

GitHub Actions workflow **Bharose Health Jobs Android app** (`.github/workflows/android-health-jobs-apk.yml`)
builds a debug APK on every push that touches this folder, or on demand. Download the
`health-jobs-debug-apk` artifact from the run.

## Install (test phones)

Copy the APK to the phone, open it, allow **Install unknown apps** for the file manager / browser when Android asks.

## Not done (needs owner approval)

A Play Store release needs a release signing key, a store listing, and a Google Play developer account (paid). Not started.
If the web address changes, update `server.url` and `allowNavigation` in `capacitor.config.json`.
