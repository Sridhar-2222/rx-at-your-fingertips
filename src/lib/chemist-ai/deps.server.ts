// Server-only wiring of the Chemist AI service to the EXISTING backend. Every read uses the signed-in person's own
// Supabase session (userClient: RLS applies); the service role is never used here. Nothing is written.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { DrugBankNotConnected, type DrugBankRecord, type DrugBankStore } from "./drug-bank";
import { RegulationNotConnected, type RegulationRecord, type RegulationStore } from "./regulation";
import type { ShopData } from "./shop";
import type { Jurisdiction } from "./contract";

type Db = SupabaseClient<Database>;
type PgError = { code?: string; message?: string } | null;
/** Minimal query shape for tables that are proposed but not yet in the generated types (supabase/pending). */
type Q = PromiseLike<{ data: unknown[] | null; error: PgError }> & {
  select(c: string): Q; eq(c: string, v: string): Q; in(c: string, v: string[]): Q; ilike(c: string, v: string): Q; or(f: string): Q; limit(n: number): Q;
};
type Loose = { from(table: string): Q };

const MISSING_TABLE = new Set(["PGRST205", "42P01", "PGRST106"]);
const likeSafe = (s: string) => s.replace(/[^\p{L}\p{N} .+-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 60);

function check<T>(r: { data: T | null; error: PgError }): T {
  if (r.error) throw new Error(r.error.code ?? "db_error");
  return (r.data ?? ([] as unknown)) as T;
}

export function shopData(db: Db, userId: string): ShopData {
  return {
    async role(business) {
      const r = await db.from("business_members").select("role").eq("business_id", business).eq("user_id", userId).maybeSingle();
      if (r.error) throw new Error(r.error.code);
      return r.data?.role ?? null;
    },
    async productStock(business, name) {
      return check(await db.rpc("voice_product_stock", { p_business: business, p_name: name.slice(0, 80) }));
    },
    async expirySummary(business) {
      return check(await db.rpc("voice_expiry_summary", { p_business: business }));
    },
    async movementTotals(business, from, to) {
      return check(await db.rpc("voice_movement_totals", { p_business: business, p_from: from, p_to: to }));
    },
    async shortage(business) {
      return check(await db.from("shortage_items").select("product_name,qty,status,note,created_at").eq("business_id", business).order("created_at", { ascending: false }).limit(50));
    },
    async accountEntries(business, from, to) {
      return check(await db.from("shop_account_entries").select("column_key,amount,entry_date,voided_at").eq("business_id", business).gte("entry_date", from).lte("entry_date", to).limit(5000));
    },
    async consentedPatients(business, name) {
      const n = likeSafe(name);
      return check(await db.from("patient_register").select("id,name,age,consent_at").eq("business_id", business).not("consent_at", "is", null).ilike("name", `%${n}%`).limit(5));
    },
    async shopPreorders(business) {
      const rows = check(await db.rpc("list_shop_preorders", { p_business: business }));
      return rows.map((r) => ({ id: r.id, status: r.status, patient_name: r.patient_name, collect_by: r.collect_by, created_at: r.created_at, items: r.items }));
    },
  };
}

const DB_COLS = "id,brand,company,ingredients,composition_key,form,release,pack,mrp,mrp_date,source_url,status,verified_at";

/** drug_bank_records (proposed in supabase/pending, NOT applied). Until it exists every call says "not connected". */
export function drugBankStore(db: Db): DrugBankStore {
  const loose = db as unknown as Loose;
  const run = async (q: Q): Promise<DrugBankRecord[]> => {
    const r = await q;
    if (r.error) { if (MISSING_TABLE.has(r.error.code ?? "")) throw new DrugBankNotConnected(); throw new Error(r.error.code ?? "db_error"); }
    return (r.data ?? []) as DrugBankRecord[];
  };
  return {
    byComposition: (key) => run(loose.from("drug_bank_records").select(DB_COLS).eq("composition_key", key).limit(50)),
    byBrand: (name) => run(loose.from("drug_bank_records").select(DB_COLS).ilike("brand", likeSafe(name)).limit(10)),
  };
}

/** regulation_records (proposed in supabase/pending, NOT applied): owner-verified rules with an official source. */
export function regulationStore(db: Db): RegulationStore {
  const loose = db as unknown as Loose;
  return {
    async search(query: string, jurisdiction: Jurisdiction): Promise<RegulationRecord[]> {
      const word = likeSafe(query).split(" ").filter((w) => w.length >= 4).sort((a, b) => b.length - a.length)[0];
      if (!word) return [];
      let q = loose.from("regulation_records").select("id,jurisdiction,title,rule_text,effective_date,source_url,verified_at").or(`title.ilike.%${word}%,rule_text.ilike.%${word}%`);
      if (jurisdiction !== "unknown") q = q.in("jurisdiction", [jurisdiction, "india"]);
      const r = await q.limit(8);
      if (r.error) { if (MISSING_TABLE.has(r.error.code ?? "")) throw new RegulationNotConnected(); throw new Error(r.error.code ?? "db_error"); }
      return (r.data ?? []) as RegulationRecord[];
    },
  };
}
