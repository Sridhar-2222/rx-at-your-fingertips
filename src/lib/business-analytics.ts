// Business analytics from an uploaded Excel/CSV transactions file (distributors and hospitals).
// Pure logic, runs in the browser only: nothing is uploaded or saved. Every row is validated first;
// rows with problems are left out and listed, so totals are only ever built from checked rows.
type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export const TX_TYPES = [
  "purchase",
  "sale",
  "expense",
  "payment_in",
  "payment_out",
  "return_in",
  "return_out",
] as const;
export type TxType = (typeof TX_TYPES)[number];

export const TX_FIELDS = ["date", "type", "party", "product", "qty", "amount", "cost"] as const;
export type TxField = (typeof TX_FIELDS)[number];
const REQUIRED: TxField[] = ["date", "type", "amount"];

export const ANALYTICS_TEMPLATE_CSV =
  "Date,Type,Party,Product,Qty,Amount,Cost\n" +
  "2026-08-01,purchase,TEST Pharma Agencies,TEST Paracetamol 500,100,2000,\n" +
  "2026-08-03,sale,TEST Medicals,TEST Paracetamol 500,40,1200,800\n" +
  "2026-08-05,payment_in,TEST Medicals,,,1000,\n" +
  "2026-08-07,expense,Rent,,,5000,\n";

/** Header words that map to each field (lower-case, spaces/underscores removed). */
const HEADER_WORDS: Record<TxField, string[]> = {
  date: ["date", "txndate", "billdate", "invoicedate", "voucherdate"],
  type: ["type", "txntype", "vouchertype", "kind"],
  party: ["party", "chemist", "customer", "supplier", "partyname", "account"],
  product: ["product", "item", "productname", "itemname", "medicine"],
  qty: ["qty", "quantity", "units"],
  amount: ["amount", "value", "total", "netamount", "billamount"],
  cost: ["cost", "costamount", "cogs", "purchasecost", "costvalue"],
};

const TYPE_WORDS: Record<string, TxType> = {
  purchase: "purchase",
  purchases: "purchase",
  buy: "purchase",
  sale: "sale",
  sales: "sale",
  supply: "sale",
  sell: "sale",
  expense: "expense",
  expenses: "expense",
  paymentin: "payment_in",
  receipt: "payment_in",
  received: "payment_in",
  collection: "payment_in",
  paymentout: "payment_out",
  payment: "payment_out",
  paid: "payment_out",
  returnin: "return_in",
  salesreturn: "return_in",
  creditnote: "return_in",
  returnout: "return_out",
  purchasereturn: "return_out",
  debitnote: "return_out",
};

const norm = (s: unknown) =>
  String(s ?? "")
    .toLowerCase()
    .replace(/[\s_\-./]/g, "");

export type ColumnMap = Partial<Record<TxField, number>>;

export function guessColumns(headers: unknown[]): ColumnMap {
  const map: ColumnMap = {};
  headers.forEach((h, i) => {
    const n = norm(h);
    for (const f of TX_FIELDS) if (map[f] === undefined && HEADER_WORDS[f].includes(n)) map[f] = i;
  });
  return map;
}

export function missingColumns(map: ColumnMap): TxField[] {
  return REQUIRED.filter((f) => map[f] === undefined);
}

/** Accepts Date objects, YYYY-MM-DD, DD-MM-YYYY and DD/MM/YYYY. Returns YYYY-MM-DD or null. */
export function parseTxDate(v: unknown): string | null {
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? null : v.toISOString().slice(0, 10);
  const s = String(v ?? "").trim();
  let y: number, m: number, d: number;
  let r = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
  if (r) [y, m, d] = [Number(r[1]), Number(r[2]), Number(r[3])];
  else if ((r = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(s)))
    [d, m, y] = [Number(r[1]), Number(r[2]), Number(r[3])];
  else return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  if (y < 2000 || y > 2100) return null;
  return dt.toISOString().slice(0, 10);
}

/** Plain numbers, with optional ₹ and Indian commas. Empty → null; anything else that is not a number → NaN. */
export function parseAmount(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : Number.NaN;
  const s = String(v ?? "")
    .replace(/₹|rs\.?|inr|,/gi, "")
    .trim();
  if (s === "") return null;
  return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : Number.NaN;
}

export type Tx = {
  row: number;
  date: string;
  type: TxType;
  party: string;
  product: string;
  qty: number | null;
  amount: number;
  cost: number | null;
};
export type TxProblemReason = "date" | "type" | "amount" | "qty" | "cost" | "duplicate";
export type TxProblem = { row: number; reason: TxProblemReason };

