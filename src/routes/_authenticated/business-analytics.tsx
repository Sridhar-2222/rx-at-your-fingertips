import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { SiteShell } from "@/components/site-shell";
import { BackHome, NotMember } from "@/components/task-nav";
import { Loading, LoadFailed } from "@/components/net-status";
import { useReachKinds } from "@/hooks/use-reach-kinds";
import { useLang } from "@/lib/i18n";
import { parseCsv } from "@/lib/modules";
import { canOpenAnalytics } from "@/lib/reach-access";
import {
  ANALYTICS_TEMPLATE_CSV,
  baUi,
  buildReport,
  guessColumns,
  inr,
  missingColumns,
  parseAmount,
  resolvePeriod,
  TX_FIELDS,
  txProblemText,
  validateTransactions,
  type ColumnMap,
  type PeriodKey,
  type TxField,
} from "@/lib/business-analytics";

export const Route = createFileRoute("/_authenticated/business-analytics")({
  head: () => ({
    meta: [
      { title: "Business analytics — Rx Fingertip" },
      {
        name: "description",
        content:
          "Purchases, sales, profit, dues and stock turnover from your own Excel or CSV file.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AnalyticsPage,
});

const input = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3";
const FIELD_LABEL: Record<TxField, { en: string; te: string }> = {
  date: { en: "Date", te: "తేదీ" },
  type: { en: "Type", te: "రకం" },
  party: { en: "Party", te: "పార్టీ" },
  product: { en: "Product", te: "ఉత్పత్తి" },
  qty: { en: "Qty", te: "పరిమాణం" },
  amount: { en: "Amount", te: "మొత్తం" },
  cost: { en: "Cost", te: "ఖర్చు" },
};

function AnalyticsPage() {
  const { t } = useLang();
  const kinds = useReachKinds();
  return (
    <SiteShell>
      <div className="mx-auto max-w-3xl space-y-5 px-4 py-6">
        <BackHome />
        <h1 className="text-3xl font-bold text-primary">{t(baUi.title)}</h1>
        {kinds.isLoading ? (
          <Loading />
        ) : kinds.error || !kinds.data ? (
          <LoadFailed onRetry={() => kinds.refetch()} />
        ) : !canOpenAnalytics(kinds.data.kinds) ? (
          <NotMember message={baUi.notMember} />
        ) : (
          <Analytics />
        )}
      </div>
    </SiteShell>
  );
}

function Analytics() {
  const { t } = useLang();
  const [rows, setRows] = useState<unknown[][] | null>(null);
  const [map, setMap] = useState<ColumnMap>({});
  const [readErr, setReadErr] = useState(false);
  const [periodKey, setPeriodKey] = useState<PeriodKey>("3m");
  const [custom, setCustom] = useState({ from: "", to: "" });
  const [expensesComplete, setExpensesComplete] = useState(false);
  const [stock, setStock] = useState({ open: "", close: "" });

  async function onFile(f: File | undefined) {
    setReadErr(false);
    setRows(null);
    if (!f) return;
    try {
      let data: unknown[][];
      if (/\.xlsx$/i.test(f.name)) {
        const { default: readXlsx } = await import("read-excel-file/browser");
        data = ((await readXlsx(f))[0]?.data ?? []) as unknown[][];
      } else if (/\.csv$/i.test(f.name) || f.type === "text/csv") {
        data = parseCsv(new TextDecoder().decode(await f.arrayBuffer()));
      } else throw new Error("type");
      setRows(data);
      setMap(guessColumns(data[0] ?? []));
    } catch {
      setReadErr(true);
    }
  }

  const checked = useMemo(() => (rows ? validateTransactions(rows, map) : null), [rows, map]);
  const missing = missingColumns(map);
  const period = checked ? resolvePeriod(periodKey, checked.ok, custom) : null;
  const num = (s: string) => {
    const n = parseAmount(s);
    return n === null || Number.isNaN(n) || n < 0 ? null : n;
  };
  const report =
    checked && period && missing.length === 0
      ? buildReport(checked.ok, period, {
          expensesComplete,
          openingStock: num(stock.open),
          closingStock: num(stock.close),
        })
      : null;
  const template = `data:text/csv;charset=utf-8,${encodeURIComponent(ANALYTICS_TEMPLATE_CSV)}`;

  return (
    <div className="space-y-5">
      <section className="space-y-3 rounded-2xl border-2 bg-card p-4">
        <p>{t(baUi.intro)}</p>
        <p className="text-sm text-muted-foreground">{t(baUi.typesHelp)}</p>
        <a
          href={template}
          download="business-analytics-template.csv"
          className="inline-flex min-h-11 items-center font-semibold text-primary underline"
        >
          {t(baUi.template)}
        </a>
        <label className="block font-semibold">
          {t(baUi.chooseFile)}
          <input
            type="file"
            accept=".csv,.xlsx,text/csv"
            onChange={(e) => void onFile(e.target.files?.[0])}
            className="mt-1 block w-full min-w-0 text-sm"
          />
        </label>
        {readErr && (
          <p role="alert" className="font-semibold text-destructive">
            {t(baUi.readFailed)}
          </p>
        )}
      </section>

      {rows && (
        <section className="space-y-3 rounded-2xl border-2 bg-card p-4">
          {missing.length > 0 && (
            <p role="alert" className="font-semibold text-destructive">
              {t(baUi.missing)} {missing.map((f) => t(FIELD_LABEL[f])).join(", ")}
            </p>
          )}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {TX_FIELDS.map((f) => (
              <label key={f} className="block min-w-0 text-sm font-semibold">
                {t(baUi.column)} {t(FIELD_LABEL[f])}
                <select
                  value={map[f] ?? ""}
                  onChange={(e) =>
                    setMap((m) => ({
                      ...m,
                      [f]: e.target.value === "" ? undefined : Number(e.target.value),
                    }))
                  }
                  className={input}
                >
                  <option value="">{t(baUi.none)}</option>
                  {(rows[0] ?? []).map((h, i) => (
                    <option key={i} value={i}>
                      {String(h ?? `#${i + 1}`)}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          {checked && missing.length === 0 && (
            <div className="space-y-1">
              <p>
                <b>{checked.ok.length}</b> {t(baUi.rowsOk)} ·{" "}
                <b className={checked.problems.length ? "text-destructive" : ""}>
                  {checked.problems.length}
                </b>{" "}
                {t(baUi.rowsBad)}
              </p>
              {checked.problems.length > 0 && (
                <details className="rounded-lg border p-2 text-sm">
                  <summary className="min-h-11 cursor-pointer py-2 font-semibold">
                    {t(baUi.rowsBad)}
                  </summary>
                  <ul className="max-h-48 overflow-auto">
                    {checked.problems.slice(0, 200).map((pr) => (
                      <li key={pr.row}>
                        {t(baUi.row)} {pr.row}: {t(txProblemText[pr.reason])}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          )}
        </section>
      )}

      {checked && missing.length === 0 && (
        <section className="space-y-3 rounded-2xl border-2 bg-card p-4">
          <fieldset className="space-y-2">
            <legend className="font-bold">{t(baUi.period)}</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(["3m", "6m", "12m", "custom"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={periodKey === k}
                  onClick={() => setPeriodKey(k)}
                  className={`min-h-12 rounded-xl border-2 font-semibold ${periodKey === k ? "border-primary bg-primary text-primary-foreground" : "border-primary/30"}`}
                >
                  {t(
                    k === "3m"
                      ? baUi.m3
                      : k === "6m"
                        ? baUi.m6
                        : k === "12m"
                          ? baUi.m12
                          : baUi.custom,
                  )}
                </button>
              ))}
            </div>
            {periodKey === "custom" ? (
              <div className="grid grid-cols-2 gap-2">
                <label className="block min-w-0 font-semibold">
                  {t(baUi.from)}
                  <input
                    type="date"
                    value={custom.from}
                    onChange={(e) => setCustom({ ...custom, from: e.target.value })}
                    className={input}
                  />
                </label>
                <label className="block min-w-0 font-semibold">
                  {t(baUi.to)}
                  <input
                    type="date"
                    value={custom.to}
                    onChange={(e) => setCustom({ ...custom, to: e.target.value })}
                    className={input}
                  />
                </label>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">{t(baUi.periodNote)}</p>
            )}
            {!period && periodKey === "custom" && (
              <p role="alert" className="text-destructive">
                {t(baUi.badRange)}
              </p>
            )}
          </fieldset>
          <label className="flex min-h-11 items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={expensesComplete}
              onChange={(e) => setExpensesComplete(e.target.checked)}
              className="h-5 w-5"
            />
            {t(baUi.expensesComplete)}
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block min-w-0 text-sm font-semibold">
              {t(baUi.opening)}
              <input
                inputMode="decimal"
                value={stock.open}
                onChange={(e) => setStock({ ...stock, open: e.target.value })}
                className={input}
              />
            </label>
            <label className="block min-w-0 text-sm font-semibold">
              {t(baUi.closing)}
              <input
                inputMode="decimal"
                value={stock.close}
                onChange={(e) => setStock({ ...stock, close: e.target.value })}
                className={input}
              />
            </label>
          </div>
        </section>
      )}

      {report &&
        (report.rows === 0 ? (
          <p role="status" className="font-semibold">
            {t(baUi.noRows)}
          </p>
        ) : (
          <section aria-live="polite" className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {report.period.from} → {report.period.to} · {report.rows} {t(baUi.rowsOk)}
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <Stat label={t(baUi.purchases)} value={inr(report.purchases)} />
              <Stat label={t(baUi.sales)} value={inr(report.sales)} />
              <Stat label={t(baUi.returns)} value={inr(report.salesReturns)} />
              <Stat label={t(baUi.expenses)} value={inr(report.expenses)} />
              <Stat
                label={t(baUi.gross)}
                value={inr(report.grossProfit)}
                note={t(report.grossBasis === "cost" ? baUi.grossCost : baUi.grossEstimate)}
              />
              <Stat
                label={t(baUi.net)}
                value={report.netProfit === null ? "—" : inr(report.netProfit)}
                note={report.netProfit === null ? t(baUi.netHidden) : undefined}
              />
              <Stat label={t(baUi.outstanding)} value={inr(report.outstandingTotal)} />
              <Stat
                label={t(baUi.turnover)}
                value={
                  report.stockTurnover === null ? "—" : `${report.stockTurnover} ${t(baUi.times)}`
                }
                note={report.stockTurnover === null ? t(baUi.turnoverNeeds) : undefined}
              />
            </div>
            <Table
              title={t(baUi.partyWise)}
              head={[t(baUi.party), t(baUi.sales), t(baUi.qty), t(baUi.received), t(baUi.due)]}
              rows={report.chemists
                .filter((c) => c.sales || c.received || c.returns)
                .map((c) => [
                  c.party,
                  inr(c.sales),
                  String(c.qty),
                  inr(c.received),
                  inr(c.outstanding),
                ])}
            />
            <Table
              title={t(baUi.productWise)}
              head={[t(baUi.product), t(baUi.inQty), t(baUi.outQty), t(baUi.netQty), t(baUi.sales)]}
              rows={report.products.map((x) => [
                x.product,
                String(x.purchasedQty),
                String(x.soldQty),
                String(x.net),
                inr(x.salesValue),
              ])}
            />
          </section>
        ))}
    </div>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note?: string | undefined }) {
  return (
    <div className="min-w-0 rounded-xl border-2 bg-card p-3">
      <p className="text-sm font-semibold text-muted-foreground">{label}</p>
      <p className="break-words text-xl font-bold text-primary">{value}</p>
      {note && <p className="text-xs text-muted-foreground">{note}</p>}
    </div>
  );
}

function Table({ title, head, rows }: { title: string; head: string[]; rows: string[][] }) {
  if (rows.length === 0) return null;
  return (
    <div className="space-y-2">
      <h2 className="text-xl font-bold text-primary">{title}</h2>
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-sm">
          <thead className="bg-secondary">
            <tr>
              {head.map((h) => (
                <th key={h} className="p-2 text-left">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 500).map((r, i) => (
              <tr key={i} className="border-t">
                {r.map((c, j) => (
                  <td key={j} className="p-2">
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
