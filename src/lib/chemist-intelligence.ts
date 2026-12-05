// Chemist business intelligence (owner job card "CHEMIST AI MASTER RESTRUCTURING", 5 Dec 2026, quadrant 3).
// Starts from ChatGPT/Codex's draft (PR #597, branch chatgpt/chemist-intelligence-core: Summary, growth, summarize,
// compareMonths, and docs/chemist-intelligence-spec.md) and completes it. NOT a bookkeeping ledger: optional figures the
// chemist chooses to give, each module working on its own. All amounts are integer paise.
// Rules: unknown is null, never zero; monthly purchases are NEVER cost of goods sold; computed profit stays apart from
// the reported profit; primary product categories are mutually exclusive (refrigerated is a separate tag, never added);
// daily figures and the monthly total are never added together; nothing missing is made up.

export type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

/** Mutually exclusive primary categories: every rupee of sales is in at most one. */
export const PRIMARY = ["branded", "generic", "surgical", "disposables", "consumer", "other"] as const;
export type Primary = (typeof PRIMARY)[number];
export const PRIMARY_TEXT: Record<Primary, T> = {
  branded: p("Branded", "బ్రాండెడ్"), generic: p("Generic", "జనరిక్"), surgical: p("Surgical", "సర్జికల్"),
  disposables: p("Disposables", "డిస్పోజబుల్స్"), consumer: p("Consumer / FMCG", "కన్స్యూమర్"), other: p("Other", "ఇతరాలు"),
};
export const EXPENSE_CATEGORIES = ["rent", "salaries", "electricity", "transport", "interest", "software", "other"] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
export const EXPENSE_TEXT: Record<ExpenseCategory, T> = {
  rent: p("Rent", "అద్దె"), salaries: p("Salaries", "జీతాలు"), electricity: p("Electricity", "కరెంట్"), transport: p("Transport", "రవాణా"),
  interest: p("Loan interest", "రుణ వడ్డీ"), software: p("Software & phone", "సాఫ్ట్‌వేర్, ఫోన్"), other: p("Other", "ఇతరాలు"),
};

export type Source = "typed" | "voice" | "excel" | "accountant" | "day-book";
export type Summary = {
  period: string; // YYYY-MM
  sales?: number; // net sales for the month
  purchases?: number; // shown on its own; never used as cost of goods sold
  openingStock?: number; // stock value at cost on the 1st
  closingStock?: number; // stock value at cost at month end
  cogs?: number; // cost of goods sold as given by the accountant
  expenses?: number; // operating expenses total (if categories are given and this is not, their sum is used)
  reportedProfit?: number; // profit as the accountant reported it (may be negative)
  expenseCategories?: Record<string, number>;
  salesCategories?: Record<string, number>; // keys from PRIMARY
  categoryCost?: Record<string, number>; // cost of goods sold per primary category (for margin)
  refrigeratedSales?: number; // a tag that overlaps the primary categories; never added to them
  days?: Record<string, number>; // YYYY-MM-DD -> that day's sales
  source?: Source;
  updatedAt?: string;
};

function amount(v: number | undefined): number | null {
  if (v === undefined || v === null) return null;
  if (!Number.isSafeInteger(v) || v < 0) throw new Error("Invalid amount");
  return v;
}

/** % change; null when either side is unknown or the earlier figure is zero (from PR #597). */
export function growth(current: number | undefined | null, previous: number | undefined | null): number | null {
  const a = amount(current ?? undefined), b = amount(previous ?? undefined);
  return a === null || b === null || b === 0 ? null : ((a - b) / b) * 100;
}

const sumOf = (r: Record<string, number> | undefined) => { const v = Object.values(r ?? {}); return v.length ? v.reduce((x, y) => x + (amount(y) ?? 0), 0) : null; };

/** Cost of goods sold: the accountant's figure, else opening + purchases − closing when all three are given. Never purchases alone. */
export function cogsOf(s: Summary): { cogs: number | null; basis: "accountant" | "stock" | null } {
  const given = amount(s.cogs);
  if (given !== null) return { cogs: given, basis: "accountant" };
  const o = amount(s.openingStock), pu = amount(s.purchases), c = amount(s.closingStock);
  if (o === null || pu === null || c === null) return { cogs: null, basis: null };
  const v = o + pu - c;
  return v < 0 ? { cogs: null, basis: null } : { cogs: v, basis: "stock" };
}

