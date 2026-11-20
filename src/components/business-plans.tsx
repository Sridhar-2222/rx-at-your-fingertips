import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { usePlatformOwner } from "@/hooks/use-platform-owner";
import { useLang } from "@/lib/i18n";
import { parseUntil, planUi as u, priceText, type Plan } from "@/lib/business-plan";

type Row = { business_id: string; business_name: string; kind: string; plan: Plan; premium_until: string | null };
// Not in the generated types yet (migration 20261120073000).
const rpc = supabase.rpc as unknown as (fn: string, args?: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }>;

/** Platform owner only: every business with its plan; switch Premium on or off by hand (pilot, no payments yet). */
export function BusinessPlans() {
  const { t } = useLang();
  const { isOwner } = usePlatformOwner();
  const list = useQuery({
    queryKey: ["business-plans"], enabled: isOwner,
    queryFn: async () => {
      const { data, error } = await rpc("list_business_plans");
      if (error) throw error;
      return (data ?? []) as Row[];
    },
  });
  if (!isOwner || !list.data?.length) return null;
  const premium = list.data.filter((r) => r.plan === "premium").length;
  return (
    <details className="rounded-2xl border bg-card p-3">
      <summary className="min-h-11 cursor-pointer font-semibold">{t(u.title)}</summary>
      <p className="pb-2 text-sm font-semibold">{t(u.premiumCount)}: {premium} · {t(u.premium)}: {t(priceText())}</p>
      <ul className="space-y-2">
        {list.data.map((r) => <PlanRow key={r.business_id} row={r} onSaved={() => void list.refetch()} />)}
      </ul>
    </details>
  );
}

function PlanRow({ row, onSaved }: { row: Row; onSaved: () => void }) {
  const { t } = useLang();
  const [until, setUntil] = useState(row.premium_until ?? "");
  const [msg, setMsg] = useState<{ en: string; te: string } | null>(null);
  const [busy, setBusy] = useState(false);
  async function save(plan: Plan) {
    const d = plan === "premium" ? parseUntil(until) : null;
    if (d === undefined) { setMsg(u.badDate); return; }
    setBusy(true);
    const { error } = await rpc("set_business_plan", { p_business: row.business_id, p_plan: plan, p_until: d });
    setBusy(false);
    setMsg(error ? u.failed : u.saved);
    if (!error) onSaved();
  }
  const isPremium = row.plan === "premium";
  return (
    <li className="space-y-2 rounded-xl border p-3 text-sm">
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 break-words font-semibold">{row.business_name} <span className="text-muted-foreground">· {row.kind}</span></p>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${isPremium ? "bg-accent text-accent-foreground" : "bg-secondary"}`}>
          {t(isPremium ? u.premium : u.free)}
        </span>
      </div>
      <label className="block">
        <span className="font-semibold">{t(u.until)}</span>
        <input className="min-h-11 w-full rounded-lg border-2 border-input bg-background px-2" type="date" value={until}
          onChange={(e) => { setUntil(e.target.value); setMsg(null); }} />
      </label>
      <div className="flex gap-2">
        <Button className="min-h-11 flex-1" disabled={busy} onClick={() => void save("premium")}>{t(u.makePremium)}</Button>
        {isPremium && <Button variant="outline" className="min-h-11 flex-1" disabled={busy} onClick={() => void save("free")}>{t(u.makeFree)}</Button>}
      </div>
      {msg && <p role="status" className="font-semibold">{t(msg)}</p>}
    </li>
  );
}
