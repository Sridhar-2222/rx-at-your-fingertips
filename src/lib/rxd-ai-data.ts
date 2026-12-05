// Rx Desk AI data: always as the signed-in person (RLS + the checked rxd_* functions of
// supabase/migrations/20261205100000_rxd_shop_ai.sql). New tables are not in the generated types yet, so a loosely typed
// client is used here only. Until that migration is applied every call throws SetupMissing and the screens say so.
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { fetchAllExact } from "./paginate";
import { isSetupMissing, SetupMissing } from "./rx-desk-data";
import type { Ingredient, LibraryProduct, OwnerRule, RuleKind, RuleParams, SpokenProduct, StockEntry } from "./rxd-ai";

const db = () => supabase as unknown as SupabaseClient;
const fail = (e: { message: string; code?: string }) => (isSetupMissing(e) || /rxd_(products|owner_rules|patient_purchases|questions|feature|my_features|composition)/.test(e.message) && /does not exist|could not find/i.test(e.message) ? new SetupMissing() : new Error(e.message));
async function call<R>(fn: string, args: Record<string, unknown>): Promise<R> {
  const { data, error } = await db().rpc(fn, args);
  if (error) throw fail(error);
  return data as R;
}
export const aiError = (e: unknown) => {
  if (e instanceof SetupMissing || isSetupMissing(e)) return "setup_missing";
  const m = e instanceof Error ? e.message : String(e);
  return m.match(/(not_allowed|confirm_needed|composition_incomplete|bad_input|bad_rule|too_many|no_consent|bad_date|bad_entry|bad_product|bad_state|unknown_feature|no_previous|not_found)/)?.[1] ?? "error";
};

