import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { BackToBiz } from "@/components/biz/biz-nav";
import { AccountsPage } from "@/components/biz/accounts";
import { AttendancePage } from "@/components/biz/attendance";
import { DailyPage } from "@/components/biz/daily-summary";
import { BulkPage } from "@/components/biz/bulk-reminder";
import { useLang } from "@/lib/i18n";
import { bizItem, bizUi, type BizItem } from "@/lib/biz";

export const Route = createFileRoute("/_authenticated/biz_/$id")({
  head: ({ params }) => {
    const title = `${bizItem(params.id)?.title.en ?? "Business"} — Rx Fingertip`;
    return { meta: [
      { title }, { name: "description", content: "One part of your shop's business: totals, entries and bills." },
      { property: "og:title", content: title }, { property: "og:description", content: "Shop business details with bills." },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    ] };
  },
  component: BizDetail,
});

function About({ item }: { item: BizItem }) {
  const { t } = useLang();
  return <div className="space-y-1 rounded-lg bg-secondary p-3">
    <p>{t(item.about)}</p>
    {item.example && <p className="text-sm text-muted-foreground">{t(item.example)}</p>}
  </div>;
}

function BizDetail() {
  const { id } = Route.useParams();
  const { t } = useLang();
  const item = bizItem(id);
  const back = <BackToBiz />;
  if (!item) return <SiteShell><div className="mx-auto max-w-3xl space-y-4 px-4 py-6">{back}<p>{t(bizUi.unknown)}</p></div></SiteShell>;
  const top = <About item={item} />;
  switch (item.screen.kind) {
    case "column": return <AccountsPage key={id} only={item.screen.column} title={item.title} intro={item.hint} back={back} top={top} />;
    case "monthly": return <AccountsPage key={id} title={item.title} intro={item.hint} back={back} top={top} />;
    case "attendance": return <AttendancePage back={back} top={top} />;
    case "reminder": return <BulkPage back={back} top={top} />;
    case "summary": return <DailyPage back={back} top={<>{top}
      <Link to="/biz/$id" params={{ id: "monthly" }} className="inline-flex min-h-12 items-center gap-2 rounded-lg border-2 border-primary px-4 font-bold text-primary">🧾 {t(bizUi.uploadDay)}</Link></>} />;
  }
}
