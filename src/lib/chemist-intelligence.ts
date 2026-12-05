// Optional period summaries, not a bookkeeping ledger. All amounts in integer paise.
export type Summary = { period: string; sales?: number; expenses?: number; cogs?: number; reportedProfit?: number; expenseCategories?: Record<string, number>; salesCategories?: Record<string, number> };
function amount(v: number | undefined): number | null {
  if (v === undefined) return null;
  if (!Number.isSafeInteger(v) || v < 0) throw new Error("Invalid amount");
  return v;
}
export function growth(current: number | undefined, previous: number | undefined): number | null {
  const a=amount(current), b=amount(previous);
  return a === null || b === null || b === 0 ? null : (a-b)/b*100;
}
export function summarize(s: Summary) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(s.period)) throw new Error("Invalid month");
  const sales=amount(s.sales), expenses=amount(s.expenses), cogs=amount(s.cogs);
  if(s.reportedProfit !== undefined && !Number.isSafeInteger(s.reportedProfit)) throw new Error("Invalid reported profit");
  const categories=(values: Record<string,number> | undefined, total: number|null) => Object.entries(values ?? {}).map(([name,value])=>({name,amount:amount(value),share:total !== null && total>0 ? value/total*100:null}));
  const gross=sales !== null && cogs !== null ? sales-cogs:null;
  return {period:s.period,sales,expenses,grossProfit:gross,operatingProfit:gross !== null && expenses !== null ? gross-expenses:null,reportedProfit:s.reportedProfit ?? null,expenseRatio:sales !== null && sales>0 && expenses !== null ? expenses/sales*100:null,expenseCategories:categories(s.expenseCategories,expenses),salesCategories:categories(s.salesCategories,sales)};
}
export function compareMonths(current: Summary, previous: Summary) {
  summarize(current); summarize(previous);
  const index=(p:string)=>Number(p.slice(0,4))*12+Number(p.slice(5));
  const gap=index(current.period)-index(previous.period);
  if(gap!==1 && gap!==12) throw new Error("Compare adjacent months or same month prior year");
  return {basis:gap===1?"MoM":"YoY",salesGrowth:growth(current.sales,previous.sales),expenseGrowth:growth(current.expenses,previous.expenses),expenseCategories:Object.keys(current.expenseCategories??{}).map(name=>({name,growth:growth(current.expenseCategories?.[name],previous.expenseCategories?.[name])})),salesCategories:Object.keys(current.salesCategories??{}).map(name=>({name,growth:growth(current.salesCategories?.[name],previous.salesCategories?.[name])}))};
}
