import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ChevronRight, House, LayoutGrid } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { useLang } from "@/lib/i18n";
import { featureUi, findFeature, roleName, screenName } from "@/lib/features";

export const Route = createFileRoute("/_authenticated/feature/$role/$id")({
  head: () => ({
    meta: [
      { title: "Feature — Rx Fingertip" },
      { name: "description", content: "One feature, its screen, what is pending and the owner's notes." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: FeaturePage,
});

const navLink =
  "inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 font-bold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function FeaturePage() {
  const { t } = useLang();
  const { role, id } = Route.useParams();
  const feature = findFeature(role, id);

  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <nav className="-ml-2 flex flex-wrap items-center gap-x-3 gap-y-1">
          {feature?.menu ? (
            <Link to="/reach/$area" params={{ area: feature.menu }} className={navLink}>
              <ArrowLeft aria-hidden className="h-5 w-5" />
              {t(featureUi.backMenu)}
            </Link>
          ) : null}
          <Link to="/pharmacy" className={navLink}>
            <House aria-hidden className="h-5 w-5" />
            {t(featureUi.dashboard)}
          </Link>
          <Link to="/features" className={navLink}>
            <LayoutGrid aria-hidden className="h-5 w-5" />
            {t(featureUi.allLink)}
          </Link>
        </nav>

        {!feature ? (
          <p role="status" className="rounded-xl border-2 border-accent bg-accent/15 p-4 font-semibold">
            {t(featureUi.notFound)}
          </p>
        ) : (
          <>
            <header className="space-y-2">
              <p className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
                {t(roleName[feature.role])}
                {feature.menuTitle ? ` · ${t(feature.menuTitle)}` : ""}
              </p>
              <h1 className="text-3xl font-extrabold leading-tight text-primary text-balance">{t(feature.title)}</h1>
              {feature.hint && <p className="text-muted-foreground">{t(feature.hint)}</p>}
              <span
                className={
                  feature.to
                    ? "inline-block rounded-md bg-primary/10 px-2 py-1 text-sm font-bold text-primary"
                    : "inline-block rounded-md bg-muted px-2 py-1 text-sm font-bold text-muted-foreground"
                }
              >
                {t(feature.to ? featureUi.working : featureUi.notBuilt)}
              </span>
            </header>

            {feature.to ? (
              <section className="space-y-3 rounded-xl border-2 border-primary/30 bg-card p-4">
                <p>{t(featureUi.checkBody)}</p>
                <Link
                  to={feature.to}
                  className="flex min-h-14 items-center justify-between gap-3 rounded-xl bg-primary px-4 font-bold text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span>
                    {t(featureUi.open)}: {t(screenName(feature.to))}
                  </span>
                  <ChevronRight aria-hidden className="h-5 w-5 shrink-0" />
                </Link>
              </section>
            ) : (
              <section className="rounded-xl border-2 border-dashed border-border bg-muted/40 p-4">
                <p className="font-semibold">{t(featureUi.notBuiltBody)}</p>
              </section>
            )}
          </>
        )}
      </div>
    </SiteShell>
  );
}