export type Need = "sales" | "cogs" | "expenses" | "stock" | "categories";
export const NEED_TEXT: Record<Need, T> = {
  sales: p("month sales", "నెల అమ్మకాలు"),
  cogs: p("cost of goods sold (or opening stock, purchases and closing stock)", "అమ్మిన సరుకు ఖర్చు (లేదా ప్రారంభ స్టాక్, కొనుగోళ్లు, ముగింపు స్టాక్)"),
  expenses: p("operating expenses", "నిర్వహణ ఖర్చులు"),
  stock: p("opening and closing stock value", "ప్రారంభ, ముగింపు స్టాక్ విలువ"),
  categories: p("sales by category", "కేటగిరీ వారీ అమ్మకాలు"),
};

export function summarize(s: Summary) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(s.period)) throw new Error("Invalid month");
  if (s.reportedProfit !== undefined && !Number.isSafeInteger(s.reportedProfit)) throw new Error("Invalid reported profit");
  for (const k of Object.keys(s.salesCategories ?? {})) if (!(PRIMARY as readonly string[]).includes(k)) throw new Error("Unknown category");
  const sales = amount(s.sales), purchases = amount(s.purchases);
  const catExpenses = sumOf(s.expenseCategories);
  const expenses = amount(s.expenses) ?? catExpenses;
  const { cogs, basis } = cogsOf(s);
  const gross = sales !== null && cogs !== null ? sales - cogs : null;
  const operating = gross !== null && expenses !== null ? gross - expenses : null;
  const margin = gross !== null && sales ? (gross / sales) * 100 : null;
  // Break-even sales: the sales at which gross profit just pays the expenses (same margin assumed).
  const breakEven = expenses !== null && margin !== null && margin > 0 ? Math.round(expenses / (margin / 100)) : null;
  const o = amount(s.openingStock), c = amount(s.closingStock);
  const avgStock = o !== null && c !== null ? (o + c) / 2 : null;
  const turns = cogs !== null && avgStock ? cogs / avgStock : null; // times the stock turned this month
  const gmroi = gross !== null && avgStock ? gross / avgStock : null; // gross profit per rupee of stock
  const catTotal = sumOf(s.salesCategories);
  const categories = PRIMARY.filter((k) => s.salesCategories?.[k] !== undefined).map((k) => {
    const v = amount(s.salesCategories![k])!, cost = amount(s.categoryCost?.[k]);
    return { name: k, amount: v, share: sales ? (v / sales) * 100 : null, margin: cost !== null && v > 0 ? ((v - cost) / v) * 100 : null };
  });
  const overlap = catTotal !== null && sales !== null && catTotal > sales; // categories add to more than sales: something counted twice
  const unclassified = catTotal !== null && sales !== null && !overlap ? sales - catTotal : null;
  const refrigerated = amount(s.refrigeratedSales);
  const needs: Record<"gross" | "operating" | "breakEven" | "capital" | "categories", Need[]> = {
    gross: [...(sales === null ? ["sales" as const] : []), ...(cogs === null ? ["cogs" as const] : [])],
    operating: [...(sales === null ? ["sales" as const] : []), ...(cogs === null ? ["cogs" as const] : []), ...(expenses === null ? ["expenses" as const] : [])],
    breakEven: [...(sales === null ? ["sales" as const] : []), ...(cogs === null ? ["cogs" as const] : []), ...(expenses === null ? ["expenses" as const] : [])],
    capital: [...(avgStock === null ? ["stock" as const] : []), ...(cogs === null ? ["cogs" as const] : [])],
    categories: [...(catTotal === null ? ["categories" as const] : []), ...(sales === null ? ["sales" as const] : [])],
  };
  return {
    period: s.period, sales, purchases, expenses, cogs, cogsBasis: basis,
    grossProfit: gross, operatingProfit: operating, grossMargin: margin, breakEvenSales: breakEven,
    reportedProfit: s.reportedProfit ?? null,
    expenseRatio: sales !== null && sales > 0 && expenses !== null ? (expenses / sales) * 100 : null,
    expenseCategories: Object.entries(s.expenseCategories ?? {}).map(([name, value]) => ({ name, amount: amount(value), share: expenses ? (value / expenses) * 100 : null })),
    expenseMismatch: amount(s.expenses) !== null && catExpenses !== null && catExpenses !== s.expenses,
    salesCategories: categories, categoryOverlap: overlap, unclassified,
    refrigerated: refrigerated !== null ? { amount: refrigerated, share: sales ? (refrigerated / sales) * 100 : null, tooBig: sales !== null && refrigerated > sales } : null,
    avgStock, stockTurns: turns, gmroi,
    needs,
  };
}
export type MonthResult = ReturnType<typeof summarize>;

