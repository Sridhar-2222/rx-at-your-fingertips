// One owner section: the existing screens this person may open, as big buttons. Back returns to /owner.
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { BackHome, NotMember } from "@/components/task-nav";
import { Loading, LoadFailed } from "@/components/net-status";
import { useReachKinds } from "@/hooks/use-reach-kinds";
import { useLang } from "@/lib/i18n";
import { ownerItems, ownerSection, ownerUi } from "@/lib/owner-home";

export const Route = createFileRoute("/_authenticated/owner/$section")({
  head: () => ({ meta: [{ title: "My businesses — Rx Fingertip" }, { name: "robots", content: "noindex" }] }),
  component: OwnerSectionPage,
});

function OwnerSectionPage() {
  const { t } = useLang();
  const { section: id } = Route.useParams();
  const section = ownerSection(id);
  const q = useReachKinds();
  const items = section && q.data ? ownerItems(section, q.data.kinds) : [];
  return (
    <SiteShell>
      <main className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <div className="flex items-center justify-between gap-2">
          <Link to="/owner" className="inline-flex min-h-11 items-center gap-1 font-semibold text-primary underline"><ChevronLeft aria-hidden className="h-5 w-5" />{t(ownerUi.title)}</Link>
          <BackHome />
        </div>
        {section && <h1 className="text-3xl font-bold text-primary">{t(section.title)}</h1>}
        {q.isLoading ? <Loading /> : q.error || !q.data ? <LoadFailed onRetry={() => void q.refetch()} /> : !section || !items.length ? (
          <NotMember message={ownerUi.notHere} />
        ) : (
          <ul className="grid gap-3">
            {items.map((it) => (
              <li key={it.to}>
                <Link to={it.to as never}
                  className="flex min-h-20 items-center gap-3 rounded-2xl border border-primary/20 bg-background px-4 py-3 hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <span className="min-w-0 flex-1 text-xl font-bold leading-snug text-primary">{t(it.title)}</span>
                  <ChevronRight aria-hidden className="h-6 w-6 shrink-0 text-primary" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </SiteShell>
  );
}
