import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { SiteShell } from "@/components/site-shell";
import { Loading, LoadFailed } from "@/components/net-status";
import { BackHome, NotMember } from "@/components/task-nav";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { speakConfirm } from "@/lib/voice-confirm";
import { speakNow } from "@/components/medicine-today";
import { mUi } from "@/lib/modules";
import { classifyStockFreshness, formatStockTimestamp, visibleReportedQuantity, type StockFreshness } from "@/lib/stock-freshness";
import { ShopPicker, useMyShops } from "@/hooks/use-my-shops";
import { ShortageBulkAdd } from "@/components/shortage-bulk-add";
import { SayList } from "@/components/say-list";
import { ShortagePhotoRead } from "@/components/shortage-photo-read";
import { OrderSplit } from "@/components/order-split";
import type { SpokenLine } from "@/lib/spoken-list";

export const Route = createFileRoute("/_authenticated/shortages")({
  head: () => ({
    meta: [
      { title: "Shortage list — Rx Fingertip" },
      { name: "description", content: "Note medicines running out and send them to a linked distributor as an order." },
      { property: "og:title", content: "Shortage list — Rx Fingertip" },
      { property: "og:description", content: "Chemist shortage list to order." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ShortagesPage,
});

type Item = { id: string; product_name: string; qty: number; note: string | null; status: string };
const stockFreshnessCopy: Record<StockFreshness, { en: string; te: string }> = {
  fresh: mUi.snapshotFresh,
  needs_update: mUi.snapshotNeedsUpdate,
  stale: mUi.snapshotStale,
};
const input = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3";

function ShortagesPage() {
  const { t } = useLang();
  const shops = useMyShops();
  const [picked, setPicked] = useState<string | null>(null);
  const list = (shops.data ?? []).filter((s) => s.businesses?.kind === "chemist");
  const biz = picked ?? list[0]?.business_id;
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <BackHome />
        <h1 className="text-3xl font-bold text-primary">{t(mUi.shortTitle)}</h1>
        {shops.isLoading ? <Loading /> : shops.error ? <LoadFailed message={mUi.loadFailed} onRetry={() => shops.refetch()} /> : !biz ? (
          <NotMember message={mUi.noShop} />
        ) : (
          <>
            <ShopPicker list={list} value={biz} onChange={setPicked} />
            <Shortages key={biz} biz={biz} />
            <Lookup biz={biz} />
          </>
        )}
      </div>
    </SiteShell>
  );
}

function Shortages({ biz }: { biz: string }) {
  const { t, lang } = useLang();
  const qc = useQueryClient();
  const [name, setName] = useState(""); const [qty, setQty] = useState("1"); const [note, setNote] = useState("");
  const [err, setErr] = useState<string | null>(null); const [msg, setMsg] = useState<string | null>(null);
  const [dist, setDist] = useState("");
  const [added, setAdded] = useState<string | null>(null);
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const items = useQuery({
    queryKey: ["shortages", biz],
    queryFn: async () => {
      const { data, error } = await supabase.from("shortage_items").select("id, product_name, qty, note, status").eq("business_id", biz).order("created_at", { ascending: false }).limit(500);
      if (error) throw error;
      return data as Item[];
    },
  });
  const links = useQuery({
    queryKey: ["links", biz],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_trade_links", { p_business: biz });
      if (error) throw error;
      return (data ?? []).filter((l) => l.status === "active" && l.i_am === "chemist");
    },
  });
  const add = useMutation({
    mutationFn: async () => {
      const q = Number(qty);
      if (!name.trim() || !Number.isFinite(q) || q <= 0) throw new Error("invalid");
      const { data: u } = await supabase.auth.getUser();
      const { error } = await supabase.from("shortage_items").insert({ business_id: biz, product_name: name.trim(), qty: q, note: note.trim() || null, created_by: u.user!.id });
      if (error) throw error;
    },
    onSuccess: () => { setName(""); setQty("1"); setNote(""); setErr(null); qc.invalidateQueries({ queryKey: ["shortages", biz] }); },
    onError: () => setErr(t(mUi.saveFailed)),
  });
  const setStatus = useMutation({
    mutationFn: async ({ ids, status }: { ids: string[]; status: string }) => {
      const { error } = await supabase.from("shortage_items").update({ status }).in("id", ids);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["shortages", biz] }),
    onError: () => setErr(t(mUi.saveFailed)),
  });
  const openItems = (items.data ?? []).filter((i) => i.status === "open");
  const send = useMutation({
    mutationFn: async () => {
      const d = dist || links.data?.[0]?.partner_id;
      if (!d || !openItems.length) throw new Error("invalid");
      const { error } = await supabase.rpc("submit_order", {
        p_chemist: biz, p_distributor: d, p_request: requestId, p_note: "",
        p_items: openItems.slice(0, 100).map((i) => ({ product_name: i.product_name, qty: i.qty })),
      });
      if (error) throw error;
      await setStatus.mutateAsync({ ids: openItems.slice(0, 100).map((i) => i.id), status: "ordered" });
    },
    onSuccess: () => {
      setMsg(t(mUi.orderSent));
      const d = dist || links.data?.[0]?.partner_id;
      speakConfirm("order_sent", { count: Math.min(openItems.length, 100), name: links.data?.find((l) => l.partner_id === d)?.partner_name }, lang);
      setRequestId(crypto.randomUUID()); qc.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: () => { setErr(t(mUi.saveFailed)); speakConfirm("order_failed", {}, lang); },
  });
  const addMany = useMutation({
    mutationFn: async (lines: SpokenLine[]) => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("signed_out");
      const { error } = await supabase.from("shortage_items").insert(lines.map((l) => ({ business_id: biz, product_name: l.name, qty: l.qty, note: null, created_by: u.user!.id })));
      if (error) throw error;
      return lines.length;
    },
    onSuccess: (n) => {
      const text = lang === "te" ? `${n} మందులు షార్టేజ్ లిస్ట్‌లో చేర్చాను ✅` : `Added ${n} to the shortage list ✅`;
      setAdded(text); speakNow(text, lang === "te" ? "te" : "en"); qc.invalidateQueries({ queryKey: ["shortages", biz] });
    },
    onError: () => setErr(t(mUi.saveFailed)),
  });
  const submit = (e: FormEvent) => { e.preventDefault(); add.mutate(); };
  const label = (s: string) => t(s === "open" ? mUi.open : s === "ordered" ? mUi.ordered : mUi.done);
  return (
    <section className="space-y-4">
      <ShortagePhotoRead biz={biz} />
      <OrderSplit biz={biz} items={openItems.slice(0, 200).map((i) => ({ id: i.id, product_name: i.product_name, qty: Number(i.qty) || 1 }))} links={links.data ?? []} />
      <details className="rounded-2xl border-2 bg-card p-3">
      <summary aria-label="More" className="flex min-h-12 cursor-pointer list-none items-center justify-center text-3xl">➕</summary>
      <div className="mt-3 space-y-4">
      <SayList title={{ en: "🎤 Say the shortage list", te: "🎤 షార్టేజ్ లిస్ట్ చెప్పండి" }} action={{ en: "✅ Add all", te: "✅ అన్నీ చేర్చు" }}
        busy={addMany.isPending} onAction={async (lines) => { setErr(null); setAdded(null); try { await addMany.mutateAsync(lines); return true; } catch { return false; } }} />
      {added && <p role="status" className="text-lg font-bold text-primary">{added}</p>}
      <form onSubmit={submit} className="space-y-3 rounded-2xl border-2 bg-card p-4">
        <label className="block font-semibold">{t(mUi.medicine)}<input value={name} onChange={(e) => setName(e.target.value)} maxLength={200} required className={input} /></label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block min-w-0 font-semibold">{t(mUi.qty)}<input value={qty} onChange={(e) => setQty(e.target.value)} inputMode="decimal" className={input} /></label>
          <label className="block min-w-0 font-semibold">{t(mUi.note)}<input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} className={input} /></label>
        </div>
        {err && <p role="alert" className="text-destructive">{err}</p>}
        <button disabled={add.isPending} className="min-h-12 w-full rounded-xl bg-primary font-bold text-primary-foreground">{t(mUi.add)}</button>
      </form>
      <ShortageBulkAdd biz={biz} />
      </div>
      </details>

      {items.isLoading && <Loading />}
      {items.error && <LoadFailed message={mUi.loadFailed} onRetry={() => items.refetch()} />}
      {items.data?.length === 0 && <p>{t(mUi.empty)}</p>}
      <ul className="space-y-2">
        {items.data?.map((i) => (
          <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card p-3">
            <span className="min-w-0 break-words"><b>{i.product_name}</b> × {i.qty}{i.note ? ` — ${i.note}` : ""}</span>
            <span className="flex items-center gap-2">
              <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-bold">{label(i.status)}</span>
              {i.status !== "done" && <button type="button" disabled={setStatus.isPending} onClick={() => { setErr(null); setStatus.mutate({ ids: [i.id], status: "done" }); }} className="min-h-11 disabled:opacity-50 rounded-lg border-2 border-primary px-3 text-sm font-semibold text-primary">{t(mUi.markDone)}</button>}
            </span>
          </li>
        ))}
      </ul>

      <div className="space-y-2 rounded-2xl border-2 border-accent p-4">
        {links.data?.length === 0 ? (
          <p>{t(mUi.noLinks)} <Link to="/orders" className="font-semibold text-primary underline">→</Link></p>
        ) : (
          <>
            <label className="block font-semibold">{t(mUi.pickDistributor)}
              <select value={dist || links.data?.[0]?.partner_id || ""} onChange={(e) => setDist(e.target.value)} className={input}>
                {links.data?.map((l) => <option key={l.partner_id} value={l.partner_id}>{l.partner_name}</option>)}
              </select>
            </label>
            <button type="button" disabled={!openItems.length || send.isPending} onClick={() => { setMsg(null); send.mutate(); }} className="min-h-12 w-full rounded-xl bg-accent font-bold text-accent-foreground disabled:opacity-50">
              {t(mUi.sendOrder)} ({openItems.length})
            </button>
          </>
        )}
        {msg && <p role="status" className="font-semibold">{msg} <Link to="/orders" className="text-primary underline">→</Link></p>}
      </div>
    </section>
  );
}

