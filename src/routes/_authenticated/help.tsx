import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { BackHome } from "@/components/task-nav";
import { Loading, LoadFailed } from "@/components/net-status";
import { REACH_ICONS } from "@/components/reach-grid";
import { useReachKinds } from "@/hooks/use-reach-kinds";
import { useLang } from "@/lib/i18n";
import { ALL_REACH_AREAS, reachUi } from "@/lib/reach-home";
import { areaBenefit, itemBenefit } from "@/lib/benefit-navigation";
import { canOpenReach } from "@/lib/reach-access";

export const Route = createFileRoute("/_authenticated/help")({
  head: () => ({
    meta: [
      { title: "Help — Rx Fingertip" },
      { name: "description", content: "What each button in Rx Fingertip does." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: HelpPage,
});

/** All explanations in one place, so the working screens can stay buttons only (owner plan, 8 Nov 2026). */
function HelpPage() {
  const { t } = useLang();
  const q = useReachKinds();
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
  const { accountType, kinds } = q.data;
  const areas = ALL_REACH_AREAS.filter(
    (a) => canOpenReach(a.kind, accountType, kinds) && a.items.some((i) => i.to),
  );
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-6 px-4 py-6">
        <BackHome />
        <h1 className="text-3xl font-bold text-primary">{t(reachUi.helpTitle)}</h1>
        {areas.map((a) => {
          const Icon = REACH_ICONS[a.icon];
          const ready = a.items.filter((i) => i.to);
          return (
            <section key={a.id} id={a.id} className="space-y-2 rounded-xl border bg-card p-4">
              <Link
                to="/reach/$area"
                params={{ area: a.id }}
                className="flex items-center gap-3 text-primary"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10">
                  <Icon aria-hidden className="h-6 w-6" />
                </span>
                <h2 className="text-xl font-bold">{t(areaBenefit(a))}</h2>
              </Link>
              <p>{t(a.intro)}</p>
              <ul className="space-y-1.5 pl-1">
                {ready.map((i) => (
                  <li key={i.title.en}>
                    <strong>{t(itemBenefit(i))}</strong>: {t(i.hint)}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </SiteShell>
  );
}