export const txProblemText: Record<TxProblemReason, T> = {
  date: p("Date missing or not a real date", "తేదీ లేదు లేదా సరైన తేదీ కాదు"),
  type: p("Type not recognised", "రకం గుర్తించబడలేదు"),
  amount: p("Amount missing, negative or not a number", "మొత్తం లేదు, నెగటివ్ లేదా సంఖ్య కాదు"),
  qty: p("Quantity is negative or not a number", "పరిమాణం నెగటివ్ లేదా సంఖ్య కాదు"),
  cost: p("Cost is negative or not a number", "ఖర్చు నెగటివ్ లేదా సంఖ్య కాదు"),
  duplicate: p(
    "Exact duplicate of an earlier row (left out)",
    "ముందు వరుసకు పూర్తి నకిలీ (వదిలేశాం)",
  ),
};

const cell = (row: unknown[], i: number | undefined) => (i === undefined ? undefined : row[i]);

/** Validates every data row (row numbers are 1-based file rows, header = row 1). */
export function validateTransactions(rows: unknown[][], map: ColumnMap, headerRow = true) {
  const ok: Tx[] = [];
  const problems: TxProblem[] = [];
  const seen = new Set<string>();
  rows.forEach((row, i) => {
    if (headerRow && i === 0) return;
    if (row.every((c) => String(c ?? "").trim() === "")) return;
    const rowNo = i + 1;
    const date = parseTxDate(cell(row, map.date));
    if (!date) return void problems.push({ row: rowNo, reason: "date" });
    const type = TYPE_WORDS[norm(cell(row, map.type))];
    if (!type) return void problems.push({ row: rowNo, reason: "type" });
    const amount = parseAmount(cell(row, map.amount));
    if (amount === null || Number.isNaN(amount) || amount < 0)
      return void problems.push({ row: rowNo, reason: "amount" });
    const qty = parseAmount(cell(row, map.qty));
    if (qty !== null && (Number.isNaN(qty) || qty < 0))
      return void problems.push({ row: rowNo, reason: "qty" });
    const cost = parseAmount(cell(row, map.cost));
    if (cost !== null && (Number.isNaN(cost) || cost < 0))
      return void problems.push({ row: rowNo, reason: "cost" });
    const party = String(cell(row, map.party) ?? "").trim();
    const product = String(cell(row, map.product) ?? "").trim();
    const key = [date, type, party.toLowerCase(), product.toLowerCase(), qty, amount, cost].join(
      "|",
    );
    if (seen.has(key)) return void problems.push({ row: rowNo, reason: "duplicate" });
    seen.add(key);
    ok.push({ row: rowNo, date, type, party, product, qty, amount, cost });
  });
  return { ok, problems };
}

// ---------- Periods ----------
export type PeriodKey = "3m" | "6m" | "12m" | "custom";
export type Period = { from: string; to: string };

/** 3/6/12 months ending on `end` (inclusive): e.g. 3m ending 2026-10-31 starts 2026-08-01. */
export function monthsPeriod(end: string, months: number): Period {
  const [y = 0, m = 1, d = 1] = end.split("-").map(Number);
  const start = new Date(Date.UTC(y, m - 1 - months, d + 1));
  return { from: start.toISOString().slice(0, 10), to: end };
}

export function latestDate(txs: Tx[]): string | null {
  return txs.reduce<string | null>((max, t) => (max === null || t.date > max ? t.date : max), null);
}

export function resolvePeriod(key: PeriodKey, txs: Tx[], custom: Partial<Period>): Period | null {
  if (key === "custom") {
    const from = custom.from && parseTxDate(custom.from);
    const to = custom.to && parseTxDate(custom.to);
    return from && to && from <= to ? { from, to } : null;
  }
  const end = latestDate(txs);
  return end ? monthsPeriod(end, key === "3m" ? 3 : key === "6m" ? 6 : 12) : null;
}

// ---------- Report ----------
const r2 = (n: number) => Math.round(n * 100) / 100;

export type PartyLine = {
  party: string;
  sales: number;
  qty: number;
  returns: number;
  received: number;
  outstanding: number;
};
export type ProductLine = {
  product: string;
  purchasedQty: number;
  soldQty: number;
  net: number;
  salesValue: number;
};

export type Report = {
  period: Period;
  rows: number;
  purchases: number;
  sales: number;
  salesReturns: number;
  purchaseReturns: number;
  expenses: number;
  /** Sales − returns − cost of goods sold. "cost" basis needs a cost on every sale row; otherwise "estimate" uses purchases. */
  grossProfit: number;
  grossBasis: "cost" | "estimate";
  /** Only when the person confirms the expense data for the period is complete. */
  netProfit: number | null;
  chemists: PartyLine[];
  products: ProductLine[];
  outstandingTotal: number;
  /** Cost of goods sold ÷ average stock value; null until opening and closing stock values are given. */
  stockTurnover: number | null;
};