export const today = () => new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10); // India date
export const shiftDay = (d: string, n: number) => { const x = new Date(d + "T00:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };

// ---------- feature flags ----------
/** Keys switched on for this shop; null while the migration is not applied (screens then show "not switched on yet"). */
export async function loadMyFeatures(business: string): Promise<Set<string> | null> {
  try {
    const rows = await call<{ key: string }[]>("rxd_my_features", { p_business: business });
    return new Set((rows ?? []).map((r) => r.key));
  } catch (e) {
    if (e instanceof SetupMissing) return null;
    throw e;
  }
}

// ---------- stock + product library ----------
const STOCK_COLS = "id, product_name, quantity, mrp, batch, expiry_date, bin, verified_at";
export async function loadStock(business: string): Promise<StockEntry[]> {
  return fetchAllExact<StockEntry>("rxd-stock", (a, b) => supabase.from("shop_stock_entries").select(STOCK_COLS, { count: "exact" }).eq("business_id", business).order("id").range(a, b) as never);
}
const PRODUCT_COLS = "id, stock_entry_id, product_name, manufacturer, form, route, release, ingredients, composition_key, purchase_price_paise, mrp_paise, rack, distributor, source, composition_verified, verified_at";
export async function loadLibrary(business: string): Promise<LibraryProduct[]> {
  try {
    return await fetchAllExact<LibraryProduct>("rxd-products", (a, b) => db().from("rxd_products").select(PRODUCT_COLS, { count: "exact" }).eq("business_id", business).order("id").range(a, b) as never);
  } catch (e) {
    const m = e instanceof Error ? e.message : "";
    if (/rxd-products:query/.test(m)) throw new SetupMissing();
    throw e;
  }
}
export type ProductInput = Partial<{
  product_name: string; manufacturer: string | null; form: string | null; route: string | null; release: string | null; ingredients: Ingredient[];
  purchase_price_paise: number | null; mrp_paise: number | null; rack: string | null; distributor: string | null; source: string; stock_entry_id: string | null;
}>;
export const saveProduct = (business: string, id: string | null, p: ProductInput) => call<string>("rxd_save_product", { p_business: business, p_id: id, p });
export const verifyProduct = (id: string) => call<string>("rxd_verify_product", { p_id: id, p_checked: true });

/** Shared verified brand → composition facts (no shop data). A suggestion only: the person checks the pack before saving. */
export async function libraryLookup(brand: string) {
  const key = brand.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  if (key.length < 2) return [];
  const { data, error } = await db().from("rxd_composition_library").select("brand, manufacturer, form, route, release, ingredients, composition_key, confirmations")
    .ilike("brand_key", `${key.replace(/[%_]/g, "")}%`).order("confirmations", { ascending: false }).limit(5);
  if (error) throw fail(error);
  return (data ?? []) as { brand: string; manufacturer: string | null; form: string | null; route: string | null; release: string | null; ingredients: Ingredient[]; composition_key: string; confirmations: number }[];
}

/** Voice/typed product → a stock row (not yet physically checked) + a library row linked to it. */
export async function addSpokenProduct(business: string, sp: SpokenProduct): Promise<string> {
  const ins = await supabase.from("shop_stock_entries").insert({
    business_id: business, product_name: sp.name, quantity: sp.qty ?? 0, bin: sp.rack, mrp: sp.mrp, batch: sp.batch, expiry_date: sp.expiry,
  }).select("id").single();
  if (ins.error) throw new Error(ins.error.message);
  try {
    await saveProduct(business, null, { product_name: sp.name, rack: sp.rack, mrp_paise: sp.mrp != null ? Math.round(sp.mrp * 100) : null, source: "voice", stock_entry_id: ins.data.id });
  } catch (e) {
    if (!(e instanceof SetupMissing)) throw e; // stock is saved either way; the library joins once switched on
  }
  return ins.data.id as string;
}

// ---------- owner rules ----------
export async function loadRules(business: string): Promise<OwnerRule[]> {
  const { data, error } = await db().from("rxd_owner_rules").select("id, kind, text, params, active, created_at, revoked_at").eq("business_id", business).order("created_at", { ascending: false }).limit(300);
  if (error) throw fail(error);
  return (data ?? []) as OwnerRule[];
}
export const saveRule = (business: string, id: string | null, kind: RuleKind, text: string, params: RuleParams) =>
  call<string>("rxd_save_rule", { p_business: business, p_id: id, p_kind: kind, p_text: text, p_params: params });
export const revokeRule = (id: string) => call<string>("rxd_revoke_rule", { p_id: id });

// ---------- patients ----------
export type PatientRow = { id: string; name: string | null; phone: string | null; age: number | null; consent_at: string | null };
export async function findPatients(business: string, q: string): Promise<PatientRow[]> {
  let query = db().from("patient_register").select("id, name, phone, age, consent_at").eq("business_id", business).order("updated_at", { ascending: false }).limit(20);
  const s = q.trim().replace(/[%_,()]/g, "");
  if (s) query = /^\d{3,}$/.test(s) ? query.ilike("phone", `%${s}%`) : query.ilike("name", `%${s}%`);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as PatientRow[];
}
export type PatientPurchase = { id: string; product_name: string; qty: number; unit: string | null; sold_on: string; note: string | null; stock_entry_id: string | null; rxd_product_id: string | null };
export async function loadPatientPurchases(business: string, patient: string): Promise<PatientPurchase[]> {
  const { data, error } = await db().from("rxd_patient_purchases").select("id, product_name, qty, unit, sold_on, note, stock_entry_id, rxd_product_id")
    .eq("business_id", business).eq("patient_id", patient).order("sold_on", { ascending: false }).limit(500);
  if (error) throw fail(error);
  return (data ?? []) as PatientPurchase[];
}
export const addPatientPurchase = (business: string, patient: string, product: string, qty: number, unit: string | null, soldOn: string, productId: string | null, entry: string | null, note: string) =>
  call<string>("rxd_add_patient_purchase", { p_business: business, p_patient: patient, p_product: product, p_qty: qty, p_unit: unit, p_sold_on: soldOn, p_product_id: productId, p_entry: entry, p_note: note });
export const deletePatientPurchase = (id: string) => call<string>("rxd_delete_patient_purchase", { p_id: id });

// ---------- staff questions ----------
export type Question = { id: string; text: string; status: "open" | "answered"; answer: string | null; created_at: string; asked_by: string };
export async function loadQuestions(business: string): Promise<Question[]> {
  const { data, error } = await db().from("rxd_questions").select("id, text, status, answer, created_at, asked_by").eq("business_id", business).order("created_at", { ascending: false }).limit(100);
  if (error) throw fail(error);
  return (data ?? []) as Question[];
}
export const askOwner = (business: string, text: string) => call<string>("rxd_ask_owner", { p_business: business, p_text: text });
export const answerQuestion = (id: string, answer: string) => call<string>("rxd_answer_question", { p_id: id, p_answer: answer });

// ---------- feature requests + flags ----------
export type FeatureRequest = {
  id: string; business_id: string; text: string; lang: string; status: string; existing_matches: string[]; problem: string | null; spec: string | null;
  team_note: string | null; feature_key: string | null; history: { status: string; at: string; note?: string | null }[]; rating: number | null; feedback: string | null; created_at: string; updated_at: string;
};
const FR_COLS = "id, business_id, text, lang, status, existing_matches, problem, spec, team_note, feature_key, history, rating, feedback, created_at, updated_at";
export async function loadRequests(business: string | null): Promise<FeatureRequest[]> {
  let q = db().from("rxd_feature_requests").select(FR_COLS).order("updated_at", { ascending: false }).limit(200);
  if (business) q = q.eq("business_id", business);
  const { data, error } = await q;
  if (error) throw fail(error);
  return (data ?? []) as FeatureRequest[];
}
export const requestFeature = (business: string, text: string, lang: string, matches: string[]) => call<string>("rxd_request_feature", { p_business: business, p_text: text, p_lang: lang, p_matches: matches });
export const featureFeedback = (id: string, rating: number, text: string) => call<string>("rxd_feature_feedback", { p_id: id, p_rating: rating, p_text: text });
export const featureStep = (id: string, status: string, note: string, problem: string, spec: string, key: string) =>
  call<string>("rxd_feature_step", { p_id: id, p_status: status, p_note: note, p_problem: problem, p_spec: spec, p_feature_key: key });

export type FeatureFlag = { key: string; title: string; scope: "universal" | "selected"; enabled: boolean; version: number; prev_version: number | null; note: string | null };
export async function loadFlags() {
  const [f, g] = await Promise.all([
    db().from("rxd_features").select("key, title, scope, enabled, version, prev_version, note").order("key"),
    db().from("rxd_feature_grants").select("feature_key, target_kind, target, enabled, version"),
  ]);
  if (f.error) throw fail(f.error);
  if (g.error) throw fail(g.error);
  return { flags: (f.data ?? []) as FeatureFlag[], grants: (g.data ?? []) as { feature_key: string; target_kind: string; target: string; enabled: boolean; version: number | null }[] };
}
export const setFlag = (key: string, title: string, scope: string, enabled: boolean, note: string, newVersion: boolean) =>
  call<number>("rxd_set_feature", { p_key: key, p_title: title, p_scope: scope, p_enabled: enabled, p_note: note || null, p_new_version: newVersion });
export const rollbackFlag = (key: string) => call<number>("rxd_rollback_feature", { p_key: key });
export const grantFlag = (key: string, business: string, enabled: boolean | null) => call<string>("rxd_grant_feature", { p_key: key, p_kind: "business", p_target: business, p_enabled: enabled, p_version: null });

// ---------- purchase check inputs (each source on its own; a failure is "unknown", never zero) ----------
async function safe<R>(f: () => Promise<R>): Promise<R | null> { try { return await f(); } catch { return null; } }

export async function purchaseInputs(business: string, entryIds: string[], product: string) {
  const t = today();
  const like = `%${product.trim().replace(/[%_,()]/g, "").split(/\s+/)[0] ?? ""}%`;
  const [purchases, sales30, pendingOrders, shortageOpen] = await Promise.all([
    entryIds.length ? safe(async () => {
      const { data, error } = await supabase.from("stock_movements").select("qty, rate, party, moved_on").in("entry_id", entryIds).eq("kind", "purchase").gte("moved_on", shiftDay(t, -180)).order("moved_on", { ascending: false }).limit(100);
      if (error) throw error;
      return (data ?? []).map((r) => ({ qty: Number(r.qty), rate: r.rate == null ? null : Number(r.rate), party: r.party, moved_on: r.moved_on }));
    }) : Promise.resolve([]),
    entryIds.length ? safe(async () => {
      const { data, error } = await supabase.from("stock_movements").select("qty").in("entry_id", entryIds).eq("kind", "sale").gte("moved_on", shiftDay(t, -30)).limit(1000);
      if (error) throw error;
      if ((data ?? []).length >= 1000) throw new Error("too_many"); // would undercount: say unknown instead
      return (data ?? []).reduce((a, r) => a + Math.abs(Number(r.qty)), 0);
    }) : Promise.resolve(null),
    safe(async () => {
      const { data, error } = await supabase.from("order_items").select("id, orders!inner(chemist_id, status)").ilike("product_name", like)
        .eq("orders.chemist_id", business).in("orders.status", ["submitted", "accepted", "part_fulfilled"]).limit(50);
      if (error) throw error;
      return (data ?? []).length;
    }),
    safe(async () => {
      const { count, error } = await supabase.from("shortage_items").select("id", { count: "exact", head: true }).eq("business_id", business).eq("status", "open").ilike("product_name", like);
      if (error) throw error;
      return (count ?? 0) > 0;
    }),
  ]);
  return { purchases: purchases ?? [], purchasesKnown: purchases != null, sales30, pendingOrders, shortageOpen, today: t };
}

export async function watchInputs(business: string) {
  const [rules, stock, library, questions, requests] = await Promise.all([
    safe(() => loadRules(business)), safe(() => loadStock(business)), safe(() => loadLibrary(business)),
    safe(async () => (await loadQuestions(business)).filter((q) => q.status === "open").length),
    safe(async () => (await loadRequests(business)).filter((r) => Date.parse(r.updated_at) > Date.now() - 7 * 86_400_000 && r.status !== "received").length),
  ]);
  return { rules, stock, library, openQuestions: questions, requestsUpdated: requests };
}

/** One checked list line → a stock row (not yet counted) + a library row with what the list said (composition unverified). */
export async function addStockLine(business: string, l: import("./stock-list").StockLine, source: "excel" | "list" | "register"): Promise<void> {
  const ins = await supabase.from("shop_stock_entries").insert({
    business_id: business, product_name: l.name, quantity: l.qty ?? 0, bin: l.rack, mrp: l.mrp, batch: l.batch, expiry_date: l.expiry,
  }).select("id").single();
  if (ins.error) throw new Error(ins.error.message);
  try {
    await saveProduct(business, null, {
      product_name: l.name, rack: l.rack, mrp_paise: l.mrp != null ? Math.round(l.mrp * 100) : null, purchase_price_paise: l.rate != null ? Math.round(l.rate * 100) : null,
      manufacturer: l.manufacturer, distributor: l.distributor, ingredients: l.ingredients, source, stock_entry_id: ins.data.id,
    });
  } catch (e) {
    if (!(e instanceof SetupMissing)) throw e;
  }
}
