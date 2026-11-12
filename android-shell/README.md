# Android app shell (Capacitor)

A real Android app around the same Rx Fingertip screens. It opens the live site (see `server.url` in
`capacitor.config.json`), so screen changes reach phones without a Play Store update. Native features
(on-phone ML Kit label reading, background re-upload) are added here step by step.

The Android project is generated in CI (`.github/workflows/android-apk.yml`); nothing here touches the web app build.
- Every push that changes `android-shell/` builds a **debug test APK** (artifact `rx-fingertip-debug-apk`) that can be
  installed on a phone for testing. No signing key is needed for this.
- A Play Store release build needs the existing upload key as repository secrets
  (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`) — not added yet.

`appId` is `com.rxfingertip.app`, the same as the current Play listing, so it can replace that app when signed with the same key.
