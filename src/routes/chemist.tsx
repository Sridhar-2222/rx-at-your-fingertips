import { createFileRoute } from "@tanstack/react-router";
import { VerticalApp } from "@/components/vertical-app";
import { verticalBlurb, verticalName } from "@/lib/verticals";

// The separate chemist app (owner, 8 Nov 2026): a forwardable link with its own name and home-screen install.
export const Route = createFileRoute("/chemist")({
  head: () => ({
    meta: [
      { title: verticalName.chemist.en },
      { name: "description", content: verticalBlurb.chemist.en },
      { property: "og:title", content: verticalName.chemist.en },
      { property: "og:description", content: verticalBlurb.chemist.en },
    ],
  }),
  component: () => <VerticalApp v="chemist" />,
});
