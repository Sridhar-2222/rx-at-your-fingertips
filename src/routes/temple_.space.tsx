import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { AddToHome, useAppManifest } from "@/components/app-install";
import { SpaceScreen } from "@/components/temple/space/space-screen";

// Sanatana AI — Temple Space (owner, 2 Dec 2026). Public to view; Pujari/Devotee actions need the Temple Doorway sign-in
// (bot keyword సనాతన sends the one-time link /temple/space?c=…). Stays open in bot-only mode: "/temple" prefix is kept.
export const Route = createFileRoute("/temple_/space")({
  head: () => ({
    meta: [
      { title: "Temple Circles" },
      {
        name: "description",
        content:
          "Live darshan, daily programmes, special programmes, notices and pilgrimage help from your temple.",
      },
      { name: "theme-color", content: "#efe9dd" },
    ],
  }),
  component: SpacePage,
});

// Owner 10 Dec 2026: "download one app onto the screen so I keep updating everything in that" -> installable home-screen
// app (own manifest, opens /temple/space). It is the same site, so every publish reaches it by itself.
function SpacePage() {
  useAppManifest("/apps/role-devotee.webmanifest");
  return (
    <SiteShell brand={{ name: { en: "Temple Circles", te: "Temple Circles" }, to: "/temple/space" }}>
      <SpaceScreen />
      <div className="mx-auto max-w-md px-3 pb-6" style={{ background: "#C9613F" }}>
        <AddToHome />
      </div>
    </SiteShell>
  );
}
