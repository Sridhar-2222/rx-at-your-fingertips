# Android wrapper

Rx At Your Fingertips is a TanStack Start SSR web app. The Android project is a Capacitor shell around the deployed HTTPS app; it is not an offline conversion of the SSR output.

## Configure the app URL

Before syncing a test or release build, set the approved deployed URL in the shell environment:

```bash
CAP_SERVER_URL=https://your-approved-rx-domain.example bun run android:sync
```

`CAP_SERVER_URL` must be HTTPS. Do not commit a real environment-specific URL or credentials.

If `CAP_SERVER_URL` is omitted, the wrapper intentionally keeps a local explanatory fallback page. This prevents generating an APK that appears complete but cannot perform sign-in or server-backed routes.

## Local development commands

```bash
bun run android:add       # one-time native project generation
bun run android:sync      # copy the configured shell and plugins
bun run android:open      # open Android Studio (requires a desktop)
bun run android:run       # install/run on an attached emulator/device
```

## APK gate

An APK should be generated only after:

1. The merged web app is deployed at an approved HTTPS URL.
2. Sign-in and the core chemist flows work in a mobile browser.
3. `CAP_SERVER_URL` is configured and `bun run android:sync` completes.
4. Android SDK, build-tools, and a JDK are installed on the build machine.
5. The debug APK is installed and tested on the owner's phone.

A debug APK is for direct phone testing. A Google Play release should use a separately protected signing keystore and an Android App Bundle (`.aab`), not a debug APK. Keystores, passwords, and tokens must never be committed.
