import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { SiteShell } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { Loading, LoadFailed } from "@/components/net-status";
import { BackHome, NotMember } from "@/components/task-nav";
import { useMyShops, ShopPicker } from "@/hooks/use-my-shops";
import { useLang } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { buildDateReport, explainPayload, reportKey, rupees, validRange, type EntryInfo, type Movement, type RecordedCapture } from "@/lib/date-report";
import { gemmaErrors, gemmaUi, postGemma } from "@/lib/gemma-content";

export const Route = createFileRoute("/_authenticated/stock-report")({
  head: () => ({
    meta: [
      { title: "Date-range report — Rx Fingertip" },
      { name: "description", content: "Invoice totals and per-item stock quantity and value for any dates." },
      { property: "og:title", content: "Date-range report — Rx Fingertip" },
      { property: "og:description", content: "Confirmed purchase, sale and stock totals for a chemist shop." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ReportPage,
});

const p = (en: string, te: string) => ({ en, te });
const r = {
  title: p("Date-range report", "తేదీల నివేదిక"), from: p("From", "నుండి"), to: p("To (included)", "వరకు (కలిపి)"),
  badRange: p("Choose a From date on or before To, at most 366 days.", "నుండి తేదీ వరకు తేదీకి ముందు ఉండాలి, గరిష్టం 366 రోజులు."),
  invoices: p("Confirmed invoice totals", "నిర్ధారించిన ఇన్వాయిస్ మొత్తాలు"), moves: p("Stock movement value (qty × rate)", "స్టాక్ కదలికల విలువ (పరిమాణం × రేటు)"),
  purchases: p("Purchases", "కొనుగోళ్లు"), sales: p("Sales", "అమ్మకాలు"), count: p("count", "సంఖ్య"),
  noRate: p("lines/movements without a rate (not in value)", "రేటు లేని లైన్లు/కదలికలు (విలువలో లేవు)"),
  sepNote: p("Invoice totals and movement value are measured separately and need not match.", "ఇన్వాయిస్ మొత్తాలు, కదలికల విలువ వేర్వేరుగా లెక్కిస్తాము; అవి సరిపోలనవసరం లేదు."),
  coverage: p("Only records saved to stock count. Invoice totals include only invoices you recorded yourself.", "స్టాక్‌లో సేవ్ అయిన రికార్డులే లెక్కలో. ఇన్వాయిస్ మొత్తాల్లో మీరు నమోదు చేసినవి మాత్రమే."),
  item: p("Item", "వస్తువు"), qin: p("In", "వచ్చినవి"), qout: p("Out", "పోయినవి"), adj: p("Adjust", "సవరణ"), vin: p("Value in", "వచ్చిన విలువ"), vout: p("Value out", "పోయిన విలువ"),
  balEnd: p("Balance on To date", "వరకు తేదీ నాటి నిల్వ"), balNow: p("Balance today", "ఈ రోజు నిల్వ"), empty: p("No confirmed records in these dates.", "ఈ తేదీల్లో నిర్ధారించిన రికార్డులు లేవు."),
};
const today = () => new Date().toISOString().slice(0, 10);
const monthStart = () => today().slice(0, 8) + "01";

function ReportPage() {
  const { t, lang } = useLang();
  const shops = useMyShops();
  const [picked, setPicked] = useState<string | null>(null);
  const list = (shops.data ?? []).filter((s) => s.businesses?.kind === "chemist");
  const biz = picked ?? list[0]?.business_id;
  const [from, setFrom] = useState(monthStart);
  const [to, setTo] = useState(today);
  const ok = validRange(from, to);
  const report = useQuery({
    queryKey: ["date-report", biz, from, to],
    enabled: !!biz && ok,
    queryFn: async () => {
      const [caps, moves, upto, ents] = await Promise.all([
        supabase.from("chemist_capture_drafts").select("id,operation,status,recorded_at,details").eq("business_id", biz!).eq("status", "recorded").in("operation", ["purchase", "sale"]).limit(5000),
        supabase.from("stock_movements").select("entry_id,kind,qty,rate,moved_on,created_at,qty_after").eq("business_id", biz!).gte("moved_on", from).lte("moved_on", to).limit(10000),
        supabase.from("stock_movements").select("entry_id,kind,qty,rate,moved_on,created_at,qty_after").eq("business_id", biz!).lte("moved_on", to).order("moved_on", { ascending: false }).limit(10000),
        supabase.from("shop_stock_entries").select("id,product_name,batch,quantity").eq("business_id", biz!).limit(5000),
      ]);
      const err = caps.error ?? moves.error ?? upto.error ?? ents.error;
      if (err) throw err;
      return buildDateReport(from, to, caps.data as unknown as RecordedCapture[], moves.data as unknown as Movement[], ents.data as unknown as EntryInfo[], upto.data as unknown as Movement[]);
    },
  });
  // Explanation is scoped to shop + dates; a late answer for older inputs is dropped.
  const key = biz ? reportKey(biz, from, to) : "";
  const [exp, setExp] = useState<{ key: string; text?: string; unchecked?: string[]; error?: keyof typeof gemmaErrors; busy?: boolean } | null>(null);
  const keyRef = useRef(key); keyRef.current = key;
  useEffect(() => { setExp(null); }, [key]);
  async function explain() {
    if (!report.data) return;
    const k = key;
    setExp({ key: k, busy: true });
    const res = await postGemma<{ text: string; unchecked: string[] }>("/api/gemma-explain", explainPayload(report.data, lang === "te" ? "te" : "en"));
    if (keyRef.current !== k) return;
    setExp(res.ok ? { key: k, text: res.data.text, unchecked: res.data.unchecked } : { key: k, error: res.error });
  }
  const d = report.data;
  const cell = "px-2 py-2 text-right tabular-nums";
  return (
    <SiteShell>
      <main className="mx-auto max-w-3xl space-y-5 px-4 py-6">
        <BackHome />
        <h1 className="text-3xl font-bold text-primary">{t(r.title)}</h1>
        {shops.isLoading ? <Loading /> : shops.error ? <LoadFailed onRetry={() => void shops.refetch()} /> : !biz ? <NotMember message={{ en: "No chemist shop on this account.", te: "ఈ ఖాతాలో కెమిస్ట్ షాప్ లేదు." }} /> : (
          <>
            <ShopPicker list={list} value={biz} onChange={setPicked} />
            <div className="grid grid-cols-2 gap-3">
              <label className="block min-w-0 font-semibold">{t(r.from)}<input type="date" className="min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-2" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
              <label className="block min-w-0 font-semibold">{t(r.to)}<input type="date" className="min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-2" value={to} onChange={(e) => setTo(e.target.value)} /></label>
            </div>
            {!ok ? <p role="alert" className="font-semibold text-destructive">{t(r.badRange)}</p> : report.isLoading ? <Loading /> : report.error ? <LoadFailed onRetry={() => void report.refetch()} /> : d && (
              <>
                <section className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border-2 p-3"><h2 className="font-bold">{t(r.invoices)}</h2>
                    <p>{t(r.purchases)}: <b>{rupees(d.invoices.purchase_total_paise)}</b> ({d.invoices.purchase_count} {t(r.count)})</p>
                    <p>{t(r.sales)}: <b>{rupees(d.invoices.sale_total_paise)}</b> ({d.invoices.sale_count} {t(r.count)})</p>
                    <p className="text-sm text-muted-foreground">{d.invoices.lines_without_rate} {t(r.noRate)}</p></div>
                  <div className="rounded-lg border-2 p-3"><h2 className="font-bold">{t(r.moves)}</h2>
                    <p>{t(r.purchases)}: <b>{rupees(d.movements.purchase_value_paise)}</b></p>
                    <p>{t(r.sales)}: <b>{rupees(d.movements.sale_value_paise)}</b></p>
                    <p className="text-sm text-muted-foreground">{d.movements.unknown_rate_count} {t(r.noRate)}</p></div>
                </section>
                <p className="rounded-lg bg-secondary p-3 text-sm">{t(r.sepNote)} {t(r.coverage)}</p>
                {d.items.length === 0 ? <p>{t(r.empty)}</p> : (
                  <div className="overflow-x-auto rounded-lg border"><table className="w-full min-w-[640px] text-sm">
                    <thead className="bg-muted"><tr><th className="px-2 py-2 text-left">{t(r.item)}</th><th className={cell}>{t(r.qin)}</th><th className={cell}>{t(r.qout)}</th><th className={cell}>{t(r.adj)}</th><th className={cell}>{t(r.vin)}</th><th className={cell}>{t(r.vout)}</th><th className={cell}>{t(r.balEnd)}</th><th className={cell}>{t(r.balNow)}</th></tr></thead>
                    <tbody>{d.items.map((x) => <tr key={x.entry_id} className="border-t"><td className="px-2 py-2">{x.name}{x.batch ? ` · ${x.batch}` : ""}{x.unknown_rate > 0 && <span className="block text-xs text-destructive">{x.unknown_rate} {t(r.noRate)}</span>}</td><td className={cell}>{x.qty_in}</td><td className={cell}>{x.qty_out}</td><td className={cell}>{x.qty_adjust}</td><td className={cell}>{rupees(x.value_in_paise)}</td><td className={cell}>{rupees(x.value_out_paise)}</td><td className={cell}>{x.balance_at_end ?? "—"}</td><td className={cell}>{x.balance_today ?? "—"}</td></tr>)}</tbody>
                  </table></div>
                )}
                <section className="space-y-2 border-t pt-4">
                  <p className="text-sm text-muted-foreground">{t(gemmaUi.explainNote)}</p>
                  <Button variant="outline" className="h-auto min-h-12 whitespace-normal" disabled={exp?.busy} onClick={() => void explain()}>{t(gemmaUi.explainBtn)}</Button>
                  {exp?.key === key && exp.busy && <Loading />}
                  {exp?.key === key && exp.error && <p role="alert" className="font-semibold text-destructive">{t(gemmaErrors[exp.error])}</p>}
                  {exp?.key === key && exp.text && <div className="space-y-2 rounded-lg border-2 border-accent bg-accent/10 p-3"><p className="text-sm font-bold">{t(gemmaUi.generated)}</p><p className="whitespace-pre-wrap">{exp.text}</p>{exp.unchecked && exp.unchecked.length > 0 && <p className="text-sm font-semibold text-destructive">{t(gemmaUi.unchecked)} {exp.unchecked.join(", ")}</p>}</div>}
                </section>
              </>
            )}
          </>
        )}
      </main>
    </SiteShell>
  );
}
