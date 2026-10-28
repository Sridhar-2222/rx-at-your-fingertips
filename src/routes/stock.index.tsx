import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { StatusPill } from "@/components/stock-status";
import { useLang } from "@/lib/i18n";
import { shops, STOCK_SHOPS, stockFeatures, stockUi } from "@/lib/stock-content";

export const Route = createFileRoute("/stock/")({
  head: () => ({
    meta: [
      { title: "Pharmacy Stock — Rx Fingertip" },
      { name: "description", content: "Shop 33 and Mega pharmacy stock, moving from AppSheet to Rx Fingertip in stages." },
      { property: "og:title", content: "Pharmacy Stock — Rx Fingertip" },
      { property: "og:description", content: "Staged move of Shop 33 and Mega stock records into Rx Fingertip." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: StockHome,
});

function StockHome() {
  const { t } = useLang();
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-6 px-4 py-8">
        <h1 className="text-3xl font-bold text-primary">{t(stockUi.title)}</h1>
        <p className="leading-relaxed">{t(stockUi.intro)}</p>
        <p role="status" className="rounded-lg border-2 border-accent bg-accent/15 p-3 font-semibold">{t(stockUi.phaseBanner)}</p>

        <div className="grid gap-3 sm:grid-cols-2">
          <Link to="/stock/status" className="flex min-h-14 items-center justify-center rounded-xl bg-primary px-4 font-semibold text-primary-foreground">{t(stockUi.statusLink)}</Link>
          <Link to="/stock/checklist" className="flex min-h-14 items-center justify-center rounded-xl border-2 border-primary px-4 font-semibold text-primary">{t(stockUi.checklistLink)}</Link>
        </div>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-primary">{t(stockUi.shopsTitle)}</h2>
          {STOCK_SHOPS.map((id) => (
            <div key={id} className="flex items-start justify-between gap-3 rounded-xl border bg-card p-4">
              <div>
                <p className="text-lg font-bold">{t(shops[id].name)}</p>
                <p className="text-sm text-muted-foreground">{t(shops[id].desc)}</p>
              </div>
              <StatusPill status={shops[id].status} />
            </div>
          ))}
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-primary">{t(stockUi.featuresTitle)}</h2>
          {stockFeatures.map((f) => (
            <div key={f.title.en} className="flex items-start justify-between gap-3 rounded-xl border bg-card p-4">
              <div>
                <p className="font-semibold">{t(f.title)}</p>
                <p className="text-sm text-muted-foreground">{t(f.desc)}</p>
              </div>
              <StatusPill status={f.status} />
            </div>
          ))}
        </section>
      </div>
    </SiteShell>
  );
}
