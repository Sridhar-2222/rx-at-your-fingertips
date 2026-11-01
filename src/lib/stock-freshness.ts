/** Policy is source-configurable per deployment; these defaults are not live-stock guarantees. */
export type StockFreshnessPolicy = { freshMs: number; needsUpdateMs: number; futureToleranceMs: number };
export const STOCK_FRESHNESS_WINDOWS = {
  freshMs: 12 * 60 * 60 * 1000,
  needsUpdateMs: 24 * 60 * 60 * 1000,
  futureToleranceMs: 5 * 60 * 1000,
} as const satisfies StockFreshnessPolicy;

export type StockFreshness = "fresh" | "needs_update" | "stale";

export function classifyStockFreshness(
  reportedAt: string | null | undefined,
  now = Date.now(),
  policy: StockFreshnessPolicy = STOCK_FRESHNESS_WINDOWS,
): StockFreshness {
  if (!reportedAt) return "stale";
  const reportedMs = Date.parse(reportedAt);
  if (!Number.isFinite(reportedMs) || reportedMs > now + policy.futureToleranceMs) {
    return "stale";
  }

  const age = Math.max(0, now - reportedMs);
  if (age <= policy.freshMs) return "fresh";
  if (age <= policy.needsUpdateMs) return "needs_update";
  return "stale";
}

/** Defense in depth: never render an exact count unless the per-link mode is explicitly exact. */
export function visibleReportedQuantity(mode: string, availableQty: number | null): number | null {
  return mode === "exact" ? availableQty : null;
}

export function formatStockTimestamp(value: string | null | undefined): string | null {
  if (!value || !Number.isFinite(Date.parse(value))) return null;
  return new Date(value).toLocaleString();
}
