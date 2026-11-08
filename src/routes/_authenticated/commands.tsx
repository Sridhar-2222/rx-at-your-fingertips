import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { Loading, LoadFailed } from "@/components/net-status";
import { BackHome, NotMember } from "@/components/task-nav";
import { TeamCommands } from "@/components/team-commands";
import { ShopPicker, useMyShops } from "@/hooks/use-my-shops";
import { useLang } from "@/lib/i18n";
import { tcUi as u } from "@/lib/team-commands";

export const Route = createFileRoute("/_authenticated/commands")({
  validateSearch: (s: Record<string, unknown>) => ({
    run: typeof s["run"] === "string" ? s["run"] : undefined,
  }),
  head: () => ({ meta: [{ title: "Team commands — Rx Fingertip" }] }),
  component: CommandsPage,
});

function CommandsPage() {
  const { t } = useLang();
  const { run } = Route.useSearch();
  const shops = useMyShops();
  const [picked, setPicked] = useState<string | null>(null);
  const list = (shops.data ?? []).filter((s) => s.businesses?.kind);
  const shop = list.find((s) => s.business_id === picked) ?? list[0];
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <BackHome />
        <h1 className="text-3xl font-bold text-primary">{t(u.title)}</h1>
        <p>{t(u.intro)}</p>
        {shops.isLoading ? (
          <Loading />
        ) : shops.error ? (
          <LoadFailed onRetry={() => shops.refetch()} />
        ) : !shop ? (
          <NotMember message={u.ownerOnly} />
        ) : (
          <>
            <ShopPicker list={list} value={shop.business_id} onChange={setPicked} />
            <TeamCommands
              key={shop.business_id}
              businessId={shop.business_id}
              kind={shop.businesses?.kind ?? ""}
              canManage={shop.role === "owner" || shop.role === "admin"}
              runId={run}
            />
          </>
        )}
      </div>
    </SiteShell>
  );
}
