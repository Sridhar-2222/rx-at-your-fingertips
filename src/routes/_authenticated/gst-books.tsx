import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SiteShell } from "@/components/site-shell";
import { BackHome } from "@/components/task-nav";
import { HelpLink } from "@/components/help-link";
import { Loading, LoadFailed } from "@/components/net-status";
import { VaultShop } from "@/components/vault-shop";
import { useLang } from "@/lib/i18n";
import { formatINR } from "@/lib/vault/accounting";
import { financialYear, month, thisMonth, type Range } from "@/lib/vault/periods";
import { balanceSheet, gstNet, profitAndLoss, type Row } from "@/lib/vault/reports";
import { getGst, getTotals, setGstin, vaultErr, type VaultBook } from "@/lib/vault/vault-data";
import { vaultUi } from "@/lib/vault/vault-content";
import type { MyShop } from "@/hooks/use-my-shops";

export const Route = createFileRoute("/_authenticated/gst-books")({
  head: () => ({
    meta: [
      { title: "Profit & GST — Rx Fingertip" },
      {
        name: "description",
        content: "Profit and loss, balance sheet and GST to pay for your shop.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: GstBooksPage,
});

/** Profit & GST from the Vault books of the person's shop (owner plan 8 Nov 2026: Money → Profit & GST). */
function GstBooksPage() {
  const { t } = useLang();
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <div className="flex items-center justify-between gap-2">
          <BackHome />
          <HelpLink />
        </div>
        <h1 className="text-3xl font-bold text-primary">{t(vaultUi.booksTitle)}</h1>
        <VaultShop>{(shop, book) => <Books shop={shop} book={book} />}</VaultShop>
      </div>
    </SiteShell>
  );
}

function periods(today: Date): { key: string; label: { en: string; te: string }; range: Range }[] {
  return [
    { key: "m", label: vaultUi.thisMonth, range: thisMonth(today) },
    {
      key: "l",
      label: vaultUi.lastMonth,
      range: month(today.getFullYear(), today.getMonth() - 1, "last month"),
    },
    { key: "y", label: vaultUi.thisYear, range: financialYear(today) },
  ];
}

function Books({ shop, book }: { shop: MyShop; book: VaultBook }) {
  const { t } = useLang();
  const list = periods(new Date());
  const [key, setKey] = useState("m");
  const range = list.find((x) => x.key === key)!.range;
  const q = useQuery({
    queryKey: ["vault-report", book.bookId, range.from, range.to],
    queryFn: async () => {
      const [totals, gst, upToNow] = await Promise.all([
        getTotals(book.bookId, range.from, range.to),
        getGst(book.bookId, range.from, range.to),
        getTotals(book.bookId, "2000-01-01", range.to),
      ]);
      return { pl: profitAndLoss(totals), gst: gstNet(gst), bs: balanceSheet(upToNow) };
    },
  });
  const manager = shop.role === "owner" || shop.role === "admin";
  return (
    <div className="space-y-5">
      <div role="group" className="flex flex-wrap gap-2">
        {list.map((x) => (
          <button
            key={x.key}
            type="button"
            aria-pressed={x.key === key}
            onClick={() => setKey(x.key)}
            className={`min-h-11 rounded-full border-2 px-4 font-semibold ${x.key === key ? "border-primary bg-primary text-primary-foreground" : "border-primary/30 text-primary"}`}
          >
            {t(x.label)}
          </button>
        ))}
      </div>
      {!book.gstin && manager && <GstinForm book={book} />}
      {q.isLoading ? (
        <Loading />
      ) : q.error || !q.data ? (
        <LoadFailed onRetry={() => q.refetch()} />
      ) : (
        <>
          <ul className="grid grid-cols-2 gap-3">
            <Tile
              label={t(vaultUi.sales)}
              value={q.data.pl.income.find((r) => r.code === "SALES")?.amount ?? 0}
            />
            <Tile
              label={t(vaultUi.purchases)}
              value={q.data.pl.expenses.find((r) => r.code === "PURCHASES")?.amount ?? 0}
            />
            <Tile
              label={t(q.data.pl.net >= 0 ? vaultUi.profit : vaultUi.loss)}
              value={Math.abs(q.data.pl.net)}
              strong
            />
            <Tile
              label={t(q.data.gst.payable >= 0 ? vaultUi.gstToPay : vaultUi.gstCredit)}
              value={Math.abs(q.data.gst.payable)}
              strong
            />
          </ul>
          {q.data.pl.income.length + q.data.pl.expenses.length === 0 && (
            <p className="text-muted-foreground">{t(vaultUi.nothingYet)}</p>
          )}
          <Section title={t(vaultUi.income)} rows={q.data.pl.income} />
          <Section title={t(vaultUi.expenses)} rows={q.data.pl.expenses} />
          <details className="rounded-xl border p-3">
            <summary className="min-h-11 cursor-pointer text-lg font-bold text-primary">
              {t(vaultUi.balanceSheet)}
            </summary>
            <Section title={t(vaultUi.assets)} rows={q.data.bs.assets} />
            <Section title={t(vaultUi.liabilities)} rows={q.data.bs.liabilities} />
            <Section
              title={t(vaultUi.capital)}
              rows={[
                ...q.data.bs.equity,
                { code: "PROFIT", name: t(vaultUi.profit), amount: q.data.bs.earnings },
              ]}
            />
          </details>
        </>
      )}
    </div>
  );
}

function Tile({ label, value, strong }: { label: string; value: number; strong?: boolean }) {
  return (
    <li
      className={`rounded-2xl border-2 p-3 ${strong ? "border-primary bg-primary/5" : "border-primary/20"}`}
    >
      <span className="block text-sm font-semibold text-muted-foreground">{label}</span>
      <span className="block text-xl font-bold tabular-nums text-primary">{formatINR(value)}</span>
    </li>
  );
}

function Section({ title, rows }: { title: string; rows: Row[] }) {
  if (rows.length === 0) return null;
  return (
    <section className="space-y-1 pt-2">
      <h2 className="font-bold text-primary">{title}</h2>
      <ul className="divide-y rounded-xl border">
        {rows.map((r) => (
          <li key={r.code} className="flex justify-between gap-3 px-3 py-2">
            <span>{r.name}</span>
            <span className="tabular-nums font-semibold">{formatINR(r.amount)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function GstinForm({ book }: { book: VaultBook }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [value, setValue] = useState("");
  const save = useMutation({
    mutationFn: () => setGstin(book.businessId, value),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vault-book"] }),
  });
  const err = save.error ? vaultErr((save.error as Error).message) : null;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
      className="space-y-2 rounded-xl border-2 border-accent bg-accent/15 p-3"
    >
      <p>{t(vaultUi.noGstin)}</p>
      <input
        aria-label={t(vaultUi.shopGstin)}
        placeholder={t(vaultUi.shopGstin)}
        value={value}
        onChange={(e) => setValue(e.target.value.toUpperCase())}
        maxLength={15}
        className="min-h-12 w-full rounded-lg border-2 border-input bg-background px-3 font-mono"
      />
      <button
        disabled={save.isPending || value.length !== 15}
        className="min-h-12 w-full rounded-xl bg-primary font-bold text-primary-foreground disabled:opacity-60"
      >
        {t(vaultUi.saveGstin)}
      </button>
      {err && (
        <p role="alert" className="font-semibold text-destructive">
          {t(
            err === "badGstin"
              ? vaultUi.badGstin
              : err === "notAllowed"
                ? vaultUi.notAllowed
                : vaultUi.failed,
          )}
        </p>
      )}
    </form>
  );
}
