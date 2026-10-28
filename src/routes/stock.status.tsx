import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { StatusPill } from "@/components/stock-status";
import { useLang } from "@/lib/i18n";
import { integrations, stockUi } from "@/lib/stock-content";

export const Route = createFileRoute("/stock/status")({
  head: () => ({
    meta: [
      { title: "Stock integration status — Rx Fingertip" },
      { name: "description", content: "Read-only status of the Sai Stock database, Google Sheet, photos, OCR and AI connections." },
      { property: "og:title", content: "Stock integration status — Rx Fingertip" },
      { property: "og:description", content: "Which pharmacy stock connections are live and which are not connected yet." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: StatusPage,
});

function StatusPage() {
  const { t } = useLang();
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-8">
        <h1 className="text-3xl font-bold text-primary">{t(stockUi.statusTitle)}</h1>
        <p>{t(stockUi.statusIntro)}</p>
        <ul className="space-y-3">
          {integrations.map((i) => (
            <li key={i.name.en} className="flex items-start justify-between gap-3 rounded-xl border bg-card p-4">
              <div>
                <p className="font-semibold">{t(i.name)}</p>
                <p className="text-sm text-muted-foreground">{t(i.detail)}</p>
              </div>
              <StatusPill status={i.status} />
            </li>
          ))}
        </ul>
        <Link to="/stock" className="inline-flex min-h-11 items-center font-semibold text-primary underline">{t(stockUi.backStock)}</Link>
      </div>
    </SiteShell>
  );
}
