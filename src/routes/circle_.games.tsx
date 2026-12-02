import { createFileRoute } from "@tanstack/react-router";
// Games for youngsters (owner job card): tic-tac-toe, memory, Telugu and Telangana quizzes, invite a friend. No money,
// no public chat.
import { RoleShell } from "@/components/role/role-shell";
import { GamesHub } from "@/components/games/games";
import { THEMES } from "@/lib/role-shell";

export const Route = createFileRoute("/circle_/games")({
  head: () => ({ meta: [{ title: "ఆటలు" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  component: Page,
});
function Page() {
  const th = THEMES.youth;
  return <RoleShell role="youth" title={{ te: "ఆటలు", en: "Games" }} guide="ఒక ఆట ఎంచుకోండి. స్నేహితుడిని పిలవండి."><GamesHub accent={th.accent} accentText={th.accentText} /></RoleShell>;
}
