import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { fetchAllExact } from "./paginate";
import { needsReminderStamp, type OpenPurchase } from "./special-drugs";
import { todayIst } from "./iso-date";
export type WatchItem = Database["public"]["Tables"]["special_watch_items"]["Row"];
export type WatchPurchase = Database["public"]["Tables"]["special_watch_purchases"]["Row"];
export async function loadWatchItems(biz: string) {
  return fetchAllExact("special-watch-items", (from, to) => supabase.from("special_watch_items").select("*", { count: "exact" }).eq("business_id", biz).order("id").range(from, to));
}
export async function loadOpenPurchases(biz: string): Promise<OpenPurchase[]> {
  const rows = await fetchAllExact("special-watch-open", async (from, to) => {
    const res = await supabase.from("special_watch_open").select("*", { count: "exact" }).eq("business_id", biz).order("id").range(from, to);
    const data = res.data?.map((row) => {
      if (!row.id || row.business_id !== biz || !row.product_name || !row.bought_on || row.qty_bought === null || row.qty_billed === null || row.qty_returned === null || row.qty_unaccounted === null) throw new Error("invalid_open_row");
      return { ...row, id: row.id, business_id: biz, product_name: row.product_name, category: row.category ?? "other", bought_on: row.bought_on, qty_bought: row.qty_bought, qty_billed: row.qty_billed, qty_returned: row.qty_returned, qty_unaccounted: row.qty_unaccounted };
    }) ?? null;
    return { data, error: res.error, count: res.count };
  });
  return rows;
}
export async function loadWatchPurchases(biz: string) {
  return fetchAllExact("special-watch-purchases", (from, to) => supabase.from("special_watch_purchases").select("*", { count: "exact" }).eq("business_id", biz).order("id").range(from, to));
}
/** Compare-and-set timestamps prevent two phones overwriting the same day's reminder marker. */
export async function stampReminders(rows: readonly OpenPurchase[], biz: string, now = Date.now()) {
  const today = `${todayIst(now)}T00:00:00+05:30`;
  for (const row of rows) {
    if (!needsReminderStamp(row.last_reminded_at, now)) continue;
    let query = supabase.from("special_watch_purchases").update({ last_reminded_at: new Date(now).toISOString() }).eq("business_id", biz).eq("id", row.id).eq("status", "open");
    query = row.last_reminded_at ? query.eq("last_reminded_at", row.last_reminded_at).lt("last_reminded_at", today) : query.is("last_reminded_at", null);
    const { error } = await query; if (error) throw error;
  }
}