// Private shop data for Chemist AI (issue #847): billing totals, inventory, shortage, expiry, accounts and authorised
// patient/customer services. READ-ONLY. Every call goes through ShopData, implemented on the server with the signed-in
// person's own Supabase session (RLS) — never the service role. The shop comes from the request and is checked here
// against the person's membership BEFORE any data call; it is never taken from the question text.
// Calculations reuse the existing engines (database voice_* RPCs, shop-accounts.ts) — the AI does no arithmetic.
import { columnTotals, profit, type EntryLike } from "../shop-accounts";
import { NOTES, SOURCE_LABEL, t, type BusinessTool, type Cell, type PatientTool, type Period, type Section } from "./contract";

export type Role = "owner" | "admin" | "member" | "staff" | "pending" | string;

export interface ShopData {
  /** The caller's role in this business, or null when not a member. */
  role(business: string): Promise<Role | null>;
  productStock(business: string, name: string): Promise<{ product_name: string; quantity: number; mrp: number | null; batch: string | null; expiry_date: string | null; bin: string | null; pack: string | null }[]>;
  expirySummary(business: string): Promise<{ segment: string; products: number; pcs: number; mrp_value: number; unknown_value_rows: number; sort_order: number }[]>;
  movementTotals(business: string, from: string, to: string): Promise<{ kind: string; lines: number; pcs: number; value: number; unknown_rate_lines: number }[]>;
  shortage(business: string): Promise<{ product_name: string; qty: number; status: string; note: string | null; created_at: string }[]>;
  accountEntries(business: string, from: string, to: string): Promise<EntryLike[]>;
  consentedPatients(business: string, name: string): Promise<{ id: string; name: string | null; age: number | null; consent_at: string | null }[]>;
  shopPreorders(business: string): Promise<{ id: string; status: string; patient_name: string | null; collect_by: string | null; created_at: string; items: unknown }[]>;
}

const MEMBER_ROLES = new Set(["owner", "admin", "member", "staff"]);
const MONEY_ROLES = new Set(["owner", "admin"]);
/** Who may use which tool. Money totals and accounts: owner/admin only (as on the Money check-up screen). */
export const TOOL_ROLES: Record<BusinessTool | PatientTool, ReadonlySet<string>> = {
  stock: MEMBER_ROLES, expiry: MEMBER_ROLES, shortage: MEMBER_ROLES, sales_totals: MONEY_ROLES, accounts: MONEY_ROLES,
  patient_lookup: MEMBER_ROLES, customer_orders: MEMBER_ROLES,
};

export function allowed(role: Role | null, tool: BusinessTool | PatientTool): boolean {
  return role != null && TOOL_ROLES[tool].has(role);
}

const isUuid = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);

function section(source: "business" | "patient_service", business: string, asOf: string, adapter: string, s: Partial<Section>): Section {
  return {
    source, status: "ok", verified: false, label: SOURCE_LABEL[source], items: [], text: null, citations: [], note: NOTES.shop,
    provenance: { adapter, scope: "shop", as_of: asOf, business_id: business }, ...s,
  };
}

/** Gate shared by business and patient tools. Returns a denial section, or null when the call may go ahead. */
export async function gate(data: ShopData, business: string | null, tool: BusinessTool | PatientTool, source: "business" | "patient_service", asOf: string): Promise<Section | null> {
  if (!business || !isUuid(business)) return section(source, business ?? "", asOf, tool, { status: "denied", note: NOTES.denied });
  let role: Role | null = null;
  try { role = await data.role(business); } catch { role = null; }
  if (!allowed(role, tool)) return section(source, business, asOf, tool, { status: "denied", note: NOTES.denied });
  return null;
}

