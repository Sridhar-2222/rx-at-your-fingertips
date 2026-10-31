// Exact, complete reads. The database may silently cap a response (often at 1000 rows), so a single
// .limit() is never trusted for totals. Every page re-checks the exact count; anything partial,
// changed or duplicated fails loudly instead of producing a smaller total.
export const PAGE_SIZE = 500;
export const MAX_REPORT_ROWS = 20_000;

export type PageErrorCode = "query" | "count_unknown" | "too_many" | "changed" | "duplicate" | "short";
export class PageError extends Error {
  constructor(readonly code: PageErrorCode, readonly source: string) { super(`${source}:${code}`); this.name = "PageError"; }
}
export type PageResult<T> = { data: T[] | null; error: unknown; count: number | null };
/** Fetch rows [from, to] inclusive, ordered by a unique key (id), asking for an exact count. */
export type PageFetcher<T> = (from: number, to: number) => PromiseLike<PageResult<T>>;

export async function fetchAllExact<T extends { id: string | number }>(
  source: string,
  fetchPage: PageFetcher<T>,
  opts: { pageSize?: number; maxRows?: number } = {},
): Promise<T[]> {
  const pageSize = Math.min(opts.pageSize ?? PAGE_SIZE, PAGE_SIZE);
  const maxRows = opts.maxRows ?? MAX_REPORT_ROWS;
  const out: T[] = [];
  const seen = new Set<string>();
  let total: number | null = null;
  let offset = 0;
  for (;;) {
    const res = await fetchPage(offset, offset + pageSize - 1);
    if (res.error) throw new PageError("query", source);
    if (typeof res.count !== "number" || !Number.isSafeInteger(res.count) || res.count < 0) throw new PageError("count_unknown", source);
    if (total === null) {
      total = res.count;
      if (total > maxRows) throw new PageError("too_many", source);
    } else if (res.count !== total) throw new PageError("changed", source);
    const rows = res.data ?? [];
    if (rows.length > pageSize) throw new PageError("changed", source);
    for (const r of rows) {
      const k = String(r?.id ?? "");
      if (!k || seen.has(k)) throw new PageError("duplicate", source);
      seen.add(k);
      out.push(r);
    }
    offset += rows.length;
    if (offset > total) throw new PageError("changed", source);
    if (offset === total) return out;
    // Fewer rows than were counted, and the server returned nothing more: never return a partial set.
    if (rows.length === 0) throw new PageError("short", source);
  }
}