export type ReportOptions = {
  expensesComplete: boolean;
  openingStock?: number | null;
  closingStock?: number | null;
};

export function buildReport(all: Tx[], period: Period, opt: ReportOptions): Report {
  const txs = all.filter((t) => t.date >= period.from && t.date <= period.to);
  const sum = (type: TxType) =>
    r2(txs.filter((t) => t.type === type).reduce((s, t) => s + t.amount, 0));
  const purchases = sum("purchase");
  const sales = sum("sale");
  const salesReturns = sum("return_in");
  const purchaseReturns = sum("return_out");
  const expenses = sum("expense");
  const saleRows = txs.filter((t) => t.type === "sale");
  const costKnown = saleRows.length > 0 && saleRows.every((t) => t.cost !== null);
  const cogs = costKnown
    ? r2(saleRows.reduce((s, t) => s + (t.cost ?? 0), 0))
    : r2(purchases - purchaseReturns);
  const grossProfit = r2(sales - salesReturns - cogs);
  const netProfit = opt.expensesComplete ? r2(grossProfit - expenses) : null;

  const parties = new Map<string, PartyLine>();
  const party = (name: string) => {
    const key = name || "—";
    let line = parties.get(key);
    if (!line)
      parties.set(
        key,
        (line = { party: key, sales: 0, qty: 0, returns: 0, received: 0, outstanding: 0 }),
      );
    return line;
  };
  for (const t of txs) {
    if (t.type === "sale") {
      const l = party(t.party);
      l.sales += t.amount;
      l.qty += t.qty ?? 0;
    } else if (t.type === "return_in") party(t.party).returns += t.amount;
    else if (t.type === "payment_in") party(t.party).received += t.amount;
  }
  const chemists = [...parties.values()]
    .map((l) => ({
      ...l,
      sales: r2(l.sales),
      qty: r2(l.qty),
      returns: r2(l.returns),
      received: r2(l.received),
      outstanding: r2(l.sales - l.returns - l.received),
    }))
    .sort((a, b) => b.sales - a.sales || a.party.localeCompare(b.party));

  const prods = new Map<string, ProductLine>();
  for (const t of txs) {
    if (!t.product || (t.type !== "purchase" && t.type !== "sale")) continue;
    const key = t.product;
    let l = prods.get(key);
    if (!l)
      prods.set(key, (l = { product: key, purchasedQty: 0, soldQty: 0, net: 0, salesValue: 0 }));
    if (t.type === "purchase") l.purchasedQty += t.qty ?? 0;
    else {
      l.soldQty += t.qty ?? 0;
      l.salesValue += t.amount;
    }
  }
  const products = [...prods.values()]
    .map((l) => ({
      ...l,
      purchasedQty: r2(l.purchasedQty),
      soldQty: r2(l.soldQty),
      net: r2(l.purchasedQty - l.soldQty),
      salesValue: r2(l.salesValue),
    }))
    .sort((a, b) => b.soldQty - a.soldQty || a.product.localeCompare(b.product));

  const open = opt.openingStock ?? null;
  const close = opt.closingStock ?? null;
  const avg = open !== null && close !== null ? (open + close) / 2 : null;
  const stockTurnover = avg && avg > 0 ? r2(cogs / avg) : null;

  return {
    period,
    rows: txs.length,
    purchases,
    sales,
    salesReturns,
    purchaseReturns,
    expenses,
    grossProfit,
    grossBasis: costKnown ? "cost" : "estimate",
    netProfit,
    chemists,
    products,
    outstandingTotal: r2(chemists.reduce((s, l) => s + Math.max(0, l.outstanding), 0)),
    stockTurnover,
  };
}

