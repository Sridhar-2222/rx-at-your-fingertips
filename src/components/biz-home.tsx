// Bharose Business home = dashboard only (owner, 7 Dec 2026; approved design "Bharose Work demo" → Business Home):
// today's three numbers, four preview cards (max 3 items + "See all"), a More row, a Suggest-a-change box and the
// bottom bar (Home, Alerts, Help, About). Full lists live on their own pages (views of /business-app). Reads only
// what the screens already read (orders, customers, catalogue under RLS) plus posted khata receipts/payments.
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Bell, ChevronRight, CircleHelp, Home, ImageIcon, Info, Package, ShoppingBag, UserRound, Wallet } from "lucide-react";
import { useLang } from "@/lib/i18n";
import type { Business } from "@/lib/biz-app";
import { businessCustomers } from "@/lib/biz-app";
import { businessOrders, orderRef, rupees, STATUS_TEXT } from "@/lib/biz-orders";
import { listCatalog, mediaLinks, priceText } from "@/lib/biz-catalog";
import { vaultDb } from "@/lib/vault/vault-data";
import {
  activityFeed, filterFeed, FILTERS, HELP, homeUi as h, PREVIEW, shortTime, todaySummary,
  type ActFilter, type ActKind, type MoneyEvent, type Txt,
} from "@/lib/biz-home";

export type HomeView = "home" | "catalog" | "orders" | "activities" | "customers" | "help" | "about";

async function moneyEvents(businessId: string): Promise<MoneyEvent[]> {
  const { data, error } = await vaultDb().from("khata_events").select("id, kind, amount_paise, status, created_at")
    .eq("business_id", businessId).in("kind", ["receipt", "payment"]).eq("status", "posted")
    .order("created_at", { ascending: false }).limit(60);
  if (error) throw new Error(error.message);
  return (data ?? []) as MoneyEvent[];
}

function useBizData(biz: Business) {
  const orders = useQuery({ queryKey: ["biz-orders", biz.id], queryFn: () => businessOrders(biz.id) });
  const customers = useQuery({ queryKey: ["biz-app", "customers", biz.id], queryFn: () => businessCustomers(biz.id) });
  const catalog = useQuery({ queryKey: ["catalog", biz.id], queryFn: () => listCatalog(biz.id) });
  const money = useQuery({ queryKey: ["biz-home", "money", biz.id], queryFn: () => moneyEvents(biz.id) });
  return { orders, customers, catalog, money };
}

const ICON: Record<ActKind, typeof Package> = { order: Package, pay: Wallet, cust: UserRound, cat: ShoppingBag };

function Card({ title, onAll, children }: { title: Txt; onAll: () => void; children: React.ReactNode }) {
  const { t } = useLang();
  return (
    <section className="rounded-2xl border-2 border-primary/15 bg-card px-4 pb-2 pt-1">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-bold">{t(title)}</h2>
        <button type="button" onClick={onAll} className="flex min-h-11 items-center gap-0.5 text-sm font-bold text-primary">
          {t(h.seeAll)}<ChevronRight aria-hidden className="h-4 w-4" />
        </button>
      </div>
      {children}
    </section>
  );
}

function Empty({ q }: { q: { isLoading: boolean; error: unknown; refetch: () => unknown } }) {
  const { t } = useLang();
  if (q.isLoading) return <p className="py-3 text-sm">…</p>;
  if (q.error) return (
    <p className="flex items-center gap-2 py-3 text-sm font-semibold">{t(h.couldntRead)}
      <button type="button" onClick={() => void q.refetch()} className="min-h-10 rounded-full border-2 border-primary px-3 text-primary">{t(h.tryAgain)}</button>
    </p>
  );
  return <p className="py-3 text-sm font-semibold opacity-70">{t(h.nothingYet)}</p>;
}

function Row({ icon: Icon, onClick, main, sub, right }: { icon: typeof Package; onClick: () => void; main: string; sub?: string | undefined; right?: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-14 w-full items-center gap-3 border-t border-primary/10 text-left">
      <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/10"><Icon className="h-4 w-4 text-primary" /></span>
      <span className="flex min-w-0 flex-1 flex-col"><span className="truncate font-bold">{main}</span>{sub && <span className="truncate text-xs font-semibold opacity-75">{sub}</span>}</span>
      {right}
    </button>
  );
}

