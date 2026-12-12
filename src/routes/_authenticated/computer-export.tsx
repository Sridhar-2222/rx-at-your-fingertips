import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { SiteShell } from "@/components/site-shell";
import { BackHome, NotMember } from "@/components/task-nav";
import { Loading, LoadFailed } from "@/components/net-status";
import { ShopPicker, useMyShops } from "@/hooks/use-my-shops";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { fetchAllExact } from "@/lib/paginate";
import {
  computerUi as u, exportFileName, inPeriod, isNotReady, periodDates, readBillsCsv, stockCsv,
  type Period, type ReadKind, type SavedBill, type StockRow,
} from "@/lib/read-bills";

// "Send to my computer" (owner, 8 Dec 2026): the shop's data as Excel files. Works on the phone (download, then
// send the file to yourself) and in a computer's browser with the same sign-in. Read-only; nothing is changed.
export const Route = createFileRoute("/_authenticated/computer-export")({
  head: () => ({ meta: [{ title: "Send to my computer — Rx Fingertip" }, { name: "robots", content: "noindex" }] }),
  component: ComputerExportPage,
});

type Tx = { en: string; te: string };
const card = "rounded-xl border bg-card p-4 space-y-3";
const btn = "min-h-12 rounded-lg bg-primary px-4 font-bold text-primary-foreground disabled:opacity-60";
const btn2 = "min-h-11 rounded-lg border-2 border-input px-3 font-bold disabled:opacity-60";
const PERIODS: Period[] = ["this_month", "last_month", "all"];
type Made = { name: string; text: string; note: string };

// Loosely typed until the generated types include read_bills.
type Page<R> = Promise<{ data: R[] | null; error: { message: string; code?: string } | null; count: number | null }>;
type Loose = { from: (t: string) => { select: (c: string, o: { count: "exact" }) => { eq: (k: string, v: string) => { eq: (k: string, v: string) => { order: (k: string) => { range: (a: number, z: number) => Page<SavedBill> } }; order: (k: string) => { range: (a: number, z: number) => Page<StockRow & { id: string }> } } } } };
const db = supabase as unknown as Loose;

