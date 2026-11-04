import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, Clock } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { BackHome, NotMember } from "@/components/task-nav";
import { Loading, LoadFailed } from "@/components/net-status";
import { REACH_ICONS } from "@/components/reach-grid";
import { useReachKinds } from "@/hooks/use-reach-kinds";
import { useLang } from "@/lib/i18n";
import { reachArea, reachUi } from "@/lib/reach-home";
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
  const hasSoon = area.items.some((i) => !i.to);
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <BackHome />
        <header className="flex items-center gap-3">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Icon aria-hidden className="h-8 w-8" />
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold leading-tight text-primary sm:text-3xl">
              {t(area.title)}
            </h1>
            <p className="text-muted-foreground">{t(area.intro)}</p>
          </div>
        </header>
        <ul className="grid gap-2 sm:grid-cols-2">
          {area.items.map((item) => (
            <li key={item.title.en}>
              {item.to ? (
                <Link
                  to={item.to}
                  className="flex min-h-16 items-center gap-3 rounded-xl border-2 border-primary/30 bg-background p-3 hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-lg font-bold leading-snug text-primary">
                      {t(item.title)}
                    </span>
                    <span className="block text-sm leading-snug text-muted-foreground">
                      {t(item.hint)}
                    </span>
                  </span>
                  <ChevronRight aria-hidden className="h-5 w-5 shrink-0 text-primary" />
                </Link>
              ) : (
                <div
                  aria-disabled
                  className="flex min-h-16 items-center gap-3 rounded-xl border-2 border-dashed bg-muted/40 p-3"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-lg font-bold leading-snug text-muted-foreground">
                      {t(item.title)}
                    </span>
                    <span className="block text-sm leading-snug text-muted-foreground">
                      {t(item.hint)}
                    </span>
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-secondary px-2 py-1 text-xs font-semibold">
                    <Clock aria-hidden className="h-3.5 w-3.5" />
                    {t(reachUi.notBuilt)}
                  </span>
                </div>
              )}
            </li>
          ))}
        </ul>
        {hasSoon && <p className="text-sm text-muted-foreground">{t(reachUi.notBuiltNote)}</p>}
      </div>
    </SiteShell>
  );
}
