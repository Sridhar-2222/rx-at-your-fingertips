import { createFileRoute } from "@tanstack/react-router";
// Driver: rides finished on this screen (logged by driver-screen.tsx on "done"), kept only on this phone.
import { RoleShell } from "@/components/role/role-shell";
import { TripsLog } from "@/components/role/books";
export const Route = createFileRoute("/driver_/trips")({
  head: () => ({ meta: [{ title: "నా ట్రిప్పులు" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  component: Page,
});
function Page() {
  return <RoleShell role="driver" title={{ te: "నా ట్రిప్పులు", en: "My trips" }} guide="ఈ స్క్రీన్‌లో పూర్తి చేసిన రైడ్లు ఇక్కడ ఉంటాయి."><TripsLog /></RoleShell>;
}
