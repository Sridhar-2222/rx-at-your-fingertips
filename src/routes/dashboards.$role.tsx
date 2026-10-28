import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { ssUi } from "@/lib/shop-stock";
import { orUi } from "@/lib/orders";
import { useLang } from "@/lib/i18n";
import { DASH_IDS, dashboards, dashUi, featureStatusLabel, isDashId, type FeatureStatus } from "@/lib/dashboard-content";

export const Route = createFileRoute("/dashboards/$role")({
  loader: ({ params }) => {
    if (!isDashId(params.role)) throw notFound();
    return { role: params.role };
  },
  head: ({ loaderData }) => {
    const name = loaderData ? dashboards[loaderData.role].name.en : "Dashboard";
    const desc = loaderData ? dashboards[loaderData.role].summary.en : "Rx Fingertip dashboard preview.";
    return {
      meta: [
        { title: `${name} dashboard preview — Rx Fingertip` },
        { name: "description", content: desc },
        { property: "og:title", content: `${name} dashboard — Rx Fingertip` },
        { property: "og:description", content: desc },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
  notFoundComponent: () => (
    <SiteShell>
      <div className="px-4 py-8"><Link to="/dashboards" className="font-semibold text-primary underline">Dashboards</Link></div>
    </SiteShell>
  ),
  component: DashPage,
});

function Pill({ s }: { s: FeatureStatus }) {
  const { t } = useLang();
  const tone = s === "working" ? "bg-primary text-primary-foreground" : s === "coming_soon" ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground";
  return <span className={`inline-block shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${tone}`}>{t(featureStatusLabel[s])}</span>;
}

function DashPage() {
  const { role } = Route.useLoaderData();
  const { t } = useLang();
  const d = dashboards[role];
  return (
    <SiteShell>
      <div className="mx-auto max-w-3xl space-y-5 px-4 py-8">
        <Link to="/dashboards" className="inline-flex min-h-11 items-center font-semibold text-primary underline">← {t(dashUi.back)}</Link>
        <h1 className="text-3xl font-bold text-primary">{t(d.name)}</h1>
        <p>{t(d.summary)}</p>
        <p role="status" className="rounded-lg border-2 border-accent bg-accent/15 p-3 font-semibold">{t(dashUi.previewBanner)}</p>
        <ul className="grid gap-3 sm:grid-cols-2">
          {d.features.map((x) => (
            <li key={x.title.en} className="flex items-start justify-between gap-3 rounded-xl border bg-card p-4">
              <div>
                <p className="font-semibold">{t(x.title)}</p>
                <p className="text-sm text-muted-foreground">{t(x.benefit)}</p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <Pill s={x.status} />
                {x.to && <Link to={x.to} className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground">{t(x.to === "/orders" ? orUi.open : ssUi.openStock)} →</Link>}
              </div>
            </li>
          ))}
        </ul>
        <nav aria-label={t(dashUi.others)} className="space-y-2">
          <h2 className="text-lg font-bold text-primary">{t(dashUi.others)}</h2>
          <div className="flex flex-wrap gap-2">
            {DASH_IDS.filter((id) => id !== role).map((id) => (
              <Link key={id} to="/dashboards/$role" params={{ role: id }} className="inline-flex min-h-11 items-center rounded-full border-2 border-primary px-4 text-sm font-semibold text-primary">
                {t(dashboards[id].name)}
              </Link>
            ))}
          </div>
        </nav>
      </div>
    </SiteShell>
  );
}
