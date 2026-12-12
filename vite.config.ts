// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { publicSupabaseDefines } from "./config/public-supabase";

export default defineConfig({
  // Explicit public values survive deployments that have no VITE_* secret injection.
  // Public pilot switch is committed here so preview and future published builds agree.
  // No server credentials enter the bundle.
  vite: { define: {
    ...publicSupabaseDefines(process.env),
    "import.meta.env.VITE_PILOT_DEVICE_ACCESS": JSON.stringify("disabled"), // pilot codes retired 7 Nov 2026: email OTP sign-in
    // Temple discovery preview (#780): OFF unless the build is made with VITE_TEMPLE_DISCOVERY_PREVIEW=on, so staged data never ships.
    "import.meta.env.VITE_TEMPLE_DISCOVERY_PREVIEW": JSON.stringify(process.env["VITE_TEMPLE_DISCOVERY_PREVIEW"] === "on" ? "on" : "off"),
  } },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
