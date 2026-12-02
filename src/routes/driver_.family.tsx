import { createFileRoute } from "@tanstack/react-router";
// Driver: own photo and family photo, private, on this phone only (components/driver/travel-personal.tsx).
import { RoleShell } from "@/components/role/role-shell";
import { TravelPersonal } from "@/components/driver/travel-personal";
export const Route = createFileRoute("/driver_/family")({
  head: () => ({ meta: [{ title: "కుటుంబ ఫోటోలు" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  component: Page,
});
function Page() {
  return <RoleShell role="driver" title={{ te: "కుటుంబ ఫోటోలు", en: "Family photos" }} guide="మీ ఫోటో, కుటుంబ ఫోటో ఈ ఫోన్‌లోనే దాచుకోండి."><TravelPersonal role="driver" /></RoleShell>;
}
