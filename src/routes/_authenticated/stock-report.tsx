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
import { buildDateReport, explainPayload, reportKey, reportSnapshot, rupees, ReportError, type CaptureLine, type EntryInfo, type LinkedBill, type Movement, type RecordedCapture } from "@/lib/date-report";
import { istBounds, todayIst, validRange } from "@/lib/iso-date";
import { fetchAllExact, PageError } from "@/lib/paginate";
import { gemmaErrors, gemmaUi, postGemma } from "@/lib/gemma-content";

export const Route = createFileRoute("/_authenticated/stock-report")({
  head: () => ({
    meta: [
      { title: "Date-range report — Rx Fingertip" },
      { name: "description", content: "Linked invoice grand totals, recorded capture line values and stock movements for any dates." },
      { property: "og:title", content: "Date-range report — Rx Fingertip" },
      { property: "og:description", content: "Confirmed purchase, sale and stock figures for a chemist shop, kept as separate measures." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ReportPage,
});

const p = (en: string, te: string) => ({ en, te });
const r = {
  title: p("Date-range report", "తేదీల నివేదిక"), from: p("From", "నుండి"), to: p("To (included)", "వరకు (కలిపి)"),
  badRange: p("Choose real dates, From on or before To, at most 366 days.", "సరైన తేదీలు ఎంచుకోండి: నుండి తేదీ వరకు తేదీకి ముందు, గరిష్టం 366 రోజులు."),
  linked: p("Linked distributor invoices (grand total)", "లింక్ డిస్ట్రిబ్యూటర్ ఇన్వాయిస్‌లు (మొత్తం బిల్లు)"),
  linkedNote: p("Bills your linked distributors issued in this app, including tax/discount, by India date.", "లింక్ డిస్ట్రిబ్యూటర్లు ఈ యాప్‌లో ఇచ్చిన బిల్లులు, పన్ను/తగ్గింపుతో కలిపి, భారత తేదీ ప్రకారం."),
  caps: p("Recorded capture line values (qty × rate)", "నమోదైన ఫోటో లైన్ల విలువ (పరిమాణం × రేటు)"),
  capsNote: p("Only purchase/sale photos you confirmed and recorded. Line values only — not invoice totals (no tax/discount). Photo-only drafts are not counted.", "మీరు నిర్ధారించి నమోదు చేసిన కొనుగోలు/అమ్మకం ఫోటోలు మాత్రమే. లైన్ విలువలు మాత్రమే — ఇన్వాయిస్ మొత్తం కాదు (పన్ను/తగ్గింపు లేదు). ఫోటో-మాత్రమే డ్రాఫ్ట్‌లు లెక్కలో లేవు."),
  moves: p("Stock movement value (qty × rate)", "స్టాక్ కదలికల విలువ (పరిమాణం × రేటు)"),
  purchases: p("Purchases", "కొనుగోళ్లు"), sales: p("Sales", "అమ్మకాలు"), count: p("count", "సంఖ్య"), bills: p("bills", "బిల్లులు"),
  noRate: p("without a rate (not in value)", "రేటు లేనివి (విలువలో లేవు)"), zeroRate: p("with rate ₹0 (counted as ₹0)", "రేటు ₹0 ఉన్నవి (₹0 గా లెక్క)"), badLines: p("lines with unusable quantity/rate (skipped)", "ఉపయోగించలేని పరిమాణం/రేటు లైన్లు (వదిలాము)"),
  movements: p("movements", "కదలికలు"),
  sepNote: p("These three are separate measures. A linked invoice may also have been recorded as a capture and as movements, so never add them together.", "ఈ మూడు వేర్వేరు లెక్కలు. ఒకే ఇన్వాయిస్ లింక్ బిల్లుగా, ఫోటోగా, కదలికలుగా కూడా ఉండవచ్చు — కాబట్టి వీటిని ఎప్పుడూ కలపవద్దు."),
  item: p("Item", "వస్తువు"), qin: p("In", "వచ్చినవి"), qout: p("Out", "పోయినవి"), adj: p("Adjust", "సవరణ"), vin: p("Value in", "వచ్చిన విలువ"), vout: p("Value out", "పోయిన విలువ"),
  balNow: p("Today's recorded balance", "ఈ రోజు నమోదైన నిల్వ"),
  balNote: p("Balance = today's recorded balance; not a historical or verified shelf count. No balance for past dates is shown.", "నిల్వ = ఈ రోజు నమోదైన నిల్వ; గత తేదీ నిల్వ కాదు, షెల్ఫ్ లెక్క నిర్ధారణ కాదు. గత తేదీల నిల్వ చూపము."),
  noSale: p("No recorded sale in chosen period", "ఎంచుకున్న తేదీల్లో నమోదైన అమ్మకం లేదు"),
  idle: p("current stock items with no recorded movement in these dates (not a dead-stock claim)", "ఈ తేదీల్లో నమోదైన కదలిక లేని ప్రస్తుత స్టాక్ వస్తువులు (డెడ్‌స్టాక్ అని కాదు)"),
  idleShow: p("Show them", "చూపించు"), idleCap: p("Showing first {n}.", "మొదటి {n} చూపుతున్నాం."),
  empty: p("No confirmed records in these dates.", "ఈ తేదీల్లో నిర్ధారించిన రికార్డులు లేవు."),
  tooMany: p("Too many records for one report. Choose fewer dates, or ask for an export.", "ఒక నివేదికకు రికార్డులు చాలా ఎక్కువ. తక్కువ తేదీలు ఎంచుకోండి, లేదా ఎగుమతి అడగండి."),
  changed: p("Records changed while loading, so totals could be incomplete and are not shown. Please retry.", "లోడ్ అవుతుండగా రికార్డులు మారాయి, మొత్తాలు అసంపూర్తి కావచ్చు కాబట్టి చూపలేదు. మళ్ళీ ప్రయత్నించండి."),
  badData: p("Some saved records have unusable numbers, so totals are not shown. Please check recent entries.", "కొన్ని రికార్డుల్లో సంఖ్యలు సరిగా లేవు, అందుకే మొత్తాలు చూపలేదు. ఇటీవలి నమోదులు తనిఖీ చేయండి."),
};
const IDLE_SHOW = 300;
const monthStart = () => todayIst().slice(0, 8) + "01";

type CapRow = { id: string; operation: string; status: string; recorded_at: string | null; date: string | null; lines: CaptureLine[] | null };

async function loadReport(biz: string, from: string, to: string) {
  const b = istBounds(from, to);
  // Every source is read completely (ordered by id, exact count per page); anything partial fails.
  const [caps, moves, ents, bills] = await Promise.all([
    fetchAllExact<CapRow>("captures", (a, z) => supabase.from("chemist_capture_drafts")
      .select("id,operation,status,recorded_at,date:details->>date,lines:details->lines", { count: "exact" })
      .eq("business_id", biz).eq("status", "recorded").in("operation", ["purchase", "sale"]).order("id").range(a, z) as never),
    fetchAllExact<Movement>("movements", (a, z) => supabase.from("stock_movements")
      .select("id,entry_id,kind,qty,rate,moved_on", { count: "exact" })
      .eq("business_id", biz).gte("moved_on", from).lte("moved_on", to).order("id").range(a, z) as never),
    fetchAllExact<EntryInfo>("entries", (a, z) => supabase.from("shop_stock_entries")
      .select("id,product_name,batch,quantity", { count: "exact" })
      .eq("business_id", biz).order("id").range(a, z) as never),
    fetchAllExact<LinkedBill>("bills", (a, z) => supabase.from("bills")
      .select("id,bill_number,grand_total,issued_at", { count: "exact" })
      .eq("chemist_id", biz).gte("issued_at", b.gte).lt("issued_at", b.lt).order("id").range(a, z) as never),
  ]);
  return buildDateReport(from, to, caps as RecordedCapture[], moves, ents, bills);
}

function ReportPage() {
  const { t, lang } = useLang();
  const shops = useMyShops();
  const [picked, setPicked] = useState<string | null>(null);
  const list = (shops.data ?? []).filter((s) => s.businesses?.kind === "chemist");
  const biz = picked ?? list[0]?.business_id;
  const [from, setFrom] = useState(monthStart);
  const [to, setTo] = useState(() => todayIst());
  const [showIdle, setShowIdle] = useState(false);
  const ok = validRange(from, to);
  const report = useQuery({
    queryKey: ["date-report", biz, from, to],
    enabled: !!biz && ok,
    retry: (n, e) => !(e instanceof PageError && e.code === "too_many") && !(e instanceof ReportError) && n < 1,
    queryFn: () => loadReport(biz!, from, to),
  });
  const d = report.data;
  const l = lang === "te" ? "te" : "en";
  // Explanation is tied to shop + dates + language + the exact figures shown; anything else hides it.
  const key = biz && d ? reportKey(biz, from, to, l, reportSnapshot(d)) : "";
  const [exp, setExp] = useState<{ key: string; text?: string; error?: keyof typeof gemmaErrors; busy?: boolean } | null>(null);
  const keyRef = useRef(key); keyRef.current = key;
  useEffect(() => { setExp(null); }, [key]);
  async function explain() {
    if (!d) return;
    const k = key;
    setExp({ key: k, busy: true });
    const res = await postGemma<{ text: string }>("/api/gemma-explain", explainPayload(d, l));
    if (keyRef.current !== k) return;
    setExp(res.ok ? { key: k, text: res.data.text } : { key: k, error: res.error });
  }
  const errMsg = report.error instanceof PageError ? (report.error.code === "too_many" ? r.tooMany : r.changed) : report.error instanceof ReportError ? r.badData : null;
  const moved = d?.items.filter((x) => x.moved) ?? [];
  const idle = d?.items.filter((x) => !x.moved) ?? [];
  const sent = d ? explainPayload(d, l) : null;
  const cell = "px-2 py-2 text-right tabular-nums";
  const caveats = (noRate: number, zero: number, bad = 0) => (
    <p className="text-sm text-muted-foreground">{noRate} {t(r.noRate)} · {zero} {t(r.zeroRate)}{bad > 0 ? ` · ${bad} ${t(r.badLines)}` : ""}</p>
  );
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
            {!ok ? <p role="alert" className="font-semibold text-destructive">{t(r.badRange)}</p> : report.isLoading ? <Loading /> : report.error ? (
              errMsg ? <div className="space-y-2"><p role="alert" className="font-semibold text-destructive">{t(errMsg)}</p><Button variant="outline" onClick={() => void report.refetch()}>{t({ en: "Retry", te: "మళ్ళీ ప్రయత్నించు" })}</Button></div> : <LoadFailed onRetry={() => void report.refetch()} />
            ) : d && (
              <>
                <section className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-lg border-2 p-3"><h2 className="font-bold">{t(r.linked)}</h2>
                    <p><b>{rupees(d.linked_invoices.grand_total_paise)}</b> ({d.linked_invoices.count} {t(r.bills)})</p>
                    <p className="text-sm text-muted-foreground">{t(r.linkedNote)}</p></div>
                  <div className="rounded-lg border-2 p-3"><h2 className="font-bold">{t(r.caps)}</h2>
                    <p>{t(r.purchases)}: <b>{rupees(d.captures.purchase_line_value_paise)}</b> ({d.captures.purchase_count} {t(r.count)})</p>
                    <p>{t(r.sales)}: <b>{rupees(d.captures.sale_line_value_paise)}</b> ({d.captures.sale_count} {t(r.count)})</p>
                    {caveats(d.captures.lines_without_rate, d.captures.zero_rate_lines, d.captures.bad_lines)}
                    <p className="text-sm text-muted-foreground">{t(r.capsNote)}</p></div>
                  <div className="rounded-lg border-2 p-3"><h2 className="font-bold">{t(r.moves)}</h2>
                    <p>{t(r.purchases)}: <b>{rupees(d.movements.purchase_value_paise)}</b></p>
                    <p>{t(r.sales)}: <b>{rupees(d.movements.sale_value_paise)}</b></p>
                    <p className="text-sm">{d.movements.movement_count} {t(r.movements)}</p>
                    {caveats(d.movements.unknown_rate_count, d.movements.zero_rate_count)}</div>
                </section>
                <p className="rounded-lg bg-secondary p-3 text-sm font-semibold">{t(r.sepNote)}</p>
                <p className="text-sm text-muted-foreground">{t(r.balNote)}</p>
                {moved.length === 0 && d.linked_invoices.count === 0 && d.captures.purchase_count + d.captures.sale_count === 0 ? <p>{t(r.empty)}</p> : moved.length > 0 && (
                  <div className="overflow-x-auto rounded-lg border"><table className="w-full min-w-[640px] text-sm">
                    <thead className="bg-muted"><tr><th className="px-2 py-2 text-left">{t(r.item)}</th><th className={cell}>{t(r.qin)}</th><th className={cell}>{t(r.qout)}</th><th className={cell}>{t(r.adj)}</th><th className={cell}>{t(r.vin)}</th><th className={cell}>{t(r.vout)}</th><th className={cell}>{t(r.balNow)}</th></tr></thead>
                    <tbody>{moved.map((x) => <tr key={x.entry_id} className="border-t"><td className="px-2 py-2">{x.name}{x.batch ? ` · ${x.batch}` : ""}{x.unknown_rate > 0 && <span className="block text-xs text-destructive">{x.unknown_rate} {t(r.noRate)}</span>}{x.qty_out === 0 && <span className="block text-xs text-muted-foreground">{t(r.noSale)}</span>}</td><td className={cell}>{x.qty_in}</td><td className={cell}>{x.qty_out}</td><td className={cell}>{x.qty_adjust}</td><td className={cell}>{rupees(x.value_in_paise)}</td><td className={cell}>{rupees(x.value_out_paise)}</td><td className={cell}>{x.balance_today ?? "—"}</td></tr>)}</tbody>
                  </table></div>
                )}
                {idle.length > 0 && (
                  <section className="space-y-2 rounded-lg border p-3 text-sm">
                    <p><b>{idle.length}</b> {t(r.idle)}</p>
                    {!showIdle ? <Button variant="outline" onClick={() => setShowIdle(true)}>{t(r.idleShow)}</Button> : (
                      <>
                        {idle.length > IDLE_SHOW && <p className="text-muted-foreground">{t(r.idleCap).replace("{n}", String(IDLE_SHOW))}</p>}
                        <ul className="divide-y">{idle.slice(0, IDLE_SHOW).map((x) => <li key={x.entry_id} className="flex justify-between gap-2 py-1"><span className="min-w-0 break-words">{x.name}{x.batch ? ` · ${x.batch}` : ""}</span><span className="shrink-0 tabular-nums">{t(r.balNow)}: {x.balance_today ?? "—"}</span></li>)}</ul>
                      </>
                    )}
                  </section>
                )}
                <section className="space-y-2 border-t pt-4">
                  <p className="text-sm text-muted-foreground">{t(gemmaUi.explainNote)}</p>
                  {sent && sent.items_sent < sent.items_total && <p className="text-sm font-semibold">{t(gemmaUi.subset).replace("{n}", String(sent.items_sent)).replace("{total}", String(sent.items_total))}</p>}
                  <Button variant="outline" className="h-auto min-h-12 whitespace-normal" disabled={exp?.busy} onClick={() => void explain()}>{t(gemmaUi.explainBtn)}</Button>
                  {exp?.key === key && exp.busy && <Loading />}
                  {exp?.key === key && exp.error && <p role="alert" className="font-semibold text-destructive">{t(gemmaErrors[exp.error])}</p>}
                  {exp?.key === key && exp.text && <div className="space-y-2 rounded-lg border-2 border-accent bg-accent/10 p-3"><p className="text-sm font-bold">{t(gemmaUi.generated)}</p><p className="whitespace-pre-wrap">{exp.text}</p></div>}
                </section>
              </>
            )}
          </>
        )}
      </main>
    </SiteShell>
  );
}
