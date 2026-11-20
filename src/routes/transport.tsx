import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { AddToHome, useAppManifest } from "@/components/app-install";
import { TransportContent } from "@/components/transport-content";
import { useLang } from "@/lib/i18n";
import { shareText } from "@/lib/share-text";
import { sideUi as u } from "@/lib/care-listings";
import { Share2 } from "lucide-react";

// Rx Transport: its own link and home-screen app (owner, 20 Nov 2026). Public, no sign-in; Call buttons only.
const BRAND = { name: { en: "Rx Transport", te: "Rx రవాణా" }, to: "/transport" as const };

export const Route = createFileRoute("/transport")({
  head: () => ({
    meta: [
      { title: "Rx Transport — village autos, goods vehicles, ambulance" },
      { name: "description", content: "Village autos with routes and timings, heavy and goods vehicles, 108 ambulance and hospital emergency numbers. Telugu and English." },
      { property: "og:title", content: "Rx Transport" },
      { property: "og:description", content: "Village autos, goods vehicles, ambulance and hospital numbers in one place." },
      { property: "og:type", content: "website" },
    ],
  }),
  component: TransportPage,
});

function TransportPage() {
  const { t, lang } = useLang();
  useAppManifest("/apps/transport.webmanifest");
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const forward = lang === "te"
    ? `Rx రవాణా: గ్రామ ఆటోలు, సరుకు వాహనాలు, 108, ఆసుపత్రి నంబర్లు — ${origin}/transport`
    : `Rx Transport: village autos, goods vehicles, 108 and hospital numbers — ${origin}/transport`;
  return (
    <SiteShell brand={BRAND}>
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-6">
        <h1 className="font-display text-4xl font-semibold">{t(u.title)}</h1>
        <TransportContent />
        <AddToHome />
        <button type="button" onClick={() => void shareText(forward)}
          className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 text-lg font-bold text-white">
          <Share2 aria-hidden className="h-5 w-5" /> {lang === "te" ? "WhatsAppలో పంపండి" : "Send on WhatsApp"}
        </button>
      </div>
    </SiteShell>
  );
}
