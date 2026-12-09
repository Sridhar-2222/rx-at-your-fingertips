import { createFileRoute, redirect } from "@tanstack/react-router";
import { RoleNav } from "@/components/role/role-shell";
import { SiteShell } from "@/components/site-shell";
import { TempleScreen } from "@/components/temple/temple-screen";
import { MAIN_SUPABASE } from "@/lib/vault-app";
import { legacyTempleTarget } from "@/lib/temple-entry";

// Temple Doorway screen (owner, 30 Nov 2026: "temple is going to be the screen work … make very devotee lovable").
// Public to browse; praying, blessings, sharing and My Temple Store need the one-time WhatsApp sign-in (?c=…).
// Data: migrations 20261130130745_temple_doorway + 20261130141821_temple_screen (temple_web_* functions only).
// Stays open in bot-only mode (lib/bot-only.ts KEPT_SECTIONS); the bot's chat-only filter keeps /temple links.
export const Route = createFileRoute("/temple")({
  // W1 (entry fix, supervisor #2): old Temple Doorway addresses from the bot (/temple?p=1, ?tab=nitya, bare /temple)
  // open Temple Circles; event, card, temple, store and share links stay here. ?legacy=1 keeps the old screen.
  beforeLoad: ({ location }) => {
    const to = legacyTempleTarget(location.searchStr ?? "");
    if (to) throw redirect({ href: to, replace: true });
  },
  // v51: a forwarded decorated page (?d=<share token>) shows its card picture in the WhatsApp link preview.
  head: ({ match }) => {
    const d = String((match as { search?: Record<string, unknown> }).search?.["d"] ?? "");
    const card = /^[0-9a-f]{32,64}$/.test(d)
      ? `${MAIN_SUPABASE.url}/functions/v1/temple-card?t=${d}&card=1`
      : null;
    return {
      meta: [
        ...(card
          ? [
              { property: "og:image", content: card },
              { property: "og:title", content: "🛕 Temple Circles" },
              { name: "twitter:card", content: "summary_large_image" },
            ]
          : []),
        { title: "Temple Circles — Fingertip" },
        {
          name: "description",
          content:
            "Live darshan, family poojas and blessings from temples near you. Temple timings, festivals and directions.",
        },
        { name: "theme-color", content: "#fff4e6" },
      ],
    };
  },
  component: TemplePage,
});

function TemplePage() {
  return (
    <SiteShell>
      <main className="min-h-screen bg-gradient-to-b from-amber-50 via-orange-50/60 to-rose-50/70 px-4 py-4 text-stone-800">
        <div className="mx-auto max-w-2xl">
          <div className="-mx-4 -mt-4 mb-3"><RoleNav role="devotee" /></div>
          <TempleScreen />
        </div>
      </main>
    </SiteShell>
  );
}
