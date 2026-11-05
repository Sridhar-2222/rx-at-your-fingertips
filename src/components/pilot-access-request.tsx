import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { parseShareRole, pilotRequestSucceeded, SHARE_ROLES, sharingRoles, sharingUi, validatePilotRequest, type RequestRole, type ShareRole } from "@/lib/pilot-sharing";

const input = "min-h-12 w-full rounded-lg border-2 border-input bg-background px-3 text-base";
export function PilotAccessRequest({ invited, referral }: { invited?: ShareRole | undefined; referral?: string | undefined }) {
  const { t } = useLang();
  const [name, setName] = useState("");
  const [role, setRole] = useState<RequestRole>(invited ?? "chemist");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [result, setResult] = useState<"received" | "failed" | "invalid" | null>(null);
  const [busy, setBusy] = useState(false);
  const [noPhone, setNoPhone] = useState(false);
  const inFlight = useRef(false);
  useEffect(() => { setRole(invited ?? "chemist"); setResult(null); }, [invited, referral]);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (inFlight.current) return;
    setResult(null);
    const args = validatePilotRequest({ name, role, phone, city, ref: referral });
    if (!args) { setResult("invalid"); return; }
    inFlight.current = true; setBusy(true); setNoPhone(!args.p_phone);
    try {
      const { data, error } = await supabase.rpc("request_pilot_access", args);
      setResult(pilotRequestSucceeded(data, error) ? "received" : "failed");
    } catch { setResult("failed"); }
    finally { inFlight.current = false; setBusy(false); }
  }
  return <details className="rounded-lg border p-3">
    <summary className="flex min-h-12 cursor-pointer items-center font-semibold text-primary">{t(sharingUi.ask)}</summary>
    <form onSubmit={submit} className="space-y-3 pt-3" onChange={() => setResult(null)}>
      <label className="block space-y-2"><span className="font-semibold">{t(sharingUi.name)}</span><input className={input} required minLength={2} maxLength={80} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} disabled={busy} /></label>
      <label className="block space-y-2"><span className="font-semibold">{t(sharingUi.role)}</span><select className={input} value={role} disabled={busy} onChange={(e) => { const value = e.target.value === "other" ? "other" : parseShareRole(e.target.value); if (value) setRole(value); }}>
        {[...SHARE_ROLES, "other" as const].map((id) => <option key={id} value={id}>{t(sharingRoles[id])}</option>)}
      </select></label>
      <label className="block space-y-2"><span className="font-semibold">{t(sharingUi.phone)}</span><input className={input} type="tel" minLength={6} maxLength={20} autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} disabled={busy} /></label>
      <label className="block space-y-2"><span className="font-semibold">{t(sharingUi.city)}</span><input className={input} maxLength={60} autoComplete="address-level2" value={city} onChange={(e) => setCity(e.target.value)} disabled={busy} /></label>
      <Button type="submit" disabled={busy} className="min-h-12 h-auto w-full whitespace-normal">{t(busy ? sharingUi.sending : sharingUi.submit)}</Button>
      {result && <p role={result === "received" ? "status" : "alert"} className={result === "received" ? "text-sm font-semibold" : "text-sm font-semibold text-destructive"}>{t(sharingUi[result])}</p>}
      {result === "received" && noPhone && <p className="text-sm">{t(sharingUi.withoutPhone)}</p>}
    </form>
  </details>;
}