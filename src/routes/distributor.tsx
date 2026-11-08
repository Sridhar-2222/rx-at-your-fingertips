import { createFileRoute } from "@tanstack/react-router";
import { VerticalApp } from "@/components/vertical-app";
import { verticalBlurb, verticalName } from "@/lib/verticals";

// The separate distributor app (owner, 8 Nov 2026): a forwardable link with its own name and home-screen install.
export const Route = createFileRoute("/distributor")({
  head: () => ({
    meta: [
      { title: verticalName.distributor.en },
      { name: "description", content: verticalBlurb.distributor.en },
      { property: "og:title", content: verticalName.distributor.en },
      { property: "og:description", content: verticalBlurb.distributor.en },
    ],
  }),
  component: () => <VerticalApp v="distributor" />,
});
