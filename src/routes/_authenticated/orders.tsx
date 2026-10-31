import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { SiteShell } from "@/components/site-shell";
import { Loading, LoadFailed } from "@/components/net-status";
import { BackHome, NotMember } from "@/components/task-nav";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { BillInfo, LedgerSection } from "@/components/bills-ledger";
import { PriceAndBill, ReceiveOrder, ReceivedInfo, type FulfilItem } from "@/components/order-fulfilment";
import { AcceptInvite, InvitePanel, ReturnsSection } from "@/components/returns-invites";
import {
  answerStatus, isShopCode, lineErrText, linkStatusText, orUi, rpcErrText, statusText, validateLines, type Line, type LineErr,
} from "@/lib/orders";

export const Route = createFileRoute("/_authenticated/orders")({
  head: () => ({
    meta: [
      { title: "Orders — Rx Fingertip" },
      { name: "description", content: "Chemists send orders to linked distributors; distributors confirm or mark short supply." },
      { property: "og:title", content: "Orders — Rx Fingertip" },
      { property: "og:description", content: "Chemist to distributor ordering for linked shops." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: OrdersPage,
});

type Shop = { business_id: string; role: string; businesses: { legal_name: string; kind: string } | null };
type LinkRow = { link_id: string; partner_id: string; partner_name: string; status: string; i_am: string };
type StockSuggestion = { inventory_id: string; distributor_id: string; distributor_name: string; product_name: string; has_stock: boolean; available_qty: number | null; visibility_mode: string; reported_at: string; updated_at: string };
type StockShareRow = { link_id: string; chemist_id: string; chemist_name: string; visibility_mode: string; updated_at: string | null };
type Order = {
  id: string; chemist_id: string; distributor_id: string; status: string; note: string | null; created_at: string;
  order_items: FulfilItem[];
  bills: BillRow | BillRow[] | null;
  order_receipts: { received_at: string } | { received_at: string }[] | null;
};
type BillRow = { id: string; bill_number: string; grand_total: number; file_path: string | null };
const billOf = (o: Order): BillRow | null => (Array.isArray(o.bills) ? o.bills[0] ?? null : o.bills);
const receiptOf = (o: Order) => (Array.isArray(o.order_receipts) ? o.order_receipts[0] ?? null : o.order_receipts);

function errMsg(t: (x: { en: string; te: string }) => string, e: unknown, fallback: { en: string; te: string }) {
  const m = (e as { message?: string })?.message ?? "";
  const k = Object.keys(rpcErrText).find((key) => m.includes(key));
  return t((k && rpcErrText[k]) || fallback);
}

function OrdersPage() {
  const { t } = useLang();
  const shops = useQuery({
    queryKey: ["my-shops-kind"],
    queryFn: async () => {
      const { data, error } = await supabase.from("business_members").select("business_id, role, businesses(legal_name, kind)");
      if (error) throw error;
      return (data ?? []) as Shop[];
    },
  });
  const [picked, setPicked] = useState<string | null>(null);
  if (shops.isLoading) return <SiteShell><Loading className="p-8" /></SiteShell>;
  if (shops.error) return <SiteShell><LoadFailed className="p-8" message={orUi.loadFailed} onRetry={() => shops.refetch()} /></SiteShell>;
  const list = shops.data!.filter((s) => s.businesses?.kind === "chemist" || s.businesses?.kind === "distributor");
  const cur = list.find((s) => s.business_id === picked) ?? list[0];
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <BackHome />
        <h1 className="text-3xl font-bold text-primary">{t(orUi.title)}</h1>
        {!cur ? (
          <NotMember message={shops.data!.length ? orUi.wrongKind : orUi.noShop} />
        ) : (
          <>
            {list.length > 1 ? (
              <select aria-label="Shop" value={cur.business_id} onChange={(e) => setPicked(e.target.value)} className="min-h-12 w-full rounded-lg border-2 border-input bg-background px-3 font-semibold">
                {list.map((s) => <option key={s.business_id} value={s.business_id}>{s.businesses?.legal_name}</option>)}
              </select>
            ) : (
              <p className="text-lg font-semibold">{cur.businesses?.legal_name}</p>
            )}
            {cur.businesses?.kind === "chemist"
              ? <ChemistView key={cur.business_id} shop={cur} />
              : <DistributorView key={cur.business_id} shop={cur} />}
            <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">{t(orUi.billLater)}</p>
          </>
        )}
      </div>
    </SiteShell>
  );
}

function useLinks(biz: string) {
  return useQuery({
    queryKey: ["trade-links", biz],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_trade_links", { p_business: biz });
      if (error) throw error;
      return (data ?? []) as LinkRow[];
    },
  });
}
function useOrders(biz: string, side: "chemist_id" | "distributor_id") {
  return useQuery({
    queryKey: ["orders", biz],
    queryFn: async () => {
      const { data, error } = await supabase.from("orders")
        .select("id, chemist_id, distributor_id, status, note, created_at, order_items(id, product_name, requested_qty, confirmed_qty, confirmed_rate, gst_percent, batch, expiry_date, inventory_id), bills(id, bill_number, grand_total, file_path), order_receipts(received_at)")
        .eq(side, biz).order("created_at", { ascending: false }).limit(200);
      if (error) throw error;
      return (data ?? []) as Order[];
    },
  });
}

const card = "rounded-xl border bg-card p-4 space-y-3";
const btn = "min-h-12 rounded-lg bg-primary px-4 font-bold text-primary-foreground disabled:opacity-60";
const input = "min-h-12 w-full rounded-lg border-2 border-input bg-background px-3";

function Pill({ s, map }: { s: string; map: Record<string, { en: string; te: string }> }) {
  const { t } = useLang();
  const tone = s === "accepted" || s === "active" ? "bg-primary text-primary-foreground" : s === "submitted" || s === "pending" || s === "part_fulfilled" ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground";
  return <span className={`inline-block shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${tone}`}>{map[s] ? t(map[s]) : s}</span>;
}

function CancelOrderButton({ order, biz }: { order: string; biz: string }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [err, setErr] = useState<string | null>(null);
  const m = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("cancel_order", { p_order: order });
      if (error) throw error;
    },
    onSuccess: () => {
      setErr(null);
      qc.invalidateQueries({ queryKey: ["orders", biz] });
      qc.invalidateQueries({ queryKey: ["chemist-shared-stock"] });
    },
    onError: (e) => setErr(errMsg(t, e, orUi.sendFailed)),
  });
  return (
    <div className="mt-2">
      <button type="button" disabled={m.isPending} className="min-h-10 rounded-lg border-2 border-input px-3 text-sm font-bold"
        onClick={() => { if (window.confirm(t(orUi.cancelConfirm))) m.mutate(); }}>
        {m.isPending ? t(orUi.cancelling) : t(orUi.cancelOrder)}
      </button>
      {err && <p role="alert" className="text-sm font-semibold text-destructive">{err}</p>}
    </div>
  );
}