export async function businessSection(data: ShopData, business: string | null, tool: BusinessTool, subject: string, period: Period, asOf: string): Promise<Section> {
  const denied = await gate(data, business, tool, "business", asOf);
  if (denied) return denied;
  const b = business!;
  const mk = (adapter: string, items: Record<string, Cell>[], extra: Partial<Section> = {}) =>
    section("business", b, asOf, adapter, { items, status: items.length ? "ok" : "missing", verified: items.length > 0, note: items.length ? NOTES.shop : NOTES.missing, ...extra });
  try {
    switch (tool) {
      case "stock": {
        if (subject.length < 2) return mk("voice_product_stock", [], { note: t("Say the product name.", "మందు పేరు చెప్పండి.") });
        const rows = await data.productStock(b, subject);
        return mk("voice_product_stock", rows.slice(0, 10).map((r) => ({ product: r.product_name, quantity: r.quantity, mrp: r.mrp, batch: r.batch, expiry: r.expiry_date, rack: r.bin, pack: r.pack })));
      }
      case "expiry": {
        const rows = await data.expirySummary(b);
        return mk("voice_expiry_summary", [...rows].sort((x, y) => x.sort_order - y.sort_order).map((r) => ({ segment: r.segment, products: r.products, pcs: r.pcs, mrp_value: r.mrp_value, rows_without_value: r.unknown_value_rows })));
      }
      case "sales_totals": {
        const rows = await data.movementTotals(b, period.from, period.to);
        return mk("voice_movement_totals", rows.map((r) => ({ kind: r.kind, lines: r.lines, pcs: r.pcs, value: r.value, lines_without_rate: r.unknown_rate_lines, from: period.from, to: period.to })));
      }
      case "shortage": {
        const rows = await data.shortage(b);
        return mk("shortage_items", rows.filter((r) => r.status !== "done" && r.status !== "closed").slice(0, 30).map((r) => ({ product: r.product_name, qty: r.qty, status: r.status, note: r.note, added: r.created_at.slice(0, 10) })));
      }
      case "accounts": {
        const rows = await data.accountEntries(b, period.from, period.to);
        if (!rows.length) return mk("shop_account_entries", []);
        const totals = columnTotals(rows); // existing engine: rupees, counted in paise, voided rows excluded
        const items: Record<string, Cell>[] = Object.entries(totals).map(([column, rupees]) => ({ column, rupees }));
        items.push({ column: "profit", rupees: profit(totals) });
        return mk("shop_account_entries", items.map((i) => ({ ...i, from: period.from, to: period.to })));
      }
    }
  } catch {
    return section("business", b, asOf, tool, { status: "error", note: NOTES.error });
  }
}

/** Authorised patient/customer services: consented register rows and the shop's own customer orders. Minimum fields only (no phone numbers, no health details). */
export async function patientSection(data: ShopData, business: string | null, tool: PatientTool, subject: string, asOf: string): Promise<Section> {
  const denied = await gate(data, business, tool, "patient_service", asOf);
  if (denied) return denied;
  const b = business!;
  try {
    if (tool === "patient_lookup") {
      if (subject.length < 2) return section("patient_service", b, asOf, "patient_register", { status: "missing", note: t("Say the patient's name.", "రోగి పేరు చెప్పండి.") });
      const rows = (await data.consentedPatients(b, subject)).filter((r) => !!r.consent_at).slice(0, 5);
      return section("patient_service", b, asOf, "patient_register", { status: rows.length ? "ok" : "missing", verified: rows.length > 0, note: rows.length ? NOTES.shop : NOTES.missing, items: rows.map((r) => ({ id: r.id, name: r.name, age: r.age, consent_on: r.consent_at!.slice(0, 10) })) });
    }
    const rows = (await data.shopPreorders(b)).slice(0, 15);
    const needle = subject.toLowerCase();
    const mine = needle.length >= 2 ? rows.filter((r) => (r.patient_name ?? "").toLowerCase().includes(needle)) : rows;
    return section("patient_service", b, asOf, "list_shop_preorders", {
      status: mine.length ? "ok" : "missing", verified: mine.length > 0, note: mine.length ? NOTES.shop : NOTES.missing,
      items: mine.map((r) => ({ id: r.id, customer: r.patient_name, status: r.status, collect_by: r.collect_by, items: Array.isArray(r.items) ? r.items.length : null, created: r.created_at.slice(0, 10) })),
    });
  } catch {
    return section("patient_service", b, asOf, tool, { status: "error", note: NOTES.error });
  }
}
