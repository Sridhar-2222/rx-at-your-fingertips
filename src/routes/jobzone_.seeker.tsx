import { createFileRoute } from "@tanstack/react-router";
// Job seeker home (Apna/Duolingo feel, dark green + lime). "Ready for work" opens the job card in the chat (JOBS);
// nearby jobs, skills, earnings and games work on this page; friends get an invite from the seeker's own phone.
// 6 Dec 2026 (launch audit): the Learn & Teach tile is named for what it opens (classes and teachers), not "New opportunities".
import { Icon, RoleShell, type Tile } from "@/components/role/role-shell";
import { Person } from "@/components/role/art";
import { THEMES, chatLink } from "@/lib/role-shell";

export const Route = createFileRoute("/jobzone_/seeker")({
  head: () => ({ meta: [{ title: "ఉద్యోగం కావాలి" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }, { name: "theme-color", content: "#0f4d32" }] }),
  component: Page,
});
async function invite() {
  const text = `ఉద్యోగాలు ఇక్కడ చూడండి · See jobs here: ${window.location.origin}/jobzone/seeker`;
  try { if (navigator.share) await navigator.share({ text }); else window.location.href = `https://wa.me/?text=${encodeURIComponent(text)}`; } catch { /* cancelled */ }
}
function Page() {
  const th = THEMES.seeker;
  const hero = (
    <div className="flex items-center gap-3">
      <Person gesture="thumbs" className="h-24 w-24 flex-none" shirt={th.accent} />
      <a href={chatLink("JOBS")} className="flex min-h-20 flex-1 flex-col items-center justify-center rounded-2xl text-xl font-bold leading-tight" style={{ background: th.accent, color: th.accentText }}>
        <span>పనికి సిద్ధం</span><span className="text-sm font-semibold">Ready for work · job card in WhatsApp</span>
      </a>
    </div>
  );
  const tiles: Tile[] = [
    { te: "దగ్గర్లో ఉద్యోగాలు", en: "Nearby jobs", icon: <Icon name="search" />, href: "/jobzone/jobs", big: true },
    { te: "నా నైపుణ్యాలు", en: "My skills", icon: <Icon name="tools" />, href: "/jobzone/skills", where: "phone" },
    { te: "నా ప్రొఫైల్", en: "My profile", icon: <Icon name="user" />, href: chatLink("EDIT RESUME"), where: "chat" },
    { te: "స్నేహితులు", en: "Invite friends", icon: <Icon name="friends" />, onClick: () => void invite(), color: th.second },
    { te: "ఆటలు", en: "Games", icon: <Icon name="game" />, href: "/jobzone/games", color: "#e2554b" },
    { te: "నా సంపాదన", en: "Earnings", icon: <Icon name="rupee" />, href: "/jobzone/earnings", where: "phone" },
    { te: "నైపుణ్యాలు నేర్చుకోండి", en: "Learn skills", icon: <Icon name="spark" />, href: "/learn-teach" },
  ];
  return <RoleShell role="seeker" homeHere title={{ te: "నాకు పని కావాలి", en: "Job seeker" }} hero={hero} tiles={tiles}
    guide="పనికి సిద్ధం నొక్కితే WhatsApp లో మీ జాబ్ కార్డు తెరుచుకుంటుంది. దగ్గర్లో ఉద్యోగాలు ఇక్కడే చూడండి." />;
}
