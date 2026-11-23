// Customer side of customer vaults: one-tap claim ("Yes, this is my vault") and join-with-vault (with the consent
// tick). Used on the public link pages and on /vault/shops, where a claim started before sign-in is finished.
import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Loading, LoadFailed } from "@/components/net-status";
import { BizBadge } from "@/components/biz-badge";
import { useLang } from "@/lib/i18n";
import { previewBusiness } from "@/lib/biz-app";
import { bvUi as u, CLAIM_TEXT, failText, PENDING_KEY, pendingText, type Pending } from "@/lib/biz-vault-core";
import { claimVault, joinWithVault } from "@/lib/biz-vault";

export function savePending(kind: Pending["kind"], code: string) {
  try { localStorage.setItem(PENDING_KEY, pendingText(kind, code, Date.now())); } catch { /* private mode: the link still works after sign-in */ }
}
export function clearPending() {
  try { localStorage.removeItem(PENDING_KEY); } catch { /* ignore */ }
}

export function ClaimCard({ code, onDone }: { code: string; onDone: (vaultId: string) => void }) {
  const { t } = useLang();
  const claim = useMutation({
    mutationFn: () => claimVault(code),
    onSuccess: (r) => { if (r.status === "ok" || r.status === "bad_code") clearPending(); if (r.status === "ok" && r.vault_id) onDone(r.vault_id); },
  });
  const r = claim.data;
  return (
    <div className="space-y-3 rounded-2xl border-2 border-primary bg-card p-4">
      <p className="text-xl font-bold">{t(u.claimTitle)}</p>
      <button type="button" disabled={claim.isPending || r?.status === "ok"} onClick={() => claim.mutate()}
        className="min-h-14 w-full rounded-xl bg-primary text-lg font-bold text-primary-foreground disabled:opacity-50">{t(u.claimYes)}</button>
      {r && r.status !== "ok" && <p role="alert" className="font-semibold text-destructive">{t(CLAIM_TEXT[r.status])}</p>}
      {r?.status === "ok" && <p role="status" className="font-semibold">{t(u.claimDone)}{r.business_name ? ` — ${r.business_name}` : ""}</p>}
      {claim.error && <p role="alert" className="font-semibold text-destructive">{t(failText(claim.error.message))}</p>}
    </div>
  );
}

export function JoinCard({ code, onDone }: { code: string; onDone: () => void }) {
  const { t } = useLang();
  const [agree, setAgree] = useState(false);
  const preview = useQuery({ queryKey: ["biz-app", "preview", code], queryFn: () => previewBusiness(code) });
  const join = useMutation({ mutationFn: () => joinWithVault(code), onSuccess: () => { clearPending(); onDone(); } });
  if (preview.isLoading) return <Loading />;
  if (preview.error) return <LoadFailed onRetry={() => void preview.refetch()} />;
  if (!preview.data) return <p role="alert" className="font-semibold text-destructive">{t(u.shopNotFound)}</p>;
  return (
    <div className="space-y-4 rounded-2xl border-2 border-primary bg-card p-4">
      <p className="text-xl font-bold">{t(u.joinTitle)}</p>
      <div className="flex items-center gap-3">
        <BizBadge b={{ name: preview.data.business_name, logo: preview.data.logo }} size={56} />
        <p className="min-w-0 text-lg font-bold">{preview.data.business_name}</p>
      </div>
      <label className="flex items-start gap-3 rounded-xl border-2 p-3 font-semibold">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1 h-6 w-6 shrink-0" />
        {t(u.joinAgree)}
      </label>
      <button type="button" disabled={!agree || join.isPending} onClick={() => join.mutate()} className="min-h-14 w-full rounded-xl bg-primary text-lg font-bold text-primary-foreground disabled:opacity-50">{t(u.join)}</button>
      {join.error && <p role="alert" className="font-semibold text-destructive">{t(failText(join.error.message))}</p>}
    </div>
  );
}
