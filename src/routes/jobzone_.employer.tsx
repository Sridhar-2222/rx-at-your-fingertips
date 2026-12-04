import { createFileRoute } from "@tanstack/react-router";
// Employer home (WorkIndia feel, purple + orange). Need workers = voice job posting (answers then POST JOB in the
// chat); requests and applicants live in the chat (MY JOBS); staff, attendance and salary are notebooks on this phone.
import { Icon, RoleShell, type Tile } from "@/components/role/role-shell";
import { Person } from "@/components/role/art";
import { THEMES, chatLink } from "@/lib/role-shell";

export const Route = createFileRoute("/jobzone_/employer")({
  head: () => ({ meta: [{ title: "పనివారు కావాలి" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }, { name: "theme-color", content: "#4b1f78" }] }),
  component: Page,
});
function Page() {
  const th = THEMES.employer;
  const hero = (
    <div className="flex items-center gap-3">
      <Person gesture="handshake" className="h-24 w-24 flex-none" shirt={th.accent} skin="#d9a477" />
      <a href="/jobzone/post" className="flex min-h-20 flex-1 flex-col items-center justify-center rounded-2xl text-xl font-bold leading-tight" style={{ background: th.accent, color: th.accentText }}>
        <span>పనివారు కావాలి</span><span className="text-sm font-semibold">Need workers · say the job</span>
      </a>
    </div>
  );
  const tiles: Tile[] = [
    { te: "మాటతో ఉద్యోగం పెట్టు", en: "Voice job posting", icon: <Icon name="mic" />, href: "/jobzone/post", big: true },
    { te: "నా అభ్యర్థనలు", en: "My requests", icon: <Icon name="brief" />, href: chatLink("MY JOBS"), where: "chat", color: th.second },
    { te: "పనివారిని వెతుకు", en: "Find workers", icon: <Icon name="search" />, href: chatLink("MY JOBS"), where: "chat", color: th.second },
    { te: "నా సిబ్బంది", en: "My staff", icon: <Icon name="friends" />, href: "/jobzone/staff", where: "phone" },
    { te: "హాజరు", en: "Attendance", icon: <Icon name="calendar" />, href: "/jobzone/attendance", where: "phone" },
    { te: "జీతం లెక్కలు", en: "Salary records", icon: <Icon name="rupee" />, href: "/jobzone/salary", where: "phone", big: true },
  ];
  return <RoleShell role="employer" homeHere title={{ te: "పనివారు కావాలి", en: "Employer" }} hero={hero} tiles={tiles}
    guide="పనివారు కావాలి నొక్కి, పని, ఊరు, జీతం చెప్పండి. WhatsApp లో పోస్ట్ అవుతుంది. దరఖాస్తులు WhatsApp లో వస్తాయి." />;
}
