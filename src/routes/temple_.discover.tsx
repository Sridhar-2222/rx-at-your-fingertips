import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { SiteShell } from "@/components/site-shell";
import { DiscoveryClosed } from "@/components/temple/discover-closed";

// Temple discovery (supervisor job #TEMPLE-DISCOVERY-20261212): STAGED, unverified data. Preview gate, default OFF:
// unless a build sets VITE_TEMPLE_DISCOVERY_PREVIEW=on (vite.config.ts), the branch below is a constant false, the list
// module is never imported and its data is not in the bundle (scripts/discovery-gate-check.sh checks the built files).
const PREVIEW = import.meta.env.VITE_TEMPLE_DISCOVERY_PREVIEW === "on";
const DiscoverPage = PREVIEW ? lazy(() => import("@/components/temple/discover").then((m) => ({ default: m.DiscoverPage }))) : null;

export const Route = createFileRoute("/temple_/discover")({
  head: () => ({
    meta: [
      { title: "తీర్థయాత్రల జాబితా · Temple Circles" },
      { name: "robots", content: "noindex" },
      { name: "theme-color", content: "#f4f6ef" },
    ],
  }),
  component: () => (
    <SiteShell brand={{ name: { en: "Temple Circles", te: "Temple Circles" }, to: "/temple/space" }}>
      {DiscoverPage ? <Suspense fallback={null}><DiscoverPage /></Suspense> : <DiscoveryClosed />}
    </SiteShell>
  ),
});
