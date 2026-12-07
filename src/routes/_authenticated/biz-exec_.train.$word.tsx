import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { TrainBusiness } from "@/components/biz-exec/train-centre";
import { useLang } from "@/lib/i18n";
import { trainUi } from "@/lib/biz-exec/train";
// 🟩 BX AI Training Centre: the AI interviews the owner about one business (owner "build it", 7 Dec 2026).
export const Route = createFileRoute("/_authenticated/biz-exec_/train/$word")({
  head: () => ({ meta: [{ title: "Train the AI — Fingertip" }, { name: "robots", content: "noindex" }] }),
  component: TrainPage,
});
function TrainPage() {
  const { word } = Route.useParams();
  const { t } = useLang();
  return (
    <SiteShell>
      <main className="mx-auto max-w-md space-y-3 p-4">
        <Link to="/biz-exec" className="inline-flex min-h-11 items-center font-semibold text-primary">← {t(trainUi.mine)}</Link>
        <TrainBusiness word={word.toLowerCase()} />
      </main>
    </SiteShell>
  );
}
