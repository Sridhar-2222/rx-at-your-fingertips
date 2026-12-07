import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { AdminSetup } from "@/components/biz-exec/train-centre";
import { PlatformOwnerOnly } from "@/components/platform-owner-only";
import { useLang } from "@/lib/i18n";
import { trainUi } from "@/lib/biz-exec/train";
// 🟩 BX business setup (platform owner only; every action is re-checked in the database).
export const Route = createFileRoute("/_authenticated/biz-exec_/admin")({
  head: () => ({ meta: [{ title: "Business setup — Fingertip" }, { name: "robots", content: "noindex" }] }),
  component: AdminPage,
});
function AdminPage() {
  const { t } = useLang();
  return (
    <SiteShell>
      <main className="mx-auto max-w-md space-y-3 p-4">
        <Link to="/biz-exec" className="inline-flex min-h-11 items-center font-semibold text-primary">← {t(trainUi.title)}</Link>
        <PlatformOwnerOnly><AdminSetup /></PlatformOwnerOnly>
      </main>
    </SiteShell>
  );
}
