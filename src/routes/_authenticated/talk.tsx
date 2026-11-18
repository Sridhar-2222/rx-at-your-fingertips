// Talk to Fingertip (owner, 18 Nov 2026): step-by-step voice tasks for every role. See lib/voice-journeys.ts.
import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { Loading } from "@/components/net-status";
import { VoiceDesk } from "@/components/voice-desk";
import { useMyShops } from "@/hooks/use-my-shops";
import { useLang } from "@/lib/i18n";
import { deskUi as u, type Role } from "@/lib/voice-journeys";

export const Route = createFileRoute("/_authenticated/talk")({
  head: () => ({ meta: [{ title: "Talk to Fingertip" }, { name: "robots", content: "noindex" }] }),
  component: TalkPage,
});

const BUSINESS: readonly Role[] = ["chemist", "distributor", "hospital", "clinic"];

function TalkPage() {
  const { t } = useLang();
  const shops = useMyShops();
  const mine = shops.data ?? [];
  const roles: Role[] = ["patient", ...BUSINESS.filter((r) => mine.some((m) => m.businesses?.kind === r))];
  return (
    <SiteShell>
      <main className="mx-auto max-w-2xl space-y-4 px-4 py-6">
        <h1 className="text-3xl font-bold text-primary">{t(u.title)}</h1>
        {shops.isLoading ? <Loading /> : <VoiceDesk roles={roles} mine={mine} />}
      </main>
    </SiteShell>
  );
}
