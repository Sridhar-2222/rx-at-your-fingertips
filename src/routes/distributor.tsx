import { createFileRoute, redirect } from "@tanstack/react-router";
import { oldAppHome } from "@/lib/five-apps";

// Five apps (owner, 25 Nov 2026; docs/PLAN-5-APPS.md step 2): the separate distributor app is hidden. Old links and
// home-screen icons open the right one of the five apps. The old page (components/vertical-app.tsx) is kept, not deleted.
export const Route = createFileRoute("/distributor")({
  beforeLoad: () => {
    throw redirect({ to: oldAppHome("distributor"), replace: true });
  },
});