const monthIndex = (period: string) => Number(period.slice(0, 4)) * 12 + Number(period.slice(5));
export const previousMonth = (period: string) => { const i = monthIndex(period) - 1; const y = Math.floor((i - 1) / 12), m = ((i - 1) % 12) + 1; return `${y}-${String(m).padStart(2, "0")}`; };
export const sameMonthLastYear = (period: string) => `${Number(period.slice(0, 4)) - 1}${period.slice(4)}`;

/** Month on month (adjacent) or year on year (same month last year) — from PR #597. */
export function compareMonths(current: Summary, previous: Summary) {
  summarize(current); summarize(previous);
  const gap = monthIndex(current.period) - monthIndex(previous.period);
  if (gap !== 1 && gap !== 12) throw new Error("Compare adjacent months or same month prior year");
  const cur = summarize(current), prev = summarize(previous);
  return {
    basis: gap === 1 ? ("MoM" as const) : ("YoY" as const),
    salesGrowth: growth(current.sales, previous.sales),
    expenseGrowth: growth(cur.expenses, prev.expenses),
    grossGrowth: cur.grossProfit !== null && prev.grossProfit !== null && prev.grossProfit > 0 && cur.grossProfit >= 0 ? growth(cur.grossProfit, prev.grossProfit) : null,
    expenseCategories: Object.keys(current.expenseCategories ?? {}).map((name) => ({ name, growth: growth(current.expenseCategories?.[name], previous.expenseCategories?.[name]) })),
    salesCategories: Object.keys(current.salesCategories ?? {}).map((name) => ({ name, growth: growth(current.salesCategories?.[name], previous.salesCategories?.[name]) })),
  };
}

/** Day-on-day view of one month's day book. The monthly total is compared, never added. */
export function dailyView(s: Summary) {
  const rows = Object.entries(s.days ?? {}).filter(([d]) => d.startsWith(`${s.period}-`)).map(([day, v]) => ({ day, amount: amount(v)! })).sort((a, b) => a.day.localeCompare(b.day));
  if (!rows.length) return null;
  const total = rows.reduce((x, r) => x + r.amount, 0);
  const withChange = rows.map((r, i) => ({ ...r, change: i ? growth(r.amount, rows[i - 1]!.amount) : null }));
  const best = rows.reduce((a, b) => (b.amount > a.amount ? b : a)), worst = rows.reduce((a, b) => (b.amount < a.amount ? b : a));
  const sales = amount(s.sales);
  return { rows: withChange, days: rows.length, total, average: Math.round(total / rows.length), best, worst, monthTotalDiffers: sales !== null && sales !== total };
}

/** Months in order with the headline figures (only what was given). */
export function trend(list: Summary[]) {
  return [...list].sort((a, b) => a.period.localeCompare(b.period)).map((s) => { const r = summarize(s); return { period: s.period, sales: r.sales, expenses: r.expenses, gross: r.grossProfit, operating: r.operatingProfit }; });
}

/** Seasons: average sales per calendar month, only from months that were given; needs at least 6 months. */
export function seasons(list: Summary[]) {
  const by = new Map<number, number[]>();
  for (const s of list) { const v = amount(s.sales); if (v !== null) { const m = Number(s.period.slice(5)); by.set(m, [...(by.get(m) ?? []), v]); } }
  const months = [...by.entries()].map(([month, v]) => ({ month, average: Math.round(v.reduce((a, b) => a + b, 0) / v.length), years: v.length }));
  if (months.length < 6) return null;
  const overall = months.reduce((a, m) => a + m.average, 0) / months.length;
  const ranked = [...months].sort((a, b) => b.average - a.average);
  return { months: months.sort((a, b) => a.month - b.month), overall: Math.round(overall), high: ranked.slice(0, 3).map((m) => m.month), low: ranked.slice(-3).map((m) => m.month) };
}

/** Branch comparison: the same month for each shop the person manages. */
export function branches(list: { shop: string; name: string; summary?: Summary | undefined }[]) {
  return list.map((b) => { const r = b.summary ? summarize(b.summary) : null; return { shop: b.shop, name: b.name, sales: r?.sales ?? null, gross: r?.grossProfit ?? null, operating: r?.operatingProfit ?? null, expenseRatio: r?.expenseRatio ?? null }; });
}

// ── Inputs: typed / spoken rupees, a pasted or Excel month table, a day book.
/** "4.5 lakh", "45,000", "₹ 1,20,000", "నాలుగు లక్షలు" → paise. Uses the shared voice number reader. */
export function rupeesToPaise(rupees: number | null): number | null { return rupees === null || !Number.isFinite(rupees) || rupees < 0 ? null : Math.round(rupees * 100); }

