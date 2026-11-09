export type SaleStock = { id: string; product_name: string; batch: string | null; quantity: number };
export type SaleLine = { entry_id: string; quantity: string; rate: string };
const p = (en: string, te: string) => ({ en, te });
export const saleUi = {
  search: p('Search medicine or batch', 'మందు లేదా బ్యాచ్ వెతకండి'),
  choose: p('Choose stock item', 'స్టాక్ వస్తువు ఎంచుకోండి'),
  none: p('No matching stock. Try another name or batch.', 'సరిపోయే స్టాక్ లేదు. మరో పేరు లేదా బ్యాచ్ వెతకండి.'),
  empty: p('Add your opening stock before recording sales.', 'అమ్మకాలు నమోదు చేసే ముందు ప్రారంభ స్టాక్ చేర్చండి.'),
  total: p('Sales slip total', 'అమ్మకాల స్లిప్ మొత్తం'),
  incomplete: p('Enter quantity and rate on every line to see the total.', 'మొత్తం చూడటానికి ప్రతి వరుసలో పరిమాణం, ధర నింపండి.'),
  rate: p('Enter a valid rate (up to two decimal places) on every line.', 'ప్రతి వరుసలో సరైన ధర నింపండి (రెండు దశాంశాల వరకు).'),
  amount: p('Check quantities and rates; the total must be a valid amount.', 'పరిమాణాలు, ధరలు తనిఖీ చేయండి; మొత్తం సరైనదిగా ఉండాలి.'),
  stock: p('Sale quantity exceeds available stock. Check all lines for the same batch.', 'అమ్మకం పరిమాణం ఉన్న స్టాక్ కంటే ఎక్కువ. అదే బ్యాచ్ ఉన్న అన్ని వరుసలు తనిఖీ చేయండి.'),
  missing: p('Choose an available stock item on every line.', 'ప్రతి వరుసలో అందుబాటులో ఉన్న స్టాక్ వస్తువు ఎంచుకోండి.'),
  record: p('Confirm sale & reduce stock', 'అమ్మకం నిర్ధారించి స్టాక్ తగ్గించండి'),
  saved: p('Sale recorded. Stock updated.', 'అమ్మకం నమోదైంది. స్టాక్ నవీకరించబడింది.'),
  pending: p('Sale not recorded yet. Check the details below.', 'అమ్మకం ఇంకా నమోదు కాలేదు. క్రింద వివరాలు తనిఖీ చేయండి.'),
  steps: p('Bill photo → Enter items → Check total → Confirm sale', 'బిల్లు ఫోటో → వస్తువులు నమోదు → మొత్తం తనిఖీ → అమ్మకం నిర్ధారణ'),
};
export function matchingSaleStock(rows: SaleStock[], query: string): SaleStock[] {
  const words = query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  return rows.filter(r => words.every(w => `${r.product_name} ${r.batch ?? ''}`.toLocaleLowerCase().includes(w)));
}
function ratePaise(rate: string): number | null {
  if (!/^\d+(\.\d{1,2})?$/.test(rate.trim())) return null;
  const value = Math.round(Number(rate) * 100);
  return Number.isSafeInteger(value) && value >= 0 ? value : null;
}
export function saleTotalPaise(lines: SaleLine[]): number | null {
  if (!lines.length) return null;
  let total = 0;
  for (const line of lines) {
    const qty = Number(line.quantity), rate = ratePaise(line.rate);
    if (!line.entry_id || !Number.isFinite(qty) || qty <= 0 || rate === null) return null;
    const amount = Math.round(qty * rate);
    total += amount;
    if (!Number.isSafeInteger(amount) || !Number.isSafeInteger(total)) return null;
  }
  return total;
}
export function saleEntryIssues(lines: SaleLine[], rows: SaleStock[]) {
  const issues: Array<{ en: string; te: string }> = [];
  const quantities = new Map<string, number>();
  if (lines.some(l => !rows.some(r => r.id === l.entry_id))) issues.push(saleUi.missing);
  if (lines.some(l => ratePaise(l.rate) === null)) issues.push(saleUi.rate);
  for (const l of lines) quantities.set(l.entry_id, (quantities.get(l.entry_id) ?? 0) + Number(l.quantity));
  if (rows.some(r => (quantities.get(r.id) ?? 0) > Number(r.quantity) + 1e-9)) issues.push(saleUi.stock);
  if (saleTotalPaise(lines) === null && !issues.length) issues.push(saleUi.amount);
  return issues;
}
