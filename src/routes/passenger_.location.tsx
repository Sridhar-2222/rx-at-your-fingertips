import { createFileRoute } from "@tanstack/react-router";
// Passenger: where am I now (read on tap, never saved).
import { RoleShell } from "@/components/role/role-shell";
import { MyLocation } from "@/components/role/my-location";

export const Route = createFileRoute("/passenger_/location")({
  head: () => ({ meta: [{ title: "నా లొకేషన్" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  component: Page,
});
function Page() {
  return <RoleShell role="passenger" title={{ te: "నా లొకేషన్", en: "My location" }} guide="నా లొకేషన్ చూడు నొక్కండి."><MyLocation role="passenger" /></RoleShell>;
}
