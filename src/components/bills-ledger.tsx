import { DocumentPicker } from "@/components/document-picker";
import { UploadChoices } from "@/components/upload-choices";
import { normalizeUpload } from "@/lib/document-upload";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { compressImage, DOCUMENT } from "@/lib/image-compress";
import { useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { rtUi } from "@/lib/returns";
import { tradeExportUi } from "@/lib/trade-export-content";
import {
  billPath,
  blUi,
  checkBillFile,
  inr,
  ledger,
  methodText,
  orUi,
  PAY_METHODS,
  rpcErrText,
  validateBill,
  validatePayment,
  type PayMethod,
} from "@/lib/orders";

type Tx = { en: string; te: string };
function errMsg(t: (x: Tx) => string, e: unknown, fallback: Tx) {
  const m = (e as { message?: string })?.message ?? "";
  const k = Object.keys(rpcErrText).find((key) => m.includes(key));
  return t((k && rpcErrText[k]) || fallback);
}
const input = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3";
const btn =
  "min-h-12 rounded-lg bg-primary px-4 font-bold text-primary-foreground disabled:opacity-60";
const today = () => new Date().toISOString().slice(0, 10);

export function BillInfo({
  bill,
}: {
  bill: { bill_number: string; grand_total: number; file_path: string | null };
}) {
  const { t } = useLang();
  const [err, setErr] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const download = async () => {
    if (!bill.file_path || downloading) return;
    setErr(false);
    setDownloading(true);
    try {
      const { data, error } = await supabase.storage.from("bill-files").download(bill.file_path);
      if (error || !data) throw error ?? new Error("download_failed");
      const url = URL.createObjectURL(data);
      const link = document.createElement("a");
      const ext =
        bill.file_path.match(/\.(pdf|doc|docx|xls|xlsx|csv|jpg|jpeg|png|webp)$/i)?.[1] ?? "pdf";
      link.href = url;
      link.download = `invoice-${bill.bill_number.replace(/[^a-zA-Z0-9-]/g, "").slice(0, 60) || "bill"}.${ext}`;
      document.body.appendChild(link);
      try {
        link.click();
      } finally {
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 30000);
      }
    } catch {
      setErr(true);
    } finally {
      setDownloading(false);
    }
  };
  const open = async () => {
    setErr(false);
    const w = window.open("", "_blank");
    const { data, error } = await supabase.storage
      .from("bill-files")
      .createSignedUrl(bill.file_path!, 120);
    if (error || !data) {
      w?.close();
      setErr(true);
      return;
    }
    if (w) w.location.href = data.signedUrl;
    else window.location.href = data.signedUrl;
  };
  return (
    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted p-2 text-sm">
      <span className="min-w-0">
        <b>
          {t(blUi.bill)} {bill.bill_number}
        </b>{" "}
        · {t(blUi.total)} {inr(Number(bill.grand_total))}
      </span>
      {bill.file_path && (
        <button
          type="button"
          onClick={open}
          className="min-h-11 rounded-lg border-2 border-primary px-3 font-bold text-primary"
        >
          {t(blUi.openBill)}
        </button>
      )}
      {bill.file_path && (
        <button
          type="button"
          disabled={downloading}
          onClick={() => void download()}
          className="min-h-11 rounded-lg border-2 border-primary px-3 font-bold text-primary disabled:opacity-50"
        >
          {t(downloading ? tradeExportUi.downloading : tradeExportUi.bill)}
        </button>
      )}
      {bill.file_path && (
        <p className="w-full text-xs text-muted-foreground">{t(tradeExportUi.hint)}</p>
      )}
      {err && (
        <p role="alert" className="w-full text-destructive">
          {t(orUi.loadFailed)}
        </p>
      )}
    </div>
  );
}

