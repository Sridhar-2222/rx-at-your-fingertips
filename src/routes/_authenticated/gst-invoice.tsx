import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SiteShell } from "@/components/site-shell";
import { BackHome } from "@/components/task-nav";
import { HelpLink } from "@/components/help-link";
import { VaultShop } from "@/components/vault-shop";
import { useLang } from "@/lib/i18n";
import { formatINR } from "@/lib/vault/accounting";
import {
  emptyInvoice,
  invoiceIssues,
  suggestTaxes,
  taxableTotal,
  toPayload,
  type InvoiceDraft,
} from "@/lib/vault/invoice";
import { iso } from "@/lib/vault/periods";
import {
  postInvoice,
  recentInvoices,
  saveInvoice,
  vaultErr,
  type VaultBook,
} from "@/lib/vault/vault-data";
import { issueText, vaultUi } from "@/lib/vault/vault-content";
import type { MyShop } from "@/hooks/use-my-shops";

export const Route = createFileRoute("/_authenticated/gst-invoice")({
  head: () => ({
    meta: [
      { title: "GST invoice — Rx Fingertip" },
      { name: "description", content: "Make a GST sale invoice with tax checks." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: GstInvoicePage,
});

const RATES = [0, 5, 12, 18, 28];
const input = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3";
/** Rupees typed as text → paise; empty = 0; NaN for anything that is not an amount. */
const paise = (text: string) => {
  const s = text.replace(/[₹,\s]/g, "");
  if (!s) return 0;
  return /^\d+(\.\d{1,2})?$/.test(s) ? Math.round(Number(s) * 100) : NaN;
};
const rupees = (p: number) => (p ? (p / 100).toFixed(2).replace(/\.00$/, "") : "");

/** GST sale invoice in the Vault books of the person's shop (owner plan 8 Nov 2026: Sell → GST invoice). */
function GstInvoicePage() {
  const { t } = useLang();
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <div className="flex items-center justify-between gap-2">
          <BackHome />
          <HelpLink />
        </div>
        <h1 className="text-3xl font-bold text-primary">{t(vaultUi.invoiceTitle)}</h1>
        <VaultShop>
          {(shop, book) => <InvoiceForm key={book.bookId} shop={shop} book={book} />}
        </VaultShop>
      </div>
    </SiteShell>
  );
}

type ItemText = { description: string; qty: string; rate: string; gst: number };
const blankItem = (): ItemText => ({ description: "", qty: "1", rate: "", gst: 12 });

function InvoiceForm({ shop, book }: { shop: MyShop; book: VaultBook }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const manager = shop.role === "owner" || shop.role === "admin";
  const [party, setParty] = useState("");
  const [gstin, setGstin] = useState("");
  const [number, setNumber] = useState("");
  const [date, setDate] = useState(iso(new Date()));
  const [items, setItems] = useState<ItemText[]>([blankItem()]);
  const [tax, setTax] = useState({ cgst: "", sgst: "", igst: "", total: "" });
  const [msg, setMsg] = useState<{ en: string; te: string } | null>(null);

  const draft: InvoiceDraft = useMemo(() => {
    const base = emptyInvoice("sale", date);
    const n = (s: string) => (Number.isNaN(paise(s)) ? 0 : paise(s));
    return {
      ...base,
      number,
      date,
      party: { name: party, gstin: gstin || null },
      items: items.map((i) => ({
        description: i.description,
        qty: Number(i.qty) || 0,
        ratePaise: n(i.rate),
        gstRate: i.gst,
      })),
      cgstPaise: n(tax.cgst),
      sgstPaise: n(tax.sgst),
      igstPaise: n(tax.igst),
      totalPaise: n(tax.total),
    };
  }, [party, gstin, number, date, items, tax]);
  const badMoney = [tax.cgst, tax.sgst, tax.igst, tax.total, ...items.map((i) => i.rate)].some(
    (s) => Number.isNaN(paise(s)),
  );
  const issues = invoiceIssues(draft, book.gstin);

  function fillTax() {
    const s = suggestTaxes(draft, book.gstin);
    if (!s) return;
    setTax({
      cgst: rupees(s.cgst),
      sgst: rupees(s.sgst),
      igst: rupees(s.igst),
      total: rupees(taxableTotal(draft) + s.cgst + s.sgst + s.igst),
    });
  }
  const setItem = (i: number, patch: Partial<ItemText>) =>
    setItems(items.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  const recent = useQuery({
    queryKey: ["vault-invoices", book.bookId],
    queryFn: () => recentInvoices(book.bookId),
  });
  const save = useMutation({
    mutationFn: async () => {
      const id = await saveInvoice(book.bookId, toPayload(draft));
      if (manager) await postInvoice(id);
      return id;
    },
    onSuccess: () => {
      setMsg(manager ? vaultUi.posted : vaultUi.staffCannotPost);
      setParty("");
      setGstin("");
      setNumber("");
      setItems([blankItem()]);
      setTax({ cgst: "", sgst: "", igst: "", total: "" });
      qc.invalidateQueries({ queryKey: ["vault-invoices", book.bookId] });
      qc.invalidateQueries({ queryKey: ["vault-report"] });
    },
    onError: (e: Error) => {
      const k = vaultErr(e.message);
      setMsg(
        k === "notAllowed"
          ? vaultUi.notAllowed
          : k === "hasIssues"
            ? vaultUi.hasIssues
            : k === "badGstin"
              ? vaultUi.badGstin
              : vaultUi.failed,
      );
      qc.invalidateQueries({ queryKey: ["vault-invoices", book.bookId] });
    },
  });
  const post = useMutation({
    mutationFn: (id: string) => postInvoice(id),
    onSuccess: () => {
      setMsg(vaultUi.posted);
      qc.invalidateQueries({ queryKey: ["vault-invoices", book.bookId] });
      qc.invalidateQueries({ queryKey: ["vault-report"] });
    },
    onError: (e: Error) =>
      setMsg(vaultErr(e.message) === "hasIssues" ? vaultUi.hasIssues : vaultUi.failed),
  });

  return (
    <div className="space-y-5">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setMsg(null);
          save.mutate();
        }}
        className="space-y-3 rounded-2xl border-2 bg-card p-4"
      >
        <label className="block font-semibold">
          {t(vaultUi.customer)}
          <input
            value={party}
            onChange={(e) => setParty(e.target.value)}
            maxLength={120}
            className={input}
          />
        </label>
        <label className="block font-semibold">
          {t(vaultUi.gstinOptional)}
          <input
            value={gstin}
            onChange={(e) => setGstin(e.target.value.toUpperCase())}
            maxLength={15}
            className={`${input} font-mono`}
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block min-w-0 font-semibold">
            {t(vaultUi.number)}
            <input
              value={number}
              onChange={(e) => setNumber(e.target.value)}
              maxLength={40}
              className={input}
            />
          </label>
          <label className="block min-w-0 font-semibold">
            {t(vaultUi.date)}
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={input}
            />
          </label>
        </div>
        {items.map((it, i) => (
          <fieldset key={i} className="space-y-2 rounded-xl border p-3">
            <label className="block font-semibold">
              {t(vaultUi.item)} {i + 1}
              <input
                value={it.description}
                onChange={(e) => setItem(i, { description: e.target.value })}
                maxLength={200}
                className={input}
              />
            </label>
            <div className="grid grid-cols-3 gap-2">
              <label className="block min-w-0 font-semibold">
                {t(vaultUi.qty)}
                <input
                  inputMode="decimal"
                  value={it.qty}
                  onChange={(e) => setItem(i, { qty: e.target.value })}
                  className={input}
                />
              </label>
              <label className="block min-w-0 font-semibold">
                {t(vaultUi.rate)}
                <input
                  inputMode="decimal"
                  value={it.rate}
                  onChange={(e) => setItem(i, { rate: e.target.value })}
                  className={input}
                />
              </label>
              <label className="block min-w-0 font-semibold">
                {t(vaultUi.gstRate)}
                <select
                  value={it.gst}
                  onChange={(e) => setItem(i, { gst: Number(e.target.value) })}
                  className={input}
                >
                  {RATES.map((r) => (
                    <option key={r} value={r}>
                      {r}%
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {items.length > 1 && (
              <button
                type="button"
                onClick={() => setItems(items.filter((_, j) => j !== i))}
                className="min-h-11 rounded-lg border-2 border-destructive px-3 text-sm font-semibold text-destructive"
              >
                {t(vaultUi.remove)}
              </button>
            )}
          </fieldset>
        ))}
        <button
          type="button"
          onClick={() => setItems([...items, blankItem()])}
          className="min-h-12 w-full rounded-xl border-2 border-primary font-bold text-primary"
        >
          {t(vaultUi.addItem)}
        </button>
        <button
          type="button"
          onClick={fillTax}
          className="min-h-12 w-full rounded-xl border-2 border-primary font-bold text-primary"
        >
          {t(vaultUi.fillTax)}
        </button>
        <div className="grid grid-cols-3 gap-2">
          {(["cgst", "sgst", "igst"] as const).map((k) => (
            <label key={k} className="block min-w-0 font-semibold">
              {t(vaultUi[k])}
              <input
                inputMode="decimal"
                value={tax[k]}
                onChange={(e) => setTax({ ...tax, [k]: e.target.value })}
                className={input}
              />
            </label>
          ))}
        </div>
        <label className="block font-semibold">
          {t(vaultUi.total)}
          <input
            inputMode="decimal"
            value={tax.total}
            onChange={(e) => setTax({ ...tax, total: e.target.value })}
            className={`${input} text-lg font-bold`}
          />
        </label>
        {issues.length === 0 && !badMoney ? (
          <p className="font-semibold text-green-700">{t(vaultUi.allGood)}</p>
        ) : (
          <ul className="space-y-1">
            {(badMoney ? ["bad_amount"] : issues).map((x) => (
              <li key={x} className="font-semibold text-destructive">
                • {t(issueText(x))}
              </li>
            ))}
          </ul>
        )}
        <button
          disabled={save.isPending || issues.length > 0 || badMoney}
          className="min-h-12 w-full rounded-xl bg-primary text-lg font-bold text-primary-foreground disabled:opacity-50"
        >
          {t(manager ? vaultUi.post : vaultUi.save)}
        </button>
        {msg && (
          <p role="status" className="font-semibold">
            {t(msg)}
          </p>
        )}
      </form>

      {(recent.data?.length ?? 0) > 0 && (
        <section className="space-y-2">
          <h2 className="text-xl font-bold text-primary">{t(vaultUi.recent)}</h2>
          <ul className="divide-y rounded-xl border">
            {recent.data!.map((r) => (
              <li
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
              >
                <span className="min-w-0">
                  {r.number} · {r.invoice_date}
                </span>
                <span className="flex items-center gap-2">
                  <span className="tabular-nums font-semibold">
                    {formatINR(Number(r.total_paise))}
                  </span>
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-bold">
                    {t(r.status === "posted" ? vaultUi.postedTag : vaultUi.draft)}
                  </span>
                  {manager && r.status === "draft" && (
                    <button
                      type="button"
                      onClick={() => post.mutate(r.id)}
                      className="min-h-11 rounded-lg border-2 border-primary px-3 text-sm font-semibold text-primary"
                    >
                      {t(vaultUi.post)}
                    </button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
