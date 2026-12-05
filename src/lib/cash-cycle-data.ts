// Reads the two numbers for the cash-cycle view (lib/cash-cycle.ts): stock value and last 30 days of sales.
// Read-only. Uses the member's own access (RLS): shop_stock_entries and the voice_movement_totals function.
import { supabase } from "@/integrations/supabase/client";

const PAGE = 1000;

function shift(day: string, n: number): string {
  const d = new Date(day + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Current stock valued at MRP (quantity × mrp), read in full pages so no rows are missed. */
export async function stockValueAtMrp(business: string): Promise<number> {
  let total = 0;
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from("shop_stock_entries")
      .select("quantity, mrp")
      .eq("business_id", business)
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    for (const r of data ?? []) total += Number(r.quantity ?? 0) * Number(r.mrp ?? 0);
    if (!data || data.length < PAGE) break;
  }
  return Math.round(total * 100) / 100;
}

/** Sales value for the 30 days before today, at the sale rate. */
export async function salesValueLast30(business: string, today: string): Promise<number> {
  const { data, error } = await supabase.rpc("voice_movement_totals", {
    p_business: business,
    p_from: shift(today, -30),
    p_to: shift(today, -1),
  });
  if (error) throw new Error(error.message);
  const sale = (data ?? []).find((r: { kind: string }) => r.kind === "sale");
  return Number(sale?.value ?? 0);
}
