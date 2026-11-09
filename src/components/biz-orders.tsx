// Orders & Quotes screens: the business side (BusinessOrders), the customer's order form (OrderForm) and the
// customer's list (CustomerOrders). All changes go through lib/biz-orders.ts (checked database functions).
import { useId, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageCircle } from "lucide-react";
import { Loading, LoadFailed } from "@/components/net-status";
import { LinesEditor, emptyRow, linesFrom, rowsFrom, type Row } from "@/components/order-lines";
import { listCatalog, withCatalogPrices, type CatalogItem } from "@/lib/biz-catalog";
import { useLang } from "@/lib/i18n";
import { businessCustomers, waNumber, type Business, type Joined } from "@/lib/biz-app";
import {
  answerQuote, bucketOf, businessActions, businessNames, businessOrders, createQuote, customerActions, isExpired, lineTotal, myOrders,
  orderError, orderMessage, orderRef, orderUi as u, placeOrder, qtyText, quoteMessage, quoteOrder, rupees, setOrderStatus, STATUS_TEXT,
  type Bucket, type Order,
} from "@/lib/biz-orders";

type T = { en: string; te: string };
const input = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3";
const origin = () => (typeof window !== "undefined" ? window.location.origin : undefined);
const openWa = (phone: string | null | undefined, text: string) =>
  window.open(`https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
const tone: Record<string, string> = {
  requested: "bg-amber-100 text-amber-900", quoted: "bg-sky-100 text-sky-900", accepted: "bg-emerald-100 text-emerald-900",
  ready: "bg-emerald-200 text-emerald-950", done: "bg-secondary", declined: "bg-secondary", cancelled: "bg-secondary",
};

function StatusChip({ o }: { o: Order }) {
  const { t } = useLang();
  return <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${tone[o.status]}`}>{t(STATUS_TEXT[o.status])}</span>;
}
function LinesTable({ o }: { o: Order }) {
  const { t } = useLang();
  const priced = o.total_paise != null;
  return (
    <div className="space-y-1">
      <ul className="divide-y rounded-lg border text-sm">
        {o.lines.map((l, i) => (
          <li key={i} className="flex justify-between gap-2 px-2 py-2">
            <span className="min-w-0 break-words">{l.name} × {qtyText(l)}{priced && l.price_paise != null ? ` @ ${rupees(l.price_paise)}` : ""}</span>
            {priced && <span className="shrink-0 tabular-nums">{rupees(lineTotal(l))}</span>}
          </li>
        ))}
      </ul>
      {priced && <p className="text-right font-bold">{t(u.total)}: {rupees(o.total_paise!)}</p>}
    </div>
  );
}
function when(o: Order) { return new Date(o.updated_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }); }

