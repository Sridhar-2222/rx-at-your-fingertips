import { createFileRoute } from "@tanstack/react-router";
// Driver: where am I right now — read on the phone, opened in Maps or shared from the driver's own WhatsApp.
// Nothing is saved; going online (which sends the location for rides) stays on the driver home.
import { RoleShell } from "@/components/role/role-shell";
import { MyLocation } from "@/components/role/my-location";

export const Route = createFileRoute("/driver_/location")({
  head: () => ({ meta: [{ title: "నా లొకేషన్" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  component: Page,
});

function Page() {
  return <RoleShell role="driver" title={{ te: "నా లొకేషన్", en: "My location" }} guide="నా లొకేషన్ చూడు నొక్కండి. మ్యాప్‌లో చూడవచ్చు లేదా కుటుంబానికి పంపవచ్చు."><MyLocation role="driver" /></RoleShell>;
}
