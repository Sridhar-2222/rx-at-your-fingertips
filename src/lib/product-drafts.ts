import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { fetchAllExact } from "./paginate";

/** The review screen and background reader must see the same complete, scoped queue. */
export function loadProductDrafts(client: Pick<SupabaseClient<Database>, "from">, business: string, user: string) {
  return fetchAllExact("product photo drafts", (from, to) => client
    .from("chemist_capture_drafts")
    .select("id, photos, details, created_at", { count: "exact" })
    .eq("business_id", business).eq("operation", "product").eq("created_by", user).eq("status", "draft")
    .order("created_at", { ascending: true }).order("id", { ascending: true }).range(from, to));
}
