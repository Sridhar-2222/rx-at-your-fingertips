import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  Camera,
  ChevronRight,
  Download,
  Printer,
  Receipt,
  ShoppingCart,
  Table2,
} from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { BackHome, NotMember } from "@/components/task-nav";
import { Loading, LoadFailed } from "@/components/net-status";
import { supabase } from "@/integrations/supabase/client";
import { useMyShops, ShopPicker } from "@/hooks/use-my-shops";
import { useLang } from "@/lib/i18n";
import { istDay, validRange } from "@/lib/iso-date";
import { fetchAllExact, PageError } from "@/lib/paginate";
import {
  buildStatement,
  sbUi,
  statementCsv,
  type SbEntry,
  type SbMove,
} from "@/lib/stock-statement";

export const Route = createFileRoute("/_authenticated/stock-book")({
  head: () => ({
    meta: [
      { title: "Daily stock book — Rx Fingertip" },
      {
        name: "description",
        content:
          "Opening stock + purchases − handwritten sales = closing stock, for every product.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: StockBookPage,
});

const todayIst = () => istDay(new Date().toISOString())!;
const shiftDay = (iso: string, days: number) =>
  new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
type PeriodKey = "today" | "yesterday" | "month" | "custom";

async function loadBook(biz: string) {
  const [entries, moves, waiting] = await Promise.all([
    fetchAllExact<SbEntry>(
      "entries",
      (a, z) =>
        supabase
          .from("shop_stock_entries")
          .select("id,product_name,batch,quantity,mrp,created_at", { count: "exact" })
          .eq("business_id", biz)
          .order("id")
          .range(a, z) as never,
    ),
    fetchAllExact<SbMove>(
      "movements",
      (a, z) =>
        supabase
          .from("stock_movements")
          .select("id,entry_id,kind,qty,moved_on", { count: "exact" })
          .eq("business_id", biz)
          .order("id")
          .range(a, z) as never,
    ),
    supabase
      .from("chemist_capture_drafts")
      .select("id", { count: "exact", head: true })
      .eq("business_id", biz)
      .eq("status", "draft")
      .in("operation", ["purchase", "sale"]),
  ]);
  if (waiting.error) throw waiting.error;
  return { entries, moves, waiting: waiting.count ?? 0 };
}

function StockBookPage() {
  const { t } = useLang();
  const shops = useMyShops();
  const list = (shops.data ?? []).filter((s) => s.businesses?.kind === "chemist");
  const [picked, setPicked] = useState<string | null>(null);
  const biz = picked ?? list[0]?.business_id;
  return (
    <SiteShell>
      <div className="mx-auto max-w-3xl space-y-5 px-4 py-6 print:max-w-none print:p-0">
        <div className="print:hidden">
          <BackHome />
        </div>
        <header className="flex items-center gap-3">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary print:hidden">
            <BookOpen aria-hidden className="h-8 w-8" />
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold leading-tight text-primary sm:text-3xl">
              {t(sbUi.title)}
            </h1>
            <p className="text-muted-foreground print:hidden">{t(sbUi.intro)}</p>
          </div>
        </header>
        <p className="rounded-xl bg-primary/10 p-3 text-center text-lg font-bold text-primary">
          {t(sbUi.formula)}
        </p>
        {shops.isLoading ? (
          <Loading />
        ) : shops.error ? (
          <LoadFailed onRetry={() => void shops.refetch()} />
        ) : !biz ? (
          <NotMember message={sbUi.notChemist} />
        ) : (
          <>
            <div className="print:hidden">
              <ShopPicker list={list} value={biz} onChange={setPicked} />
            </div>
            <Book key={biz} biz={biz} />
          </>
        )}
      </div>
    </SiteShell>
  );
}

function Book({ biz }: { biz: string }) {
  const { t } = useLang();
  const q = useQuery({
    queryKey: ["stock-book", biz],
    queryFn: () => loadBook(biz),
    retry: (n, e) => !(e instanceof PageError && e.code === "too_many") && n < 1,
  });
  const [key, setKey] = useState<PeriodKey>("today");
  const today = todayIst();
  const [custom, setCustom] = useState({ from: today.slice(0, 8) + "01", to: today });
  const [search, setSearch] = useState("");
  const range =
    key === "today"
      ? { from: today, to: today }
      : key === "yesterday"
        ? { from: shiftDay(today, -1), to: shiftDay(today, -1) }
        : key === "month"
          ? { from: today.slice(0, 8) + "01", to: today }
          : custom;
  const ok = validRange(range.from, range.to);
  const s = useMemo(
    () =>
      q.data && ok ? buildStatement(q.data.entries, q.data.moves, range.from, range.to) : null,
    [q.data, ok, range.from, range.to],
  );

  if (q.isLoading) return <Loading />;
  if (q.error || !q.data) {
    const msg =
      q.error instanceof PageError
        ? q.error.code === "too_many"
          ? sbUi.tooMany
          : sbUi.changed
        : null;
    return msg ? (
      <p role="alert" className="font-semibold text-destructive">
        {t(msg)}
      </p>
    ) : (
      <LoadFailed onRetry={() => void q.refetch()} />
    );
  }
  const d = q.data;
  const todayMoves = d.moves.filter((m) => m.moved_on === today);
  const steps = [
    {
      to: "/shop-stock" as const,
      icon: Camera,
      title: sbUi.step1,
      hint: sbUi.step1Hint,
      stat: `${d.entries.length} ${t(sbUi.products)}`,
    },
    {
      to: "/purchase-invoice" as const,
      icon: ShoppingCart,
      title: sbUi.step2,
      hint: sbUi.step2Hint,
      stat: `${todayMoves.filter((m) => m.kind === "purchase").length} ${t(sbUi.entries)} ${t(sbUi.today)}`,
    },
    {
      to: "/sales-bill" as const,
      icon: Receipt,
      title: sbUi.step3,
      hint: sbUi.step3Hint,
      stat: `${todayMoves.filter((m) => m.kind === "sale").length} ${t(sbUi.entries)} ${t(sbUi.today)}`,
    },
  ];
  const term = search.trim().toLowerCase();
  const rows = s ? (term ? s.rows.filter((r) => r.name.toLowerCase().includes(term)) : s.rows) : [];
  const download = () => {
    if (!s) return;
    const url = URL.createObjectURL(
      new Blob(["﻿" + statementCsv(s)], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `stock-statement-${s.from}-to-${s.to}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const num = "px-2 py-2 text-right tabular-nums";

  return (
    <div className="space-y-5">
      <ol className="grid gap-2 sm:grid-cols-3 print:hidden">
        {steps.map((x) => (
          <li key={x.to}>
            <Link
              to={x.to}
              className="flex h-full min-h-20 items-center gap-3 rounded-xl border-2 border-primary/30 bg-background p-3 hover:border-primary"
            >
              <x.icon aria-hidden className="h-7 w-7 shrink-0 text-primary" />
              <span className="min-w-0 flex-1">
                <span className="block font-bold leading-snug text-primary">{t(x.title)}</span>
                <span className="block text-xs leading-snug text-muted-foreground">
                  {t(x.hint)}
                </span>
                <span className="mt-1 block text-sm font-semibold">{x.stat}</span>
              </span>
              <ChevronRight aria-hidden className="h-5 w-5 shrink-0 text-primary" />
            </Link>
          </li>
        ))}
      </ol>
      {d.waiting > 0 && (
        <p
          role="status"
          className="flex items-start gap-2 rounded-xl border-2 border-accent bg-accent/15 p-3 font-semibold print:hidden"
        >
          <AlertTriangle aria-hidden className="mt-0.5 h-5 w-5 shrink-0" />
          {d.waiting} {t(d.waiting === 1 ? sbUi.waitingOne : sbUi.waiting)}
        </p>
      )}

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-xl font-bold text-primary">
          <Table2 aria-hidden className="h-6 w-6 print:hidden" />
          {t(sbUi.step4)}
        </h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 print:hidden">
          {(["today", "yesterday", "month", "custom"] as const).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={key === k}
              onClick={() => setKey(k)}
              className={`min-h-12 rounded-xl border-2 font-semibold ${key === k ? "border-primary bg-primary text-primary-foreground" : "border-primary/30"}`}
            >
              {t(
                k === "today"
                  ? sbUi.dayToday
                  : k === "yesterday"
                    ? sbUi.dayYesterday
                    : k === "month"
                      ? sbUi.dayMonth
                      : sbUi.dayCustom,
              )}
            </button>
          ))}
        </div>
        {key === "custom" && (
          <div className="grid grid-cols-2 gap-2 print:hidden">
            <label className="block min-w-0 font-semibold">
              {t(sbUi.from)}
              <input
                type="date"
                max={today}
                value={custom.from}
                onChange={(e) => setCustom({ ...custom, from: e.target.value })}
                className="min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-2"
              />
            </label>
            <label className="block min-w-0 font-semibold">
              {t(sbUi.to)}
              <input
                type="date"
                max={today}
                value={custom.to}
                onChange={(e) => setCustom({ ...custom, to: e.target.value })}
                className="min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-2"
              />
            </label>
          </div>
        )}
        {!ok && (
          <p role="alert" className="font-semibold text-destructive">
            {t(sbUi.badRange)}
          </p>
        )}
        {s &&
          (s.rows.length === 0 ? (
            <p className="rounded-xl border bg-card p-4">{t(sbUi.empty)}</p>
          ) : (
            <>
              <p className="font-semibold">{s.from === s.to ? s.from : `${s.from} → ${s.to}`}</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  [
                    sbUi.opening,
                    s.totals.opening,
                    s.totals.counted ? `+${s.totals.counted} ${t(sbUi.counted).toLowerCase()}` : "",
                  ],
                  [sbUi.purchases, s.totals.purchased, ""],
                  [sbUi.sales, s.totals.sold, ""],
                  [sbUi.closing, s.totals.closing, ""],
                ].map(([label, v, note]) => (
                  <div
                    key={(label as { en: string }).en}
                    className="rounded-xl border-2 bg-card p-3"
                  >
                    <p className="text-sm font-semibold text-muted-foreground">
                      {t(label as { en: string; te: string })}
                    </p>
                    <p className="text-2xl font-bold tabular-nums text-primary">{v as number}</p>
                    {note ? <p className="text-sm font-semibold">{note as string}</p> : null}
                  </div>
                ))}
              </div>
              <p className="text-sm">
                {t(sbUi.closingValue)}:{" "}
                <b>
                  ₹
                  {(s.totals.closingValuePaise / 100).toLocaleString("en-IN", {
                    maximumFractionDigits: 2,
                  })}
                </b>
                {s.totals.withoutMrp > 0 && (
                  <span className="text-muted-foreground">
                    {" "}
                    · {s.totals.withoutMrp} {t(sbUi.withoutMrp)}
                  </span>
                )}
              </p>
              <div className="flex flex-wrap gap-2 print:hidden">
                <input
                  aria-label={t(sbUi.search)}
                  placeholder={t(sbUi.search)}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="min-h-11 w-full min-w-0 basis-full rounded-lg border-2 border-input bg-background px-3 sm:basis-auto sm:flex-1"
                />
                <button
                  type="button"
                  onClick={download}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border-2 border-primary px-3 font-semibold text-primary"
                >
                  <Download aria-hidden className="h-4 w-4" />
                  {t(sbUi.download)}
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border-2 border-primary px-3 font-semibold text-primary"
                >
                  <Printer aria-hidden className="h-4 w-4" />
                  {t(sbUi.print)}
                </button>
              </div>
              <ul className="space-y-2 sm:hidden print:hidden">
                {rows.map((r) => (
                  <li
                    key={r.entry_id}
                    className={`rounded-xl border-2 p-3 ${r.check ? "border-destructive bg-destructive/10" : "bg-card"}`}
                  >
                    <p className="font-semibold">
                      {r.name}
                      {r.batch ? (
                        <span className="font-normal text-muted-foreground"> · {r.batch}</span>
                      ) : null}
                    </p>
                    <p className="mt-1 flex flex-wrap items-baseline gap-x-2 tabular-nums">
                      <span>
                        {t(sbUi.opening)} {r.opening}
                      </span>
                      {r.counted !== 0 && (
                        <span>
                          + {t(sbUi.counted)} {r.counted}
                        </span>
                      )}
                      {r.purchased !== 0 && (
                        <span>
                          + {t(sbUi.purchases)} {r.purchased}
                        </span>
                      )}
                      {r.sold !== 0 && (
                        <span>
                          − {t(sbUi.sales)} {r.sold}
                        </span>
                      )}
                      {r.adjusted !== 0 && (
                        <span>
                          {r.adjusted > 0 ? "+" : "−"} {t(sbUi.corrections)} {Math.abs(r.adjusted)}
                        </span>
                      )}
                    </p>
                    <p className="mt-1 text-lg font-bold text-primary">
                      = {t(sbUi.closing)} {r.closing}
                    </p>
                    {r.check && (
                      <p className="text-xs font-semibold text-destructive">{t(sbUi.check)}</p>
                    )}
                  </li>
                ))}
              </ul>
              <div className="hidden overflow-x-auto rounded-xl border sm:block print:block">
                <table className="w-full min-w-[34rem] text-sm">
                  <thead className="bg-secondary">
                    <tr>
                      <th className="px-2 py-2 text-left">{t(sbUi.product)}</th>
                      <th className={num}>{t(sbUi.opening)}</th>
                      {s.totals.counted !== 0 && <th className={num}>{t(sbUi.counted)}</th>}
                      <th className={num}>{t(sbUi.purchases)}</th>
                      <th className={num}>{t(sbUi.sales)}</th>
                      {s.totals.adjusted !== 0 && <th className={num}>{t(sbUi.corrections)}</th>}
                      <th className={num}>{t(sbUi.closing)}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr
                        key={r.entry_id}
                        className={`border-t ${r.check ? "bg-destructive/10" : ""}`}
                      >
                        <td className="px-2 py-2">
                          <span className="font-semibold">{r.name}</span>
                          {r.batch ? (
                            <span className="text-muted-foreground"> · {r.batch}</span>
                          ) : null}
                          {r.check && (
                            <span className="block text-xs font-semibold text-destructive">
                              {t(sbUi.check)}
                            </span>
                          )}
                        </td>
                        <td className={num}>{r.opening}</td>
                        {s.totals.counted !== 0 && <td className={num}>{r.counted || ""}</td>}
                        <td className={num}>{r.purchased || ""}</td>
                        <td className={num}>{r.sold || ""}</td>
                        {s.totals.adjusted !== 0 && <td className={num}>{r.adjusted || ""}</td>}
                        <td className={`${num} font-bold`}>{r.closing}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="border-t-2 bg-secondary font-bold">
                    <tr>
                      <td className="px-2 py-2">{t(sbUi.total)}</td>
                      <td className={num}>{s.totals.opening}</td>
                      {s.totals.counted !== 0 && <td className={num}>{s.totals.counted}</td>}
                      <td className={num}>{s.totals.purchased}</td>
                      <td className={num}>{s.totals.sold}</td>
                      {s.totals.adjusted !== 0 && <td className={num}>{s.totals.adjusted}</td>}
                      <td className={num}>{s.totals.closing}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              {s.totals.counted !== 0 && (
                <p className="text-sm text-muted-foreground">{t(sbUi.countedNote)}</p>
              )}
              {s.idle > 0 && (
                <p className="text-sm text-muted-foreground">
                  {s.idle} {t(sbUi.idle)}
                </p>
              )}
              {s.countedLater.length > 0 && (
                <p className="text-sm text-muted-foreground">
                  {t(sbUi.countedLater)} {s.countedLater.slice(0, 20).join(", ")}
                  {s.countedLater.length > 20 ? "…" : ""}
                </p>
              )}
            </>
          ))}
      </section>
    </div>
  );
}
