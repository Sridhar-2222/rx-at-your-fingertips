import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { REACH_ICONS } from "@/components/reach-grid";
import { BackToHome } from "@/components/biz/biz-nav";
import { useLang } from "@/lib/i18n";
import { BIZ_ITEMS, bizUi } from "@/lib/biz";

export const Route = createFileRoute("/_authenticated/biz/")({
  head: () => ({ meta: [
    { title: "Business — Rx Fingertip" },
    { name: "description", content: "Shop sales, purchases, salaries, advances, expenses, attendance, daily summary and reminders." },
    { property: "og:title", content: "Business — Rx Fingertip" },
    { property: "og:description", content: "All business tools for a chemist shop in one place." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: BizHome,
});

function BizHome() {
  const { t } = useLang();
  return <SiteShell><div className="mx-auto max-w-3xl space-y-5 px-4 py-6">
    <BackToHome />
    <h1 className="text-3xl font-bold text-primary">{t(bizUi.business)}</h1>
    <p>{t(bizUi.intro)}</p>
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
      {BIZ_ITEMS.map((i) => { const Icon = REACH_ICONS[i.icon]; return <li key={i.id} className="min-w-0">
        <Link to="/biz/$id" params={{ id: i.id }} className="flex h-full min-h-32 flex-col items-center justify-center gap-1 rounded-2xl border-2 border-primary/30 bg-background p-2 text-center shadow-sm hover:border-primary hover:bg-primary/5">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary"><Icon aria-hidden className="h-6 w-6" /></span>
          <span className="block break-words font-bold leading-tight text-primary">{t(i.title)}</span>
          <span className="block break-words text-xs text-muted-foreground sm:text-sm">{t(i.hint)}</span>
        </Link>
      </li>; })}
    </ul>
  </div></SiteShell>;
}
