import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { usePlatformOwner } from "@/hooks/use-platform-owner";
import { useLang } from "@/lib/i18n";
import { parseShare, shareUi as u } from "@/lib/claude-share";

type Share = { business_id: string; shop_name: string; used: number; monthly_limit: number };

/** Platform owner only: every chemist shop's Claude use this month, with an editable monthly limit. */
export function ClaudeShares() {
  const { t } = useLang();
  const { isOwner } = usePlatformOwner();
  const list = useQuery({
    queryKey: ["claude-shares"], enabled: isOwner,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_claude_read_shares");
      if (error) throw error;
      return (data ?? []) as Share[];
    },
  });
  if (!isOwner || !list.data?.length) return null;
  const total = list.data.reduce((n, s) => n + s.used, 0);
  return (
    <details className="rounded-lg border-2 border-input p-3">
      <summary className="min-h-11 cursor-pointer font-semibold">{t(u.title)}</summary>
      <p className="py-2 text-sm text-muted-foreground">{t(u.hint)}</p>
      <p className="pb-2 text-sm font-semibold">{t(u.total)}: {total} {t(u.used)}</p>
      <ul className="space-y-2">
        {list.data.map((s) => <ShareRow key={s.business_id} share={s} onSaved={() => void list.refetch()} />)}
      </ul>
    </details>
  );
}

function ShareRow({ share, onSaved }: { share: Share; onSaved: () => void }) {
  const { t } = useLang();
  const [value, setValue] = useState(String(share.monthly_limit));
  const [msg, setMsg] = useState<{ en: string; te: string } | null>(null);
  const [busy, setBusy] = useState(false);
  async function save() {
    const n = parseShare(value);
    if (n === null) { setMsg(u.bad); return; }
    setBusy(true);
    const { error } = await supabase.rpc("set_claude_read_limit", { p_business: share.business_id, p_limit: n });
    setBusy(false);
    setMsg(error ? u.failed : u.saved);
    if (!error) onSaved();
  }
  return (
    <li className="space-y-1 rounded border p-2 text-sm">
      <p className="break-words font-semibold">{share.shop_name}</p>
      <p className="text-muted-foreground">{share.used} {t(u.used)} / {share.monthly_limit}</p>
      <div className="flex items-end gap-2">
        <label className="block min-w-0 flex-1">
          <span className="font-semibold">{t(u.limit)}</span>
          <input className="min-h-11 w-full rounded-lg border-2 border-input bg-background px-2" inputMode="numeric" value={value}
            onChange={(e) => { setValue(e.target.value); setMsg(null); }} />
        </label>
        <Button className="min-h-11" disabled={busy || value === String(share.monthly_limit)} onClick={() => void save()}>{t(u.save)}</Button>
      </div>
      {msg && <p role="status" className="font-semibold">{t(msg)}</p>}
    </li>
  );
}
