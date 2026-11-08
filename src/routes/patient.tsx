import { createFileRoute } from "@tanstack/react-router";
import { VerticalApp } from "@/components/vertical-app";
import { verticalBlurb, verticalName } from "@/lib/verticals";

// The separate patient app (owner, 8 Nov 2026): a forwardable link with its own name and home-screen install.
export const Route = createFileRoute("/patient")({
  head: () => ({
    meta: [
      { title: verticalName.patient.en },
      { name: "description", content: verticalBlurb.patient.en },
      { property: "og:title", content: verticalName.patient.en },
      { property: "og:description", content: verticalBlurb.patient.en },
    ],
  }),
  component: () => <VerticalApp v="patient" />,
});