function ChemistView({ shop }: { shop: Shop }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const biz = shop.business_id;
  const links = useLinks(biz);
  const orders = useOrders(biz, "chemist_id");
  const active = (links.data ?? []).filter((l) => l.status === "active");
  const names = Object.fromEntries((links.data ?? []).map((l) => [l.partner_id, l.partner_name]));
  const isAdmin = shop.role === "owner" || shop.role === "admin";

  const [code, setCode] = useState("");
  const [linkMsg, setLinkMsg] = useState<string | null>(null);
  const linkM = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("request_trade_link", { p_chemist: biz, p_distributor: code.trim() });
      if (error) throw error;
    },
    onSuccess: () => { setCode(""); setLinkMsg(t(orUi.requestSent)); qc.invalidateQueries({ queryKey: ["trade-links", biz] }); },
    onError: (e) => setLinkMsg(errMsg(t, e, orUi.sendFailed)),
  });

  return (
    <div className="space-y-5">
      <NewOrder biz={biz} active={active} />
      <section className={card} aria-labelledby="sent-h">
        <h2 id="sent-h" className="text-xl font-bold text-primary">{t(orUi.sentOrders)}</h2>
        {orders.isLoading && <Loading />}
        {orders.error && <LoadFailed message={orUi.loadFailed} onRetry={() => orders.refetch()} />}
        {orders.data?.length === 0 && <p>{t(orUi.noOrders)}</p>}
        <ul className="space-y-3">
          {orders.data?.map((o) => (
            <li key={o.id} className="rounded-lg border p-3">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold">{t(orUi.to)}: {names[o.distributor_id] ?? "—"}</p>
                <Pill s={o.status} map={statusText} />
              </div>
              <p className="text-xs text-muted-foreground">{new Date(o.created_at).toLocaleString()}</p>
              <ul className="mt-2 space-y-1 text-sm">
                {o.order_items.map((i) => (
                  <li key={i.id} className="flex justify-between gap-2">
                    <span>{i.product_name}<span className="block text-xs text-muted-foreground">{t(i.inventory_id ? receiptOf(o) ? orUi.stockConsumedLine : o.status === "submitted" ? orUi.stockLinkedLine : orUi.stockReservedLine : orUi.stockManualLine)}</span></span>
                    <span className="shrink-0 font-semibold">{Number(i.requested_qty)}{i.confirmed_qty !== null && <> → {Number(i.confirmed_qty)}</>}</span>
                  </li>
                ))}
              </ul>
              {o.note && <p className="mt-1 text-sm italic">{o.note}</p>}
              {billOf(o) && <BillInfo bill={billOf(o)!} />}
              {receiptOf(o) ? <ReceivedInfo at={receiptOf(o)!.received_at} /> : o.status === "billed" && <ReceiveOrder order={o.id} biz={biz} items={o.order_items} />}
              {["submitted", "accepted", "part_fulfilled"].includes(o.status) && !billOf(o) && <CancelOrderButton order={o.id} biz={biz} />}
            </li>
          ))}
        </ul>
      </section>
      <LedgerSection biz={biz} side="chemist" partners={active} />
      <ReturnsSection biz={biz} side="chemist" partners={active} />
      <section className={card} aria-labelledby="dist-h">
        <h2 id="dist-h" className="text-xl font-bold text-primary">{t(orUi.distributors)}</h2>
        {links.data?.length === 0 && <p>{t(orUi.noLinks)}</p>}
        <ul className="space-y-2">
          {links.data?.map((l) => (
            <li key={l.link_id} className="flex items-center justify-between gap-2"><span className="font-semibold">{l.partner_name}</span><Pill s={l.status} map={linkStatusText} /></li>
          ))}
        </ul>
        <AcceptInvite biz={biz} isAdmin={isAdmin} />
        {isAdmin && (
          <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); setLinkMsg(null); if (!isShopCode(code)) { setLinkMsg(t(orUi.badCode)); return; } linkM.mutate(); }}>
            <label className="block font-semibold" htmlFor="dcode">{t(orUi.addDist)}</label>
            <p className="text-sm text-muted-foreground">{t(orUi.codeLabel)}</p>
            <input id="dcode" value={code} onChange={(e) => setCode(e.target.value)} className={input} autoComplete="off" />
            <button className={btn} disabled={linkM.isPending}>{t(orUi.sendRequest)}</button>
            {linkMsg && <p role="status" className="font-semibold">{linkMsg}</p>}
          </form>
        )}
      </section>
    </div>
  );
}

