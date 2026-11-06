import { Link } from "@tanstack/react-router";
import { useQueries } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useMyShops } from "@/hooks/use-my-shops";
import { useLang } from "@/lib/i18n";
import { badgeText, inboxCounts, siUi } from "@/lib/shop-inbox";

/**
 * Header bell for chemist staff: how many patient pre-orders wait for the shop plus newly shared
 * prescriptions, across all chemist shops the person belongs to. Hidden for everyone else.
 * Uses existing RPCs (list_shop_preorders, list_shop_shared_records); refreshes every minute.
 */
export function ShopInboxBell() {
  const { t } = useLang();
  const mine = useMyShops();
  const chemists = (mine.data ?? [])
    .filter((s) => s.businesses?.kind === "chemist")
    .map((s) => s.business_id);
  const results = useQueries({
    queries: chemists.flatMap((b) => [
      {
        queryKey: ["shop-preorders", b],
        refetchInterval: 60_000,
        queryFn: async () => {
          const { data, error } = await supabase.rpc("list_shop_preorders", { p_business: b });
          if (error) throw error;
          return data ?? [];
        },
      },
      {
        queryKey: ["shop-shared-records", b],
        refetchInterval: 60_000,
        queryFn: async () => {
          const { data, error } = await supabase.rpc("list_shop_shared_records", { p_business: b });
          if (error) throw error;
          return data ?? [];
        },
      },
    ]),
  });
  if (chemists.length === 0) return null;
  const pre = results
    .filter((_, i) => i % 2 === 0)
    .flatMap((r) => (r.data ?? []) as { status: string }[]);
  const sh = results
    .filter((_, i) => i % 2 === 1)
    .flatMap((r) => (r.data ?? []) as { view_count: number }[]);
  const c = inboxCounts(pre, sh);
  const title = [
    c.waiting ? t(siUi.waiting).replace("{n}", String(c.waiting)) : "",
    c.unopened ? t(siUi.shared).replace("{n}", String(c.unopened)) : "",
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <Link
      to="/patient-orders"
      aria-label={c.total ? t(siUi.aria).replace("{n}", String(c.total)) : t(siUi.ariaNone)}
      title={title || t(siUi.ariaNone)}
      className="relative inline-flex h-11 w-11 items-center justify-center rounded-full border-2 border-accent text-accent"
    >
      <Bell className="h-5 w-5" aria-hidden />
      {c.total > 0 && (
        <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-primary px-1 text-center text-xs font-bold leading-5 text-primary-foreground">
          {badgeText(c.total)}
        </span>
      )}
    </Link>
  );
}
