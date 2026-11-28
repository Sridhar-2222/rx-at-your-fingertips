import { createFileRoute, redirect } from "@tanstack/react-router";

// Five apps (owner, 25 Nov 2026; docs/PLAN-5-APPS.md step 2): the old "all separate apps" list is hidden;
// "/" now shows the five apps. Old links land there.
export const Route = createFileRoute("/apps")({
  beforeLoad: () => {
    throw redirect({ to: "/", replace: true });
  },
});
