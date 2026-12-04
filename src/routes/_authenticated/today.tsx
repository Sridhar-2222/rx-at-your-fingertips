// Today's list (owner, 18 Nov 2026): the morning to-do list for chemists and distributors. Rules: lib/morning-list.ts.
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { SiteShell } from "@/components/site-shell";
import { Loading, LoadFailed } from "@/components/net-status";
import { MorningList } from "@/components/morning-list";
import { CashCycleCard } from "@/components/cash-cycle-card";
import { ShopPicker, useMyShops } from "@/hooks/use-my-shops";
import { useLang } from "@/lib/i18n";
import { listUi as u } from "@/lib/morning-list";

export const Route = createFileRoute("/_authenticated/today")({
  head: () => ({ meta: [{ title: "Today's list" }, { name: "robots", content: "noindex" }] }),
  component: TodayPage,
});

function TodayPage() {
  const { t } = useLang();
  const shops = useMyShops();
  const list = (shops.data ?? []).filter((m) => m.businesses?.kind === "chemist" || m.businesses?.kind === "distributor");
  const [picked, setPicked] = useState("");
  const cur = list.find((m) => m.business_id === picked) ?? list[0];
  return (
    <SiteShell>
      <main className="mx-auto max-w-2xl space-y-4 px-4 py-6">
        <h1 className="text-3xl font-bold text-primary">{t(u.title)}</h1>
        {shops.isLoading ? <Loading /> : shops.error ? <LoadFailed onRetry={() => void shops.refetch()} /> : !cur ? (
          <p className="text-lg">{t(u.noShop)}</p>
        ) : (
          <>
            <ShopPicker list={list} value={cur.business_id} onChange={setPicked} />
            {cur.businesses?.kind === "chemist" && <CashCycleCard key={`cc-${cur.business_id}`} business={cur.business_id} />}
            <MorningList key={cur.business_id} business={cur.business_id} name={cur.businesses?.legal_name ?? ""} role={cur.businesses?.kind === "distributor" ? "distributor" : "chemist"} />
          </>
        )}
      </main>
    </SiteShell>
  );
}
