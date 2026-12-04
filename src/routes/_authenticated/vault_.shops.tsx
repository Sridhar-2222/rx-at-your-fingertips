// Bharose AI Store → From my shops (owner, 23 Nov 2026). Page flip: the list of vaults that shops opened for me;
// tapping one opens only that vault (papers + "Stop this shop") with ← Back. A claim or join started before sign-in
// (kept on this phone by the link pages) is shown on top and finished with one tap.
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SiteShell } from "@/components/site-shell";
import { BackHome } from "@/components/task-nav";
import { Loading, LoadFailed } from "@/components/net-status";
import { BizBadge } from "@/components/biz-badge";
import { ItemList } from "@/components/biz-vaults";
import { ClaimCard, JoinCard, clearPending } from "@/components/shop-vault-cards";
import { useLang } from "@/lib/i18n";
import { VAULT_BRAND } from "@/lib/vault-hub";
import { bvUi as u, failText, PENDING_KEY, pendingFrom, STATUS } from "@/lib/biz-vault-core";
import { myVaults, stopVault, vaultItems } from "@/lib/biz-vault";

export const Route = createFileRoute("/_authenticated/vault_/shops")({
  validateSearch: (s: Record<string, unknown>): { v?: string } => (typeof s["v"] === "string" && /^[0-9a-f-]{36}$/.test(s["v"]) ? { v: s["v"] } : {}),
  head: () => ({ meta: [{ title: "From my shops — Bharose AI Store" }, { name: "robots", content: "noindex" }] }),
  component: ShopVaultsPage,
});

function readPending() {
  try { return pendingFrom(localStorage.getItem(PENDING_KEY), Date.now()); } catch { return null; }
}

function ShopVaultsPage() {
  const { t } = useLang();
  const { v } = Route.useSearch();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [pending, setPending] = useState(readPending);
  const list = useQuery({ queryKey: ["my-biz-vaults"], queryFn: myVaults });
  const done = (id?: string) => {
    clearPending(); setPending(null);
    void qc.invalidateQueries({ queryKey: ["my-biz-vaults"] });
    if (id) void navigate({ to: "/vault/shops", search: { v: id }, replace: true });
  };
  const open = v ? list.data?.find((x) => x.id === v) : undefined;
  return (
    <SiteShell brand={VAULT_BRAND}>
      <main className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        {v ? (
          <button type="button" onClick={() => void navigate({ to: "/vault/shops", search: {} })} className="min-h-11 font-semibold">{t(u.back)}</button>
        ) : <BackHome />}
        {!v && pending && (pending.kind === "claim"
          ? <ClaimCard code={pending.code} onDone={(id) => done(id)} />
          : <JoinCard code={pending.code} onDone={() => done()} />)}
        {list.isLoading ? <Loading /> : list.error ? <LoadFailed onRetry={() => void list.refetch()} /> : v ? (
          open ? <OneVault vault={open} /> : <p>{t(u.noShopVaults)}</p>
        ) : (
          <>
            <h1 className="text-3xl font-bold text-primary">{t(u.myShopVaults)}</h1>
            {!list.data?.length ? <p>{t(u.noShopVaults)}</p> : (
              <ul className="space-y-2">
                {list.data.map((x) => (
                  <li key={x.id}>
                    <button type="button" onClick={() => void navigate({ to: "/vault/shops", search: { v: x.id } })}
                      className="flex min-h-16 w-full items-center gap-3 rounded-2xl border-2 bg-card px-3 text-left">
                      <BizBadge b={{ name: x.business_name, logo: x.logo }} size={44} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-lg font-bold">{x.business_name}</span>
                        <span className="block text-sm">{x.items} {t(u.items)} · {t(STATUS[x.status])}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </main>
    </SiteShell>
  );
}

function OneVault({ vault }: { vault: Awaited<ReturnType<typeof myVaults>>[number] }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const items = useQuery({ queryKey: ["biz-vault-items", vault.id], queryFn: () => vaultItems(vault.id) });
  const stop = useMutation({ mutationFn: () => stopVault(vault.id), onSuccess: () => void qc.invalidateQueries({ queryKey: ["my-biz-vaults"] }) });
  return (
    <div className="space-y-4">
      <header className="flex items-center gap-3">
        <BizBadge b={{ name: vault.business_name, logo: vault.logo }} size={56} />
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold text-primary">{vault.business_name}</h1>
          <p role="status" className="text-sm">{t(STATUS[vault.status])}</p>
        </div>
      </header>
      <ItemList items={items.data} loading={items.isLoading} failed={!!items.error} onRetry={() => void items.refetch()} />
      {vault.status !== "ended" && (
        <button type="button" disabled={stop.isPending} onClick={() => { if (window.confirm(t(u.stopAsk))) stop.mutate(); }}
          className="min-h-12 w-full rounded-xl border-2 border-destructive font-bold text-destructive">{t(u.stop)}</button>
      )}
      {stop.error && <p role="alert" className="font-semibold text-destructive">{t(failText(stop.error.message))}</p>}
    </div>
  );
}