export function BizDashboard({ biz, onOpen, more }: { biz: Business; onOpen: (v: HomeView) => void; more: React.ReactNode }) {
  const { t } = useLang();
  const { orders, customers, catalog, money } = useBizData(biz);
  const sum = todaySummary(orders.data ?? [], customers.data ?? []);
  const items = (catalog.data ?? []).slice(0, PREVIEW);
  const photos = useQuery({
    queryKey: ["catalog-links", items.map((i) => i.photo_path ?? "").join(",")],
    queryFn: () => mediaLinks(items.map((i) => i.photo_path ?? "")),
    enabled: items.some((i) => i.photo_path), staleTime: 50 * 60_000,
  });
  const feed = activityFeed(orders.data ?? [], customers.data ?? [], catalog.data ?? [], money.data ?? []).slice(0, PREVIEW);
  const people = [...(customers.data ?? [])].sort((a, b) => ((a.joined_at ?? "") < (b.joined_at ?? "") ? 1 : -1)).slice(0, PREVIEW);
  const nums: { n: number; label: Txt; v: HomeView }[] = [
    { n: sum.ordersToday, label: h.ordersToday, v: "orders" },
    { n: sum.waiting, label: h.waiting, v: "orders" },
    { n: sum.newCustomers, label: h.newCustomers, v: "customers" },
  ];
  return (
    <div className="space-y-3">
      <div className="flex rounded-2xl bg-card shadow-sm ring-1 ring-primary/15">
        {nums.map((x, i) => (
          <button key={x.label.en} type="button" onClick={() => onOpen(x.v)} className={`flex min-h-16 flex-1 flex-col items-center justify-center px-1 py-2 ${i ? "border-l border-primary/10" : ""}`}>
            <span className="text-2xl font-bold text-primary">{orders.isLoading ? "…" : x.n}</span>
            <span className="text-xs font-bold">{t(x.label)}</span>
          </button>
        ))}
      </div>

      <Card title={h.catalogue} onAll={() => onOpen("catalog")}>
        {items.length ? (
          <div className="grid grid-cols-3 gap-2 pb-2 pt-1">
            {items.map((i) => {
              const url = i.photo_path ? photos.data?.get(i.photo_path) : undefined;
              return (
                <button key={i.id} type="button" onClick={() => onOpen("catalog")} className="flex min-w-0 flex-col gap-1 text-left">
                  <span className="grid h-16 place-items-center overflow-hidden rounded-xl bg-primary/10">
                    {url ? <img src={url} alt="" className="h-full w-full object-cover" /> : <ImageIcon aria-hidden className="h-6 w-6 opacity-50" />}
                  </span>
                  <span className="truncate text-sm font-bold">{i.name}</span>
                  <span className="text-sm font-bold text-primary">{priceText(i) ?? t(h.noPrice)}</span>
                </button>
              );
            })}
          </div>
        ) : <Empty q={catalog} />}
      </Card>

      <Card title={h.orders} onAll={() => onOpen("orders")}>
        {orders.data?.length ? orders.data.slice(0, PREVIEW).map((o) => (
          <Row key={o.id} icon={Package} onClick={() => onOpen("orders")} main={`${orderRef(o)} · ${t(h.items(o.lines.length))}`}
            sub={`${o.total_paise != null ? `${rupees(o.total_paise)} · ` : ""}${t(shortTime(o.updated_at))}`}
            right={<span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">{t(STATUS_TEXT[o.status])}</span>} />
        )) : <Empty q={orders} />}
      </Card>

      <Card title={h.activities} onAll={() => onOpen("activities")}>
        {feed.length ? feed.map((a) => (
          <Row key={a.id} icon={ICON[a.kind]} onClick={() => onOpen("activities")} main={t(a.text)} right={<span className="shrink-0 text-xs font-semibold opacity-75">{t(shortTime(a.at))}</span>} />
        )) : <Empty q={orders.isLoading || customers.isLoading ? { isLoading: true, error: null, refetch: () => null } : orders.error ? orders : customers} />}
      </Card>

      <Card title={h.customersKhata} onAll={() => onOpen("customers")}>
        {people.length ? people.map((c) => (
          <Row key={c.customer_id} icon={UserRound} onClick={() => onOpen("customers")} main={c.display_name?.trim() || t({ en: "Customer", te: "కస్టమర్" })}
            sub={c.joined_at ? t(shortTime(c.joined_at)) : undefined} />
        )) : <Empty q={customers} />}
      </Card>

      {more}
    </div>
  );
}

/** Full activity feed: newest first, filters, one short line each. No catalogue cards inside. */
export function ActivitiesPage({ biz }: { biz: Business }) {
  const { t } = useLang();
  const { orders, customers, catalog, money } = useBizData(biz);
  const [f, setF] = useState<ActFilter>("all");
  const feed = filterFeed(activityFeed(orders.data ?? [], customers.data ?? [], catalog.data ?? [], money.data ?? []), f);
  const failed = [orders, customers, catalog, money].filter((q) => q.error);
  return (
    <div className="space-y-3">
      <h2 className="text-xl font-bold text-primary">{t(h.activities)}</h2>
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((x) => (
          <button key={x.id} type="button" onClick={() => setF(x.id)} aria-pressed={f === x.id}
            className={`min-h-10 rounded-full border-2 border-primary px-3 text-sm font-bold ${f === x.id ? "bg-primary text-primary-foreground" : "text-primary"}`}>{t(x.label)}</button>
        ))}
      </div>
      {failed.length > 0 && (
        <p className="flex items-center gap-2 text-sm font-semibold">{t(h.couldntRead)}
          <button type="button" onClick={() => failed.forEach((q) => void q.refetch())} className="min-h-10 rounded-full border-2 border-primary px-3 text-primary">{t(h.tryAgain)}</button>
        </p>
      )}
      <section className="rounded-2xl border-2 border-primary/15 bg-card px-4 pb-1">
        <p className="py-2 text-sm font-bold opacity-75">{t(h.newestFirst)}</p>
        {orders.isLoading ? <p className="py-3">…</p> : feed.length ? feed.map((a) => {
          const Icon = ICON[a.kind];
          return (
            <div key={a.id} className="flex min-h-14 items-center gap-3 border-t border-primary/10">
              <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/10"><Icon className="h-4 w-4 text-primary" /></span>
              <span className="min-w-0 flex-1 font-bold">{t(a.text)}</span>
              <span className="shrink-0 text-xs font-semibold opacity-75">{t(shortTime(a.at))}</span>
            </div>
          );
        }) : <p className="py-3 text-sm font-semibold opacity-70">{t(h.nothingYet)}</p>}
      </section>
    </div>
  );
}

