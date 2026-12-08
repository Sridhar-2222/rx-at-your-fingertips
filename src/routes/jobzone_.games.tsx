import { createFileRoute } from "@tanstack/react-router";
// Games for job seekers: tic-tac-toe, memory, Telugu and Telangana quizzes. No money, no strangers.
import { RoleShell } from "@/components/role/role-shell";
import { GamesHub } from "@/components/games/games";
import { THEMES } from "@/lib/role-shell";

export const Route = createFileRoute("/jobzone_/games")({
  head: () => ({ meta: [{ title: "ఆటలు" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  component: Page,
});
function Page() {
  const th = THEMES.seeker;
  return <RoleShell role="seeker" title={{ te: "ఆటలు", en: "Games" }} guide="ఒక ఆట ఎంచుకోండి. స్నేహితుడితో ఒకే ఫోన్‌లో ఆడవచ్చు."><GamesHub accent={th.accent} accentText={th.accentText} /></RoleShell>;
}