// ---------------------------------------------------------------- Business side
export function BusinessOrders({ biz }: { biz: Business }) {
  const { t } = useLang();
  const orders = useQuery({ queryKey: ["biz-orders", biz.id], queryFn: () => businessOrders(biz.id) });
  const customers = useQuery({ queryKey: ["biz-app", "customers", biz.id], queryFn: () => businessCustomers(biz.id) });
  const [tab, setTab] = useState<Bucket>("new");
  const [open, setOpen] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [quoted, setQuoted] = useState<string | null>(null);
  const catalog = useQuery({ queryKey: ["catalog", biz.id], queryFn: () => listCatalog(biz.id) });
  const who = useMemo(() => new Map((customers.data ?? []).map((c) => [c.customer_id, c])), [customers.data]);
  const counts = useMemo(() => {
    const c: Record<Bucket, number> = { new: 0, waiting: 0, todo: 0, closed: 0 };
    for (const o of orders.data ?? []) c[bucketOf(o.status)]++;
    return c;
  }, [orders.data]);
  const shown = (orders.data ?? []).filter((o) => bucketOf(o.status) === tab);
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-primary">{t({ en: "Orders & Quotes", te: "ఆర్డర్లు & కోట్‌లు" })}</h2>
      {creating ? (
        <NewQuote biz={biz} onDone={() => { setCreating(false); setTab("waiting"); }} />
      ) : (
        <button type="button" onClick={() => setCreating(true)} className="min-h-12 w-full rounded-xl border-2 border-primary font-bold text-primary">{t(u.newQuote)}</button>
      )}
      <div role="tablist" className="grid grid-cols-4 gap-1 rounded-xl bg-secondary p-1">
        {(["new", "waiting", "todo", "closed"] as Bucket[]).map((b) => (
          <button key={b} role="tab" aria-selected={tab === b} type="button" onClick={() => setTab(b)}
            className={`min-h-12 rounded-lg px-1 text-sm font-semibold ${tab === b ? "bg-card shadow" : ""}`}>
            {t(u[b])}{counts[b] ? ` (${counts[b]})` : ""}
          </button>
        ))}
      </div>
      {orders.isLoading ? <Loading /> : orders.error ? <LoadFailed onRetry={() => void orders.refetch()} /> : !shown.length ? (
        <p className="text-muted-foreground">{t(u.none)}</p>
      ) : (
        <ul className="space-y-2">
          {shown.map((o) => {
            const c = who.get(o.customer_id);
            const name = c ? c.display_name || t({ en: "(name not shared)", te: "(పేరు ఇవ్వలేదు)" }) : t(u.left);
            return (
              <li key={o.id} className="rounded-2xl border-2 bg-card">
                <button type="button" aria-expanded={open === o.id} onClick={() => setOpen(open === o.id ? null : o.id)} className="flex min-h-14 w-full items-center gap-2 p-3 text-left">
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold">{orderRef(o)} · {name}</span>
                    <span className="block truncate text-sm text-muted-foreground">{o.lines.map((l) => l.name).join(", ")} · {when(o)}</span>
                  </span>
                  {o.total_paise != null && <span className="shrink-0 font-bold tabular-nums">{rupees(o.total_paise)}</span>}
                  <StatusChip o={o} />
                </button>
                {open === o.id && (
                  <BusinessOrder biz={biz} o={o} phone={c?.phone ?? null} justQuoted={quoted === o.id} catalog={catalog.data ?? []}
                    onMoved={(s) => { if (s === "quoted") setQuoted(o.id); setTab(bucketOf(s)); }} />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function BusinessOrder({ biz, o, phone, justQuoted, catalog, onMoved }: { biz: Business; o: Order; phone: string | null; justQuoted: boolean; catalog: CatalogItem[]; onMoved: (s: Order["status"]) => void }) {
  const { t, lang } = useLang();
  const qc = useQueryClient();
  const acts = businessActions(o.status);
  const [editing, setEditing] = useState(o.status === "requested");
  // Catalog prices fill the lines that have none (the shop can still change them before sending the quote).
  const [rows, setRows] = useState<Row[]>(rowsFrom(withCatalogPrices(o.lines, catalog)));
  const [reply, setReply] = useState(o.reply ?? "");
  const [until, setUntil] = useState(o.valid_until ?? "");
  const [ask, setAsk] = useState(false);
  const [err, setErr] = useState<T | null>(null);
  const refresh = () => void qc.invalidateQueries({ queryKey: ["biz-orders", biz.id] });
  const quote = useMutation({
    mutationFn: () => { const l = linesFrom(rows, true); if (!l) throw new Error("price_needed"); return quoteOrder(o.id, l, reply, until || null); },
    onSuccess: () => { setErr(null); setEditing(false); onMoved("quoted"); refresh(); },
    onError: (e) => setErr(orderError((e as Error).message)),
  });
  const move = useMutation({
    mutationFn: (s: "ready" | "done" | "cancelled") => setOrderStatus(o.id, s),
    onSuccess: (s) => { setErr(null); setAsk(false); onMoved(s as Order["status"]); refresh(); },
    onError: (e) => setErr(orderError((e as Error).message)),
  });
  const lang2 = lang === "te" ? "te" : "en";
  return (
    <div className="space-y-3 border-t p-3">
      {o.note && <p className="rounded-lg bg-secondary p-2 text-sm">“{o.note}”</p>}
      {editing && acts.includes("quote") ? (
        <form onSubmit={(e) => { e.preventDefault(); quote.mutate(); }} className="space-y-3">
          <LinesEditor rows={rows} setRows={setRows} priced />
          <label className="block font-semibold">{t(u.reply)}<textarea value={reply} onChange={(e) => setReply(e.target.value)} maxLength={1000} rows={2} className={`${input} py-2`} /></label>
          <label className="block font-semibold">{t(u.validUntil)}<input type="date" value={until} onChange={(e) => setUntil(e.target.value)} min={new Date().toISOString().slice(0, 10)} className={input} /></label>
          <button disabled={quote.isPending || !linesFrom(rows, true)} className="min-h-14 w-full rounded-xl bg-primary text-lg font-bold text-primary-foreground disabled:opacity-50">{t(u.sendQuote)}</button>
        </form>
      ) : (
        <>
          <LinesTable o={o} />
          {o.reply && <p className="text-sm"><b>{t(u.shopNote)}:</b> {o.reply}</p>}
          {o.valid_until && <p className="text-sm text-muted-foreground">{t(u.validUntil).replace(/\s*\(.*\)$/, "")}: {new Date(`${o.valid_until}T00:00:00`).toLocaleDateString("en-IN")}</p>}
          {o.status === "cancelled" && o.cancelled_by && <p className="text-sm text-muted-foreground">{t(u.cancelledBy)} {t(o.cancelled_by === "customer" ? u.byCustomer : u.byBusiness)}</p>}
        </>
      )}
      {justQuoted && o.status === "quoted" && <p role="status" className="font-semibold">✓ {t(u.quoteSent)}</p>}
      <div className="flex flex-wrap gap-2">
        {acts.includes("quote") && !editing && <button type="button" onClick={() => setEditing(true)} className="min-h-12 flex-1 rounded-xl border-2 border-primary px-3 font-bold text-primary">{t(u.requote)}</button>}
        {acts.includes("ready") && <button type="button" disabled={move.isPending} onClick={() => move.mutate("ready")} className="min-h-12 flex-1 rounded-xl bg-primary px-3 font-bold text-primary-foreground">{t(u.ready)}</button>}
        {acts.includes("done") && <button type="button" disabled={move.isPending} onClick={() => move.mutate("done")} className="min-h-12 flex-1 rounded-xl bg-primary px-3 font-bold text-primary-foreground">{t(u.done)}</button>}
      </div>
      {o.status === "quoted" && !editing && phone && (
        <button type="button" onClick={() => openWa(phone, quoteMessage(o, biz.name, lang2, origin()))} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] font-bold text-white">
          <MessageCircle aria-hidden className="h-5 w-5" /> {t(u.tellCustomer)}
        </button>
      )}
      {acts.includes("cancel") && (ask ? (
        <div className="grid grid-cols-2 gap-2 rounded-lg bg-secondary p-2">
          <p className="col-span-2 text-sm font-semibold">{t(u.cancelAsk)}</p>
          <button type="button" onClick={() => move.mutate("cancelled")} className="min-h-11 rounded-lg bg-destructive font-bold text-white">{t(u.yes)}</button>
          <button type="button" onClick={() => setAsk(false)} className="min-h-11 rounded-lg border font-bold">{t(u.no)}</button>
        </div>
      ) : <button type="button" onClick={() => setAsk(true)} className="min-h-11 text-sm underline">{t(u.cancel)}</button>)}
      {err && <p role="alert" className="font-semibold text-destructive">{t(err)}</p>}
    </div>
  );
}

function NewQuote({ biz, onDone }: { biz: Business; onDone: () => void }) {
  const { t, lang } = useLang();
  const qc = useQueryClient();
  const customers = useQuery({ queryKey: ["biz-app", "customers", biz.id], queryFn: () => businessCustomers(biz.id) });
  const [cust, setCust] = useState("");
  const [rows, setRows] = useState<Row[]>([emptyRow()]);
  const [reply, setReply] = useState("");
  const [until, setUntil] = useState("");
  const [err, setErr] = useState<T | null>(null);
  const [made, setMade] = useState<Order | null>(null);
  const custId = useId();
  const save = useMutation({
    mutationFn: async () => {
      const l = linesFrom(rows, true); if (!l) throw new Error("price_needed");
      const id = await createQuote(biz.id, cust, l, reply, until || null);
      const all = await businessOrders(biz.id);
      qc.setQueryData(["biz-orders", biz.id], all);
      const o = all.find((x) => x.id === id);
      if (!o) throw new Error("not_found");
      return o;
    },
    onSuccess: (o) => { setErr(null); setMade(o); },
    onError: (e) => setErr(orderError((e as Error).message)),
  });
  const phone = customers.data?.find((c) => c.customer_id === cust)?.phone ?? null;
  if (made) {
    return (
      <div className="space-y-2 rounded-2xl border-2 bg-card p-4">
        <p role="status" className="font-semibold">✓ {t(u.quoteSent)}</p>
        {phone && <button type="button" onClick={() => openWa(phone, quoteMessage(made, biz.name, lang === "te" ? "te" : "en", origin()))} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] font-bold text-white"><MessageCircle aria-hidden className="h-5 w-5" /> {t(u.tellCustomer)}</button>}
        <button type="button" onClick={onDone} className="min-h-12 w-full rounded-xl border-2 font-bold">OK</button>
      </div>
    );
  }
  return (
    <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="space-y-3 rounded-2xl border-2 bg-card p-4">
      <h3 className="text-lg font-bold">{t(u.newQuote).replace(/^\+\s*/, "")}</h3>
      {customers.isLoading ? <Loading /> : !customers.data?.length ? <p className="text-muted-foreground">{t(u.noCustomers)}</p> : (
        <div>
          <label htmlFor={custId} className="block font-semibold">{t(u.customer)}</label>
          <select id={custId} value={cust} onChange={(e) => setCust(e.target.value)} required className={input}>
            <option value="">{t(u.pickCustomer)}</option>
            {customers.data.map((c) => <option key={c.customer_id} value={c.customer_id}>{c.display_name || c.phone || t({ en: "(name not shared)", te: "(పేరు ఇవ్వలేదు)" })}</option>)}
          </select>
        </div>
      )}
      <LinesEditor rows={rows} setRows={setRows} priced />
      <label className="block font-semibold">{t(u.reply)}<textarea value={reply} onChange={(e) => setReply(e.target.value)} maxLength={1000} rows={2} className={`${input} py-2`} /></label>
      <label className="block font-semibold">{t(u.validUntil)}<input type="date" value={until} onChange={(e) => setUntil(e.target.value)} min={new Date().toISOString().slice(0, 10)} className={input} /></label>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={onDone} className="min-h-12 rounded-xl border-2 font-bold">✕</button>
        <button disabled={save.isPending || !cust || !linesFrom(rows, true)} className="min-h-12 rounded-xl bg-primary font-bold text-primary-foreground disabled:opacity-50">{t(u.sendQuote)}</button>
      </div>
      {err && <p role="alert" className="font-semibold text-destructive">{t(err)}</p>}
    </form>
  );
}

// ---------------------------------------------------------------- Customer side
export function OrderForm({ biz, onDone }: { biz: Joined; onDone: () => void }) {
  const { t, lang } = useLang();
  const qc = useQueryClient();
  const [rows, setRows] = useState<Row[]>([emptyRow()]);
  const [note, setNote] = useState("");
  const [err, setErr] = useState<T | null>(null);
  const [sent, setSent] = useState<{ number: number; lines: ReturnType<typeof linesFrom>; note: string | null } | null>(null);
  const save = useMutation({
    mutationFn: async () => {
      const l = linesFrom(rows, false); if (!l) throw new Error("no_items");
      const id = await placeOrder(biz.id, l, note);
      const mine = await myOrders();
      void qc.setQueryData(["my-orders"], mine);
      const o = mine.find((x) => x.id === id);
      return { number: o?.number ?? 0, lines: l, note: note.trim() || null };
    },
    onSuccess: (s) => { setErr(null); setSent(s); },
    onError: (e) => setErr(orderError((e as Error).message)),
  });
  if (sent) {
    return (
      <div className="space-y-2 rounded-xl bg-secondary p-3">
        <p role="status" className="font-semibold">✓ {t(u.orderSent)}</p>
        {biz.phone && <button type="button" onClick={() => openWa(biz.phone, orderMessage({ number: sent.number, lines: sent.lines!, note: sent.note }, biz.name, lang === "te" ? "te" : "en", origin()))} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] font-bold text-white"><MessageCircle aria-hidden className="h-5 w-5" /> {t(u.tellShop)}</button>}
        <button type="button" onClick={onDone} className="min-h-12 w-full rounded-xl border-2 font-bold">OK</button>
      </div>
    );
  }
  return (
    <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="space-y-3 rounded-xl bg-secondary p-3">
      <LinesEditor rows={rows} setRows={setRows} priced={false} />
      <label className="block font-semibold">{t(u.note)}<textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} rows={2} className={`${input} py-2`} /></label>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={onDone} className="min-h-12 rounded-xl border-2 bg-card font-bold">✕</button>
        <button disabled={save.isPending || !linesFrom(rows, false)} className="min-h-12 rounded-xl bg-primary font-bold text-primary-foreground disabled:opacity-50">{t(u.placeOrder)}</button>
      </div>
      {err && <p role="alert" className="font-semibold text-destructive">{t(err)}</p>}
    </form>
  );
}

export function CustomerOrders() {
  const { t } = useLang();
  const orders = useQuery({ queryKey: ["my-orders"], queryFn: myOrders });
  const ids = useMemo(() => [...new Set((orders.data ?? []).map((o) => o.business_id))].sort(), [orders.data]);
  const names = useQuery({ queryKey: ["my-orders", "names", ids.join(",")], queryFn: () => businessNames(ids), enabled: ids.length > 0 });
  const [open, setOpen] = useState<string | null>(null);
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-bold">{t(u.myOrders)}</h2>
      {orders.isLoading ? <Loading /> : orders.error ? <LoadFailed onRetry={() => void orders.refetch()} /> : !orders.data?.length ? (
        <p className="text-muted-foreground">{t(u.noOrders)}</p>
      ) : (
        <ul className="space-y-2">
          {orders.data.map((o) => {
            const b = names.data?.get(o.business_id);
            return (
              <li key={o.id} className={`rounded-2xl border-2 bg-card ${o.status === "quoted" ? "border-sky-400" : ""}`}>
                <button type="button" aria-expanded={open === o.id} onClick={() => setOpen(open === o.id ? null : o.id)} className="flex min-h-14 w-full items-center gap-2 p-3 text-left">
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold">{orderRef(o)} · {b?.name ?? "…"}</span>
                    <span className="block truncate text-sm text-muted-foreground">{o.lines.map((l) => l.name).join(", ")} · {when(o)}</span>
                  </span>
                  {o.total_paise != null && <span className="shrink-0 font-bold tabular-nums">{rupees(o.total_paise)}</span>}
                  <StatusChip o={o} />
                </button>
                {open === o.id && <CustomerOrder o={o} />}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function CustomerOrder({ o }: { o: Order }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const acts = customerActions(o.status);
  const expired = isExpired(o);
  const [ask, setAsk] = useState(false);
  const [err, setErr] = useState<T | null>(null);
  const refresh = () => void qc.invalidateQueries({ queryKey: ["my-orders"] });
  const answer = useMutation({ mutationFn: (yes: boolean) => answerQuote(o.id, yes), onSuccess: () => { setErr(null); refresh(); }, onError: (e) => setErr(orderError((e as Error).message)) });
  const cancel = useMutation({ mutationFn: () => setOrderStatus(o.id, "cancelled"), onSuccess: () => { setErr(null); setAsk(false); refresh(); }, onError: (e) => setErr(orderError((e as Error).message)) });
  return (
    <div className="space-y-3 border-t p-3">
      <LinesTable o={o} />
      {o.note && <p className="text-sm text-muted-foreground">“{o.note}”</p>}
      {o.reply && <p className="text-sm"><b>{t(u.shopNote)}:</b> {o.reply}</p>}
      {o.valid_until && <p className="text-sm text-muted-foreground">{t(u.validUntil).replace(/\s*\(.*\)$/, "")}: {new Date(`${o.valid_until}T00:00:00`).toLocaleDateString("en-IN")}</p>}
      {expired && <p className="text-sm font-semibold text-destructive">{t(u.expired)}</p>}
      {o.status === "cancelled" && o.cancelled_by && <p className="text-sm text-muted-foreground">{t(u.cancelledBy)} {t(o.cancelled_by === "customer" ? u.byCustomer : u.byBusiness)}</p>}
      {(acts.includes("accept") || acts.includes("decline")) && (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" disabled={answer.isPending || expired} onClick={() => answer.mutate(true)} className="min-h-12 rounded-xl bg-primary font-bold text-primary-foreground disabled:opacity-50">{t(u.accept)}</button>
          <button type="button" disabled={answer.isPending} onClick={() => answer.mutate(false)} className="min-h-12 rounded-xl border-2 font-bold">{t(u.decline)}</button>
        </div>
      )}
      {acts.includes("cancel") && (ask ? (
        <div className="grid grid-cols-2 gap-2 rounded-lg bg-secondary p-2">
          <p className="col-span-2 text-sm font-semibold">{t(u.cancelAsk)}</p>
          <button type="button" onClick={() => cancel.mutate()} className="min-h-11 rounded-lg bg-destructive font-bold text-white">{t(u.yes)}</button>
          <button type="button" onClick={() => setAsk(false)} className="min-h-11 rounded-lg border font-bold">{t(u.no)}</button>
        </div>
      ) : <button type="button" onClick={() => setAsk(true)} className="min-h-11 text-sm underline">{t(u.cancel)}</button>)}
      {err && <p role="alert" className="font-semibold text-destructive">{t(err)}</p>}
    </div>
  );
}
