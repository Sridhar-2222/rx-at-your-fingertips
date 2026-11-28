import { createFileRoute, redirect } from "@tanstack/react-router";
import { oldAppHome } from "@/lib/five-apps";

// Five apps (owner, 25 Nov 2026; docs/PLAN-5-APPS.md step 2): role pages are hidden; old links open the right app.
export const Route = createFileRoute("/roles/$role")({
  beforeLoad: ({ params }) => {
    throw redirect({ to: oldAppHome(params.role), replace: true });
  },
});
