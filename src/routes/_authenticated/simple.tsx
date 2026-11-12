// Simple chemist screen (owner, 12 Nov 2026): buttons only. Shortage list = one photo -> read by Gemini Flash
// (/api/shortage-read) -> order to the linked distributor. Feedback is only a flash message. Lines that could not
// go into the order are listed as "Not uploaded". Stock photos use the existing quick-photo flow (/photo-pilot).
import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, ClipboardList, Loader2 } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { useMyShops } from "@/hooks/use-my-shops";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { compressImage, PHOTO } from "@/lib/image-compress";
import { clearPending, keepPending, loadPending, type PendingShortage } from "@/lib/simple-store";
import {
  missingFromNote, notUploaded, orderBadge, orderItems, orderNote, simpleUi as u, type SimpleLine,
} from "@/lib/simple";

export const Route = createFileRoute("/_authenticated/simple")({ component: SimplePage });

type Flash = { tone: "ok" | "bad"; text: string; retry?: boolean; list?: string[] };
const big =
  "flex min-h-28 w-full items-center justify-center gap-3 rounded-2xl bg-primary px-4 text-2xl font-bold text-primary-foreground shadow active:scale-[0.98] disabled:opacity-60";

function SimplePage() {
  const shops = useMyShops();
  const { session, ready } = useSession();
  const shop = (shops.data ?? []).find((s) => s.businesses?.kind === "chemist")?.business_id;
  const user = session?.user.id;
  return (
    <SiteShell>
      <main className="mx-auto max-w-md space-y-5 px-4 py-6">
        {!ready || shops.isLoading ? (
          <Loader2 className="mx-auto size-10 animate-spin text-primary" aria-label="…" />
        ) : shop && user ? (
          <Simple key={`${user}:${shop}`} shop={shop} user={user} />
        ) : (
          <Navigate to="/pharmacy" replace />
        )}
      </main>
    </SiteShell>
  );
}

function Simple({ shop, user }: { shop: string; user: string }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const camera = useRef<HTMLInputElement>(null);
  const [flash, setFlash] = useState<Flash | null>(null);
  const [busy, setBusy] = useState(false);
  const [choose, setChoose] = useState<PendingShortage | null>(null);

  const links = useQuery({
    queryKey: ["simple-links", shop],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_trade_links", { p_business: shop });
      if (error) throw error;
      return (data ?? []).filter((l) => l.status === "active" && l.i_am === "chemist");
    },
  });

  // Reminder: a photo that was not sent last time is still on the phone.
  useEffect(() => {
    void loadPending(user, shop).then((p) => { if (p) setFlash({ tone: "bad", text: t(u.pending), retry: true }); }).catch(() => {});
  }, [user, shop]); // eslint-disable-line react-hooks/exhaustive-deps

  async function send(p: PendingShortage) {
    setBusy(true);
    setFlash(null);
    try {
      const list = links.data ?? (await links.refetch()).data ?? [];
      const distributor = p.distributor ?? (list.length === 1 ? list[0]!.partner_id : undefined);
      if (!list.length) { setFlash({ tone: "bad", text: t(u.noDistributor) }); return; }
      if (!distributor) { setChoose(p); return; }
      const job = { ...p, distributor };
      await keepPending(user, job);
      const { data: s } = await supabase.auth.getSession();
      const form = new FormData();
      form.set("shop", shop);
      form.set("photo", job.file, "shortage.jpg");
      let res: Response;
      try {
        res = await fetch("/api/shortage-read", { method: "POST", body: form, headers: { authorization: `Bearer ${s.session?.access_token ?? ""}` } });
      } catch { setFlash({ tone: "bad", text: t(u.failed), retry: true }); return; }
      const body = (await res.json().catch(() => null)) as { ok?: boolean; lines?: SimpleLine[]; error?: string } | null;
      if (!res.ok || !body?.ok || !body.lines) {
        setFlash({ tone: "bad", text: t(body?.error === "not_configured" ? u.notSetUp : u.failed), retry: body?.error !== "not_configured" });
        return;
      }
      const items = orderItems(body.lines);
      const missing = notUploaded(body.lines);
      if (!items.length) {
        await clearPending(user, shop);
        setFlash({ tone: "bad", text: t(u.noneRead), list: missing });
        return;
      }
      const { error } = await supabase.rpc("submit_order", {
        p_chemist: shop, p_distributor: distributor, p_request: job.id, p_note: orderNote(missing), p_items: items,
      });
      if (error) { setFlash({ tone: "bad", text: t(u.failed), retry: true }); return; }
      await clearPending(user, shop);
      setFlash({ tone: "ok", text: t(u.sent).replace("{n}", String(items.length)), list: missing });
      void qc.invalidateQueries({ queryKey: ["simple-orders", shop] });
    } catch {
      setFlash({ tone: "bad", text: t(u.failed), retry: true });
    } finally {
      setBusy(false);
    }
  }

  async function picked(files: FileList | null) {
    const raw = files?.[0];
    if (!raw) return;
    setBusy(true);
    try {
      const file = await compressImage(raw, PHOTO);
      const p: PendingShortage = { id: crypto.randomUUID(), shop, file };
      try { await keepPending(user, p); } catch { /* phone storage full: still try to send */ }
      await send(p);
    } finally {
      setBusy(false);
    }
  }

  async function retry() {
    const p = await loadPending(user, shop).catch(() => undefined);
    if (p) await send(p);
    else camera.current?.click();
  }

  return (
    <>
      {flash && (
        <div role="status" className={`space-y-2 rounded-2xl p-4 text-lg font-semibold ${flash.tone === "ok" ? "bg-green-100 text-green-900" : "bg-red-100 text-red-900"}`}>
          <p>{flash.text}</p>
          {!!flash.list?.length && (
            <div className="rounded-xl bg-white/70 p-3 text-base font-normal text-red-900">
              <p className="font-bold">{t(u.notUploaded)}</p>
              <ul className="list-disc pl-5">{flash.list.map((x, i) => <li key={i}>{x}</li>)}</ul>
            </div>
          )}
          {flash.retry && (
            <button type="button" onClick={() => void retry()} disabled={busy} className="min-h-14 w-full rounded-xl bg-red-700 text-xl font-bold text-white">
              {t(u.retry)}
            </button>
          )}
        </div>
      )}

      {choose ? (
        <div className="space-y-3">
          <p className="text-xl font-bold">{t(u.distributor)}</p>
          {(links.data ?? []).map((l) => (
            <button key={l.partner_id} type="button" className={big} onClick={() => { const p = { ...choose, distributor: l.partner_id }; setChoose(null); void send(p); }}>
              {l.partner_name}
            </button>
          ))}
        </div>
      ) : (
        <>
          <button type="button" className={big} disabled={busy} onClick={() => camera.current?.click()}>
            {busy ? <Loader2 className="size-8 animate-spin" /> : <ClipboardList className="size-8" />}
            {t(u.shortage)}
          </button>
          <input ref={camera} type="file" accept="image/*" capture="environment" hidden
            onChange={(e) => { const f = e.target.files; void picked(f).finally(() => { e.target.value = ""; }); }} />
          <Link to="/photo-pilot" className={big}>
            <Camera className="size-8" />
            {t(u.stock)}
          </Link>
        </>
      )}

      <MyOrders shop={shop} />
      <Link to="/pharmacy" className="block py-4 text-center text-base text-muted-foreground underline">{t(u.more)}</Link>
    </>
  );
}

