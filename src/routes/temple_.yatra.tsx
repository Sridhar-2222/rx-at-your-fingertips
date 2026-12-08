import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { YatraPage } from "@/components/temple/open/open-pages";

// Sanatani AI · open page: pilgrimage help (owner, 8 Dec 2026). No sign-in to open; sending a request needs the
// WhatsApp sign-in (Temple Doorway device key). Stays open in bot-only mode: the "/temple" prefix is kept.
export const Route = createFileRoute("/temple_/yatra")({
  head: () => ({
    meta: [
      { title: "తీర్థయాత్రల సహాయం · Temple Circles" },
      { name: "description", content: "Plan a pilgrimage, see temples near you and ask for help from the temple's Pujari or the Temple Circles help team." },
      { name: "theme-color", content: "#f4f6ef" },
    ],
  }),
  component: () => (
    <SiteShell brand={{ name: { en: "Temple Circles", te: "Temple Circles" }, to: "/temple/space" }}>
      <YatraPage />
    </SiteShell>
  ),
});