export function BizHelp() {
  const { t } = useLang();
  return (
    <div className="space-y-3">
      <h2 className="text-xl font-bold text-primary">{t(h.help)}</h2>
      <ul className="divide-y rounded-2xl border-2 border-primary/15 bg-card">
        {HELP.map((x) => <li key={x.title.en} className="px-4 py-3"><b className="block">{t(x.title)}</b><span className="text-sm">{t(x.line)}</span></li>)}
      </ul>
    </div>
  );
}

export function BizAbout() {
  const { t } = useLang();
  return (
    <div className="space-y-3">
      <h2 className="text-xl font-bold text-primary">{t(h.about)}</h2>
      <p className="rounded-2xl border-2 border-primary/15 bg-card p-4 font-semibold">{t(h.aboutLine)}</p>
    </div>
  );
}

/** "Suggest a change": the owner types, copies, and pastes into the chat. Nothing is sent from here. */
export function SuggestBox({ page }: { page: string }) {
  const { t } = useLang();
  const [text, setText] = useState("");
  const [copied, setCopied] = useState(false);
  const copy = () => {
    if (!text.trim()) return;
    const done = () => setCopied(true);
    try { void navigator.clipboard.writeText(`${page}: ${text.trim()}`).then(done, done); } catch { done(); }
  };
  return (
    <div className="space-y-2 rounded-2xl border-2 border-dashed border-[#e0a878] bg-[#fffaf2] p-3">
      <label htmlFor="biz-suggest" className="block font-bold text-[#8a3a14]">{t(h.suggest)}</label>
      <textarea id="biz-suggest" rows={3} value={text} onChange={(e) => { setText(e.target.value); setCopied(false); }} placeholder={t(h.suggestHint)}
        className="w-full resize-none rounded-xl border border-[#e3cbb4] bg-white p-2.5 text-base text-[#1d3438]" />
      <button type="button" onClick={copy} className="min-h-12 w-full rounded-xl bg-[#c4511f] font-bold text-white">{t(h.copy)}</button>
      {copied && <p role="status" className="text-sm font-semibold text-primary">✓ {t(h.copied)}</p>}
    </div>
  );
}

export function BizBottomBar({ view, onOpen }: { view: HomeView | string; onOpen: (v: HomeView) => void }) {
  const { t } = useLang();
  const tabs: { v: HomeView; icon: typeof Home; label: Txt }[] = [
    { v: "home", icon: Home, label: h.home },
    { v: "activities", icon: Bell, label: h.alerts },
    { v: "help", icon: CircleHelp, label: h.help },
    { v: "about", icon: Info, label: h.about },
  ];
  const cls = (on: boolean) => `flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-bold ${on ? "text-primary" : "opacity-75"}`;
  return (
    <nav aria-label={t(h.home)} className="sticky bottom-0 z-10 -mx-4 flex border-t border-primary/15 bg-background/95 backdrop-blur">
      {tabs.map((x) => (
        <button key={x.v} type="button" onClick={() => onOpen(x.v)} aria-current={view === x.v ? "page" : undefined} className={cls(view === x.v)}><x.icon aria-hidden className="h-5 w-5" />{t(x.label)}</button>
      ))}
    </nav>
  );
}
