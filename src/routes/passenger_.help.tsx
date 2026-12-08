import { createFileRoute } from "@tanstack/react-router";
// Passenger emergency help: national emergency 112, ambulance 108, women helpline 181, and ride help in the chat.
import { RoleShell } from "@/components/role/role-shell";
import { chatLink } from "@/lib/role-shell";

export const Route = createFileRoute("/passenger_/help")({
  head: () => ({ meta: [{ title: "అత్యవసర సహాయం" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  component: Page,
});
const call = "flex min-h-16 items-center justify-center rounded-2xl text-xl font-bold";
function Page() {
  return (
    <RoleShell role="passenger" title={{ te: "అత్యవసర సహాయం", en: "Emergency help" }} guide="ప్రమాదంలో ఉంటే 112 కి కాల్ చేయండి.">
      <a href="tel:112" className={call} style={{ background: "#e2554b", color: "#fff" }}>అత్యవసరం 112 · Emergency</a>
      <a href="tel:108" className={call} style={{ background: "#fff1ef", color: "#9e2a21" }}>అంబులెన్స్ 108 · Ambulance</a>
      <a href="tel:181" className={call} style={{ background: "#f3e8ff", color: "#5b21b6" }}>మహిళా సహాయం 181 · Women helpline</a>
      <a href="/passenger/share" className={call} style={{ background: "#19c3b8", color: "#062b33" }}>కుటుంబానికి ప్రయాణం షేర్ · Share journey</a>
      <a href={chatLink("AUTO")} className={call} style={{ background: "#25a35a", color: "#fff" }}>రైడ్ సమస్య WhatsApp లో · Ride problem in chat</a>
    </RoleShell>
  );
}
