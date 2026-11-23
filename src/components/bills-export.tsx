// "All bills for the computer": pick a month, one tap downloads every bill of this shop (chemist: bills received;
// distributor: bills issued) with their items as one Excel/CSV file. Complete reads only (fetchAllExact).
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { fetchAllExact } from "@/lib/paginate";
import { billsCsv, billsExportUi as u, billsFileName, periodRange, type ExportBill, type ExportBillItem, type Period } from "@/lib/bills-export";

const PERIODS: Period[] = ["this_month", "last_month", "all"];

export function BillsExport({ biz, side, names }: { biz: string; side: "chemist" | "distributor"; names: Record<string, string> }) {
  const { t } = useLang();
  const [period, setPeriod] = useState<Period>("this_month");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; bad: boolean } | null>(null);

  async function download() {
    if (busy) return;
    setBusy(true);
    setMsg(null);
    try {
      const { from, to } = periodRange(period);
      const col = side === "chemist" ? "chemist_id" : "distributor_id";
      const bills = await fetchAllExact<ExportBill>("bills-export", (a, b) => {
        let q = supabase.from("bills")
          .select("id,order_id,distributor_id,chemist_id,bill_number,issued_at,subtotal,tax_total,grand_total,file_path", { count: "exact" })
          .eq(col, biz);
        if (from) q = q.gte("issued_at", from);
        if (to) q = q.lt("issued_at", to);
        return q.order("id").range(a, b) as unknown as PromiseLike<{ data: ExportBill[] | null; error: unknown; count: number | null }>;
      });
      if (!bills.length) { setMsg({ text: t(u.none), bad: false }); return; }
      const orderIds = [...new Set(bills.map((b) => b.order_id))];
      const itemsByOrder: Record<string, ExportBillItem[]> = {};
      for (let i = 0; i < orderIds.length; i += 100) {
        const chunk = orderIds.slice(i, i + 100);
        const rows = await fetchAllExact<ExportBillItem & { id: string; order_id: string }>("bill-items-export", (a, b) =>
          supabase.from("order_items")
            .select("id,order_id,product_name,requested_qty,confirmed_qty,confirmed_rate,gst_percent,batch,expiry_date", { count: "exact" })
            .in("order_id", chunk).order("id").range(a, b) as unknown as PromiseLike<{ data: (ExportBillItem & { id: string; order_id: string })[] | null; error: unknown; count: number | null }>);
        for (const r of rows) (itemsByOrder[r.order_id] ??= []).push(r);
      }
      const csv = billsCsv(bills, itemsByOrder, (b) => names[side === "chemist" ? b.distributor_id : b.chemist_id] ?? "");
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = billsFileName(period);
      document.body.appendChild(a);
      try { a.click(); } finally { a.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 30_000); }
      setMsg({ text: t(u.done).replace("{n}", String(bills.length)), bad: false });
    } catch {
      setMsg({ text: t(u.failed), bad: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-3 rounded-2xl border-2 border-primary bg-card p-4">
      <h2 className="text-xl font-bold text-primary">{t(u.title)}</h2>
      <div className="grid grid-cols-3 gap-2">
        {PERIODS.map((p) => (
          <button key={p} type="button" onClick={() => setPeriod(p)} aria-pressed={period === p}
            className={`min-h-12 rounded-xl border-2 border-primary px-2 font-semibold ${period === p ? "bg-primary text-primary-foreground" : "text-primary"}`}>
            {t(u[p])}
          </button>
        ))}
      </div>
      <button type="button" onClick={() => void download()} disabled={busy}
        className="min-h-14 w-full rounded-xl bg-primary text-lg font-bold text-primary-foreground disabled:opacity-60">
        {t(busy ? u.preparing : u.download)}
      </button>
      {msg && <p role="status" className={`font-semibold ${msg.bad ? "text-destructive" : "text-primary"}`}>{msg.text}</p>}
      <p role="status" className="text-sm">{t(u.computer)}</p>
    </section>
  );
}