function NewOrder({ biz, active }: { biz: string; active: LinkRow[] }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [dist, setDist] = useState("");
  const [lines, setLines] = useState<Line[]>([{ product_name: "", qty: "" }]);
  const [activeLine, setActiveLine] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [errs, setErrs] = useState<Record<number, LineErr>>({});
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [reqId, setReqId] = useState(() => crypto.randomUUID());
  const distId = dist || active[0]?.partner_id || "";
  const stockSearch = activeLine === null ? "" : (lines[activeLine]?.product_name ?? "").trim();
  const stock = useQuery({
    queryKey: ["chemist-shared-stock", biz, distId, stockSearch],
    enabled: !!distId && stockSearch.length >= 2,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_distributor_stock_for_chemist", {
        p_chemist: biz, p_distributor: distId, p_search: stockSearch,
      });
      if (error) throw error;
      return data ?? [];
    },
    refetchInterval: 60_000,
  });
  const m = useMutation({
    mutationFn: async (items: { product_name: string; qty: number; inventory_id?: string }[]) => {
      const { error } = await supabase.rpc("submit_order", { p_chemist: biz, p_distributor: distId, p_request: reqId, p_note: note, p_items: items });
      if (error) throw error;
    },
    onSuccess: () => {
      setMsg({ ok: true, text: t(orUi.sent) });
      setLines([{ product_name: "", qty: "" }]); setActiveLine(null); setNote(""); setReqId(crypto.randomUUID());
      qc.invalidateQueries({ queryKey: ["orders", biz] });
    },
    onError: (e) => setMsg({ ok: false, text: errMsg(t, e, orUi.sendFailed) }),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault(); setMsg(null);
    const v = validateLines(lines);
    if (!v.ok) { setErrs(v.errors); if (v.empty && !Object.keys(v.errors).length) setMsg({ ok: false, text: t(orUi.needItem) }); return; }
    setErrs({}); m.mutate(v.items);
  };
  const set = (i: number, k: "product_name" | "qty", val: string) => setLines((ls) => ls.map((l, j) =>
    j === i ? k === "product_name" ? { ...l, product_name: val, inventory_id: undefined } : { ...l, qty: val } : l));
  const chooseStock = (i: number, s: StockSuggestion) => {
    setLines((ls) => ls.map((l, j) => j === i ? { ...l, product_name: s.product_name, inventory_id: s.inventory_id } : l));
    setActiveLine(null);
  };

  return (
    <section className={card} aria-labelledby="new-h">
      <h2 id="new-h" className="text-xl font-bold text-primary">{t(orUi.newOrder)}</h2>
      {active.length === 0 ? (
        <p role="status" className="rounded-lg border-2 border-accent bg-accent/15 p-3">{t(orUi.needLink)}</p>
      ) : (
        <form onSubmit={submit} className="space-y-3" noValidate>
          <label className="block space-y-1">
            <span className="font-semibold">{t(orUi.pickDist)}</span>
            <select value={distId} onChange={(e) => { setDist(e.target.value); setActiveLine(null); setLines((ls) => ls.map((l) => ({ ...l, inventory_id: undefined }))); }} className={input}>
              {active.map((l) => <option key={l.partner_id} value={l.partner_id}>{l.partner_name}</option>)}
            </select>
          </label>
          <p className="text-sm text-muted-foreground">{t(orUi.stockHint)}</p>
          <p className="text-xs text-muted-foreground">{t(orUi.manualOrderNote)}</p>
          {lines.map((l, i) => (
            <div key={i} className="space-y-1">
              <div className="flex gap-2">
                <input aria-label={t(orUi.medicine)} placeholder={t(orUi.medicine)} value={l.product_name}
                  onFocus={() => setActiveLine(i)} onChange={(e) => { setActiveLine(i); set(i, "product_name", e.target.value); }}
                  className={`${input} min-w-0 flex-1`} />
                <input aria-label={t(orUi.qty)} placeholder={t(orUi.qty)} inputMode="decimal" value={l.qty} onChange={(e) => set(i, "qty", e.target.value)} className="min-h-12 w-20 shrink-0 rounded-lg border-2 border-input bg-background px-2" />
              </div>
              {activeLine === i && stockSearch.length >= 2 && (
                <div className="rounded-lg border bg-background p-2">
                  {stock.isLoading && <Loading />}
                  {stock.error && <p role="alert" className="text-sm text-destructive">{t(orUi.loadFailed)}</p>}
                  {stock.data && stock.data.length > 0 ? (
                    <ul className="space-y-1">
                      {stock.data.map((s) => (
                        <li key={`${s.distributor_id}-${s.inventory_id}`}>
                          <button type="button" disabled={!s.has_stock} onMouseDown={(e) => e.preventDefault()} onClick={() => chooseStock(i, s)}
                            className="flex min-h-11 w-full items-center justify-between gap-2 rounded-md px-2 text-left text-sm hover:bg-muted disabled:opacity-50">
                            <span className="font-semibold">{s.product_name}</span>
                            <span className="shrink-0 text-right text-xs">
                              {s.has_stock ? s.available_qty === null ? t(orUi.stockAvailable) : `${t(orUi.stockReportedQty)}: ${s.available_qty}` : t(orUi.stockUnavailable)}
                              {s.reported_at && <span className="block text-muted-foreground">{t(orUi.stockLastUploaded)} {new Date(s.reported_at).toLocaleString()}</span>}
                              {s.updated_at && <span className="block text-muted-foreground">{t(orUi.stockAppUpdated)} {new Date(s.updated_at).toLocaleString()}</span>}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : !stock.isLoading && !stock.error ? <p className="p-2 text-sm text-muted-foreground">{t(orUi.stockNoMatches)}</p> : null}
                </div>
              )}
              <div className="flex items-center justify-between">
                {errs[i] ? <p role="alert" className="text-sm font-semibold text-destructive">{t(lineErrText[errs[i]])}</p> : <span />}
                {lines.length > 1 && <button type="button" onClick={() => { setLines((ls) => ls.filter((_, j) => j !== i)); setActiveLine(null); }} className="min-h-11 px-2 text-sm underline">{t(orUi.removeLine)}</button>}
              </div>
            </div>
          ))}
          <button type="button" onClick={() => { setLines((ls) => [...ls, { product_name: "", qty: "" }]); setActiveLine(null); }} className="min-h-12 w-full rounded-lg border-2 border-primary font-bold text-primary">{t(orUi.addLine)}</button>
          <label className="block space-y-1">
            <span className="font-semibold">{t(orUi.note)}</span>
            <textarea value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} className={`${input} py-2`} rows={2} />
          </label>
          <button className={`${btn} w-full`} disabled={m.isPending}>{m.isPending ? t(orUi.sending) : t(orUi.submit)}</button>
          {msg && <p role={msg.ok ? "status" : "alert"} className={`font-semibold ${msg.ok ? "text-primary" : "text-destructive"}`}>{msg.text}</p>}
        </form>
      )}
    </section>
  );
}

function DistributorView({ shop }: { shop: Shop }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const biz = shop.business_id;
  const links = useLinks(biz);
  const orders = useOrders(biz, "distributor_id");
  const names = Object.fromEntries((links.data ?? []).map((l) => [l.partner_id, l.partner_name]));
  const isAdmin = shop.role === "owner" || shop.role === "admin";
  const [copied, setCopied] = useState(false);
  const respond = useMutation({
    mutationFn: async (v: { link: string; accept: boolean }) => {
      const { error } = await supabase.rpc("respond_trade_link", { p_link: v.link, p_accept: v.accept });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["trade-links", biz] });
      qc.invalidateQueries({ queryKey: ["stock-sharing", biz] });
    },
  });
  const respondErr = respond.error ? errMsg(t, respond.error, orUi.sendFailed) : null;
  return (
    <div className="space-y-5">
      <section className={card} aria-labelledby="inbox-h">
        <h2 id="inbox-h" className="text-xl font-bold text-primary">{t(orUi.inbox)}</h2>
        {orders.isLoading && <Loading />}
        {orders.error && <LoadFailed message={orUi.loadFailed} onRetry={() => orders.refetch()} />}
        {orders.data?.length === 0 && <p>{t(orUi.noOrders)}</p>}
        <ul className="space-y-3">
          {orders.data?.map((o) => <IncomingOrder key={o.id} o={o} from={names[o.chemist_id] ?? "—"} biz={biz} />)}
        </ul>
      </section>
      <LedgerSection biz={biz} side="distributor" partners={(links.data ?? []).filter((l) => l.status === "active")} />
      <ReturnsSection biz={biz} side="distributor" partners={(links.data ?? []).filter((l) => l.status === "active")} />
      <InvitePanel biz={biz} isAdmin={isAdmin} bizName={shop.businesses?.legal_name ?? ""} />
      <section className={card} aria-labelledby="chem-h">
        <h2 id="chem-h" className="text-xl font-bold text-primary">{t(orUi.chemists)}</h2>
        <div className="rounded-lg bg-muted p-3">
          <p className="text-sm">{t(orUi.myCode)}</p>
          <p className="break-all font-mono text-sm font-semibold">{biz}</p>
          <button type="button" className="mt-2 min-h-11 rounded-lg border-2 border-primary px-3 text-sm font-bold text-primary"
            onClick={async () => { await navigator.clipboard?.writeText(biz).catch(() => {}); setCopied(true); }}>
            {copied ? t(orUi.copied) : t(orUi.copy)}
          </button>
        </div>
        {links.data?.length === 0 && <p>{t(orUi.noLinks)}</p>}
        <ul className="space-y-2">
          {links.data?.map((l) => (
            <li key={l.link_id} className="space-y-2 rounded-lg border p-3">
              <div className="flex items-center justify-between gap-2"><span className="font-semibold">{l.partner_name}</span><Pill s={l.status} map={linkStatusText} /></div>
              {l.status === "pending" && isAdmin && (
                <div className="flex gap-2">
                  <button className={btn} disabled={respond.isPending} onClick={() => respond.mutate({ link: l.link_id, accept: true })}>{t(orUi.accept)}</button>
                  <button className="min-h-12 rounded-lg border-2 border-input px-4 font-bold" disabled={respond.isPending} onClick={() => respond.mutate({ link: l.link_id, accept: false })}>{t(orUi.decline)}</button>
                </div>
              )}
            </li>
          ))}
        </ul>
        {respondErr && <p role="alert" className="font-semibold text-destructive">{respondErr}</p>}
      </section>
      <StockSharingPanel biz={biz} isAdmin={isAdmin} />
    </div>
  );
}

function StockSharingPanel({ biz, isAdmin }: { biz: string; isAdmin: boolean }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const shares = useQuery({
    queryKey: ["stock-sharing", biz],
    enabled: isAdmin,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_distributor_stock_sharing", { p_distributor: biz });
      if (error) throw error;
      return (data ?? []) as StockShareRow[];
    },
  });
  const [err, setErr] = useState<string | null>(null);
  const save = useMutation({
    mutationFn: async (v: { link: string; mode: string }) => {
      const { error } = await supabase.rpc("set_distributor_stock_visibility", { p_link: v.link, p_mode: v.mode });
      if (error) throw error;
    },
    onSuccess: () => {
      setErr(null);
      qc.invalidateQueries({ queryKey: ["stock-sharing", biz] });
      qc.invalidateQueries({ queryKey: ["chemist-shared-stock"] });
    },
    onError: (e) => setErr(errMsg(t, e, orUi.sendFailed)),
  });
  if (!isAdmin) return null;
  return (
    <section className={card} aria-labelledby="sharing-h">
      <h2 id="sharing-h" className="text-xl font-bold text-primary">{t(orUi.sharingTitle)}</h2>
      <p className="text-sm text-muted-foreground">{t(orUi.sharingHint)}</p>
      {shares.isLoading && <Loading />}
      {shares.error && <LoadFailed message={orUi.loadFailed} onRetry={() => shares.refetch()} />}
      {shares.data?.length === 0 && <p>{t(orUi.noLinks)}</p>}
      <ul className="space-y-2">
        {shares.data?.map((row) => (
          <li key={row.link_id} className="space-y-2 rounded-lg border p-3">
            <label className="block space-y-1">
              <span className="font-semibold">{row.chemist_name}</span>
              <select value={row.visibility_mode} disabled={save.isPending} onChange={(e) => { setErr(null); save.mutate({ link: row.link_id, mode: e.target.value }); }} className={input}>
                <option value="hidden">{t(orUi.shareHidden)}</option>
                <option value="availability">{t(orUi.shareAvailability)}</option>
                <option value="exact">{t(orUi.shareExact)}</option>
              </select>
            </label>
            {row.updated_at && <p className="text-xs text-muted-foreground">{t(orUi.updated)} · {new Date(row.updated_at).toLocaleString()}</p>}
          </li>
        ))}
      </ul>
      {save.isPending && <p role="status">{t(orUi.savingShare)}</p>}
      {err && <p role="alert" className="font-semibold text-destructive">{err}</p>}
    </section>
  );
}

