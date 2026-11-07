import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { BackHome } from "@/components/task-nav";
import { HelpLink } from "@/components/help-link";
import { HealthSpace } from "@/components/health-space";
import { useLang } from "@/lib/i18n";
import { reachUi } from "@/lib/reach-home";

export const Route = createFileRoute("/_authenticated/my-records")({
  head: () => ({
    meta: [
      { title: "My records — Rx Fingertip" },
      {
        name: "description",
        content: "Your private prescriptions, reports, vital checks and refills.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: RecordsPage,
});

/** The patient's records, vital check and refills (moved off the button-only home, 8 Nov 2026). */
function RecordsPage() {
  const { t } = useLang();
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-6 px-4 py-6">
        <div className="flex items-center justify-between gap-2">
          <BackHome />
          <HelpLink />
        </div>
        <h1 className="text-3xl font-bold text-primary">{t(reachUi.myRecords)}</h1>
        <HealthSpace showSearch={false} />
      </div>
    </SiteShell>
  );
}
