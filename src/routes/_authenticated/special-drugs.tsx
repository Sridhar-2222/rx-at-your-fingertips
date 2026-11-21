import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { SiteShell } from "@/components/site-shell";
import { Loading, LoadFailed } from "@/components/net-status";
import { BackHome, NotMember } from "@/components/task-nav";
import { SpecialDrugRecords } from "@/components/special-drug-records";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { useSession } from "@/hooks/use-session";
import { specialUi } from "@/lib/special-drug-content";
export const Route = createFileRoute("/_authenticated/special-drugs")({
  validateSearch: (search: Record<string, unknown>): { shop?: string } =>
    typeof search["shop"] === "string" ? { shop: search["shop"] } : {},
  head: () => ({ meta: [
    { title: "Special-drug reconciliation — Rx Fingertip" },
    { name: "description", content: "Chemist-confirmed special-drug purchase, billed and returned quantities with record-keeping reminders." },
    { property: "og:title", content: "Special-drug reconciliation — Rx Fingertip" },
    { property: "og:description", content: "Reconcile purchases with bills using quantities confirmed by the chemist." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }), component: SpecialDrugs,
});
function SpecialDrugs() {
  const { t } = useLang(), { session } = useSession(); const user = session?.user.id;
  const { shop: shopId } = Route.useSearch();
  const [picked, setPicked] = useState<string | null>(null);
  const query = useQuery({ queryKey: ["special-shops", user], enabled: !!user, queryFn: async () => {
    const { data, error } = await supabase.from("business_members").select("business_id,businesses(legal_name,kind)").eq("user_id", user ?? "");
    if (error) throw error; return (data ?? []).filter((row) => row.businesses?.kind === "chemist");
  } });
  const shops = query.data ?? [], biz = shops.find((shop) => shop.business_id === (picked ?? shopId))?.business_id ?? shops[0]?.business_id;
  return <SiteShell><div className="mx-auto max-w-2xl space-y-5 px-4 py-6"><BackHome /><h1 className="text-3xl font-bold text-primary">{t(specialUi.title)}</h1>
    {query.isPending ? <Loading /> : query.error ? <LoadFailed onRetry={() => query.refetch()} /> : !biz || !user ? <NotMember message={specialUi.noShop} /> : <>
      {shops.length > 1 && <label className="block space-y-1"><span>{t(specialUi.shop)}</span><select value={biz} onChange={(e) => setPicked(e.target.value)} className="min-h-12 w-full rounded-lg border-2 border-input bg-background px-3">{shops.map((row) => <option key={row.business_id} value={row.business_id}>{row.businesses?.legal_name}</option>)}</select></label>}
      <SpecialDrugRecords key={`${user}:${biz}`} user={user} biz={biz} />
    </>}
  </div></SiteShell>;
}