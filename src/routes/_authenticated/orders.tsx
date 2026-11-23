import { ORDER_TASKS, orderTask, benefitUi, type OrderTask } from "@/lib/benefit-navigation";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { downloadOrder } from "@/lib/trade-export";
import { BillsExport } from "@/components/bills-export";
import { tradeExportUi } from "@/lib/trade-export-content";
import { SiteShell } from "@/components/site-shell";
import { Loading, LoadFailed } from "@/components/net-status";
import { BackHome, NotMember } from "@/components/task-nav";
import { SayList } from "@/components/say-list";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { BillInfo, LedgerSection } from "@/components/bills-ledger";
import { PriceAndBill, ReceiveOrder, ReceivedInfo, type FulfilItem } from "@/components/order-fulfilment";
import { AcceptInvite, InvitePanel, ReturnsSection } from "@/components/returns-invites";
import {
  answerStatus, isShopCode, lineErrText, linkStatusText, orderLineReceiptQty, orderLineState, orUi, rpcErrText, statusText, validateLines, type Line, type LineErr, type OrderLineState,
} from "@/lib/orders";
import { classifyStockFreshness, formatStockTimestamp, visibleReportedQuantity, type StockFreshness } from "@/lib/stock-freshness";

export const Route = createFileRoute("/_authenticated/orders")({
  validateSearch: (s: Record<string, unknown>): { task?: OrderTask } => ({ task: orderTask(s["task"]) }),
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
type OrderReceipt = { received_at: string; order_receipt_lines: { order_item_id: string; received_qty: number }[] | null };
type Order = {
  id: string; chemist_id: string; distributor_id: string; status: string; note: string | null; created_at: string;
  order_items: FulfilItem[];
  bills: BillRow | BillRow[] | null;
  order_receipts: OrderReceipt | OrderReceipt[] | null;
};
type BillRow = { id: string; bill_number: string; grand_total: number; file_path: string | null };
type Localized = { en: string; te: string };
const billOf = (o: Order): BillRow | null => (Array.isArray(o.bills) ? o.bills[0] ?? null : o.bills);
const receiptOf = (o: Order): OrderReceipt | null => (Array.isArray(o.order_receipts) ? o.order_receipts[0] ?? null : o.order_receipts);
const displayOrderStatus = (o: Order) => receiptOf(o) ? "received" : o.status;
const freshnessText: Record<StockFreshness, Localized> = { fresh: orUi.stockFresh, needs_update: orUi.stockNeedsUpdate, stale: orUi.stockStale };
const freshnessTone: Record<StockFreshness, string> = {
  fresh: "bg-primary/10 text-primary",
  needs_update: "bg-accent text-accent-foreground",
  stale: "bg-destructive/10 text-destructive",
};
const lineStateText: Record<OrderLineState, Localized> = {
  manual: orUi.stockManualLine,
  linked_pending: orUi.stockLinkedLine,
  reserved: orUi.stockReservedLine,
  released: orUi.stockReleasedLine,
  received: orUi.stockReceivedLine,
  not_reserved: orUi.stockNotReservedLine,
};
function orderLineCopy(t: (x: Localized) => string, o: Order, item: FulfilItem) {
  const receipt = receiptOf(o);
  const receivedQty = orderLineReceiptQty(receipt?.order_receipt_lines, item.id);
  const state = orderLineState({
    inventoryLinked: Boolean(item.inventory_id),
    status: o.status,
    confirmedQty: item.confirmed_qty === null ? null : Number(item.confirmed_qty),
    receivedQty,
  });
  if (state !== "received") return t(lineStateText[state]);
  const received = Number(receivedQty ?? 0);
  const released = Math.max(0, Number(item.confirmed_qty ?? 0) - received);
  return t(orUi.stockReceivedLine).replace("{received}", String(received)).replace("{released}", String(released));
}

function errMsg(t: (x: { en: string; te: string }) => string, e: unknown, fallback: { en: string; te: string }) {
  const m = (e as { message?: string })?.message ?? "";
  const k = Object.keys(rpcErrText).find((key) => m.includes(key));
  return t((k && rpcErrText[k]) || fallback);
}

/** The other side gets our own phone alert (no medicines); a failed alert never blocks the order. */
async function tellOther(body: Record<string, string>) {
  try {
    const { data } = await supabase.auth.getSession();
    await fetch("/api/push-trade-order", { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${data.session?.access_token ?? ""}` }, body: JSON.stringify(body) });
  } catch { /* they still see it in the app */ }
}

function OrdersPage() {
  const { t } = useLang();
  const requestedTask = Route.useSearch().task;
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
  const task = orderTask(requestedTask, cur?.businesses?.kind);
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <BackHome />
        <h1 className="text-3xl font-bold text-primary">{t(ORDER_TASKS[task])}</h1>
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
            <nav aria-label={t(benefitUi.choose)} className="grid grid-cols-2 gap-2">
              {(Object.keys(ORDER_TASKS) as OrderTask[]).filter((value) => cur.businesses?.kind === "chemist" ? value !== "stock" : value !== "new").map((value) => (
                <Link key={value} to="/orders" search={{ task: value }} aria-current={task === value ? "page" : undefined}
                  className={`flex min-h-14 items-center justify-center rounded-xl border px-3 py-2 text-center font-semibold focus-visible:ring-2 focus-visible:ring-ring ${task === value ? "bg-primary text-primary-foreground" : "bg-card text-primary"}`}>
                  {t(ORDER_TASKS[value])}
                </Link>
              ))}
            </nav>
            {cur.businesses?.kind === "chemist"
              ? <ChemistView key={cur.business_id} shop={cur} task={task} />
              : <DistributorView key={cur.business_id} shop={cur} task={task} />}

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
        .select("id, chemist_id, distributor_id, status, note, created_at, bills(id, bill_number, grand_total, file_path), order_receipts(received_at, order_receipt_lines(order_item_id, received_qty))")
        .eq(side, biz).order("created_at", { ascending: false }).limit(200);
      if (error) throw error;
      const rows = (data ?? []) as unknown as Omit<Order, "order_items">[];
      if (!rows.length) return [] as Order[];
      const { data: itemRows, error: itemError } = await supabase.rpc("list_order_items_for_party", {
        p_business: biz, p_order_ids: rows.map((row) => row.id),
      });
      if (itemError) throw itemError;
      const itemsByOrder = new Map<string, FulfilItem[]>();
      for (const row of itemRows ?? []) {
        const list = itemsByOrder.get(row.order_id) ?? [];
        list.push({
          id: row.id,
          inventory_id: row.inventory_id,
          product_name: row.product_name,
          requested_qty: Number(row.requested_qty),
          confirmed_qty: row.confirmed_qty === null ? null : Number(row.confirmed_qty),
          confirmed_rate: row.confirmed_rate === null ? null : Number(row.confirmed_rate),
          gst_percent: row.gst_percent === null ? null : Number(row.gst_percent),
          batch: row.batch,
          expiry_date: row.expiry_date,
        });
        itemsByOrder.set(row.order_id, list);
      }
      return rows.map((row) => ({ ...row, order_items: itemsByOrder.get(row.id) ?? [] })) as Order[];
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

function ChemistView({ shop, task }: { shop: Shop; task: OrderTask }) {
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
      {links.isLoading && <Loading />}
      {links.error && <LoadFailed onRetry={() => links.refetch()} />}
      {task === "new" && !links.isLoading && !links.error && <>
        <NewOrder biz={biz} active={active} />
        {active.length === 0 && <Link to="/orders" search={{ task: "partners" }} className={btn + " flex items-center justify-center"}>{t(ORDER_TASKS.partners)}</Link>}
      </>}
      {task === "orders" && <section className={card} aria-labelledby="sent-h">
        <h2 id="sent-h" className="text-xl font-bold text-primary">{t(orUi.sentOrders)}</h2>
        {orders.isLoading && <Loading />}
        {orders.error && <LoadFailed message={orUi.loadFailed} onRetry={() => orders.refetch()} />}
        {orders.data?.length === 0 && <p>{t(orUi.noOrders)}</p>}
        <ul className="space-y-3">
          {orders.data?.map((o) => (
            <li key={o.id} className="rounded-lg border p-3">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold">{t(orUi.to)}: {names[o.distributor_id] ?? "—"}</p>
                <Pill s={displayOrderStatus(o)} map={statusText} />
              </div>
              <p className="text-xs text-muted-foreground">{new Date(o.created_at).toLocaleString()}</p>
              <button type="button" onClick={() => downloadOrder(o)} className="min-h-12 rounded-lg border-2 border-primary px-3 font-semibold text-primary">{t(tradeExportUi.order)}</button>
              <ul className="mt-2 space-y-1 text-sm">
                {o.order_items.map((i) => (
                  <li key={i.id} className="flex justify-between gap-2">
                    <span>{i.product_name}<span className="mt-1 block rounded bg-muted px-2 py-1 text-xs text-muted-foreground">{orderLineCopy(t, o, i)}</span></span>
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
      </section>}
      {task === "orders" && <Link to="/orders" search={{ task: "new" }} className={btn + " flex items-center justify-center"}>{t(ORDER_TASKS.new)}</Link>}
      {task === "dues" && <BillsExport biz={biz} side="chemist" names={names} />}
      {task === "dues" && <LedgerSection biz={biz} side="chemist" partners={active} />}
      {task === "returns" && <ReturnsSection biz={biz} side="chemist" partners={active} />}
      {task === "partners" && <section className={card} aria-labelledby="dist-h">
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
      </section>}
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
  const [reviewed, setReviewed] = useState(false);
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
      setReviewed(false);
      setMsg({ ok: true, text: t(orUi.sent) });
      setLines([{ product_name: "", qty: "" }]); setActiveLine(null); setNote(""); setReqId(crypto.randomUUID());
      qc.invalidateQueries({ queryKey: ["orders", biz] });
      void tellOther({ chemist: biz, distributor: distId });
    },
    onError: (e) => setMsg({ ok: false, text: errMsg(t, e, orUi.sendFailed) }),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault(); setMsg(null);
    const v = validateLines(lines);
    if (!v.ok) { setErrs(v.errors); if (v.empty && !Object.keys(v.errors).length) setMsg({ ok: false, text: t(orUi.needItem) }); return; }
    setErrs({});
    if (!reviewed) { setReviewed(true); return; }
    m.mutate(v.items);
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
          {!reviewed && <SayList title={{ en: "🎤 Say the whole order", te: "🎤 ఆర్డర్ మొత్తం చెప్పండి" }} action={{ en: "👀 Check and send", te: "👀 చూసి పంపండి" }}
            onAction={(said) => { setMsg(null); setErrs({}); setLines(said.map((x) => ({ product_name: x.name, qty: String(x.qty) }))); setActiveLine(null); setReviewed(true); return true; }} />}
          <div hidden={reviewed} className="space-y-3">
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
                      {stock.data.map((s) => {
                        const freshness = classifyStockFreshness(s.reported_at);
                        const exactQty = visibleReportedQuantity(s.visibility_mode, s.available_qty);
                        return <li key={`${s.distributor_id}-${s.inventory_id}`}>
                          <button type="button" disabled={!s.has_stock} onMouseDown={(e) => e.preventDefault()} onClick={() => chooseStock(i, s)}
                            className="flex min-h-11 w-full items-center justify-between gap-2 rounded-md px-2 py-2 text-left text-sm hover:bg-muted disabled:opacity-50">
                            <span className="min-w-0 font-semibold">{s.product_name}<span className={`mt-1 block w-fit rounded-full px-2 py-0.5 text-xs font-bold ${freshnessTone[freshness]}`}>{t(freshnessText[freshness])}</span></span>
                            <span className="shrink-0 text-right text-xs">
                              {exactQty !== null ? `${t(orUi.stockReportedQty)}: ${exactQty}` : s.has_stock ? t(orUi.stockAvailable) : t(orUi.stockUnavailable)}
                              {formatStockTimestamp(s.reported_at) && <span className="block text-muted-foreground">{t(orUi.stockLastUploaded)} · {formatStockTimestamp(s.reported_at)}</span>}
                              {formatStockTimestamp(s.updated_at) && <span className="block text-muted-foreground">{t(orUi.stockAppUpdated)} · {formatStockTimestamp(s.updated_at)}</span>}
                            </span>
                          </button>
                        </li>;
                      })}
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
          </div>
          {reviewed && <section aria-label={t(benefitUi.review)} className="space-y-3 rounded-xl bg-secondary p-4">
            <h3 className="text-lg font-bold">{t(benefitUi.review)}</h3>
            <p className="font-semibold">{active.find((d) => d.partner_id === distId)?.partner_name}</p>
            <ul className="divide-y">{lines.filter((line) => line.product_name.trim()).map((line, i) => <li key={i} className="flex justify-between gap-3 py-2"><span>{line.product_name}</span><strong>{line.qty}</strong></li>)}</ul>
            {note.trim() && <p>{note}</p>}
            <button type="button" disabled={m.isPending} className="min-h-12 rounded-xl border px-4 font-semibold" onClick={() => setReviewed(false)}>{t(benefitUi.edit)}</button>
          </section>}
          <button className={`${btn} w-full`} disabled={m.isPending}>{m.isPending ? t(orUi.sending) : t(reviewed ? benefitUi.send : benefitUi.review)}</button>
          {msg && <p role={msg.ok ? "status" : "alert"} className={`font-semibold ${msg.ok ? "text-primary" : "text-destructive"}`}>{msg.text}</p>}
        </form>
      )}
    </section>
  );
}

function DistributorView({ shop, task }: { shop: Shop; task: OrderTask }) {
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
  // Orders waiting for an answer come first, newest first within each group.
  const inbox = [...(orders.data ?? [])].sort((a, b) => Number(b.status === "submitted") - Number(a.status === "submitted"));
  const waiting = inbox.filter((o) => o.status === "submitted").length;
  return (
    <div className="space-y-5">
      {task === "orders" && <section className={card} aria-labelledby="inbox-h">
        <h2 id="inbox-h" className="text-xl font-bold text-primary">{t(orUi.inbox)}</h2>
        {orders.isLoading && <Loading />}
        {orders.error && <LoadFailed message={orUi.loadFailed} onRetry={() => orders.refetch()} />}
        {orders.data?.length === 0 && <p>{t(orUi.noOrders)}</p>}
        {waiting > 0 && <p role="status" className="rounded-xl bg-primary p-3 text-lg font-bold text-primary-foreground">🔔 {t({ en: `${waiting} order${waiting > 1 ? "s" : ""} waiting — answer below`, te: `${waiting} ఆర్డర్లు వేచి ఉన్నాయి — కింద జవాబు ఇవ్వండి` })}</p>}
        <ul className="space-y-3">
          {inbox.map((o) => <IncomingOrder key={o.id} o={o} from={names[o.chemist_id] ?? "—"} biz={biz} />)}
        </ul>
      </section>}
      {links.isLoading && <Loading />}
      {links.error && <LoadFailed onRetry={() => links.refetch()} />}
      {task === "dues" && <BillsExport biz={biz} side="distributor" names={names} />}
      {task === "dues" && <LedgerSection biz={biz} side="distributor" partners={(links.data ?? []).filter((l) => l.status === "active")} />}
      {task === "returns" && <ReturnsSection biz={biz} side="distributor" partners={(links.data ?? []).filter((l) => l.status === "active")} />}
      {task === "partners" && <InvitePanel biz={biz} isAdmin={isAdmin} bizName={shop.businesses?.legal_name ?? ""} />}
      {task === "partners" && <section className={card} aria-labelledby="chem-h">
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
      </section>}
      {task === "stock" && <>
        <DistributorSnapshot biz={biz} />
        <StockSharingPanel biz={biz} isAdmin={isAdmin} />
        <AuditTimeline biz={biz} isAdmin={isAdmin} />
      </>}
    </div>
  );
}

function DistributorSnapshot({ biz }: { biz: string }) {
  const { t } = useLang();
  const snapshot = useQuery({
    queryKey: ["latest-published-stock-snapshot", biz],
    queryFn: async () => {
      const { data, error } = await supabase.from("stock_uploads").select("uploaded_at")
        .eq("distributor_id", biz).eq("status", "published").order("uploaded_at", { ascending: false }).limit(1);
      if (error) throw error;
      return data?.[0] ?? null;
    },
  });
  const freshness = snapshot.data ? classifyStockFreshness(snapshot.data.uploaded_at) : null;
  return (
    <section className={card} aria-labelledby="snapshot-h">
      <h2 id="snapshot-h" className="text-xl font-bold text-primary">{t(orUi.stockSnapshotTitle)}</h2>
      {snapshot.isLoading && <Loading />}
      {snapshot.error && <LoadFailed message={orUi.loadFailed} onRetry={() => snapshot.refetch()} />}
      {!snapshot.isLoading && !snapshot.error && !snapshot.data && <p>{t(orUi.stockNoSnapshot)}</p>}
      {snapshot.data && freshness && <p className="text-sm">
        <span className={`rounded-full px-2 py-1 text-xs font-bold ${freshnessTone[freshness]}`}>{t(freshnessText[freshness])}</span>
        <span className="ml-2 text-muted-foreground">{t(orUi.stockLastUploaded)} · {formatStockTimestamp(snapshot.data.uploaded_at) ?? "—"}</span>
      </p>}
      <p className="text-sm text-muted-foreground">{t(orUi.stockSnapshotWarning)}</p>
    </section>
  );
}

type AuditRow = { created_at: string; entity_type: string; action: string };
const auditCategory: Record<string, Localized> = {
  distributor_stock_sharing: { en: "Stock sharing", te: "స్టాక్ పంచుకోవడం" },
  stock_upload: { en: "Stock snapshot", te: "స్టాక్ స్నాప్‌షాట్" },
  order: { en: "Order", te: "ఆర్డర్" },
  distributor_inventory: { en: "Supplier stock", te: "సరఫరాదారు స్టాక్" },
};
const auditAction: Record<string, Localized> = {
  set_visibility: orUi.auditSettingChanged,
  import: orUi.auditImport,
  submit: orUi.auditOrderSubmitted,
  respond: orUi.auditOrderResponded,
  cancel: orUi.auditOrderCancelled,
  receive: orUi.auditReceipt,
  consume_receipt: orUi.auditReservationConsumed,
  set_rates: orUi.auditBillingFieldsSet,
  bill: orUi.auditBillCreated,
  record_bill: orUi.auditBillCreated,
  payment: orUi.auditPayment,
};
function AuditTimeline({ biz, isAdmin }: { biz: string; isAdmin: boolean }) {
  const { t } = useLang();
  const [opened, setOpened] = useState(false);
  const events = useQuery({
    queryKey: ["stock-order-audit", biz],
    enabled: isAdmin && opened,
    queryFn: async () => {
      const { data, error } = await supabase.from("audit_logs").select("created_at, entity_type, action")
        .eq("business_id", biz).in("entity_type", ["distributor_stock_sharing", "stock_upload", "order", "distributor_inventory"])
        .order("created_at", { ascending: false }).limit(20);
      if (error) throw error;
      return (data ?? []) as AuditRow[];
    },
  });
  if (!isAdmin) return null;
  return (
    <details className={card} onToggle={(event) => setOpened(event.currentTarget.open)}>
      <summary className="cursor-pointer text-xl font-bold text-primary">{t(orUi.auditTitle)}</summary>
      <p className="mt-2 text-sm text-muted-foreground">{t(orUi.auditHint)}</p>
      {events.isLoading && <Loading />}
      {events.error && <LoadFailed message={orUi.loadFailed} onRetry={() => events.refetch()} />}
      {events.data?.length === 0 && <p className="mt-2">{t(orUi.auditNoEvents)}</p>}
      <ul className="mt-2 space-y-2">
        {events.data?.map((event, index) => (
          <li key={`${event.created_at}-${index}`} className="flex flex-wrap justify-between gap-2 border-t pt-2 text-sm">
            <span>{t(auditCategory[event.entity_type] ?? orUi.auditUnknownActivity)} · {t(auditAction[event.action] ?? orUi.auditUnknownActivity)}</span>
            <time className="text-muted-foreground" dateTime={event.created_at}>{formatStockTimestamp(event.created_at) ?? "—"}</time>
          </li>
        ))}
      </ul>
    </details>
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
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["orders", biz] }); void tellOther({ order: o.id }); },
    onError: (e) => setErr(errMsg(t, e, orUi.sendFailed)),
  });
  return (
    <li className="rounded-lg border p-3">
      <div className="flex items-start justify-between gap-2">
        <p className="font-semibold">{t(orUi.from)}: {from}</p>
        <Pill s={displayOrderStatus(o)} map={statusText} />
      </div>
      {open && <p role="status" className="mt-2 w-fit rounded-full bg-accent px-2.5 py-1 text-xs font-bold text-accent-foreground">{t(orUi.actionRequired)}</p>}
      <p className="text-xs text-muted-foreground">{new Date(o.created_at).toLocaleString()}</p>
              <button type="button" onClick={() => downloadOrder(o)} className="min-h-12 rounded-lg border-2 border-primary px-3 font-semibold text-primary">{t(tradeExportUi.order)}</button>
      {o.note && <p className="mt-1 text-sm italic">{o.note}</p>}
      <ul className="mt-2 space-y-2">
        {o.order_items.map((i) => (
          <li key={i.id} className="flex items-center justify-between gap-2 text-sm">
            <span>{i.product_name} <span className="text-muted-foreground">({t(orUi.requested)} {Number(i.requested_qty)})</span><span className="mt-1 block rounded bg-muted px-2 py-1 text-xs text-muted-foreground">{orderLineCopy(t, o, i)}</span></span>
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
