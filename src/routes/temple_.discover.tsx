import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { DiscoverPage } from "@/components/temple/discover";

// Temple discovery slice 1 (supervisor job #TEMPLE-DISCOVERY-20261212, source only, staged data). Open page like /temple/yatra;
// the "/temple" prefix stays open in bot-only mode. Nothing is saved and no sign-in is needed to read the list.
export const Route = createFileRoute("/temple_/discover")({
  head: () => ({
    meta: [
      { title: "తీర్థయాత్రల జాబితా · Temple Circles" },
      { name: "description", content: "Jyotirlingas and Pancharamas with state and district, map and route actions. Draft list under review." },
      { name: "theme-color", content: "#f4f6ef" },
    ],
  }),
  component: () => (
    <SiteShell brand={{ name: { en: "Temple Circles", te: "Temple Circles" }, to: "/temple/space" }}>
      <DiscoverPage />
    </SiteShell>
  ),
});