function ComputerExportPage() {
  const { t } = useLang();
  const shops = useMyShops();
  const mine = (shops.data ?? []).filter((s) => s.businesses?.kind === "chemist");
  const [picked, setPicked] = useState("");
  const shop = mine.find((s) => s.business_id === picked) ?? mine[0];
  const [period, setPeriod] = useState<Period>("this_month");
  const [busy, setBusy] = useState("");
  const [made, setMade] = useState<Made | null>(null);
  const [err, setErr] = useState<Tx | null>(null);
  const isAdmin = shop?.role === "owner" || shop?.role === "admin";
  const shopName = shop?.businesses?.legal_name ?? "shop";

  async function run(what: string, make: () => Promise<Made | null>) {
    setBusy(what); setErr(null); setMade(null);
    try {
      const m = await make();
      if (!m) setErr(u.nothing); else { setMade(m); download(m); }
    } catch (e) {
      setErr(isNotReady(e instanceof Error ? e.message : "") ? u.notReady : u.failed);
    }
    setBusy("");
  }
  const bills = (kind: ReadKind) => run(kind, async () => {
    const biz = shop!.business_id;
    // first ask for one row, so "the database step is not applied yet" can be told apart from a network failure
    const probe = await db.from("read_bills").select("id", { count: "exact" }).eq("business_id", biz).eq("kind", kind).order("id").range(0, 0);
    if (probe.error) throw new Error(`${probe.error.code ?? ""} ${probe.error.message}`);
    const all = await fetchAllExact<SavedBill>(`read-bills-${kind}`, (a, z) =>
      db.from("read_bills").select("id, kind, bill_no, bill_date, party, total, items, unsure, created_at", { count: "exact" })
        .eq("business_id", biz).eq("kind", kind).order("id").range(a, z), { maxRows: 50_000 });
    const rows = all.filter((b) => inPeriod(b, periodDates(period)));
    if (!rows.length) return null;
    return { name: exportFileName(kind === "sale" ? "sales-bills" : "purchase-bills", shopName, period), text: readBillsCsv(kind, rows), note: `${rows.length} ${t(u.bills)}` };
  });
  const stock = () => run("stock", async () => {
    const biz = shop!.business_id;
    const rows = await fetchAllExact<StockRow & { id: string }>("stock-list", (a, z) =>
      db.from("shop_stock_entries").select("id, product_name, batch, pack, quantity, mrp, expiry_date, bin", { count: "exact" })
        .eq("business_id", biz).order("id").range(a, z));
    if (!rows.length) return null;
    return { name: exportFileName("stock-list", shopName, null), text: stockCsv(rows), note: `${rows.length} ${t(u.items)}` };
  });

  return (
    <SiteShell>
      <div className="mx-auto w-full max-w-3xl space-y-4 px-4 py-4">
        <BackHome />
        <h1 className="text-3xl font-bold text-primary">{t(u.title)}</h1>
        <p className="text-lg">{t(u.what)}</p>
        {shops.isPending ? <Loading /> : shops.error ? <LoadFailed onRetry={() => shops.refetch()} /> : !shop ? <NotMember message={u.notShop} /> : (
          <>
            <ShopPicker list={mine} value={shop.business_id} onChange={(v) => { setPicked(v); setMade(null); setErr(null); }} />
            {!isAdmin ? <p className="text-lg font-semibold">{t(u.ownerOnly)}</p> : (
              <>
                <section className={card} aria-labelledby="ce-bills">
                  <h2 id="ce-bills" className="text-xl font-bold">{t(u.period)}</h2>
                  <div className="flex flex-wrap gap-2" role="group" aria-label={t(u.period)}>
                    {PERIODS.map((x) => (
                      <button key={x} type="button" aria-pressed={period === x} onClick={() => setPeriod(x)}
                        className={`min-h-11 rounded-full border-2 px-4 font-bold ${period === x ? "border-primary bg-primary text-primary-foreground" : "border-input"}`}>
                        {t(u[x])}
                      </button>
                    ))}
                  </div>
                  <Row label={t(u.sales)}><button type="button" className={btn} disabled={!!busy} onClick={() => bills("sale")}>{t(u.download)}</button></Row>
                  <Row label={t(u.purchases)}><button type="button" className={btn} disabled={!!busy} onClick={() => bills("purchase")}>{t(u.download)}</button></Row>
                </section>
                <section className={card}>
                  <Row label={t(u.stock)}><button type="button" className={btn} disabled={!!busy} onClick={stock}>{t(u.download)}</button></Row>
                  <Row label={t(u.distributorBills)} hint={t(u.opens)}><Link to="/orders" search={{ task: "dues" }} className={`${btn2} inline-flex items-center`}>→</Link></Row>
                  <Row label={t(u.stockBook)} hint={t(u.opens)}><Link to="/stock-book" className={`${btn2} inline-flex items-center`}>→</Link></Row>
                </section>
                {busy && <Loading />}
                {err && <p role="alert" className="text-lg font-semibold text-destructive">{t(err)}</p>}
                {made && (
                  <p role="status" className="flex flex-wrap items-center gap-2 rounded-xl bg-green-50 p-3 font-semibold text-green-950">
                    ✅ {t(u.done)} {made.note} · {made.name}
                    {canShare(made) && <button type="button" className={btn2} onClick={() => void share(made)}>{t(u.share)}</button>}
                  </p>
                )}
              </>
            )}
          </>
        )}
      </div>
    </SiteShell>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
      <span className="min-w-0 break-words"><span className="block text-lg font-semibold">{label}</span>{hint && <span className="text-sm">{hint}</span>}</span>
      {children}
    </div>
  );
}

const fileOf = (m: Made) => new File([m.text], m.name, { type: "text/csv" });
function download(m: Made) {
  const url = URL.createObjectURL(new Blob([m.text], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url; a.download = m.name; document.body.appendChild(a); a.click(); a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
function canShare(m: Made): boolean {
  try { return typeof navigator.canShare === "function" && navigator.canShare({ files: [fileOf(m)] }); } catch { return false; }
}
async function share(m: Made) {
  try { await navigator.share({ files: [fileOf(m)], title: m.name }); } catch { /* closed by the person */ }
}