const MONTH_NAMES = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
export function monthFrom(raw: string): string | null {
  const t = raw.trim().toLowerCase();
  let m = /^(\d{4})[-/.](\d{1,2})$/.exec(t);
  if (m) { const mo = Number(m[2]); return mo >= 1 && mo <= 12 ? `${m[1]}-${String(mo).padStart(2, "0")}` : null; }
  m = /^(\d{1,2})[-/.](\d{4})$/.exec(t);
  if (m) { const mo = Number(m[1]); return mo >= 1 && mo <= 12 ? `${m[2]}-${String(mo).padStart(2, "0")}` : null; }
  m = /^([a-z]{3})[a-z]*[\s\-/.']*(\d{2}|\d{4})$/.exec(t);
  if (m) { const mo = MONTH_NAMES.indexOf(m[1]!) + 1; const y = m[2]!.length === 2 ? 2000 + Number(m[2]) : Number(m[2]); return mo ? `${y}-${String(mo).padStart(2, "0")}` : null; }
  return null;
}

const COLUMN_WORDS: [keyof Summary, RegExp][] = [
  ["period", /^(month|period|నెల)$/],
  ["sales", /^(sales|net sales|turnover|అమ్మకాలు)$/],
  ["purchases", /^(purchases?|కొనుగోళ్లు)$/],
  ["cogs", /^(cogs|cost of goods( sold)?|cost of sales)$/],
  ["openingStock", /^(opening( stock)?)$/],
  ["closingStock", /^(closing( stock)?)$/],
  ["expenses", /^(expenses?|operating expenses|ఖర్చులు)$/],
  ["reportedProfit", /^(profit|net profit|reported profit|లాభం)$/],
];
const toNum = (v: unknown): number | null => {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  const t = String(v ?? "").replace(/[₹,\s]/g, "").replace(/^rs\.?/i, "");
  if (!t) return null;
  return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : null;
};

/** A month table from Excel or pasted CSV: first row = headers (month, sales, purchases, cogs, opening, closing, expenses, profit). Rupees in, paise out. */
export function parseMonthTable(rows: unknown[][]): { months: Summary[]; problems: { row: number; reason: "month" | "amount" | "duplicate" }[] } {
  const head = (rows[0] ?? []).map((h) => String(h ?? "").trim().toLowerCase());
  const map = new Map<keyof Summary, number>();
  head.forEach((h, i) => { const hit = COLUMN_WORDS.find(([, re]) => re.test(h)); if (hit && !map.has(hit[0])) map.set(hit[0], i); });
  const months: Summary[] = [], problems: { row: number; reason: "month" | "amount" | "duplicate" }[] = [];
  if (!map.has("period")) return { months, problems: rows.length ? [{ row: 1, reason: "month" }] : [] };
  const seen = new Set<string>();
  rows.slice(1).forEach((r, i) => {
    if (!r.some((c) => String(c ?? "").trim())) return;
    const cell = r[map.get("period")!];
    const period = cell instanceof Date ? `${cell.getFullYear()}-${String(cell.getMonth() + 1).padStart(2, "0")}` : monthFrom(String(cell ?? ""));
    if (!period) { problems.push({ row: i + 2, reason: "month" }); return; }
    if (seen.has(period)) { problems.push({ row: i + 2, reason: "duplicate" }); return; }
    const s: Summary = { period, source: "excel" };
    let bad = false;
    for (const [k, col] of map) {
      if (k === "period") continue;
      const raw = r[col];
      if (raw === undefined || raw === null || String(raw).trim() === "") continue; // missing stays missing
      const n = toNum(raw);
      if (n === null || (k !== "reportedProfit" && n < 0)) { bad = true; continue; }
      (s as Record<string, unknown>)[k] = Math.round(n * 100);
    }
    if (bad) { problems.push({ row: i + 2, reason: "amount" }); return; }
    seen.add(period); months.push(s);
  });
  return { months, problems };
}

/** Pasted text → rows (comma, tab or semicolon separated). */
export const textRows = (text: string): string[][] => {
  const lines = text.split(/\r?\n/);
  // Tabs (copied from Excel) keep Indian grouping like 4,50,000 inside one cell; else semicolons, else commas.
  const sep = lines.some((l) => l.includes("\t")) ? "\t" : lines.some((l) => l.includes(";")) ? ";" : ",";
  return lines.map((l) => l.split(sep).map((c) => c.trim())).filter((r) => r.some(Boolean));
};

/** A sales day book pasted or read back: lines "1 12500", "01/11 12,500", "2026-11-01 12500". Only days of `period`. */
export function parseDayBook(text: string, period: string): { days: Record<string, number>; problems: number[] } {
  const [y, mo] = period.split("-").map(Number) as [number, number];
  const last = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  const days: Record<string, number> = {}, problems: number[] = [];
  text.split(/\r?\n/).forEach((line, i) => {
    const l = line.trim();
    if (!l) return;
    const m = /^(?:(\d{4})-(\d{1,2})-(\d{1,2})|(\d{1,2})(?:[/.-](\d{1,2})(?:[/.-](\d{2,4}))?)?)[\s,:\-–=]+₹?\s*([\d,]+(?:\.\d+)?)\s*$/.exec(l);
    if (!m) { problems.push(i + 1); return; }
    const day = Number(m[3] ?? m[4]), month = m[2] ? Number(m[2]) : m[5] ? Number(m[5]) : mo, year = m[1] ? Number(m[1]) : m[6] ? (m[6].length === 2 ? 2000 + Number(m[6]) : Number(m[6])) : y;
    const v = Number(m[7]!.replace(/,/g, ""));
    if (year !== y || month !== mo || day < 1 || day > last || !Number.isFinite(v)) { problems.push(i + 1); return; }
    const key = `${period}-${String(day).padStart(2, "0")}`;
    if (key in days) { problems.push(i + 1); return; }
    days[key] = Math.round(v * 100);
  });
  return { days, problems };
}

/** Instruction for the person's OWN Meta AI / Gemini with a photo of the day book (the page makes no AI call). */
export const DAY_BOOK_PROMPT = "Read this pharmacy sales day book photo. Reply ONLY with one line per day: day number, a space, that day's total sales in rupees (digits only). Write ? for a day you cannot read. No other words.";

export const rs = (paise: number | null | undefined) => (paise === null || paise === undefined ? "—" : `₹${(paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`);
export const pct = (v: number | null | undefined) => (v === null || v === undefined || !Number.isFinite(v) ? "—" : `${v < 0 ? "−" : ""}${Math.abs(v).toFixed(1)}%`);
/** A change, always signed: +12.0% / −3.5%. */
export const change = (v: number | null | undefined) => (v === null || v === undefined || !Number.isFinite(v) ? "—" : `${v < 0 ? "−" : "+"}${Math.abs(v).toFixed(1)}%`);

/** One spoken or typed sentence → month figures: "sales 4.5 lakh, purchases 3 lakh, expenses 60 thousand" /
 *  "అమ్మకాలు నాలుగు లక్షలు ఖర్చులు అరవై వేలు". `amountIn` is the shared voice number reader (rupees). Unclear parts are left out. */
const SPOKEN_FIELDS: [keyof Summary, RegExp][] = [
  ["openingStock", /opening stock|opening|ప్రారంభ స్టాక్/giu],
  ["closingStock", /closing stock|closing|ముగింపు స్టాక్/giu],
  ["cogs", /cost of goods sold|cost of goods|cogs/giu],
  ["purchases", /purchases|purchase|కొనుగోళ్లు|కొనుగోలు/giu],
  ["expenses", /expenses|expense|ఖర్చులు|ఖర్చు/giu],
  ["reportedProfit", /profit|లాభం/giu],
  ["sales", /sales|sale|turnover|అమ్మకాలు|అమ్మకం/giu],
];
export function parseMoneySentence(text: string, amountIn: (s: string) => number | null): Partial<Summary> {
  const hits: { key: keyof Summary; at: number; end: number }[] = [];
  const taken: [number, number][] = [];
  for (const [key, re] of SPOKEN_FIELDS) {
    for (const m of text.matchAll(re)) {
      const at = m.index ?? 0, end = at + m[0].length;
      if (taken.some(([a, b]) => at < b && end > a)) continue; // "opening stock" is not also "stock…"
      taken.push([at, end]); hits.push({ key, at, end });
      break;
    }
  }
  hits.sort((a, b) => a.at - b.at);
  const out: Partial<Summary> = {};
  hits.forEach((h, i) => {
    const part = text.slice(h.end, hits[i + 1]?.at ?? text.length).replace(/^[\s:=,-]+|[\s,.;]+$/g, "");
    const rupees = part ? amountIn(part) : null;
    const paise = rupeesToPaise(rupees);
    if (paise !== null) (out as Record<string, number>)[h.key] = paise;
  });
  return out;
}
