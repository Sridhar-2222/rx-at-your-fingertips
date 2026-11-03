import { useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePlatformOwner } from "@/hooks/use-platform-owner";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { accountTypeLabel } from "@/lib/auth-content";
import { isOwnerModule, moduleHome, OWNER_MODULES, ownerModuleUi } from "@/lib/owner-module";

export function OwnerModuleSwitch({ header = false }: { header?: boolean }) {
  const { isOwner, userId } = usePlatformOwner();
  if (!isOwner || !userId) return null;
  return <SwitchControl key={userId} userId={userId} header={header} />;
}
function SwitchControl({ userId, header }: { userId: string; header: boolean }) {
  const { t } = useLang(); const navigate = useNavigate(); const client = useQueryClient();
  const [busy, setBusy] = useState(false), [failed, setFailed] = useState(false);
  const menu = useRef<HTMLDetailsElement>(null);
  async function choose(value: string) {
    if (busy || !isOwnerModule(value)) return;
    setBusy(true); setFailed(false);
    try {
      const { data, error } = await supabase.rpc("owner_switch_module", { p_role: value });
      if (error || data !== value) throw error ?? new Error("switch_failed");
      const session = await supabase.auth.refreshSession();
      if (session.error || session.data.session?.user.id !== userId) throw new Error("session_changed");
      const profile = await supabase.from("profiles").select("account_type").eq("user_id", userId).single();
      if (profile.error || profile.data.account_type !== value) throw new Error("profile_changed");
      await client.cancelQueries({ queryKey: ["mine"] });
      client.removeQueries({ queryKey: ["mine"] });
      setBusy(false);
      if (menu.current) menu.current.open = false;
      void client.invalidateQueries();
      void navigate({ to: moduleHome(value), replace: true });
    } catch { setFailed(true); }
    finally { setBusy(false); }
  }
  const controls = <div className="space-y-2">
    <label className="block space-y-2"><span className="font-semibold">{t(ownerModuleUi.title)}</span>
      <select aria-label={t(ownerModuleUi.choose)} value="" disabled={busy} onChange={(e) => void choose(e.target.value)} className="min-h-12 w-full rounded-lg border-2 border-input bg-background px-3 text-base text-foreground">
        <option value="" disabled>{t(busy ? ownerModuleUi.switching : ownerModuleUi.choose)}</option>
        {OWNER_MODULES.map((role) => <option key={role} value={role}>{t(accountTypeLabel[role])}</option>)}
      </select>
    </label>
    {failed && <p role="alert" className="text-sm font-semibold text-destructive">{t(ownerModuleUi.failed)}</p>}
  </div>;
  if (!header) return controls;
  return <details ref={menu} className="group relative">
    <summary className="flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-center [&::-webkit-details-marker]:hidden" aria-label={t(ownerModuleUi.menu)} title={t(ownerModuleUi.menu)}><Settings2 aria-hidden className="h-5 w-5" /></summary>
    <div className="absolute left-1/2 z-30 w-64 max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-lg border bg-background p-3 text-foreground shadow-sm">{controls}<Button asChild variant="link" className="min-h-12 h-auto w-full whitespace-normal"><Link to="/pharmacy">{t(ownerModuleUi.menu)}</Link></Button></div>
  </details>;
}