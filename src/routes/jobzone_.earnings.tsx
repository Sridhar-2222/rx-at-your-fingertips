import { createFileRoute } from "@tanstack/react-router";
// Job seeker / daily worker: own earnings notebook, this phone only.
import { RoleShell } from "@/components/role/role-shell";
import { EarningsBook } from "@/components/role/books";
import { THEMES } from "@/lib/role-shell";

export const Route = createFileRoute("/jobzone_/earnings")({
  head: () => ({ meta: [{ title: "నా సంపాదన" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  component: Page,
});
function Page() {
  const th = THEMES.seeker;
  return <RoleShell role="seeker" title={{ te: "నా సంపాదన", en: "My earnings" }} guide="రోజుకు ఎంత వచ్చిందో రాయండి."><EarningsBook who="seeker" accent={th.accent} accentText={th.accentText} /></RoleShell>;
}
