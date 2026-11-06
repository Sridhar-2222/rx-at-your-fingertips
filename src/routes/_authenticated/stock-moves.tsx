import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState, type FormEvent } from "react";
import { SiteShell } from "@/components/site-shell";
import { Loading, LoadFailed } from "@/components/net-status";
import { BackHome, NotMember } from "@/components/task-nav";
import { netUi } from "@/lib/net-content";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { mUi } from "@/lib/modules";
import { ShopPicker, useMyShops } from "@/hooks/use-my-shops";
import { InvoiceReader } from "@/components/invoice-reader";
import { c2, calcTotal, moveErrText, nonMoving, validateMove, type CalcLine, type MoveErr, type MoveForm, type MoveKind } from "@/lib/core2";

export const Route = createFileRoute("/_authenticated/stock-moves")({
  head: () => ({
    meta: [
      { title: "Purchases, sales & counts — Rx Fingertip" },
      { name: "description", content: "Chemist purchase entry, daily sales, count corrections with history, counter calculator and non-moving stock alerts." },
      { property: "og:title", content: "Purchases, sales & counts — Rx Fingertip" },
      { property: "og:description", content: "Keep closing stock right with audited entries." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MovesPage,
});

const input = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3";
const today = () => new Date().toISOString().slice(0, 10);
type Entry = { id: string; product_name: string; batch: string | null; quantity: number; created_at: string };
type Move = { id: string; entry_id: string; kind: MoveKind; qty: number; rate: number | null; invoice_ref: string | null; party: string | null; moved_on: string; qty_after: number };

function MovesPage() {
  const { t } = useLang();
  const shops = useMyShops();
  const [picked, setPicked] = useState<string | null>(null);
  const list = (shops.data ?? []).filter((s) => s.businesses?.kind === "chemist");
  const biz = picked ?? list[0]?.business_id;
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <BackHome />
        <h1 className="text-3xl font-bold text-primary">{t(c2.movesTitle)}</h1>
        <p>{t(c2.movesIntro)}</p>
        {shops.isLoading ? <Loading /> : shops.error ? <LoadFailed message={mUi.loadFailed} onRetry={() => shops.refetch()} /> : !biz ? (
          <NotMember message={mUi.noShop} />
        ) : (
          <>
            <ShopPicker list={list} value={biz} onChange={setPicked} />
            <Moves key={biz} biz={biz} />
          </>
        )}
        <Calculator />
      </div>
    </SiteShell>
  );
}

function Moves({ biz }: { biz: string }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const entries = useQuery({
    queryKey: ["moves-entries", biz],
    queryFn: async () => { const { data, error } = await supabase.from("shop_stock_entries").select("id, product_name, batch, quantity, created_at").eq("business_id", biz).order("product_name").limit(1000); if (error) throw error; return data as Entry[]; },
  });
  const moves = useQuery({
    queryKey: ["moves", biz],
    queryFn: async () => { const { data, error } = await supabase.from("stock_movements").select("id, entry_id, kind, qty, rate, invoice_ref, party, moved_on, qty_after").eq("business_id", biz).order("created_at", { ascending: false }).limit(1000); if (error) throw error; return data as Move[]; },
  });
  const [f, setF] = useState<MoveForm>({ entry_id: "", kind: "sale", qty: "", rate: "", invoice: "", party: "", on: today() });
  const [err, setErr] = useState<MoveErr | "server" | null>(null);
  const [done, setDone] = useState<number | null>(null);
  const pageLimit = 1000;
  const byId = useMemo(() => new Map((entries.data ?? []).map((e) => [e.id, e])), [entries.data]);
  const cur = byId.get(f.entry_id);
  const save = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("record_stock_movement", { p_entry: f.entry_id, p_kind: f.kind, p_qty: Number(f.qty), p_rate: (f.rate.trim() ? Number(f.rate) : null) as number, p_invoice: f.invoice, p_party: f.party, p_on: f.on });
      if (error) throw error; return Number(data);
    },
    onSuccess: (q) => { setDone(q); setF({ ...f, qty: "", rate: "", invoice: "" }); qc.invalidateQueries({ queryKey: ["moves", biz] }); qc.invalidateQueries({ queryKey: ["moves-entries", biz] }); },
    onError: (e: Error) => setErr(e.message.includes("not_enough") ? "not_enough" : "server"),
  });
  const submit = (e: FormEvent) => { e.preventDefault(); setDone(null); const v = validateMove(f, cur ? Number(cur.quantity) : null, today()); setErr(v); if (!v) save.mutate(); };
  const lastSale = useMemo(() => { const m = new Map<string, string>(); for (const x of moves.data ?? []) if (x.kind === "sale" && (m.get(x.entry_id) ?? "") < x.moved_on) m.set(x.entry_id, x.moved_on); return m; }, [moves.data]);
  const stale = nonMoving((entries.data ?? []).map((e) => ({ ...e, quantity: Number(e.quantity) })), lastSale, today());
  if (entries.isLoading) return <Loading />;
  if (entries.error) return <LoadFailed message={mUi.loadFailed} onRetry={() => entries.refetch()} />;
  // A new shop can start from an invoice: the reader creates the stock rows.
  if (!entries.data?.length) return <><p role="status" className="rounded-xl bg-muted p-4">{t(c2.noItems)}</p><InvoiceReader biz={biz} entries={[]} /></>;
  const kinds: MoveKind[] = ["sale", "purchase", "adjust"];
  return (
    <>
      <InvoiceReader biz={biz} entries={entries.data.map((e) => ({ ...e, quantity: Number(e.quantity) }))} />
      <form onSubmit={submit} noValidate className="space-y-2 rounded-2xl border-2 bg-card p-4">
        <div role="group" className="grid grid-cols-3 gap-2">
          {kinds.map((k) => (
            <button key={k} type="button" aria-pressed={f.kind === k} onClick={() => setF({ ...f, kind: k })}
              className={`min-h-12 min-w-0 rounded-lg border-2 border-primary px-1 text-sm font-bold ${f.kind === k ? "bg-primary text-primary-foreground" : "text-primary"}`}>{t(c2[k])}</button>
          ))}
        </div>
        <label className="block">{t(c2.item)}
          <select className={input} value={f.entry_id} onChange={(e) => setF({ ...f, entry_id: e.target.value })}>
            <option value="">{t(c2.pickItem)}</option>
            {entries.data.map((e) => <option key={e.id} value={e.id}>{e.product_name}{e.batch ? ` · ${e.batch}` : ""} ({Number(e.quantity)})</option>)}
          </select>
        </label>
        {cur && <p className="text-sm font-semibold">{t(c2.now)}: {Number(cur.quantity)}</p>}
        <div className="grid grid-cols-2 gap-2">
          <label className="block min-w-0">{t(c2.qty)}<input inputMode="decimal" className={input} value={f.qty} onChange={(e) => setF({ ...f, qty: e.target.value })} /></label>
          <label className="block min-w-0">{t(c2.rate)}<input inputMode="decimal" className={input} value={f.rate} onChange={(e) => setF({ ...f, rate: e.target.value })} /></label>
        </div>
        {f.kind === "purchase" && <label className="block">{t(c2.invoice)}<input className={input} maxLength={60} value={f.invoice} onChange={(e) => setF({ ...f, invoice: e.target.value })} /></label>}
        <label className="block">{t(c2.party)}<input className={input} maxLength={120} value={f.party} onChange={(e) => setF({ ...f, party: e.target.value })} /></label>
        <label className="block">{t(c2.on)}<input type="date" max={today()} className={input} value={f.on} onChange={(e) => setF({ ...f, on: e.target.value })} /></label>
        {err && <p role="alert" className="text-destructive">{err === "server" ? t(netUi.saveFailed) : t(moveErrText[err])}</p>}
        {done !== null && <p role="status" className="font-bold text-primary">{t(c2.saved)} {done}</p>}
        <button type="submit" disabled={save.isPending} className="min-h-12 w-full rounded-xl bg-accent font-bold text-accent-foreground disabled:opacity-60">{t(c2.save)}</button>
      </form>
      <section className="space-y-2">
        <h2 className="text-xl font-bold">{t(c2.nonMoving)}</h2>
        {stale.length === 0 ? <p className="text-sm">{t(c2.nonMovingNone)}</p> : (
          <ul className="space-y-1">{stale.map((e) => <li key={e.id} className="rounded-lg bg-accent/15 p-2 break-words">{e.product_name} · {e.quantity}</li>)}</ul>
        )}
      </section>
      <section className="space-y-2">
        <h2 className="text-xl font-bold">{t(c2.history)}</h2>
        {(moves.data?.length ?? 0) >= pageLimit && <p role="note" className="rounded-lg bg-muted p-3 text-sm">{t(c2.historyLimit)}</p>}
        {!moves.data?.length ? <p className="text-sm">{t(c2.noHistory)}</p> : (
          <ul className="space-y-2">
            {moves.data.slice(0, 100).map((m) => (
              <li key={m.id} className="rounded-xl border-2 p-3 text-sm">
                <p className="break-words font-bold">{byId.get(m.entry_id)?.product_name ?? "—"}</p>
                <p>{m.moved_on} · {t(c2[m.kind])} {m.kind === "sale" ? `−${Number(m.qty)}` : Number(m.qty) > 0 ? `+${Number(m.qty)}` : Number(m.qty)} → {Number(m.qty_after)}</p>
                {(m.invoice_ref || m.party) && <p className="break-words text-muted-foreground">{[m.invoice_ref, m.party].filter(Boolean).join(" · ")}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function Calculator() {
  const { t } = useLang();
  const [lines, setLines] = useState<CalcLine[]>([{ qty: "", rate: "" }]);
  const set = (i: number, k: keyof CalcLine, v: string) => setLines(lines.map((l, j) => (j === i ? { ...l, [k]: v } : l)));
  return (
    <section className="space-y-2 rounded-2xl border-2 bg-card p-4">
      <h2 className="text-xl font-bold">{t(c2.calc)}</h2>
      <p className="text-sm">{t(c2.calcNote)}</p>
      {lines.map((l, i) => (
        <div key={i} className="grid grid-cols-2 gap-2">
          <input aria-label={`${t(c2.qty)} ${i + 1}`} inputMode="decimal" placeholder={t(c2.qty)} className={input} value={l.qty} onChange={(e) => set(i, "qty", e.target.value)} />
          <input aria-label={`${t(c2.rate)} ${i + 1}`} inputMode="decimal" placeholder="₹" className={input} value={l.rate} onChange={(e) => set(i, "rate", e.target.value)} />
        </div>
      ))}
      <div className="flex gap-2">
        <button type="button" onClick={() => setLines([...lines, { qty: "", rate: "" }])} className="min-h-11 flex-1 rounded-lg border-2 border-primary font-semibold text-primary">{t(c2.addLine)}</button>
        <button type="button" onClick={() => setLines([{ qty: "", rate: "" }])} className="min-h-11 flex-1 rounded-lg border-2 font-semibold">{t(c2.clear)}</button>
      </div>
      <p className="text-2xl font-bold" aria-live="polite">{t(c2.total)}: ₹{calcTotal(lines).toFixed(2)}</p>
    </section>
  );
}
