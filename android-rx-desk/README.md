# Rx Desk — Android app (Capacitor)

A separate Android app for chemist owners and staff that opens straight into Rx Desk
(`https://rx-fingertip.lovable.app/rx-desk`). App id `com.rxfingertip.rxdesk`, name "Rx Desk", dark icon.
It installs **next to** the Rx Fingertip app (`com.rxfingertip.app`, `android-shell/`) and never replaces it.

- Screens come from the live site, so screen changes reach phones without a new APK.
- Voice: Android's in-app web view has no browser speech API, so the app carries the phone's own speech recogniser
  (`@capacitor-community/speech-recognition`); `src/lib/native-speech.ts` uses it automatically inside the app.
- Camera (evidence photos, invoice and shortage-book photos) and on-phone ML Kit text reading, as in `android-shell/`.
- No internet: a dark Telugu/English "Try again" page (`www/index.html`).

Build: `.github/workflows/android-rx-desk-apk.yml` builds a **debug test APK** on every push that changes this folder
(artifact `rx-desk-debug-apk`, kept 30 days). Debug APKs install on a phone after allowing "Install unknown apps";
no signing key is needed.

Play Store release (not done): needs a release signing key as repository secrets and a new Play listing for
`com.rxfingertip.rxdesk` in the owner's Google Play Console (USD 25 account already exists for Rx Fingertip, if so no new fee).
The app shows Rx Desk only after the database step (migration `20261204230000_rx_desk_delegation.sql`) is applied and the
web app is published; before that the desk says "not switched on yet".
