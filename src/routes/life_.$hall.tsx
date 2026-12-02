import { createFileRoute, redirect } from "@tanstack/react-router";
// One hall of Life: only tiles that open working screens (lib/life.ts).
import { Icon, RoleShell, type Tile } from "@/components/role/role-shell";
import { hallOf } from "@/lib/life";

export const Route = createFileRoute("/life_/$hall")({
  beforeLoad: ({ params }) => { if (!hallOf(params.hall)) throw redirect({ to: "/life" }); },
  head: () => ({ meta: [{ title: "జీవితం" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  component: Page,
});
function Page() {
  const { hall } = Route.useParams();
  const h = hallOf(hall)!;
  const tiles: Tile[] = h.tiles.map((t) => ({ te: t.te, en: t.en, href: t.href, ...(t.big ? { big: true } : {}), icon: <Icon name={t.icon} /> }));
  return <RoleShell role="life" title={{ te: h.te, en: `Life · ${h.en}` }} tiles={tiles} guide={h.guide} />;
}
