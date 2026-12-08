import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { ConsultScreen } from "@/components/temple/consult/consult-screen";

// Sanatani AI · Consultations (సంప్రదింపులు), Phase 2. Public to browse; booking, circles and the consultant desk need the
// Temple Doorway sign-in (same device key as /temple/space). Stays open in bot-only mode: the "/temple" prefix is kept.
export const Route = createFileRoute("/temple_/consult")({
  head: () => ({
    meta: [
      { title: "సంప్రదింపులు · Temple Circles Consultations" },
      { name: "description", content: "Vastu, jyotisha, muhurtam, panchangam, rituals, puja, yoga, pilgrimages and more: find a consultant, see services and charges, book." },
      { name: "theme-color", content: "#eef3f1" },
    ],
  }),
  component: () => (
    <SiteShell brand={{ name: { en: "Temple Circles", te: "Temple Circles" }, to: "/temple/space" }}>
      <ConsultScreen />
    </SiteShell>
  ),
});
