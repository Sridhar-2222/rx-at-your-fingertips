import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { SiteShell } from "@/components/site-shell";
import { Loading, LoadFailed } from "@/components/net-status";
import { BackHome, NotMember } from "@/components/task-nav";
import { useLang } from "@/lib/i18n";
import { useSession } from "@/hooks/use-session";
import { loadChemistShops, type ChemistShop } from "@/lib/shop-accounts-data";

const noShop = { en: "You are not in a chemist shop yet.", te: "మీరు ఇంకా ఏ కెమిస్ట్ షాప్‌లో లేరు." };
const shopLabel = { en: "Shop", te: "షాప్" };
export const field = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3 text-base";
export const btn = "min-h-12 rounded-lg bg-primary px-4 font-bold text-primary-foreground disabled:opacity-50";
export const btn2 = "min-h-11 rounded-lg border-2 border-primary px-3 font-semibold text-primary disabled:opacity-50";

export type ShellProps = { back?: ReactNode | undefined; top?: ReactNode | undefined };

/** Shared frame for the chemist money/staff pages: title, shop picker, then the page body for one shop. */
export function ChemistShopPage({ title, intro, children, back, top }: ShellProps & { title: { en: string; te: string }; intro: { en: string; te: string }; children: (shop: ChemistShop, user: string) => ReactNode }) {
  const { t } = useLang(); const { session } = useSession(); const user = session?.user.id;
  const [picked, setPicked] = useState("");
  const q = useQuery({ queryKey: ["chemist-shops", user], enabled: !!user, queryFn: () => loadChemistShops(user!) });
  const shops = q.data ?? [], shop = shops.find((s) => s.business_id === picked) ?? shops[0];
  return <SiteShell><div className="mx-auto max-w-3xl space-y-5 px-4 py-6">{back ?? <BackHome />}<h1 className="text-3xl font-bold text-primary">{t(title)}</h1><p>{t(intro)}</p>{top}
    {!user || q.isPending ? <Loading /> : q.error ? <LoadFailed onRetry={() => q.refetch()} /> : !shop ? <NotMember message={noShop} /> : <>
      {shops.length > 1 && <label className="block space-y-1"><span className="font-semibold">{t(shopLabel)}</span><select value={shop.business_id} onChange={(e) => setPicked(e.target.value)} className={field}>{shops.map((s) => <option key={s.business_id} value={s.business_id}>{s.name}</option>)}</select></label>}
      <div key={`${user}:${shop.business_id}`}>{children(shop, user)}</div>
    </>}
  </div></SiteShell>;
}
