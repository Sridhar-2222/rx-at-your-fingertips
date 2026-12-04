import { createFileRoute } from "@tanstack/react-router";
// Driver help: emergency numbers, ride help in the chat, and the five steps of a ride.
import { RoleShell } from "@/components/role/role-shell";
import { chatLink } from "@/lib/role-shell";
export const Route = createFileRoute("/driver_/help")({
  head: () => ({ meta: [{ title: "డ్రైవర్ సహాయం" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  component: Page,
});
const call = "flex min-h-16 items-center justify-center rounded-2xl text-xl font-bold";
function Page() {
  return (
    <RoleShell role="driver" title={{ te: "డ్రైవర్ సహాయం", en: "Driver help" }} guide="అత్యవసరమైతే 112 కి కాల్ చేయండి. రైడ్ సమస్యకు WhatsApp లో డ్రైవర్ అని పంపండి.">
      <a href="tel:112" className={call} style={{ background: "#e2554b", color: "#fff" }}>అత్యవసరం 112 · Emergency</a>
      <a href="tel:108" className={call} style={{ background: "#fff1ef", color: "#9e2a21" }}>అంబులెన్స్ 108 · Ambulance</a>
      <a href={chatLink("DRIVER")} className={call} style={{ background: "#25a35a", color: "#fff" }}>రైడ్ సహాయం WhatsApp లో · Ride help in chat</a>
      <section className="space-y-2 rounded-3xl bg-white p-4 text-lg">
        <p className="font-bold">ఎలా పని చేస్తుంది · How it works</p>
        <ol className="list-decimal space-y-1 pl-6">
          <li>"ప్రయాణికుల కోసం సిద్ధం" నొక్కండి · Tap Ready</li>
          <li>రైడ్ వస్తే "అంగీకరించు" · Accept the ride</li>
          <li>పికప్ దగ్గర "చేరుకున్నాను" · Arrived</li>
          <li>ప్రయాణికుడి PIN ఇచ్చి మొదలు · Enter PIN, start</li>
          <li>దిగగానే "పూర్తయింది" · Done</li>
        </ol>
      </section>
    </RoleShell>
  );
}
