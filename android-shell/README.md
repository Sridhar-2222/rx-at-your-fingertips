# Android app shell (Capacitor)

A real Android app around the same Rx Fingertip screens. It opens the live site (see `server.url` in
`capacitor.config.json`), so screen changes reach phones without a Play Store update. Native features are added here step by step:
- **On-phone ML Kit text reading** (`@pantrist/capacitor-plugin-ml-kit-text-recognition`). The web code uses it through
  `src/lib/native-ocr.ts` for product label photos when running inside this app, instead of Tesseract.
- **Phone speech** (`@capacitor-community/speech-recognition`, used by `src/lib/native-speech.ts`): Android's in-app web view
  has no browser speech API, so the mic buttons use the phone's own recogniser (RECORD_AUDIO asked on first use).
- **WhatsApp links open the app** (5 Dec 2026): `native/patch_manifest.py` adds an `autoVerify` intent filter for
  `https://rx-fingertip.lovable.app/vault`, `/vault/…` and `/go/<code>`; `native/MainActivity.java` points the web view at that
  exact link (cold start or already open), so the one-time bot sign-in and the Vault run inside the app.
  Android opens such links without asking only when `https://rx-fingertip.lovable.app/.well-known/assetlinks.json` lists the
  SHA-256 of the key that signed the APK. Until then: Settings → Apps → Rx Fingertip → Open by default → Add links.
- Background re-upload: not yet.

The Android project is generated in CI (`.github/workflows/android-apk.yml`); nothing here touches the web app build.
- Every push that changes `android-shell/` builds a **debug test APK** (artifact `rx-fingertip-debug-apk`) that can be
  installed on a phone for testing. No signing key is needed for this.
- With the repository secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`
  (the owner's key, never in chat) the APK is signed with that fixed key; the run summary prints its SHA-256 for
  `public/.well-known/assetlinks.json`. Without them each run signs with a fresh debug key. Not added yet.

`appId` is `com.rxfingertip.app`, the same as the current Play listing, so it can replace that app when signed with the same key.
