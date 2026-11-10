import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { HelpLink } from "@/components/help-link";
import { SiteShell } from "@/components/site-shell";
import { BackHome, NotMember } from "@/components/task-nav";
import { Loading, LoadFailed } from "@/components/net-status";
import { REACH_ICONS } from "@/components/reach-grid";
import { useReachKinds } from "@/hooks/use-reach-kinds";
import { useLang } from "@/lib/i18n";
import { reachArea, reachUi } from "@/lib/reach-home";
import { areaBenefit, itemBenefit, itemSearch } from "@/lib/benefit-navigation";
import { canOpenReach } from "@/lib/reach-access";

export const Route = createFileRoute("/_authenticated/reach/$area")({
  head: () => ({
    meta: [
      { title: "Reach — Rx Fingertip" },
      { name: "description", content: "Your Reach page on Rx Fingertip." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ReachPage,
});

function ReachPage() {
  const { t } = useLang();
  const { area: id } = Route.useParams();
  const area = reachArea(id);
  const q = useReachKinds();

  if (!area)
    return (
      <SiteShell>
        <div className="mx-auto max-w-2xl space-y-4 px-4 py-8">
          <BackHome />
          <NotMember message={reachUi.unknownPage} />
        </div>
      </SiteShell>
    );
  if (q.isLoading)
    return (
      <SiteShell>
        <Loading className="p-8" />
      </SiteShell>
    );
  if (q.error || !q.data)
    return (
      <SiteShell>
        <LoadFailed className="p-8" onRetry={() => q.refetch()} />
      </SiteShell>
    );
  if (!canOpenReach(area.kind, q.data.accountType, q.data.kinds))
    return (
      <SiteShell>
        <div className="mx-auto max-w-2xl space-y-4 px-4 py-8">
          <BackHome />
          <NotMember message={reachUi.notForYou} />
        </div>
      </SiteShell>
    );

  const Icon = REACH_ICONS[area.icon];
  // Buttons only: built actions with their name; explanations live on /help, unbuilt ones stay hidden.
  const ready = area.items.filter((i) => i.to);
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <div className="flex items-center justify-between gap-2">
          <BackHome />
          <HelpLink />
        </div>
        <header className="flex items-center gap-3">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Icon aria-hidden className="h-8 w-8" />
          </span>
          <h1 className="min-w-0 text-3xl font-bold leading-tight text-primary">{t(areaBenefit(area))}</h1>
        </header>
        <ul className="grid gap-3">
          {ready.map((item) => (
            <li key={item.title.en}>
              <Link
                to={item.to!}
                search={itemSearch(area, item)}
                className="flex min-h-20 items-center gap-3 rounded-2xl border border-primary/20 bg-background px-4 py-3 hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="min-w-0 flex-1 text-xl font-bold leading-snug text-primary">
                  {t(itemBenefit(item))}
                </span>
                <ChevronRight aria-hidden className="h-6 w-6 shrink-0 text-primary" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </SiteShell>
  );
}