function MyOrders({ shop }: { shop: string }) {
  const { t } = useLang();
  const orders = useQuery({
    queryKey: ["simple-orders", shop],
    queryFn: async () => {
      const { data, error } = await supabase.from("orders").select("id, status, note, created_at")
        .eq("chemist_id", shop).order("created_at", { ascending: false }).limit(20);
      if (error) throw error;
      const rows = data ?? [];
      if (!rows.length) return [];
      const { data: items, error: e2 } = await supabase.rpc("list_order_items_for_party", { p_business: shop, p_order_ids: rows.map((r) => r.id) });
      if (e2) throw e2;
      return rows.map((r) => ({
        ...r,
        items: (items ?? []).filter((i) => i.order_id === r.id),
      }));
    },
    refetchInterval: 30_000,
  });
  if (!orders.data?.length) return null;
  const badge = { waiting: "bg-amber-100 text-amber-900", confirmed: "bg-green-100 text-green-900", partial: "bg-blue-100 text-blue-900", notSupplied: "bg-red-100 text-red-900" };
  return (
    <section className="space-y-3 pt-2">
      <h2 className="text-xl font-bold text-primary">{t(u.orders)}</h2>
      {orders.data.map((o) => {
        const b = orderBadge(o.status);
        const missing = missingFromNote(o.note);
        const notSupplied = b === "waiting" ? [] : o.items.filter((i) => Number(i.confirmed_qty ?? 0) === 0).map((i) => i.product_name);
        return (
          <div key={o.id} className="space-y-1 rounded-2xl border p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-base">{new Date(o.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })} · {o.items.length}</span>
              <span className={`rounded-full px-3 py-1 text-sm font-bold ${badge[b]}`}>{t(u[b === "notSupplied" ? "notSupplied" : b])}</span>
            </div>
            {!!missing.length && <p className="text-sm text-red-800"><b>{t(u.notUploaded)}:</b> {missing.join(", ")}</p>}
            {!!notSupplied.length && b !== "notSupplied" && <p className="text-sm text-red-800"><b>{t(u.unavailable)}:</b> {notSupplied.join(", ")}</p>}
          </div>
        );
      })}
    </section>
  );
}
