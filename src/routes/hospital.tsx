import { createFileRoute } from "@tanstack/react-router";
import { VerticalApp } from "@/components/vertical-app";
import { verticalBlurb, verticalName } from "@/lib/verticals";

// The separate hospital app (owner, 8 Nov 2026): a forwardable link with its own name and home-screen install.
export const Route = createFileRoute("/hospital")({
  head: () => ({
    meta: [
      { title: verticalName.hospital.en },
      { name: "description", content: verticalBlurb.hospital.en },
      { property: "og:title", content: verticalName.hospital.en },
      { property: "og:description", content: verticalBlurb.hospital.en },
    ],
  }),
  component: () => <VerticalApp v="hospital" />,
});