function Lookup({ biz }: { biz: string }) {
  const { t } = useLang();
  const [q, setQ] = useState("");
  const res = useQuery({
    queryKey: ["dist-stock", biz, q],
    enabled: q.trim().length >= 2,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_distributor_stock_for_chemist", {
        // SQL explicitly accepts NULL to search all linked distributors.
        p_chemist: biz, p_distributor: null as unknown as string, p_search: q.trim(),
      });
      if (error) throw error;
      return data;
    },
  });
  const names = useQuery({
    queryKey: ["links", biz, "names"],
      queryFn: async () => Object.fromEntries(((await supabase.rpc("list_trade_links", { p_business: biz })).data ?? []).map((l) => [l.partner_id, l.partner_name])),
  });
  return (
    <section className="space-y-2">
      <h2 className="text-xl font-bold text-primary">{t(mUi.lookup)}</h2>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label={t(mUi.lookup)} className={input} />
      {res.error && <LoadFailed message={mUi.loadFailed} onRetry={() => res.refetch()} />}
      {res.data?.length === 0 && q.trim().length >= 2 && <p>{t(mUi.stockNoMatches)}</p>}
      <ul className="space-y-2">
        {res.data?.map((s) => {
          const freshness = classifyStockFreshness(s.reported_at);
          const exactQty = visibleReportedQuantity(s.visibility_mode, s.available_qty);
          return <li key={`${s.distributor_id}-${s.inventory_id}`} className="rounded-xl border bg-card p-3 text-sm">
            <b>{s.product_name}</b> — {names.data?.[s.distributor_id] ?? s.distributor_name}
            <span className="ml-2 inline-block rounded-full bg-muted px-2 py-0.5 text-xs font-bold">{t(stockFreshnessCopy[freshness])}</span>
            <div className="mt-1 text-muted-foreground">
              {exactQty !== null ? `${t(mUi.stockReportedQty)}: ${exactQty}` : s.has_stock ? t(mUi.stockAvailable) : t(mUi.stockUnavailable)}
              {formatStockTimestamp(s.reported_at) && <> · {t(mUi.stockLastUploaded)} {formatStockTimestamp(s.reported_at)}</>}
              {formatStockTimestamp(s.updated_at) && <> · {t(mUi.stockAppUpdated)} {formatStockTimestamp(s.updated_at)}</>}
            </div>
          </li>;
        })}
      </ul>
    </section>
  );
}
