// Owner dashboard: twelve benefit sections from src/lib/owner-home.ts, shown only where the person has a business.
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { BackHome, NotMember } from "@/components/task-nav";
import { Loading, LoadFailed } from "@/components/net-status";
import { useReachKinds } from "@/hooks/use-reach-kinds";
import { useLang } from "@/lib/i18n";
import { ownerSections, ownerUi } from "@/lib/owner-home";

export const Route = createFileRoute("/_authenticated/owner/")({
  head: () => ({ meta: [{ title: "My businesses — Rx Fingertip" }, { name: "robots", content: "noindex" }] }),
  component: OwnerHome,
});

function OwnerHome() {
  const { t } = useLang();
  const q = useReachKinds();
  return (
    <SiteShell>
      <main className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <BackHome />
        <h1 className="text-3xl font-bold text-primary">{t(ownerUi.title)}</h1>
        {q.isLoading ? <Loading /> : q.error || !q.data ? <LoadFailed onRetry={() => void q.refetch()} /> : (() => {
          const list = ownerSections(q.data.kinds);
          if (!list.length) return <NotMember message={ownerUi.none} />;
          return (
            <ul className="grid grid-cols-2 gap-3">
              {list.map((s) => (
                <li key={s.id}>
                  <Link to="/owner/$section" params={{ section: s.id }}
                    className="flex min-h-24 items-center justify-between gap-2 rounded-2xl border-2 border-primary/20 bg-background p-3 text-lg font-bold leading-snug text-primary hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    <span>{t(s.title)}</span><ChevronRight aria-hidden className="h-5 w-5 shrink-0" />
                  </Link>
                </li>
              ))}
            </ul>
          );
        })()}
      </main>
    </SiteShell>
  );
}
