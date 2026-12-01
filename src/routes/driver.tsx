import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { DriverScreen } from "@/components/driver/driver-screen";
import { useAppManifest } from "@/components/app-install";

// Driver page (owner, 1 Dec 2026: "the whole screen should turn into driver screen for the driver").
// No site header or footer: the whole phone screen is the driver's screen. The driver gets here from the bot's "స్క్రీన్"
// button (one-time link ?c=…); the device key then stays on the phone. Data: migration 20261201120000_driver_page
// (drv_web_* functions only). Stays open in bot-only mode (lib/bot-only.ts KEPT_SECTIONS; bot chatonly.ts KEPT_PATHS).
export const Route = createFileRoute("/driver")({
  head: () => ({
    meta: [
      { title: "డ్రైవర్ స్క్రీన్" },
      { name: "robots", content: "noindex" },
      { name: "referrer", content: "no-referrer" },
      { name: "theme-color", content: "#e6f4f1" },
    ],
  }),
  component: DriverPage,
});

function DriverPage() {
  useAppManifest("/apps/driver.webmanifest");
  useEffect(() => { document.documentElement.lang = "te"; }, []);
  return <DriverScreen />;
}
