import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { useLang } from "@/lib/i18n";
import { checklist, stockUi } from "@/lib/stock-content";

export const Route = createFileRoute("/stock/checklist")({
  head: () => ({
    meta: [
      { title: "Stock migration checklist — Rx Fingertip" },
      { name: "description", content: "Staged, owner-approved checklist for moving 4SAI stock from AppSheet to Rx Fingertip." },
      { property: "og:title", content: "Stock migration checklist — Rx Fingertip" },
      { property: "og:description", content: "Each stage needs sign-off. AppSheet stays running until the end." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ChecklistPage,
});

function ChecklistPage() {
  const { t } = useLang();
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-8">
        <h1 className="text-3xl font-bold text-primary">{t(stockUi.checklistTitle)}</h1>
        <p>{t(stockUi.checklistIntro)}</p>
        <ol className="space-y-3">
          {checklist.map((c) => (
            <li key={c.title.en} className="flex items-start justify-between gap-3 rounded-xl border bg-card p-4">
              <span className="font-medium">{t(c.title)}</span>
              <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${c.done ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                {t(c.done ? stockUi.done : stockUi.open)}
              </span>
            </li>
          ))}
        </ol>
        <p className="rounded-lg bg-secondary p-3 text-sm">{t(stockUi.rollback)}</p>
        <Link to="/stock" className="inline-flex min-h-11 items-center font-semibold text-primary underline">{t(stockUi.backStock)}</Link>
      </div>
    </SiteShell>
  );
}
