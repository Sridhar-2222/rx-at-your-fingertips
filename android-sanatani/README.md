# Temple Circles (was "AI for Sanatani", then "Temple Doorway") — Android test app and iPhone set-up (issue #593)

A separate app for devotees, priests and temple committees that opens straight into the temple space
(`https://rx-fingertip.lovable.app/temple/space`). App id `com.rxfingertip.sanatani`, name "Temple Circles", maroon/saffron icon.
It installs **next to** Rx Fingertip (`com.rxfingertip.app`, `android-shell/`) and Rx Desk (`com.rxfingertip.rxdesk`) and never replaces them.
Same sign-in, database and screens as the website: nothing new to host or pay for.

- Screens come from the live site, so changes reach phones without a new APK (after the owner publishes).
- Voice: the phone's own speech recogniser (`@capacitor-community/speech-recognition`), used by `src/lib/native-speech.ts`.
- Permissions asked only when a feature is used: camera (photos/selfies/live), microphone (voice, audio), location (consent-based live location).
- Downloads: the app web view cannot save files by itself, so `src/lib/native-download.ts` hands a permitted file to the
  phone's Share sheet (Save to Files / Drive / WhatsApp) inside the app; normal browsers download as before.
- No internet: a maroon Telugu/English "Try again" page (`www/index.html`).

## Android
`.github/workflows/android-sanatani-apk.yml` builds a **debug test APK** on every push that changes this folder (artifact
`sanatani-debug-apk`, kept 30 days; also runnable by hand: Actions → "AI for Sanatani Android app" → Run workflow).
Install: download the artifact zip on the phone, unzip, open `app-debug.apk`, allow "Install unknown apps". No signing key needed.
Play Store release is a separate owner approval (release key + listing).

## iPhone
1. **Today, free:** open https://rx-fingertip.lovable.app/temple/space in Safari → Share → "Add to Home Screen". The page
   wears `/apps/role-devotee.webmanifest` and sets the iPhone home-screen name and icon (`wearRoleApp` in `src/lib/role-apps.ts`).
2. **Native iPhone app (later, approval gate):** the same `capacitor.config.json` has an `ios` section. On a Mac with Xcode:
   `npm i @capacitor/core@7 @capacitor/cli@7 @capacitor/ios@7 @capacitor-community/speech-recognition@7 && npx cap add ios`,
   then add `NSCameraUsageDescription`, `NSMicrophoneUsageDescription`, `NSSpeechRecognitionUsageDescription`,
   `NSLocationWhenInUseUsageDescription` and `NSPhotoLibraryUsageDescription` to `ios/App/App/Info.plist` (texts in
   `ios-info-plist.xml` here). Installing on iPhones needs an Apple Developer account (USD 99/year) — **not bought**; owner decides.
