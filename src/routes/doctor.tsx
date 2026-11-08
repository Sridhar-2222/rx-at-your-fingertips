import { createFileRoute } from "@tanstack/react-router";
import { VerticalApp } from "@/components/vertical-app";
import { verticalBlurb, verticalName } from "@/lib/verticals";

// The separate doctor app (owner, 8 Nov 2026): a forwardable link with its own name and home-screen install.
export const Route = createFileRoute("/doctor")({
  head: () => ({
    meta: [
      { title: verticalName.doctor.en },
      { name: "description", content: verticalBlurb.doctor.en },
      { property: "og:title", content: verticalName.doctor.en },
      { property: "og:description", content: verticalBlurb.doctor.en },
    ],
  }),
  component: () => <VerticalApp v="doctor" />,
});
