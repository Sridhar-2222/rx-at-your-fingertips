import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { useLang } from "@/lib/i18n";
import { DASH_IDS, dashboards, dashUi } from "@/lib/dashboard-content";

export const Route = createFileRoute("/dashboards/")({
  head: () => ({
    meta: [
      { title: "Role dashboards — Rx Fingertip" },
      { name: "description", content: "Preview dashboards for chemists, distributors, hospital chemists, doctors, patients and hospital admins." },
      { property: "og:title", content: "Role dashboards — Rx Fingertip" },
      { property: "og:description", content: "Six role-specific dashboard previews in Telugu and English." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DashHome,
});

function DashHome() {
  const { t } = useLang();
  return (
    <SiteShell>
      <div className="mx-auto max-w-3xl space-y-5 px-4 py-8">
        <h1 className="text-3xl font-bold text-primary">{t(dashUi.title)}</h1>
        <p className="leading-relaxed">{t(dashUi.intro)}</p>
        <p role="status" className="rounded-lg border-2 border-accent bg-accent/15 p-3 font-semibold">{t(dashUi.previewBanner)}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {DASH_IDS.map((id) => (
            <Link key={id} to="/dashboards/$role" params={{ role: id }} className="flex min-h-28 flex-col justify-between gap-2 rounded-xl border bg-card p-4 hover:border-primary">
              <span className="text-lg font-bold text-primary">{t(dashboards[id].name)}</span>
              <span className="text-sm text-muted-foreground">{t(dashboards[id].summary)}</span>
              <span className="font-semibold text-primary underline">{t(dashUi.open)}</span>
            </Link>
          ))}
        </div>
      </div>
    </SiteShell>
  );
}
