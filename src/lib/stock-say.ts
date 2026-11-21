// Stock moves in one sentence (owner, 21 Nov 2026: "make everything automated, simplified, page by page").
// "Sold Dolo 650 2, Pan 40 1" → each spoken name is matched to one stock row; rules only, no AI.
import type { SpokenLine } from "./spoken-list";

export type StockRow = { id: string; product_name: string; batch: string | null; quantity: number };
export type Matched = { line: SpokenLine; row: StockRow | null };

// Words people say around the list that are not part of a medicine name.
const FILLER = /\b(sold|sell|sale|sales|bought|buy|purchase|purchased|received|today|strips?|tabs?|tablets?|nos?|pcs?|pieces?)\b|అమ్మాను|అమ్మకం|అమ్మిన|కొన్నాను|కొనుగోలు|వచ్చాయి|ఈరోజు|స్ట్రిప్స్?|బిళ్ళలు/giu;

export const norm = (s: string) =>
  s.toLowerCase().replace(FILLER, " ").replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim().replace(/\s+/g, " ");

/** How well a spoken name fits a product name: 0 = not at all. Every spoken word must start a product word. */
export function fit(said: string, product: string): number {
  const a = norm(said).split(" ").filter(Boolean);
  const b = norm(product).split(" ").filter(Boolean);
  if (!a.length || !b.length) return 0;
  let score = 0;
  for (const w of a) {
    const hit = b.find((x) => x === w) ? 3 : b.find((x) => x.startsWith(w) || (w.length >= 4 && w.startsWith(x))) ? 2 : 0;
    if (!hit) return 0;
    score += hit;
  }
  return score + (norm(product).startsWith(a[0]!) ? 2 : 0);
}

/**
 * Picks the stock row for each spoken line. Best fit wins; on a tie, a sale takes the row with most stock (it can
 * cover the quantity), a purchase the row with least. No fit → row null, shown as "not found".
 */
export function matchLines(lines: SpokenLine[], rows: StockRow[], kind: "sale" | "purchase"): Matched[] {
  return lines.map((line) => {
    let best: StockRow | null = null, bestScore = 0;
    for (const r of rows) {
      const s = fit(line.name, r.product_name);
      if (!s) continue;
      const better = s > bestScore || (s === bestScore && best != null &&
        (kind === "sale" ? r.quantity > best.quantity : r.quantity < best.quantity));
      if (better) { best = r; bestScore = s; }
    }
    return { line, row: best };
  });
}
