// Cash-cycle view (owner, 4 Dec 2026): how many days the shop's stock takes to turn into cash, and whether the
// distributor's credit days cover it. Pure logic; the numbers come from lib/cash-cycle-data.ts.
// Both stock and sales are valued at the selling price (MRP / sale rate), so the day count is a consistent
// estimate, not an audited cost figure. Turnover keeps the shop alive; this shows whether the cash comes back in time.

export type CashCycleInput = {
  stockValue: number;   // rupees: current stock valued at MRP
  salesValue: number;   // rupees: sales over the period at the sale rate
  days: number;         // length of the period in days (normally 30)
  creditDays: number;   // distributor credit days (the bill's due period)
};

export type CashCycle = {
  stockDays: number;    // days of sales the current stock covers
  creditDays: number;
  gapDays: number;      // stockDays - creditDays: positive = stock is still unsold when the bill is due
  level: "ok" | "watch" | "risk";
};

/** Stock days and the gap to credit days. null when there were no sales to measure against. */
export function cashCycle(i: CashCycleInput): CashCycle | null {
  if (!(i.days > 0) || !(i.salesValue > 0) || !Number.isFinite(i.stockValue) || i.stockValue < 0) return null;
  const perDay = i.salesValue / i.days;
  const stockDays = Math.round((i.stockValue / perDay) * 10) / 10;
  const gapDays = Math.round((stockDays - i.creditDays) * 10) / 10;
  const level: CashCycle["level"] = gapDays <= 0 ? "ok" : gapDays <= 10 ? "watch" : "risk";
  return { stockDays, creditDays: i.creditDays, gapDays, level };
}

/** Plain-language line for the owner (Telugu or English). Never a medical statement. */
export function cashCycleText(c: CashCycle, lang: "te" | "en"): string {
  const d = Math.round(c.stockDays);
  if (lang === "te") {
    if (c.level === "ok") return `స్టాక్ సుమారు ${d} రోజుల్లో అమ్ముడవుతోంది. క్రెడిట్ ${c.creditDays} రోజులు – సరిపోతుంది. డబ్బు సమయానికి వస్తుంది.`;
    if (c.level === "watch") return `స్టాక్ ${d} రోజులు పడుతోంది, క్రెడిట్ ${c.creditDays}. బిల్లు గడువుకు ముందే అమ్మేలా కొన్ని వస్తువులు చూడండి.`;
    return `స్టాక్ ${d} రోజులు పడుతోంది, క్రెడిట్ ${c.creditDays} మాత్రమే. బిల్లు గడువుకు ముందు డబ్బు రాదు. కొనుగోలు తగ్గించండి, నిలిచిన స్టాక్‌ను అమ్మండి లేదా డిస్ట్రిబ్యూటర్‌తో క్రెడిట్ గురించి మాట్లాడండి.`;
  }
  if (c.level === "ok") return `Stock sells in about ${d} days. Your credit is ${c.creditDays} days, which covers it. Cash comes back on time.`;
  if (c.level === "watch") return `Stock takes about ${d} days, your credit is ${c.creditDays}. Sell some of the slow items before the bill is due.`;
  return `Stock takes about ${d} days, but your credit is only ${c.creditDays}. Cash will come after the bill is due. Buy less, sell the slow stock, or talk to the distributor about credit days.`;
}
