# Rx Fingertip Android pilot APK: download and install

Two test apps are built by GitHub Actions on every change (no store, no signing key needed):

| App | Opens | WhatsApp links it opens | Artifact |
|---|---|---|---|
| **Rx Fingertip** (`com.rxfingertip.app`) | the whole site | `/vault…`, `/go/<code>`, `/rx-desk…` | `rx-fingertip-debug-apk` (workflow "Android test app") |
| **Rx Desk** (`com.rxfingertip.rxdesk`) | Rx Desk | `/rx-desk…`, `/go/<code>` | `rx-desk-debug-apk` (workflow "Rx Desk Android app") |

Both use the same Supabase sign-in and data as the web. Rx Fingertip cannot replace a Play Store copy of the same id (different
signing key); uninstall that first if one is installed.

## Download

1. On a computer signed in to GitHub: repository → **Actions** → "Android test app" (or "Rx Desk Android app") → the newest
   green run for the branch → **Artifacts** → download the zip.
2. Unzip: `app-debug.apk`. Send it to the phone (USB, Google Drive or WhatsApp "Document").

## Install on the phone

1. Tap `app-debug.apk` → Android asks to allow installs from that source (Files / Drive / WhatsApp) → **Allow** → back → **Install**.
2. If Play Protect warns about an unknown developer: **More details → Install anyway** (test build, not from the store).
3. Open **Rx Fingertip** (or **Rx Desk**). Sign in with your test account's email code; inside the app the email code and
   password are shown at once.

## Let WhatsApp links open the app (until the fixed signing key is added)

Settings → Apps → Rx Fingertip → **Open by default** → **Add links** → tick `rx-fingertip.lovable.app` → Add.
(Do the same for Rx Desk if it is installed; if both are, Android asks which one to use.) After the owner adds the
`ANDROID_KEYSTORE_*` secrets and `public/.well-known/assetlinks.json`, this step is no longer needed.

## Phone test checklist (synthetic data only)

1. WhatsApp: send **Hi** to the bot → the list shows **💊 Chemist AI** (needs bot v85 deployed) → tap it → tap **Open Rx Desk** →
   Rx Desk opens in the app, signed in, owner or employee home.
2. Type **chemist**, **medical shop**, **మెడికల్ షాప్**, or send a voice note saying it → same reply.
3. A WhatsApp message with `https://rx-fingertip.lovable.app/vault/documents` → tap → opens in Rx Fingertip.
4. Store → My documents → add a dummy photo and a dummy PDF → close the app from Recents → open again → both listed;
   **View** shows the photo; the PDF opens.
5. Account menu → Add another account → second test account → My documents is empty.
6. Mic buttons (Rx Desk ask box) hear Telugu and English; camera opens from "Bring my shop in".
