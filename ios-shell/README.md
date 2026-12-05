# Rx Fingertip for iPhone (Capacitor shell)

The same Rx Fingertip pages, sign-in and Supabase data as the web and the Android app (`android-shell/`). The app opens the
live site (`https://rx-fingertip.lovable.app`), so page changes reach the phone without rebuilding. The Xcode project in
`ios/App/App.xcodeproj` is committed whole (Swift Package Manager, no CocoaPods, no Node needed on the Mac).

- App name **Rx Fingertip**, bundle id `com.rxfingertip.app` (change it in Xcode if Apple says it is taken, e.g.
  `com.rxfingertip.app.yourname`).
- Camera, microphone, speech and photo permissions are asked with plain wording (Info.plist).
- Links: `rxfingertip://open?p=/vault/saved` (or `/vault`, `/go/<code>`, `/rx-desk`) opens that page inside the app — works
  with a free Apple ID. `https://rx-fingertip.lovable.app/vault…` links from WhatsApp open the app only with **universal
  links**, which need the paid Apple Developer Program (Associated Domains). Not set up: needs the owner's approval for the
  expense. Without it, a WhatsApp link opens in Safari; the person can still open the app and sign in there.
- Phone speech inside the app: Android uses a native plugin; that plugin has no Swift Package version, so the iPhone app
  relies on the web page's own speech support. Check the mic buttons on the phone.

## Install on your own iPhone from your MacBook (free Apple ID, no membership)

1. Install **Xcode** from the Mac App Store (free). Open it once and let it install its components.
2. Get the code: `git clone https://github.com/Sridhar-2222/rx-at-your-fingertips.git` (or GitHub Desktop), branch with this
   folder (after merge: `main`).
3. In Finder open `rx-at-your-fingertips/ios-shell/ios/App/App.xcodeproj` (double-click). Wait until Xcode finishes
   "Resolving Package Graph" (it downloads Capacitor from GitHub once).
4. Xcode → **Settings… → Accounts → +** → Apple ID → sign in with your own Apple ID. It shows a "Personal Team".
5. In the left column click the blue **App** project → under TARGETS click **App** → **Signing & Capabilities**:
   - tick **Automatically manage signing**;
   - **Team**: choose "*Your Name* (Personal Team)";
   - if it says the bundle identifier is not available, change **Bundle Identifier** to `com.rxfingertip.app.<yourname>`.
6. Plug the iPhone into the Mac with a cable. On the iPhone tap **Trust This Computer**.
7. On the iPhone (iOS 16 or later): **Settings → Privacy & Security → Developer Mode → On**, restart, confirm.
8. In Xcode's top bar choose your iPhone as the run destination, then press **▶ Run** (⌘R).
9. First time only, on the iPhone: **Settings → General → VPN & Device Management → Developer App → your Apple ID →
   Trust**. Then open **Rx Fingertip** from the home screen.

Free Apple ID limits (Apple's rules): the app keeps working for **7 days**, then press ▶ Run again with the phone
connected; at most 3 such apps per phone. No TestFlight, no App Store.

## What to test on the iPhone

1. Open the app → sign in with your test account's email one-time code (email code / password are shown at once inside
   the app).
2. Fingertip Store → My documents → add a dummy photo and a dummy PDF (synthetic only). Close the app fully (swipe up),
   open it again → both are still listed and open.
3. Sign out → sign in with a second test account → the first account's documents are NOT listed.
4. In Safari type `rxfingertip://open?p=/vault/saved` → "Open in Rx Fingertip?" → Open → the Store page opens in the app.
5. Mic buttons on Rx Desk / Store: do they hear you?

## Checks done without a Mac

`.github/workflows/ios-shell.yml` builds this project for the iOS Simulator without signing and opens the
`rxfingertip://` Vault and Rx Desk links in the simulator, keeping screenshots (artifact `iphone-simulator-screens`).
A simulator is not a phone: signing, camera, mic and real installation still need the steps above.
