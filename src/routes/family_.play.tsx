import { createFileRoute } from "@tanstack/react-router";
// Play together (owner job card, parents & family): the same pass-and-play games and quizzes, on one phone, offline.
import { RoleShell } from "@/components/role/role-shell";
import { GamesHub } from "@/components/games/games";
import { THEMES } from "@/lib/role-shell";

export const Route = createFileRoute("/family_/play")({
  head: () => ({ meta: [{ title: "కలిసి ఆడదాం" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  component: Page,
});
function Page() {
  const th = THEMES.parents;
  return <RoleShell role="parents" title={{ te: "కలిసి ఆడదాం", en: "Play together · family quiz" }} guide="ఒకే ఫోన్‌లో అందరూ కలిసి ఆడండి."><GamesHub accent={th.accent} accentText={th.accentText} /></RoleShell>;
}
