// Exact recorded-data report. No AI calls or inferred historical shelf balances.
export type Period = { from: string; to: string };
export type PeriodEntry = { id: string; product_name: string; pack: string | null; batch: string | null; bin: string | null; expiry_date: string | null; quantity: number; mrp: number | null };
export type PeriodMove = { id: string; entry_id: string; kind: string; qty: number; rate: number | null; moved_on: string };
export type PeriodBill = { id: string; bill_number: string; grand_total: number; issued_at: string };
export type PeriodItem = { entry: PeriodEntry; purchased: number; sold: number; purchasePaise: number; salePaise: number; missingRates: number };

export const indiaToday = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
function validDay(day: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = new Date(`${day}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day;
}
export function validPeriod(period: Period): boolean {
  return validDay(period.from) && validDay(period.to) && period.from <= period.to;
}
/** Invoice timestamps use Indian shop days, with an exclusive next-day endpoint. */
export function periodBounds(period: Period) {
  if (!validPeriod(period)) throw new Error('invalid_period');
  const start = new Date(`${period.from}T00:00:00+05:30`);
  const end = new Date(`${period.to}T00:00:00+05:30`);
  return { start: start.toISOString(), end: new Date(end.getTime() + 86400000).toISOString() };
}
export const rupees = (paise: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(paise / 100);
const paise = (value: number) => {
  const result = Math.round((value + Number.EPSILON) * 100);
  if (!Number.isSafeInteger(result)) throw new Error('invalid_money');
  return result;
};

/** Fetch all visible rows, or fail instead of silently publishing a truncated total. */
export async function readReportPages<T extends { id: string }>(read: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown; count: number | null }>): Promise<T[]> {
  const rows: T[] = [];
  const seen = new Set<string>();
  let total: number | null = null;
  do {
    const response = await read(rows.length, rows.length + 499);
    if (response.error) throw response.error;
    if (response.count == null || response.count > 100000) throw new Error('report_incomplete');
    if (total != null && response.count !== total) throw new Error('report_changed');
    total = response.count;
    for (const row of response.data ?? []) {
      if (seen.has(row.id)) throw new Error('report_changed');
      seen.add(row.id);
      rows.push(row);
    }
    if (!response.data?.length && rows.length < total) throw new Error('report_incomplete');
    if (rows.length > total) throw new Error('report_changed');
  } while (rows.length < total!);
  return rows;
}

export function summarizePeriod(entries: PeriodEntry[], moves: PeriodMove[], bills: PeriodBill[], period: Period) {
  const bounds = periodBounds(period);
  const items = new Map<string, PeriodItem>(entries.map(entry => [entry.id, { entry, purchased: 0, sold: 0, purchasePaise: 0, salePaise: 0, missingRates: 0 }]));
  let purchasePaise = 0, salePaise = 0, missingRates = 0, unlinkedMoves = 0;
  for (const move of moves) {
    if (move.moved_on < period.from || move.moved_on > period.to || !['purchase', 'sale'].includes(move.kind)) continue;
    if (!Number.isFinite(move.qty) || move.qty < 0) throw new Error('invalid_quantity');
    const item = items.get(move.entry_id);
    if (!item) unlinkedMoves++;
    const hasRate = move.rate != null && Number.isFinite(move.rate) && move.rate >= 0;
    const value = hasRate ? paise(move.qty * move.rate!) : 0;
    if (!hasRate) { missingRates++; if (item) item.missingRates++; }
    if (move.kind === 'purchase') {
      purchasePaise += value;
      if (item) { item.purchased += move.qty; item.purchasePaise += value; }
    } else {
      salePaise += value;
      if (item) { item.sold += move.qty; item.salePaise += value; }
    }
  }
  // Count invoices by their stable row ID, never by bill number or movement lines.
  const uniqueBills = new Map(bills.filter(bill => {
    const issued = Date.parse(bill.issued_at);
    if (!Number.isFinite(issued)) throw new Error('invalid_bill_date');
    return issued >= Date.parse(bounds.start) && issued < Date.parse(bounds.end);
  }).map(bill => [bill.id, bill]));
  let billPaise = 0;
  for (const bill of uniqueBills.values()) {
    if (!Number.isFinite(bill.grand_total) || bill.grand_total < 0) throw new Error('invalid_bill_total');
    billPaise += paise(bill.grand_total);
  }
  const rows = [...items.values()].sort((a, b) => a.entry.product_name.localeCompare(b.entry.product_name));
  return {
    items: rows, bills: [...uniqueBills.values()], billPaise, purchasePaise, salePaise, missingRates, unlinkedMoves,
    movedItems: rows.filter(item => item.purchased > 0 || item.sold > 0).length,
    noRecordedSale: rows.filter(item => item.entry.quantity > 0 && item.sold === 0).length,
  };
}

const p = (en: string, te: string) => ({ en, te });
export const periodUi = {
  title: p('Custom stock report', 'మీకు కావాల్సిన స్టాక్ నివేదిక'),
  from: p('From date', 'ఈ తేదీ నుండి'), to: p('To date', 'ఈ తేదీ వరకు'),
  run: p('Show report', 'నివేదిక చూపించండి'), month: p('This month', 'ఈ నెల'),
  invalid: p('Choose valid dates, with From before or equal to To.', 'సరైన తేదీలు ఎంచుకోండి. ప్రారంభ తేదీ ముగింపు తేదీ కంటే ముందు లేదా సమానంగా ఉండాలి.'),
  failed: p('A complete report could not be loaded. Retry, or choose a shorter period.', 'పూర్తి నివేదిక లోడ్ కాలేదు. మళ్ళీ ప్రయత్నించండి లేదా తక్కువ రోజుల పరిధి ఎంచుకోండి.'),
  bills: p('Distributor invoices', 'డిస్ట్రిబ్యూటర్ బిల్లులు'), billTotal: p('Invoice grand total', 'బిల్లుల మొత్తం'),
  purchaseValue: p('Purchases: recorded line value', 'కొనుగోళ్లు: నమోదైన వస్తువుల విలువ'),
  saleValue: p('Sales: recorded line value', 'అమ్మకాలు: నమోదైన వస్తువుల విలువ'),
  movedItems: p('Stock rows with purchases / sales', 'కొనుగోళ్లు / అమ్మకాలు ఉన్న స్టాక్ వరుసలు'),
  missing: p('Movement rows missing rates (excluded from values)', 'ధర లేని లావాదేవీ వరుసలు (విలువలో కలపలేదు)'),
  source: p('Invoice totals cover linked distributor bills only. Movement values use quantity × recorded rate and may exclude tax/discounts. These two totals are separate; do not add them. Photo-only drafts are not transactions.', 'బిల్లుల మొత్తం లింక్ అయిన డిస్ట్రిబ్యూటర్ బిల్లులకు మాత్రమే. లావాదేవీ విలువ = పరిమాణం × నమోదైన ధర; పన్ను/డిస్కౌంట్ ఉండకపోవచ్చు. ఈ రెండు మొత్తాలు వేరు; కలపవద్దు. ఫోటో డ్రాఫ్ట్‌లు లావాదేవీలు కావు.'),
  current: p('Stock quantity is the current app balance, not the balance at the selected end date or a verified shelf count. Quantities are shown per stock row; different packs are not added together.', 'స్టాక్ పరిమాణం ప్రస్తుతం యాప్‌లో ఉన్న లెక్క; ఎంచుకున్న చివరి తేదీ లెక్క లేదా ధృవీకరించిన షెల్ఫ్ లెక్క కాదు. పరిమాణాలు ప్రతి స్టాక్ వరుసకు వేరు; వేర్వేరు ప్యాక్‌లను కలపలేదు.'),
  item: p('Product / batch / bin', 'ఉత్పత్తి / బ్యాచ్ / బిన్'), stock: p('Current app qty', 'ప్రస్తుత యాప్ పరిమాణం'), purchased: p('Purchased in period', 'ఈ పరిధిలో కొనుగోలు'), sold: p('Sold in period', 'ఈ పరిధిలో అమ్మకం'),
  items: p('Item totals', 'వస్తువుల మొత్తాలు'), empty: p('No recorded stock, movements or distributor bills for this report.', 'ఈ నివేదికకు నమోదైన స్టాక్, లావాదేవీలు లేదా డిస్ట్రిబ్యూటర్ బిల్లులు లేవు.'),
  noSale: p('Stock rows with current balance and no recorded sales in this period:', 'ప్రస్తుతం స్టాక్ ఉండి ఈ పరిధిలో అమ్మకాలు నమోదు కాని వరుసలు:'),
  caution: p('Check shelf counts and missing sales before calling these slow-moving or stopping a reorder.', 'వీటిని నెమ్మదిగా కదిలే స్టాక్‌గా నిర్ణయించే ముందు లేదా మళ్ళీ కొనడం ఆపే ముందు షెల్ఫ్ లెక్కలు, నమోదు కాని అమ్మకాలు తనిఖీ చేయండి.'),
  unlinked: p('Movement rows without a matching current stock row:', 'ప్రస్తుత స్టాక్ వరుసతో సరిపోలని లావాదేవీ వరుసలు:'),
  date: p('Invoice date (India time)', 'బిల్లు తేదీ (భారత సమయం)'), number: p('Bill number', 'బిల్లు సంఖ్య'), total: p('Grand total', 'మొత్తం'),
  none: p('No linked distributor invoices in this period.', 'ఈ పరిధిలో లింక్ అయిన డిస్ట్రిబ్యూటర్ బిల్లులు లేవు.'),
  previous: p('Previous', 'మునుపటి'), next: p('Next', 'తదుపరి'), page: p('Page', 'పేజీ'),
};
