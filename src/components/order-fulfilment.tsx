import { DocumentPicker } from "@/components/document-picker";
import { normalizeUpload } from "@/lib/document-upload";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { compressImage, DOCUMENT } from "@/lib/image-compress";
import { useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { billPath, blUi, checkBillFile, inr, orUi, rpcErrText } from "@/lib/orders";
import {
  billTotals,
  fuUi,
  NEW_ROW,
  receiveTarget,
  GST_SLABS,
  sameProduct,
  validatePrice,
  validReceived,
  type PriceErr,
  type PriceInput,
} from "@/lib/fulfilment";

type Tx = { en: string; te: string };
export type FulfilItem = {
  id: string;
  inventory_id?: string | null;
  product_name: string;
  requested_qty: number;
  confirmed_qty: number | null;
  confirmed_rate: number | null;
  gst_percent: number | null;
  batch: string | null;
  expiry_date: string | null;
};
function errMsg(t: (x: Tx) => string, e: unknown, fallback: Tx) {
  const m = (e as { message?: string })?.message ?? "";
  const k = Object.keys(rpcErrText).find((key) => m.includes(key));
  return t((k && rpcErrText[k]) || fallback);
}
const input = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3";
const btn =
  "min-h-12 rounded-lg bg-primary px-4 font-bold text-primary-foreground disabled:opacity-60";
const today = () => new Date().toISOString().slice(0, 10);
const priceErrText: Record<PriceErr, Tx> = {
  rate: fuUi.badRate,
  gst: rpcErrText["bad_gst"]!,
  batch: fuUi.badBatch,
  expiry: fuUi.badExpiry,
};

/** Distributor: rate + GST per confirmed line, live total, then bill from the computed total. */
export function PriceAndBill({
  order,
  distributor,
  biz,
  items,
}: {
  order: string;
  distributor: string;
  biz: string;
  items: FulfilItem[];
}) {
  const { t } = useLang();
  const qc = useQueryClient();
  const lines = items.filter((i) => Number(i.confirmed_qty) > 0);
  const [p, setP] = useState<Record<string, PriceInput>>(() =>
    Object.fromEntries(
      lines.map((i) => [
        i.id,
        {
          rate: i.confirmed_rate === null ? "" : String(i.confirmed_rate),
          gst: String(i.gst_percent ?? 12),
          batch: i.batch ?? "",
          expiry: i.expiry_date ?? "",
        },
      ]),
    ),
  );
  const [billNo, setBillNo] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [tried, setTried] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const errs = Object.fromEntries(lines.map((i) => [i.id, validatePrice(p[i.id]!, today())]));
  const allOk = lines.every((i) => !errs[i.id]);
  const totals = billTotals(
    lines.map((i) => ({
      qty: Number(i.confirmed_qty),
      rate: errs[i.id] === "rate" ? 0 : Number(p[i.id]!.rate),
      gst: Number(p[i.id]!.gst) || 0,
    })),
  );
  const m = useMutation({
    mutationFn: async () => {
      const set = await supabase.rpc("set_order_item_rates", {
        p_order: order,
        p_items: lines.map((i) => ({
          id: i.id,
          rate: Number(p[i.id]!.rate),
          gst_percent: Number(p[i.id]!.gst),
          batch: p[i.id]!.batch.trim(),
          expiry_date: p[i.id]!.expiry,
        })),
      });
      if (set.error) throw set.error;
      const small = await compressImage(file!, DOCUMENT);
      const path = billPath(distributor, order, small.type, crypto.randomUUID());
      const up = await supabase.storage
        .from("bill-files")
        .upload(path, small, { contentType: small.type });
      if (up.error) throw new Error("bad_file");
      const { error } = await supabase.rpc("record_bill_from_order", {
        p_order: order,
        p_bill_number: billNo.trim(),
        p_file_path: path,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["orders", biz] });
      qc.invalidateQueries({ queryKey: ["ledger", biz] });
    },
    onError: (e) => setErr(errMsg(t, e, fuUi.saveFailed)),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setErr(null);
    setTried(true);
    if (!allOk) return;
    if (billNo.trim().length < 1 || billNo.trim().length > 60) {
      setErr(t(blUi.badField));
      return;
    }
    if (!file) {
      setErr(t(blUi.needFile));
      return;
    }
    const fe = checkBillFile(file);
    if (fe) {
      setErr(t(fe === "type" ? blUi.fileType : blUi.fileSize));
      return;
    }
    m.mutate();
  };
  const set = (id: string, k: keyof PriceInput, v: string) =>
    setP((s) => ({ ...s, [id]: { ...s[id]!, [k]: v } }));
  return (
    <form
      onSubmit={submit}
      noValidate
      className="mt-3 space-y-3 rounded-lg border-2 border-accent p-3"
      aria-label={t(fuUi.priceTitle)}
    >
      <p className="font-bold text-primary">{t(fuUi.priceTitle)}</p>
      <ul className="space-y-3">
        {lines.map((i) => (
          <li key={i.id} className="space-y-2 rounded-lg bg-muted/50 p-2">
            <p className="font-semibold">
              {i.product_name} × {Number(i.confirmed_qty)}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1">
                <span className="text-sm font-semibold">{t(fuUi.rate)}</span>
                <input
                  inputMode="decimal"
                  value={p[i.id]!.rate}
                  onChange={(e) => set(i.id, "rate", e.target.value)}
                  className={input}
                  aria-invalid={tried && errs[i.id] === "rate"}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-sm font-semibold">{t(fuUi.gst)}</span>
                <select
                  value={p[i.id]!.gst}
                  onChange={(e) => set(i.id, "gst", e.target.value)}
                  className={input}
                >
                  {GST_SLABS.map((g) => (
                    <option key={g} value={String(g)}>
                      {g}%
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-sm font-semibold">{t(fuUi.batch)}</span>
                <input
                  value={p[i.id]!.batch}
                  onChange={(e) => set(i.id, "batch", e.target.value)}
                  className={input}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-sm font-semibold">{t(fuUi.expiry)}</span>
                <input
                  type="date"
                  value={p[i.id]!.expiry}
                  onChange={(e) => set(i.id, "expiry", e.target.value)}
                  className={input}
                />
              </label>
            </div>
            {tried && errs[i.id] && (
              <p role="alert" className="text-sm font-semibold text-destructive">
                {t(priceErrText[errs[i.id]!])}
              </p>
            )}
          </li>
        ))}
      </ul>
      <dl className="grid grid-cols-2 gap-x-3 text-sm" aria-live="polite">
        <dt>{t(fuUi.subtotal)}</dt>
        <dd className="text-right">{inr(totals.subtotal)}</dd>
        <dt>{t(fuUi.tax)}</dt>
        <dd className="text-right">{inr(totals.tax)}</dd>
        <dt className="font-bold">{t(fuUi.total)}</dt>
        <dd className="text-right font-bold" data-testid="bill-total">
          {inr(totals.total)}
        </dd>
      </dl>
      <p className="text-xs text-muted-foreground">{t(fuUi.computedNote)}</p>
      <label className="block space-y-1">
        <span className="text-sm font-semibold">{t(fuUi.billNumber)}</span>
        <input value={billNo} onChange={(e) => setBillNo(e.target.value)} className={input} />
      </label>
      <label className="block space-y-1">
        <span className="text-sm font-semibold">{t(fuUi.billFile)}</span>
        <input
          type="file"
          onChange={(e) => setFile(e.target.files?.[0] ? normalizeUpload(e.target.files[0]) : null)}
          className="block w-full min-w-0 text-sm"
        />
      </label>
      <DocumentPicker disabled={m.isPending} onFiles={files => setFile(files[0] ?? null)} />
      <button className={btn} disabled={m.isPending}>
        {t(fuUi.saveBill)}
      </button>
      {err && (
        <p role="alert" className="font-semibold text-destructive">
          {err}
        </p>
      )}
    </form>
  );
}

type Entry = { id: string; product_name: string; quantity: number; batch: string | null };

/** Chemist: received quantity per line and which stock row it goes into; then one receive_order call. */
export function ReceiveOrder({
  order,
  biz,
  items,
}: {
  order: string;
  biz: string;
  items: FulfilItem[];
}) {
  const { t } = useLang();
  const qc = useQueryClient();
  const lines = items.filter((i) => Number(i.confirmed_qty) > 0);
  const stock = useQuery({
    queryKey: ["stock-for-receive", biz],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("shop_stock_entries")
        .select("id, product_name, quantity, batch")
        .eq("business_id", biz)
        .limit(2000);
      if (error) throw error;
      return (data ?? []) as Entry[];
    },
  });
  const [qty, setQty] = useState<Record<string, string>>(() =>
    Object.fromEntries(lines.map((i) => [i.id, String(Number(i.confirmed_qty))])),
  );
  const [target, setTarget] = useState<Record<string, string>>({});
  const [note, setNote] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const targetOf = (i: FulfilItem) =>
    receiveTarget(target[i.id], sameProduct(i.product_name, stock.data ?? []));
  const valid = lines.every(
    (i) => validReceived(qty[i.id] ?? "", Number(i.confirmed_qty)) && targetOf(i) !== undefined,
  );
  const m = useMutation({
    mutationFn: async () => {
      if (!valid || stock.isPending || stock.isError) throw new Error("bad_items");
      const { error } = await supabase.rpc("receive_order", {
        p_order: order,
        p_note: (note.trim() || null) as string,
        p_lines: lines.map((i) => ({
          item_id: i.id,
          qty: Number(qty[i.id]),
          entry_id: targetOf(i) ?? null,
        })),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["orders", biz] });
      qc.invalidateQueries({ queryKey: ["stock-for-receive", biz] });
      qc.invalidateQueries({ queryKey: ["capture-stock", biz] });
      qc.invalidateQueries({ queryKey: ["shop-stock", biz] });
      qc.invalidateQueries({ queryKey: ["date-report", biz] });
    },
    onError: (e) => setErr(errMsg(t, e, fuUi.saveFailed)),
  });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setErr(null);
        if (valid) m.mutate();
      }}
      noValidate
      className="mt-3 space-y-3 rounded-lg border-2 border-accent p-3"
      aria-label={t(fuUi.receiveTitle)}
    >
      <p className="font-bold text-primary">{t(fuUi.receiveTitle)}</p>
      {stock.error && (
        <p role="alert" className="text-destructive">
          {t(orUi.loadFailed)}
        </p>
      )}
      <ul className="space-y-3">
        {lines.map((i) => {
          const matches = sameProduct(i.product_name, stock.data ?? []);
          const ok = validReceived(qty[i.id] ?? "", Number(i.confirmed_qty));
          return (
            <li key={i.id} className="space-y-2 rounded-lg bg-muted/50 p-2">
              <p className="font-semibold">
                {i.product_name}
                {i.batch && <span className="text-muted-foreground"> · {i.batch}</span>}
              </p>
              <label className="flex items-center gap-2">
                <span className="text-sm font-semibold">{t(fuUi.receivedQty)}</span>
                <input
                  inputMode="decimal"
                  aria-label={`${t(fuUi.receivedQty)} ${i.product_name}`}
                  value={qty[i.id]}
                  onChange={(e) => setQty((s) => ({ ...s, [i.id]: e.target.value }))}
                  className="min-h-11 w-20 rounded-lg border-2 border-input bg-background px-2"
                  aria-invalid={!ok}
                />
                <span className="text-sm">
                  {t(fuUi.of)} {Number(i.confirmed_qty)}
                </span>
                {ok && Number(qty[i.id]) < Number(i.confirmed_qty) && (
                  <span className="rounded-full bg-accent px-2 text-xs font-bold text-accent-foreground">
                    {t(fuUi.short)}
                  </span>
                )}
              </label>
              <label className="block space-y-1">
                <span className="text-sm font-semibold">{t(fuUi.addTo)}</span>
                <select
                  value={target[i.id] ?? (matches.length ? "" : NEW_ROW)}
                  onChange={(e) => setTarget((s) => ({ ...s, [i.id]: e.target.value }))}
                  className={input}
                  aria-invalid={targetOf(i) === undefined}
                >
                  {matches.length > 0 && (
                    <option value="" disabled>
                      {t(fuUi.chooseRow)}
                    </option>
                  )}
                  {matches.map((e) => (
                    <option key={e.id} value={e.id}>
                      {t(fuUi.rowWith)} {Number(e.quantity)}
                      {e.batch ? ` · ${e.batch}` : ""}
                    </option>
                  ))}
                  <option value={NEW_ROW}>{t(fuUi.newRow)}</option>
                </select>
              </label>
              {targetOf(i) === undefined && (
                <p role="status" className="text-sm font-semibold text-destructive">
                  {t(fuUi.needRow)}
                </p>
              )}
              {!ok && (
                <p role="alert" className="text-sm font-semibold text-destructive">
                  {t(fuUi.badReceived)}
                </p>
              )}
            </li>
          );
        })}
      </ul>
      <label className="block space-y-1">
        <span className="text-sm font-semibold">{t(fuUi.note)}</span>
        <input
          value={note}
          maxLength={300}
          onChange={(e) => setNote(e.target.value)}
          className={input}
        />
      </label>
      <button className={btn} disabled={!valid || m.isPending || stock.isLoading}>
        {t(fuUi.receive)}
      </button>
      {err && (
        <p role="alert" className="font-semibold text-destructive">
          {err}
        </p>
      )}
    </form>
  );
}

export function ReceivedInfo({ at, distributorView }: { at: string; distributorView?: boolean }) {
  const { t } = useLang();
  return (
    <p className="mt-2 rounded-lg bg-primary/10 p-2 text-sm font-semibold text-primary">
      ✓ {t(distributorView ? fuUi.deliveredOn : fuUi.received)} ·{" "}
      {new Date(at).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })}
    </p>
  );
}