export const inr = (n: number) =>
  `${n < 0 ? "−" : ""}₹${Math.abs(n).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export const baUi = {
  title: p("Business analytics", "వ్యాపార విశ్లేషణ"),
  intro: p(
    "Upload an Excel (.xlsx) or CSV file of your transactions. The file is read on this phone only; nothing is uploaded or saved.",
    "మీ లావాదేవీల Excel (.xlsx) లేదా CSV ఫైల్ అప్‌లోడ్ చేయండి. ఫైల్ ఈ ఫోన్‌లోనే చదవబడుతుంది; ఏదీ అప్‌లోడ్ లేదా సేవ్ కాదు.",
  ),
  template: p("Download template (CSV)", "టెంప్లేట్ డౌన్‌లోడ్ (CSV)"),
  typesHelp: p(
    "Type column: purchase, sale, expense, payment_in, payment_out, return_in, return_out.",
    "రకం కాలమ్: purchase, sale, expense, payment_in, payment_out, return_in, return_out.",
  ),
  chooseFile: p("Choose file", "ఫైల్ ఎంచుకోండి"),
  readFailed: p(
    "Could not read this file. Use .xlsx or .csv.",
    "ఈ ఫైల్ చదవలేకపోయాం. .xlsx లేదా .csv వాడండి.",
  ),
  missing: p("These columns were not found:", "ఈ కాలమ్‌లు కనిపించలేదు:"),
  column: p("Column for", "దీనికి కాలమ్"),
  none: p("— none —", "— ఏదీ కాదు —"),
  rowsOk: p("rows checked and used", "వరుసలు తనిఖీ చేసి వాడాం"),
  rowsBad: p("rows with problems (left out)", "సమస్య ఉన్న వరుసలు (వదిలేశాం)"),
  row: p("Row", "వరుస"),
  period: p("Period", "కాలం"),
  m3: p("3 months", "3 నెలలు"),
  m6: p("6 months", "6 నెలలు"),
  m12: p("12 months", "12 నెలలు"),
  custom: p("Custom dates", "ఎంపిక తేదీలు"),
  from: p("From", "నుండి"),
  to: p("To", "వరకు"),
  periodNote: p(
    "3/6/12 months end on the last date in your file.",
    "3/6/12 నెలలు మీ ఫైల్‌లోని చివరి తేదీతో ముగుస్తాయి.",
  ),
  badRange: p("Choose a valid From and To date.", "సరైన నుండి, వరకు తేదీలు ఎంచుకోండి."),
  purchases: p("Purchases", "కొనుగోళ్లు"),
  sales: p("Sales", "అమ్మకాలు"),
  returns: p("Sales returns", "అమ్మకాల రిటర్నులు"),
  expenses: p("Expenses", "ఖర్చులు"),
  gross: p("Gross profit", "స్థూల లాభం"),
  grossCost: p(
    "Sales − returns − cost of goods sold (from Cost column)",
    "అమ్మకాలు − రిటర్నులు − అమ్మిన సరుకు ఖర్చు (ఖర్చు కాలమ్)",
  ),
  grossEstimate: p(
    "Estimate: sales − returns − purchases. Add a Cost on every sale row for true gross profit.",
    "అంచనా: అమ్మకాలు − రిటర్నులు − కొనుగోళ్లు. నిజమైన లాభం కోసం ప్రతి అమ్మకం వరుసకు ఖర్చు ఇవ్వండి.",
  ),
  net: p("Net profit", "నికర లాభం"),
  expensesComplete: p(
    "My expense rows for this period are complete",
    "ఈ కాలానికి నా ఖర్చుల వరుసలు పూర్తిగా ఉన్నాయి",
  ),
  netHidden: p(
    "Shown only when you confirm the expense data is complete.",
    "ఖర్చుల డేటా పూర్తిగా ఉందని మీరు నిర్ధారిస్తేనే చూపిస్తాం.",
  ),
  outstanding: p("Outstanding from parties", "పార్టీల నుండి బాకీ"),
  turnover: p("Stock turnover", "స్టాక్ టర్నోవర్"),
  opening: p("Opening stock value (₹)", "ప్రారంభ స్టాక్ విలువ (₹)"),
  closing: p("Closing stock value (₹)", "ముగింపు స్టాక్ విలువ (₹)"),
  turnoverNeeds: p(
    "Enter opening and closing stock value to see turnover.",
    "టర్నోవర్ కోసం ప్రారంభ, ముగింపు స్టాక్ విలువ ఇవ్వండి.",
  ),
  times: p("times", "సార్లు"),
  partyWise: p("Chemist / party-wise supplies", "కెమిస్ట్ / పార్టీ వారీ సరఫరా"),
  party: p("Party", "పార్టీ"),
  qty: p("Qty", "పరిమాణం"),
  received: p("Received", "అందింది"),
  due: p("Due", "బాకీ"),
  productWise: p("Product-wise movement", "ఉత్పత్తి వారీ కదలిక"),
  product: p("Product", "ఉత్పత్తి"),
  inQty: p("In", "వచ్చింది"),
  outQty: p("Out", "వెళ్ళింది"),
  netQty: p("Net", "నికరం"),
  noRows: p("No checked rows fall in this period.", "ఈ కాలంలో తనిఖీ చేసిన వరుసలు లేవు."),
  notMember: p(
    "Business analytics is for distributor and hospital accounts.",
    "వ్యాపార విశ్లేషణ డిస్ట్రిబ్యూటర్, ఆసుపత్రి ఖాతాల కోసం.",
  ),
};
