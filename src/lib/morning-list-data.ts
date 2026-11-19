// Morning list: reads as the signed-in person (RLS). Each source is read on its own; a failed source becomes
// "couldn't read" on the list instead of a wrong or missing number. Complete reads use fetchAllExact.
import { supabase } from "@/integrations/supabase/client";
import { fetchAllExact } from "./paginate";
import { indiaToday } from "./voice-answers";
import type { Balance, Inputs, OrderRow, SaleRow, StockRow } from "./morning-list";

const DAY = 86_400_000;
const shift = (d: string, n: number) => new Date(Date.parse(d) + n * DAY).toISOString().slice(0, 10);
const rpc = (fn: string, args: Record<string, unknown>) =>
  (supabase.rpc as unknown as (f: string, a: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }>)(fn, args);
async function safe<T>(f: () => Promise<T>): Promise<T | null> { try { return await f(); } catch { return null; } }

export async function loadInputs(business: string, role: "chemist" | "distributor"): Promise<Inputs> {
  const today = indiaToday();
  const [stock, sales, orders, totals, balances] = await Promise.all([
    safe(() => fetchAllExact<StockRow>("morning stock", (from, to) =>
      supabase.from("shop_stock_entries").select("id, product_name, quantity, mrp, expiry_date", { count: "exact" })
        .eq("business_id", business).order("id").range(from, to) as never)),
    safe(async () => (await fetchAllExact<SaleRow & { id: string }>("morning sales", (from, to) =>
      supabase.from("stock_movements").select("id, entry_id, qty, moved_on", { count: "exact" })
        .eq("business_id", business).eq("kind", "sale").gte("moved_on", shift(today, -30)).lt("moved_on", today)
        .order("id").range(from, to) as never))),
    role === "chemist" ? safe(async () => {
      const { data, error } = await supabase.rpc("list_shop_preorders", { p_business: business });
      if (error) throw error;
      return (data ?? []) as OrderRow[];
    }) : Promise.resolve([] as OrderRow[]),
    safe(async () => {
      const { data, error } = await rpc("voice_movement_totals", { p_business: business, p_from: shift(today, -7), p_to: shift(today, -1) });
      if (error) throw error;
      const week = ((data ?? []) as { kind: string; value: number }[]).find((r) => r.kind === "sale");
      const y = await rpc("voice_movement_totals", { p_business: business, p_from: shift(today, -1), p_to: shift(today, -1) });
      if (y.error) throw y.error;
      const yd = ((y.data ?? []) as { kind: string; value: number }[]).find((r) => r.kind === "sale");
      return { yesterday: yd ? Number(yd.value) : week ? 0 : null, weekAvg: week ? Number(week.value) / 7 : null };
    }),
    safe(async () => {
      const { data, error } = await supabase.rpc("list_trade_links", { p_business: business });
      if (error) throw error;
      const links = (data ?? []).filter((l) => l.status === "active").slice(0, 40);
      const out: Balance[] = [];
      for (const l of links) {
        const dist = l.i_am === "distributor" ? business : l.partner_id;
        const chem = l.i_am === "distributor" ? l.partner_id : business;
        const r = await supabase.rpc("party_ledger_summary", { p_distributor: dist, p_chemist: chem });
        if (r.error) throw r.error;
        out.push({ name: l.partner_name, outstanding: Number(r.data?.[0]?.outstanding ?? 0), i_am: l.i_am === "distributor" ? "distributor" : "chemist" });
      }
      return out;
    }),
  ]);
  return { role, today, stock, sales, orders, totals, balances };
}
