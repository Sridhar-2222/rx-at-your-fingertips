// 🔀 Split and send: open shortage items → each searched in linked distributors' shared stock → one card per
// distributor (move any item with its picker) → 📤 sends one submit_order per distributor, marks those items ordered
// and sends the existing phone alert (no medicine names). Request ids are kept per distributor until success, so a retry
// never doubles an order.
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { moveItem, planSplit, searchTerm, splitUi as u, type SplitItem, type SplitPlan, type StockHit } from "@/lib/order-split";

type Link = { partner_id: string; partner_name: string };

async function tellDistributor(order: string) {
  try {
    const { data } = await supabase.auth.getSession();
    await fetch("/api/push-trade-order", { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${data.session?.access_token ?? ""}` }, body: JSON.stringify({ order }) });
  } catch { /* they still see it in the app */ }
}

export function OrderSplit({ biz, items, links }: { biz: string; items: SplitItem[]; links: Link[] }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [plan, setPlan] = useState<SplitPlan | null>(null);
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState<Record<string, "sent" | "failed">>({});
  const [reqs] = useState<Record<string, string>>({});
  const [err, setErr] = useState<string | null>(null);
  const names = Object.fromEntries(links.map((l) => [l.partner_id, l.partner_name]));
  const byId = Object.fromEntries(items.map((i) => [i.id, i]));

  async function split() {
    if (busy) return;
    setErr(null); setState({}); setBusy(true);
    try {
      const terms = [...new Set(items.map((i) => searchTerm(i.product_name)).filter((x): x is string => !!x))];
      const found: Record<string, StockHit[]> = {};
      for (let i = 0; i < terms.length; i += 6) {
        await Promise.all(terms.slice(i, i + 6).map(async (term) => {
          const { data, error } = await supabase.rpc("list_distributor_stock_for_chemist", { p_chemist: biz, p_distributor: null as unknown as string, p_search: term });
          if (error) throw error;
          found[term] = (data ?? []) as StockHit[];
        }));
      }
      const hits: Record<string, StockHit[]> = {};
      for (const it of items) { const term = searchTerm(it.product_name); hits[it.id] = term ? found[term] ?? [] : []; }
      setPlan(planSplit(items, hits, links.map((l) => l.partner_id)));
    } catch {
      setErr(t(u.failed));
    } finally {
      setBusy(false);
    }
  }

  async function sendAll() {
    if (!plan || busy) return;
    setBusy(true);
    const next: Record<string, "sent" | "failed"> = { ...state };
    for (const [dist, ids] of Object.entries(plan.byDist)) {
      if (next[dist] === "sent" || !ids.length) continue;
      reqs[dist] ??= crypto.randomUUID();
      try {
        const lines = ids.map((id) => byId[id]).filter((x): x is SplitItem => !!x).slice(0, 100);
        const { data: order, error } = await supabase.rpc("submit_order", {
          p_chemist: biz, p_distributor: dist, p_request: reqs[dist]!, p_note: "",
          p_items: lines.map((l) => ({ product_name: l.product_name, qty: l.qty })),
        });
        if (error) throw error;
        await supabase.from("shortage_items").update({ status: "ordered" }).in("id", lines.map((l) => l.id));
        if (typeof order === "string") void tellDistributor(order);
        next[dist] = "sent";
      } catch {
        next[dist] = "failed";
      }
      setState({ ...next });
    }
    setBusy(false);
    void qc.invalidateQueries({ queryKey: ["shortages", biz] });
    void qc.invalidateQueries({ queryKey: ["orders"] });
  }

  if (!links.length) return null;
  const select = "min-h-11 max-w-[45%] rounded-lg border-2 border-input bg-background px-2 text-sm";
  const row = (id: string, dist: string) => {
    const it = byId[id];
    if (!it) return null;
    return (
      <li key={id} className="flex items-center justify-between gap-2 border-b py-1 text-sm last:border-0">
        <span className="min-w-0 break-words"><b>{it.product_name}</b> × {it.qty}</span>
        <select aria-label={t(u.move)} value={dist} disabled={busy || state[dist] === "sent"} className={select}
          onChange={(e) => setPlan((p) => (p ? moveItem(p, id, e.target.value) : p))}>
          {links.map((l) => <option key={l.partner_id} value={l.partner_id}>{l.partner_name}</option>)}
          <option value="">{t(u.none)}</option>
        </select>
      </li>
    );
  };
  const groups = plan ? Object.entries(plan.byDist) : [];
  const toSend = groups.filter(([d, ids]) => ids.length && state[d] !== "sent").length;

  return (
    <section className="space-y-3">
      <button type="button" aria-label={t(u.split)} onClick={() => void split()} disabled={busy || !items.length}
        className="flex min-h-20 w-full items-center justify-center gap-3 rounded-2xl bg-primary text-4xl text-primary-foreground disabled:opacity-50">
        🔀 <span className="text-lg font-bold">({items.length})</span>
      </button>
      {busy && <p role="status" aria-label={t(u.checking)} className="flex justify-center"><Loader2 className="h-10 w-10 animate-spin text-primary" aria-hidden /></p>}
      {err && <p role="alert" className="font-semibold text-destructive">{err}</p>}
      {plan && (
        <div className="space-y-3">
          {groups.map(([dist, ids]) => (
            <div key={dist} className={`rounded-2xl border-2 p-3 ${state[dist] === "sent" ? "border-emerald-500 bg-emerald-50" : state[dist] === "failed" ? "border-destructive" : "border-primary"}`}>
              <p className="flex items-center justify-between font-bold">
                <span>🚚 {names[dist] ?? "?"}</span>
                <span>{state[dist] === "sent" ? "✅" : state[dist] === "failed" ? "⚠️" : ids.length}</span>
              </p>
              <ul>{ids.map((id) => row(id, dist))}</ul>
            </div>
          ))}
          {plan.none.length > 0 && (
            <div className="rounded-2xl border-2 border-amber-500 bg-amber-50 p-3">
              <p className="flex items-center justify-between font-bold"><span aria-label={t(u.notFound)}>❓</span><span>{plan.none.length}</span></p>
              <ul>{plan.none.map((id) => row(id, ""))}</ul>
            </div>
          )}
          {toSend > 0 && (
            <button type="button" aria-label={t(u.sendAll)} onClick={() => void sendAll()} disabled={busy}
              className="flex min-h-20 w-full items-center justify-center gap-3 rounded-2xl bg-accent text-4xl text-accent-foreground disabled:opacity-50">
              📤 <span className="text-lg font-bold">× {toSend}</span>
            </button>
          )}
          {Object.values(state).includes("failed") && <p role="alert" className="font-semibold text-destructive">{t(u.failed)}</p>}
        </div>
      )}
    </section>
  );
}