export function BillForm({
  order,
  distributor,
  biz,
}: {
  order: string;
  distributor: string;
  biz: string;
}) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [f, setF] = useState({ bill_number: "", subtotal: "", tax: "" });
  const [file, setFile] = useState<File | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [bad, setBad] = useState<string | null>(null);
  const v = validateBill(f);
  const m = useMutation({
    mutationFn: async () => {
      if (!v.ok || !file) return;
      const small = await compressImage(file, DOCUMENT);
      const path = billPath(distributor, order, small.type, crypto.randomUUID());
      const up = await supabase.storage
        .from("bill-files")
        .upload(path, small, { contentType: small.type });
      if (up.error) throw new Error("bad_file");
      const { error } = await supabase.rpc("record_bill", {
        p_order: order,
        p_bill_number: v.bill_number,
        p_subtotal: v.subtotal,
        p_tax: v.tax,
        p_file_path: path,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["orders", biz] });
      qc.invalidateQueries({ queryKey: ["ledger", biz] });
    },
    onError: (e) => setErr(errMsg(t, e, orUi.sendFailed)),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (!v.ok) {
      setBad(v.field);
      return;
    }
    setBad(null);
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
  const field = (k: "bill_number" | "subtotal" | "tax", label: Tx, numeric = false) => (
    <label className="block space-y-1">
      <span className="text-sm font-semibold">{t(label)}</span>
      <input
        value={f[k]}
        inputMode={numeric ? "decimal" : undefined}
        onChange={(e) => setF({ ...f, [k]: e.target.value })}
        className={input}
        aria-invalid={bad === k}
      />
      {bad === k && (
        <span role="alert" className="text-sm font-semibold text-destructive">
          {t(blUi.badField)}
        </span>
      )}
    </label>
  );
  return (
    <form
      onSubmit={submit}
      noValidate
      className="mt-3 space-y-2 rounded-lg border-2 border-accent p-3"
    >
      <p className="font-bold text-primary">{t(blUi.addBill)}</p>
      <p className="text-sm font-semibold">{t(blUi.billFile)}</p>
      <UploadChoices disabled={m.isPending} onFiles={(files) => setFile(files[0] ?? null)} />
      {file && <p className="text-sm">✓ {file.name}</p>}
      {field("bill_number", blUi.billNumber)}
      <div className="grid grid-cols-2 gap-2">
        {field("subtotal", blUi.subtotal, true)}
        {field("tax", blUi.tax, true)}
      </div>
      {v.ok && (
        <p className="text-sm">
          {t(blUi.total)}: <b>{inr(v.total)}</b>
        </p>
      )}
      <button className={`${btn} w-full`} disabled={m.isPending}>
        {m.isPending ? t(orUi.sending) : t(blUi.saveBill)}
      </button>
      {err && (
        <p role="alert" className="font-semibold text-destructive">
          {err}
        </p>
      )}
    </form>
  );
}

type Partner = { partner_id: string; partner_name: string };
export function LedgerSection({
  biz,
  side,
  partners,
}: {
  biz: string;
  side: "chemist" | "distributor";
  partners: Partner[];
}) {
  const { t } = useLang();
  const [picked, setPicked] = useState("");
  const partner = partners.find((p) => p.partner_id === picked) ?? partners[0];
  const dist = side === "distributor" ? biz : partner?.partner_id;
  const chem = side === "chemist" ? biz : partner?.partner_id;
  const q = useQuery({
    queryKey: ["ledger", biz, partner?.partner_id],
    enabled: !!partner,
    queryFn: async () => {
      const [b, p, c] = await Promise.all([
        supabase
          .from("bills")
          .select("issued_at, grand_total, bill_number")
          .eq("distributor_id", dist!)
          .eq("chemist_id", chem!),
        supabase
          .from("party_payments")
          .select("paid_on, amount, method")
          .eq("distributor_id", dist!)
          .eq("chemist_id", chem!),
        supabase
          .from("stock_returns")
          .select("decided_at, credit_amount, product_name")
          .eq("distributor_id", dist!)
          .eq("chemist_id", chem!)
          .eq("status", "accepted"),
      ]);
      if (b.error) throw b.error;
      if (p.error) throw p.error;
      if (c.error) throw c.error;
      return ledger(
        b.data ?? [],
        p.data ?? [],
        (c.data ?? []).map((x) => ({
          decided_at: x.decided_at ?? "",
          credit_amount: Number(x.credit_amount),
          product_name: x.product_name,
        })),
      );
    },
  });
  return (
    <section className="space-y-3 rounded-xl border bg-card p-4" aria-labelledby="ledger-h">
      <h2 id="ledger-h" className="text-xl font-bold text-primary">
        {t(blUi.ledger)}
      </h2>
      {!partner ? (
        <p>{t(orUi.noLinks)}</p>
      ) : (
        <>
          {partners.length > 1 && (
            <label className="block space-y-1">
              <span className="text-sm font-semibold">{t(blUi.pickParty)}</span>
              <select
                value={partner.partner_id}
                onChange={(e) => setPicked(e.target.value)}
                className={input}
              >
                {partners.map((p) => (
                  <option key={p.partner_id} value={p.partner_id}>
                    {p.partner_name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {partners.length === 1 && <p className="font-semibold">{partner.partner_name}</p>}
          {q.error && (
            <p role="alert" className="text-destructive">
              {t(orUi.loadFailed)}
            </p>
          )}
          {q.data && (
            <>
              <dl className="grid grid-cols-3 gap-2 text-center">
                {(
                  [
                    [blUi.billed, q.data.billed],
                    [blUi.paid, q.data.paid],
                    [blUi.balance, q.data.balance],
                  ] as const
                ).map(([l, n]) => (
                  <div key={l.en} className="min-w-0 rounded-lg bg-muted p-2">
                    <dt className="text-xs">{t(l)}</dt>
                    <dd className="break-words text-sm font-bold">{inr(n)}</dd>
                  </div>
                ))}
              </dl>
              {q.data.rows.length === 0 ? (
                <p>{t(blUi.noEntries)}</p>
              ) : (
                <ul className="divide-y text-sm">
                  {q.data.rows.map((r, i) => (
                    <li key={i} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 py-2">
                      <span className="min-w-0">
                        {r.date} ·{" "}
                        {r.kind === "bill"
                          ? `${t(blUi.bill)} ${r.label}`
                          : r.kind === "credit"
                            ? `${t(rtUi.creditRow)} (${r.label})`
                            : `${t(blUi.paid)} (${t(methodText[r.label as PayMethod] ?? { en: r.label, te: r.label })})`}
                      </span>
                      <span className="text-right font-semibold">
                        {r.kind === "bill" ? "+" : "−"}
                        {inr(r.amount)}
                        <br />
                        <span className="text-xs text-muted-foreground">{inr(r.balance)}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
          {side === "distributor" ? (
            <PaymentForm key={partner.partner_id} dist={biz} chem={partner.partner_id} biz={biz} />
          ) : (
            <p className="text-sm text-muted-foreground">{t(blUi.readOnly)}</p>
          )}
        </>
      )}
    </section>
  );
}

function PaymentForm({ dist, chem, biz }: { dist: string; chem: string; biz: string }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const empty = { amount: "", paid_on: today(), method: "cash", reference: "", note: "" };
  const [f, setF] = useState(empty);
  const [bad, setBad] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const m = useMutation({
    mutationFn: async (amount: number) => {
      const { error } = await supabase.rpc("record_payment", {
        p_distributor: dist,
        p_chemist: chem,
        p_amount: amount,
        p_paid_on: f.paid_on,
        p_method: f.method,
        p_reference: f.reference,
        p_note: f.note,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setF(empty);
      setMsg({ ok: true, text: t(blUi.paymentSaved) });
      qc.invalidateQueries({ queryKey: ["ledger", biz] });
    },
    onError: (e) => setMsg({ ok: false, text: errMsg(t, e, orUi.sendFailed) }),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const v = validatePayment(f, today());
    if (!v.ok) {
      setBad(v.field);
      return;
    }
    setBad(null);
    m.mutate(v.amount);
  };
  const errFor = (k: string) =>
    bad === k && (
      <span role="alert" className="text-sm font-semibold text-destructive">
        {t(blUi.badField)}
      </span>
    );
  return (
    <form onSubmit={submit} noValidate className="space-y-2 rounded-lg border-2 border-accent p-3">
      <p className="font-bold text-primary">{t(blUi.addPayment)}</p>
      <div className="grid grid-cols-2 gap-2">
        <label className="block min-w-0 space-y-1">
          <span className="text-sm font-semibold">{t(blUi.amount)}</span>
          <input
            inputMode="decimal"
            value={f.amount}
            onChange={(e) => setF({ ...f, amount: e.target.value })}
            className={input}
          />
          {errFor("amount")}
        </label>
        <label className="block min-w-0 space-y-1">
          <span className="text-sm font-semibold">{t(blUi.paidOn)}</span>
          <input
            type="date"
            value={f.paid_on}
            max={today()}
            onChange={(e) => setF({ ...f, paid_on: e.target.value })}
            className={`${input} px-1`}
          />
          {errFor("paid_on")}
        </label>
      </div>
      <label className="block space-y-1">
        <span className="text-sm font-semibold">{t(blUi.method)}</span>
        <select
          value={f.method}
          onChange={(e) => setF({ ...f, method: e.target.value })}
          className={input}
        >
          {PAY_METHODS.map((k) => (
            <option key={k} value={k}>
              {t(methodText[k])}
            </option>
          ))}
        </select>
        {errFor("method")}
      </label>
      <label className="block space-y-1">
        <span className="text-sm font-semibold">{t(blUi.reference)}</span>
        <input
          value={f.reference}
          maxLength={60}
          onChange={(e) => setF({ ...f, reference: e.target.value })}
          className={input}
        />
        {errFor("reference")}
      </label>
      <label className="block space-y-1">
        <span className="text-sm font-semibold">{t(orUi.note)}</span>
        <input
          value={f.note}
          maxLength={300}
          onChange={(e) => setF({ ...f, note: e.target.value })}
          className={input}
        />
        {errFor("note")}
      </label>
      <p className="text-xs text-muted-foreground">{t(blUi.permanent)}</p>
      <button className={`${btn} w-full`} disabled={m.isPending}>
        {m.isPending ? t(orUi.sending) : t(blUi.savePayment)}
      </button>
      {msg && (
        <p
          role={msg.ok ? "status" : "alert"}
          className={`font-semibold ${msg.ok ? "text-primary" : "text-destructive"}`}
        >
          {msg.text}
        </p>
      )}
    </form>
  );
}
