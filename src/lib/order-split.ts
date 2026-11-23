// Split one shortage list across linked distributors by their uploaded stock (owner, 23 Nov 2026: "segregate these
// products to various distributors and forward them all the orders"). Pure rules; the screen searches each item in
// list_distributor_stock_for_chemist (existing RLS: only active links that share stock) and the person checks the split
// before one tap sends one order per distributor. An item nobody clearly has goes to "not found" — never guessed.

export type SplitItem = { id: string; product_name: string; qty: number };
export type StockHit = { distributor_id: string; product_name: string; has_stock: boolean; reported_at: string | null };
export type SplitPlan = { byDist: Record<string, string[]>; none: string[]; match: Record<string, { dist: string; product: string }> };

export const MIN_SCORE = 0.6;

const words = (s: string) =>
  s.toLowerCase().replace(/\[check\]/g, " ").replace(/(\d)\s*(mg|ml|mcg|gm|g|kg|%)\b/g, "$1").split(/[^a-z0-9.]+/)
    .map((w) => w.replace(/^\.+|\.+$/g, "")).filter(Boolean);
const NOISE = new Set(["tab", "tabs", "tablet", "tablets", "cap", "caps", "capsule", "capsules", "syp", "syr", "syrup", "inj", "strip", "strips", "the", "and"]);

/** Search word for the stock lookup: the first name word of 3+ letters. */
export function searchTerm(name: string): string | null {
  const w = words(name).find((x) => /^[a-z][a-z0-9-]{2,}$/.test(x) && !NOISE.has(x));
  return w ? w.slice(0, 40) : null;
}

/** 0..1: share of the shortage name's words found in the stock name; a strength present on both sides must agree. */
export function matchScore(shortage: string, stock: string): number {
  const a = words(shortage).filter((w) => !NOISE.has(w));
  const b = new Set(words(stock).filter((w) => !NOISE.has(w)));
  if (!a.length || !b.size) return 0;
  const first = a.find((w) => /^[a-z]/.test(w));
  if (!first || ![...b].some((w) => w === first || (first.length >= 4 && w.startsWith(first)))) return 0;
  const numsA = a.filter((w) => /^\d/.test(w)), numsB = [...b].filter((w) => /^\d/.test(w));
  if (numsA.length && numsB.length && !numsA.some((n) => numsB.includes(n))) return 0;
  const hit = a.filter((w) => b.has(w) || (w.length >= 4 && [...b].some((x) => x.startsWith(w)))).length;
  return hit / a.length;
}

/** Best distributor per item: in stock, score ≥ MIN_SCORE; ties go to the distributor that already gets the most items,
 *  then the fresher stock list. */
export function planSplit(items: SplitItem[], hits: Record<string, StockHit[]>, linked: string[]): SplitPlan {
  const ok = new Set(linked);
  const best: Record<string, { dist: string; product: string; score: number; at: number }[]> = {};
  for (const it of items) {
    const byDist = new Map<string, { dist: string; product: string; score: number; at: number }>();
    for (const h of hits[it.id] ?? []) {
      if (!h.has_stock || !ok.has(h.distributor_id)) continue;
      const score = matchScore(it.product_name, h.product_name);
      if (score < MIN_SCORE) continue;
      const at = h.reported_at ? Date.parse(h.reported_at) || 0 : 0;
      const cur = byDist.get(h.distributor_id);
      if (!cur || score > cur.score) byDist.set(h.distributor_id, { dist: h.distributor_id, product: h.product_name, score, at });
    }
    const top = Math.max(0, ...[...byDist.values()].map((c) => c.score));
    best[it.id] = [...byDist.values()].filter((c) => c.score === top);
  }
  const load: Record<string, number> = {};
  for (const c of Object.values(best)) if (c.length === 1) load[c[0]!.dist] = (load[c[0]!.dist] ?? 0) + 1;
  const plan: SplitPlan = { byDist: {}, none: [], match: {} };
  for (const it of items) {
    const c = [...(best[it.id] ?? [])].sort((x, y) => (load[y.dist] ?? 0) - (load[x.dist] ?? 0) || y.at - x.at || x.dist.localeCompare(y.dist))[0];
    if (!c) { plan.none.push(it.id); continue; }
    (plan.byDist[c.dist] ??= []).push(it.id);
    plan.match[it.id] = { dist: c.dist, product: c.product };
  }
  return plan;
}

/** Move one item to another distributor ("" = not found). */
export function moveItem(plan: SplitPlan, id: string, to: string): SplitPlan {
  const byDist: Record<string, string[]> = {};
  for (const [d, ids] of Object.entries(plan.byDist)) { const left = ids.filter((x) => x !== id); if (left.length) byDist[d] = left; }
  const none = plan.none.filter((x) => x !== id);
  if (to) (byDist[to] ??= []).push(id); else none.push(id);
  return { byDist, none, match: plan.match };
}

const p = (en: string, te: string) => ({ en, te });
export const splitUi = {
  split: p("Split by distributor", "డిస్ట్రిబ్యూటర్ల వారీగా విభజించండి"),
  checking: p("Checking distributor stock…", "డిస్ట్రిబ్యూటర్ స్టాక్ చూస్తోంది…"),
  notFound: p("Not in any stock list", "ఏ స్టాక్‌లోనూ లేదు"),
  move: p("Send to", "ఎవరికి"),
  none: p("— not found —", "— దొరకలేదు —"),
  sendAll: p("Send all orders", "అన్ని ఆర్డర్లు పంపండి"),
  sent: p("Sent", "పంపాం"),
  failed: p("Not sent — tap 📤 again", "పంపలేదు — మళ్లీ 📤 నొక్కండి"),
  noLinks: p("Link a distributor first", "ముందు డిస్ట్రిబ్యూటర్‌ను లింక్ చేయండి"),
  nothing: p("No open items", "ఓపెన్ వస్తువులు లేవు"),
  close: p("Close", "మూసివేయండి"),
};
