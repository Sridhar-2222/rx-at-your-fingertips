import type { CapacitorConfig } from "@capacitor/cli";

const hostedUrl = process.env.CAP_SERVER_URL?.trim();

const config: CapacitorConfig = {
  appId: "com.sridhar.rxatyourfingertips",
  appName: "Rx At Your Fingertips",
  // This app uses SSR routes, so the Android shell loads the deployed app URL.
  // The local shell is an explicit fallback that prevents packaging a misleading
  // partial SSR build as if it were a complete offline app.
  webDir: "android-shell",
  server: hostedUrl
    ? {
        // The Android shell must load the deployed SSR app for auth and server routes.
        url: hostedUrl,
        cleartext: false,
      }
    : undefined,
  android: {
    backgroundColor: "#ffffff",
  },
};

export default config;
