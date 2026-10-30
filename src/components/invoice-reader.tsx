import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import {
  invoiceLineReady,
  lrUi,
  parseInvoice,
  sameProductName as sameProduct,
  type InvoiceLine,
} from "@/lib/label-reading";
import { getOcrAdapter } from "@/lib/rx-reading";

type Entry = { id: string; product_name: string; batch: string | null; quantity: number };
type Row = {
  key: string;
  src: InvoiceLine;
  product_name: string;
  batch: string;
  expiry: string;
  qty: string;
  free: string;
  rate: string;
  mrp: string;
  target: string;
  checked: boolean;
  saved: boolean;
};

const input = "min-h-11 w-full min-w-0 rounded-lg border-2 border-input bg-background px-2";
const btn =
  "min-h-12 rounded-lg bg-primary px-4 font-bold text-primary-foreground disabled:opacity-60";
const today = () => new Date().toISOString().slice(0, 10);

/**
 * Purchase invoice reading: the person types/pastes rows (or, once approved, OCR fills the same box), each row
 * becomes an editable suggestion, and only rows the person ticks as checked are recorded - each one through
 * record_stock_movement as a purchase (free goods are added to stock at the billed rate).
 */
export function InvoiceReader({ biz, entries }: { biz: string; entries: Entry[] }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const ocr = getOcrAdapter();
  const [text, setText] = useState("");
  const [supplier, setSupplier] = useState("");
  const [invoice, setInvoice] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const read = () => {
    setMsg(null);
    setRows(
      parseInvoice(text).map((l, i) => ({
        key: `${Date.now()}-${i}`,
        src: l,
        product_name: l.product_name ?? "",
        batch: l.batch ?? "",
        expiry: l.expiry_date ?? "",
        qty: l.qty === null ? "" : String(l.qty),
        free: l.free === null ? "" : String(l.free),
        rate: l.rate === null ? "" : String(l.rate),
        mrp: l.mrp === null ? "" : String(l.mrp),
        target: l.product_name
          ? (sameProduct(l.product_name, entries).find((e) => !l.batch || e.batch === l.batch)
              ?.id ?? "")
          : "",
        checked: false,
        saved: false,
      })),
    );
  };
  const upd = (k: string, p: Partial<Row>) =>
    setRows((rs) => rs.map((r) => (r.key === k ? { ...r, ...p } : r)));
  const ready = (r: Row) =>
    r.checked && invoiceLineReady(r) && (r.free.trim() === "" || /^\d{1,6}$/.test(r.free.trim()));
  const todo = rows.filter((r) => !r.saved && ready(r));
  const save = useMutation({
    mutationFn: async () => {
      let ok = 0,
        bad = 0;
      for (const r of todo) {
        try {
          let entry = r.target;
          if (!entry) {
            const ins = await supabase
              .from("shop_stock_entries")
              .insert({
                business_id: biz,
                product_name: r.product_name.trim(),
                batch: r.batch.trim() || null,
                expiry_date: r.expiry || null,
                mrp: r.mrp.trim() ? Number(r.mrp) : null,
                quantity: 0,
              })
              .select("id")
              .single();
            if (ins.error) throw ins.error;
            entry = ins.data.id as string;
          }
          const { error } = await supabase.rpc("record_stock_movement", {
            p_entry: entry,
            p_kind: "purchase",
            p_qty: Number(r.qty) + (Number(r.free) || 0),
            p_rate: Number(r.rate),
            p_invoice: invoice.trim(),
            p_party: supplier.trim(),
            p_on: today(),
          });
          if (error) throw error;
          upd(r.key, { saved: true, target: entry });
          ok++;
        } catch {
          bad++;
        }
      }
      return { ok, bad };
    },
    onSuccess: ({ ok, bad }) => {
      setMsg(
        bad ? { ok: false, text: t(lrUi.partial) } : { ok: true, text: `${ok} ${t(lrUi.saved)}` },
      );
      qc.invalidateQueries({ queryKey: ["moves", biz] });
      qc.invalidateQueries({ queryKey: ["moves-entries", biz] });
    },
  });
  return (
    <section className="space-y-3 rounded-xl border bg-card p-4" aria-labelledby="inv-h">
      <h2 id="inv-h" className="text-xl font-bold text-primary">
        {t(lrUi.invTitle)}
      </h2>
      <p className="text-sm">{t(lrUi.invHelp)}</p>
      {!ocr.enabled && <p className="rounded-lg bg-muted p-2 text-sm">{t(lrUi.ocrOff)}</p>}
      <div className="grid grid-cols-2 gap-2">
        <label className="block space-y-1">
          <span className="text-sm font-semibold">{t(lrUi.supplier)}</span>
          <input
            value={supplier}
            maxLength={120}
            onChange={(e) => setSupplier(e.target.value)}
            className={input}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-semibold">{t(lrUi.invoiceNo)}</span>
          <input
            value={invoice}
            maxLength={60}
            onChange={(e) => setInvoice(e.target.value)}
            className={input}
          />
        </label>
      </div>
      <textarea
        aria-label={t(lrUi.invTitle)}
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={4}
        className="w-full rounded-lg border-2 border-input bg-background p-2 font-mono text-sm"
      />
      <button type="button" className={btn} disabled={!text.trim()} onClick={read}>
        {t(lrUi.read)}
      </button>
      {rows.length > 0 && (
        <>
          <h3 className="font-bold">
            {t(lrUi.rows)} ({rows.length})
          </h3>
          <ul className="space-y-3">
            {rows.map((r) => {
              const matches = sameProduct(r.product_name, entries);
              const miss = (k: keyof InvoiceLine) => r.src.unreadable.includes(k as never);
              const f = (
                k: "product_name" | "batch" | "qty" | "free" | "rate" | "mrp",
                label: { en: string; te: string },
                srcKey: keyof InvoiceLine,
                numeric = false,
              ) => (
                <label className="block space-y-1">
                  <span className="text-xs font-semibold">{t(label)}</span>
                  <input
                    value={r[k]}
                    disabled={r.saved}
                    inputMode={numeric ? "decimal" : undefined}
                    onChange={(e) => upd(r.key, { [k]: e.target.value, checked: false })}
                    placeholder={miss(srcKey) && !r[k] ? t(lrUi.unclear) : ""}
                    className={`${input} ${miss(srcKey) && !r[k] ? "border-destructive" : ""}`}
                    aria-label={t(label)}
                  />
                </label>
              );
              return (
                <li
                  key={r.key}
                  className={`space-y-2 rounded-lg border p-2 ${r.saved ? "opacity-60" : ""}`}
                  data-testid="inv-row"
                >
                  <p className="break-words font-mono text-xs text-muted-foreground">
                    {r.src.raw_text}
                  </p>
                  {f("product_name", lrUi.name, "product_name")}
                  <div className="grid grid-cols-3 gap-2">
                    {f("qty", lrUi.qty, "qty", true)}
                    {f("free", lrUi.free, "free", true)}
                    {f("rate", lrUi.rate, "rate", true)}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {f("batch", lrUi.batch, "batch")}
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold">{t(lrUi.expiry)}</span>
                      <input
                        type="date"
                        value={r.expiry}
                        disabled={r.saved}
                        onChange={(e) => upd(r.key, { expiry: e.target.value, checked: false })}
                        className={input}
                        aria-label={t(lrUi.expiry)}
                      />
                    </label>
                    {f("mrp", lrUi.mrp, "mrp", true)}
                  </div>
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold">{t(lrUi.addTo)}</span>
                    <select
                      value={r.target}
                      disabled={r.saved}
                      onChange={(e) => upd(r.key, { target: e.target.value })}
                      className={input}
                    >
                      {matches.map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.product_name}
                          {e.batch ? ` · ${e.batch}` : ""} · {Number(e.quantity)}
                        </option>
                      ))}
                      <option value="">{t(lrUi.newRow)}</option>
                    </select>
                  </label>
                  {r.saved ? (
                    <p className="font-semibold text-primary">✓</p>
                  ) : (
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={r.checked}
                        onChange={(e) => upd(r.key, { checked: e.target.checked })}
                        className="h-5 w-5"
                      />
                      <span className="text-sm">{t(lrUi.checked)}</span>
                    </label>
                  )}
                  {r.checked && !ready(r) && (
                    <p role="alert" className="text-sm font-semibold text-destructive">
                      {t(lrUi.notReady)}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            className={btn}
            disabled={todo.length === 0 || save.isPending}
            onClick={() => save.mutate()}
          >
            {t(lrUi.save)} ({todo.length})
          </button>
        </>
      )}
      {msg && (
        <p
          role={msg.ok ? "status" : "alert"}
          className={`font-semibold ${msg.ok ? "text-primary" : "text-destructive"}`}
        >
          {msg.text}
        </p>
      )}
    </section>
  );
}
