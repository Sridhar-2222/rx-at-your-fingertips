// Purchase-only signals: never infer actual stock or sales.
export type PurchaseLine = { invoiceId: string; lineId: string; productKey: string; date: string; quantity: number; freeQuantity: number; netCost: number };
export function purchaseSignals(lines: PurchaseLine[], asOf: string) {
  const now = Date.parse(asOf);
  if (!Number.isFinite(now)) throw new Error("Invalid report date");
  const groups = new Map<string, PurchaseLine[]>();
  const seen = new Set<string>();
  for (const line of lines) {
    const date = Date.parse(line.date);
    if (!line.invoiceId || !line.lineId || !line.productKey || !Number.isFinite(date) || date > now || !Number.isFinite(line.quantity) || line.quantity <= 0 || !Number.isFinite(line.freeQuantity) || line.freeQuantity < 0 || !Number.isFinite(line.netCost) || line.netCost < 0) throw new Error("Invalid purchase line");
    const key = JSON.stringify([line.invoiceId,line.lineId]);
    if (seen.has(key)) throw new Error("Duplicate purchase line");
    seen.add(key);
    const rows = groups.get(line.productKey) ?? [];
    rows.push(line); groups.set(line.productKey, rows);
  }
  return [...groups.entries()].map(([productKey, rows]) => {
    rows.sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
    const last = rows[rows.length-1]!;
    const first = rows[0]!;
    const units = rows.reduce((s,r)=>s+r.quantity+r.freeQuantity,0);
    const spend = rows.reduce((s,r)=>s+r.netCost,0);
    const daysSincePurchase = Math.floor((now-Date.parse(last.date))/86400000);
    const invoiceCount = new Set(rows.map(r=>r.invoiceId)).size;
    const firstCost = first.netCost/(first.quantity+first.freeQuantity);
    const lastCost = last.netCost/(last.quantity+last.freeQuantity);
    const rateChangePct = rows.length>1 && firstCost>0 ? (lastCost/firstCost-1)*100 : null;
    const flags: string[] = [];
    if (invoiceCount>=3) flags.push("repeat_purchase_check");
    if (daysSincePurchase>=60) flags.push("older_purchase_check");
    if (rateChangePct!==null && rateChangePct>=10) flags.push("unit_cost_increase");
    const previous = rows.slice(0,-1);
    if(previous.length>=2 && last.quantity+last.freeQuantity >= 2*previous.reduce((s,r)=>s+r.quantity+r.freeQuantity,0)/previous.length) flags.push("unusual_purchase_quantity");
    return {productKey,units,spend,invoiceCount,daysSincePurchase,rateChangePct,flags,actualStock:null,actualSales:null};
  });
}
