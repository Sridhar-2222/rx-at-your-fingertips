// Universal customer-assisted billing: pure rules only, no AI or external accounting engine.
// All arguments must come from authorized server reads at integration time.
// Drafts are requests, not sales, stock reservations, or prescriptions.
export type BusinessKind = "pharmacy" | "bakery" | "restaurant" | "hotel" | "retail" | "wholesale";
export type CustomerScope = { businessId: string; customerId: string };
export type RequirementLine = { productId: string; quantity: number };
export type PreviousBill = CustomerScope & {
  id: string;
  status: "final" | "void";
  lines: readonly RequirementLine[];
};
export type CatalogLine = {
  productId: string;
  businessId: string;
  active: boolean;
  available: boolean;
  unitPricePaise: number;
};
export type Draft = CustomerScope & {
  status: "draft";
  sourceBillId?: string;
  lines: RequirementLine[];
};
const MAX_LINES = 100;
function requireId(id: string): void {
  if (typeof id !== "string" || !id.trim() || id.length > 128) throw new Error("invalid_id");
}
function checkScope(scope: CustomerScope): void {
  requireId(scope.businessId);
  requireId(scope.customerId);
}
function checkLines(lines: readonly RequirementLine[]): RequirementLine[] {
  if (lines.length === 0 || lines.length > MAX_LINES) throw new Error("invalid_line_count");
  const seen = new Set<string>();
  return lines.map(({ productId, quantity }) => {
    requireId(productId);
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 100000) {
      throw new Error("invalid_quantity");
    }
    if (seen.has(productId)) throw new Error("duplicate_product");
    seen.add(productId);
    return { productId, quantity };
  });
}
export function newDraft(scope: CustomerScope, lines: readonly RequirementLine[]): Draft {
  checkScope(scope);
  return { businessId: scope.businessId, customerId: scope.customerId, status: "draft", lines: checkLines(lines) };
}
export function repeatBill(scope: CustomerScope, bill: PreviousBill, consent: boolean): Draft {
  checkScope(scope);
  if (!consent) throw new Error("consent_required");
  if (bill.businessId !== scope.businessId || bill.customerId !== scope.customerId) {
    throw new Error("bill_not_accessible");
  }
  requireId(bill.id);
  if (bill.status !== "final") throw new Error("bill_not_final");
  return { ...newDraft(scope, bill.lines), sourceBillId: bill.id };
}
// Current prices only. An unavailable item is unresolved, never silently removed or replaced.
// Quantities are integer base units; weighted items and hotel reservations need category adapters.
export function estimateDraft(draft: Draft, catalog: readonly CatalogLine[]) {
  checkScope(draft);
  const lines = checkLines(draft.lines);
  const byId = new Map<string, CatalogLine>();
  for (const item of catalog) {
    if (item.businessId !== draft.businessId) continue;
    if (byId.has(item.productId)) throw new Error("duplicate_catalog_product");
    byId.set(item.productId, item);
  }
  const quoted = lines.map((line) => {
    const item = byId.get(line.productId);
    if (!item || !item.active || !item.available) {
      return { ...line, status: "needs_review" as const, amountPaise: null };
    }
    if (!Number.isSafeInteger(item.unitPricePaise) || item.unitPricePaise < 0) throw new Error("invalid_price");
    const amountPaise = item.unitPricePaise * line.quantity;
    if (!Number.isSafeInteger(amountPaise)) throw new Error("amount_overflow");
    return { ...line, status: "estimated" as const, amountPaise };
  });
  const subtotalPaise = quoted.reduce((sum, line) => sum + (line.amountPaise ?? 0), 0);
  if (!Number.isSafeInteger(subtotalPaise)) throw new Error("amount_overflow");
  return { lines: quoted, subtotalPaise, complete: quoted.every((line) => line.status === "estimated") };
}