function IncomingOrder({ o, from, biz }: { o: Order; from: string; biz: string }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [qty, setQty] = useState<Record<string, string>>(() => Object.fromEntries(o.order_items.map((i) => [i.id, String(Number(i.requested_qty))])));
  const [err, setErr] = useState<string | null>(null);
  const open = o.status === "submitted";
  const parsed = o.order_items.map((i) => ({ id: i.id, requested: Number(i.requested_qty), confirmed: Number(qty[i.id]) }));
  const valid = parsed.every((p) => qty[p.id]?.trim() !== "" && Number.isFinite(p.confirmed) && p.confirmed >= 0 && p.confirmed <= p.requested);
  const m = useMutation({
    mutationFn: async (reject: boolean) => {
      const { error } = await supabase.rpc("respond_order", { p_order: o.id, p_reject: reject, p_items: parsed.map((p) => ({ id: p.id, confirmed_qty: p.confirmed })) });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orders", biz] }),
    onError: (e) => setErr(errMsg(t, e, orUi.sendFailed)),
  });
  return (
    <li className="rounded-lg border p-3">
      <div className="flex items-start justify-between gap-2">
        <p className="font-semibold">{t(orUi.from)}: {from}</p>
        <Pill s={o.status} map={statusText} />
      </div>
      <p className="text-xs text-muted-foreground">{new Date(o.created_at).toLocaleString()}</p>
      {o.note && <p className="mt-1 text-sm italic">{o.note}</p>}
      <ul className="mt-2 space-y-2">
        {o.order_items.map((i) => (
          <li key={i.id} className="flex items-center justify-between gap-2 text-sm">
            <span>{i.product_name} <span className="text-muted-foreground">({t(orUi.requested)} {Number(i.requested_qty)})</span><span className="block text-xs text-muted-foreground">{t(i.inventory_id ? receiptOf(o) ? orUi.stockConsumedLine : o.status === "submitted" ? orUi.stockLinkedLine : orUi.stockReservedLine : orUi.stockManualLine)}</span></span>
            {open ? (
              <input aria-label={`${t(orUi.confirmed)} ${i.product_name}`} inputMode="decimal" value={qty[i.id]} onChange={(e) => setQty((q) => ({ ...q, [i.id]: e.target.value }))} className="min-h-11 w-20 shrink-0 rounded-lg border-2 border-input bg-background px-2" />
            ) : (
              <span className="shrink-0 font-semibold">{t(orUi.confirmed)} {i.confirmed_qty === null ? "—" : Number(i.confirmed_qty)}</span>
            )}
          </li>
        ))}
      </ul>
      {open && (
        <div className="mt-3 space-y-2">
          {valid && <p className="text-sm">{t(orUi.willBe)}: <b>{t(statusText[answerStatus(parsed)]!)}</b></p>}
          {!valid && <p role="alert" className="text-sm font-semibold text-destructive">{t(rpcErrText["bad_qty"]!)}</p>}
          <div className="flex flex-wrap gap-2">
            <button className={btn} disabled={!valid || m.isPending} onClick={() => { setErr(null); m.mutate(false); }}>{t(orUi.confirmAll)}</button>
            <button className="min-h-12 rounded-lg border-2 border-input px-4 font-bold" disabled={m.isPending} onClick={() => { setErr(null); m.mutate(true); }}>{t(orUi.rejectAll)}</button>
          </div>
          {err && <p role="alert" className="font-semibold text-destructive">{err}</p>}
        </div>
      )}
      {billOf(o) ? <BillInfo bill={billOf(o)!} /> : (o.status === "accepted" || o.status === "part_fulfilled") && <PriceAndBill order={o.id} distributor={o.distributor_id} biz={biz} items={o.order_items} />}
      {receiptOf(o) && <ReceivedInfo at={receiptOf(o)!.received_at} distributorView />}
      {["submitted", "accepted", "part_fulfilled"].includes(o.status) && !billOf(o) && <CancelOrderButton order={o.id} biz={biz} />}
    </li>
  );
}
