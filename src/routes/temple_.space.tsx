import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { SpaceScreen } from "@/components/temple/space/space-screen";

// Sanatana AI — Temple Space (owner, 2 Dec 2026). Public to view; Pujari/Devotee actions need the Temple Doorway sign-in
// (bot keyword సనాతన sends the one-time link /temple/space?c=…). Stays open in bot-only mode: "/temple" prefix is kept.
export const Route = createFileRoute("/temple_/space")({
  head: () => ({
    meta: [
      { title: "Sanatana AI — Temple Space · సనాతన" },
      {
        name: "description",
        content:
          "Live darshan, daily programmes, special programmes, notices and pilgrimage help from your temple.",
      },
      { name: "theme-color", content: "#fff4e6" },
    ],
  }),
  component: () => (
    <SiteShell brand={{ name: { en: "Bharose AI", te: "భరోసే AI" }, to: "/temple/space" }}>
      <SpaceScreen />
    </SiteShell>
  ),
});
