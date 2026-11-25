// Daily stock book for chemists whose sales are on paper:
//   Opening + Newly counted + Purchases − Sales ± Corrections = Closing, per product, for any day or date range.
//
// Why this is reliable even with backdated bills: every quantity change after a product is first counted goes
// through record_stock_movement with its own date (moved_on). So for each product
//   counted (the first shelf count) = today's quantity − all recorded changes,
// and the balance on any date is the count plus the changes dated up to that day. Nothing relies on qty_after,
// which reflects the order of typing, not the bill dates.
// A product first counted INSIDE the period shows its count under "Newly counted" (not as opening), so a shop
// that is still photographing its shelves gets honest numbers. A product first counted AFTER the period is left
// out and listed, because the period's stock of it is unknown.
import { istDay } from "./iso-date";

type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export type SbEntry = {
  id: string;
  product_name: string;
  batch: string | null;
  quantity: number;
  mrp: number | null;
  created_at: string;
};
export type SbMove = { id: string; entry_id: string; kind: string; qty: number; moved_on: string };

export type SbRow = {
  entry_id: string;
  name: string;
  batch: string | null;
  opening: number;
  counted: number;
  purchased: number;
  sold: number;
  adjusted: number;
  closing: number;
  closingValuePaise: number | null;
  /** Opening or closing below zero: some sale or count is missing or wrong. */
  check: boolean;
};
export type SbStatement = {
  from: string;
  to: string;
  rows: SbRow[];
  totals: {
    opening: number;
    counted: number;
    purchased: number;
    sold: number;
    adjusted: number;
    closing: number;
    closingValuePaise: number;
    withoutMrp: number;
  };
  /** Products first counted after the period: their stock in the period is unknown. */
  countedLater: string[];
  /** Products with no stock and no change in the period (not listed as rows). */
  idle: number;
};

const r3 = (n: number) => Math.round(n * 1000) / 1000;

export function signed(kind: string, qty: number): number {
  if (kind === "purchase") return qty;
  if (kind === "sale") return -qty;
  if (kind === "adjust") return qty;
  return 0;
}

export function buildStatement(
  entries: SbEntry[],
  moves: SbMove[],
  from: string,
  to: string,
): SbStatement {
  const byEntry = new Map<string, SbMove[]>();
  for (const m of moves) {
    const list = byEntry.get(m.entry_id);
    if (list) list.push(m);
    else byEntry.set(m.entry_id, [m]);
  }
  const rows: SbRow[] = [];
  const countedLater: string[] = [];
  let idle = 0;
  for (const e of entries) {
    const list = byEntry.get(e.id) ?? [];
    const countDay = istDay(e.created_at) ?? from;
    const totalChange = list.reduce((s, m) => s + signed(m.kind, Number(m.qty)), 0);
    const counted = r3(Number(e.quantity) - totalChange);
    if (countDay > to) {
      countedLater.push(e.product_name);
      continue;
    }
    let before = 0,
      purchased = 0,
      sold = 0,
      adjusted = 0;
    for (const m of list) {
      const q = Number(m.qty);
      if (m.moved_on < from) before += signed(m.kind, q);
      else if (m.moved_on <= to) {
        if (m.kind === "purchase") purchased += q;
        else if (m.kind === "sale") sold += q;
        else if (m.kind === "adjust") adjusted += q;
      }
    }
    const countedInPeriod = countDay >= from;
    const opening = r3((countedInPeriod ? 0 : counted) + before);
    const addCount = countedInPeriod ? counted : 0;
    const closing = r3(opening + addCount + purchased - sold + adjusted);
    if (
      opening === 0 &&
      addCount === 0 &&
      purchased === 0 &&
      sold === 0 &&
      adjusted === 0 &&
      closing === 0
    ) {
      idle++;
      continue;
    }
    const mrpPaise = e.mrp != null && Number(e.mrp) > 0 ? Math.round(Number(e.mrp) * 100) : null;
    rows.push({
      entry_id: e.id,
      name: e.product_name,
      batch: e.batch,
      opening,
      counted: r3(addCount),
      purchased: r3(purchased),
      sold: r3(sold),
      adjusted: r3(adjusted),
      closing,
      closingValuePaise: mrpPaise === null ? null : Math.round(Math.max(0, closing) * mrpPaise),
      check: opening < 0 || closing < 0,
    });
  }
  rows.sort((a, b) => a.name.localeCompare(b.name) || (a.batch ?? "").localeCompare(b.batch ?? ""));
  const sum = (k: "opening" | "counted" | "purchased" | "sold" | "adjusted" | "closing") =>
    r3(rows.reduce((s, r) => s + r[k], 0));
  return {
    from,
    to,
    rows,
    totals: {
      opening: sum("opening"),
      counted: sum("counted"),
      purchased: sum("purchased"),
      sold: sum("sold"),
      adjusted: sum("adjusted"),
      closing: sum("closing"),
      closingValuePaise: rows.reduce((s, r) => s + (r.closingValuePaise ?? 0), 0),
      withoutMrp: rows.filter((r) => r.closingValuePaise === null && r.closing > 0).length,
    },
    countedLater: countedLater.sort((a, b) => a.localeCompare(b)),
    idle,
  };
}

/** CSV for Excel / sharing: one row per product plus a total row. */
export function statementCsv(s: SbStatement): string {
  const esc = (v: string | number | null) => {
    let t = v === null ? "" : String(v);
    if (typeof v === "string" && /^[\s\u0000-\u001f]*[=+@-]/u.test(t)) t = "'" + t;
    return /[",\n']/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  const head = [
    "Product",
    "Batch",
    "Opening",
    "Newly counted",
    "Purchases",
    "Sales",
    "Corrections",
    "Closing",
    "Closing value at MRP (Rs)",
  ];
  const lines = s.rows.map((r) =>
    [
      r.name,
      r.batch,
      r.opening,
      r.counted,
      r.purchased,
      r.sold,
      r.adjusted,
      r.closing,
      r.closingValuePaise === null ? null : (r.closingValuePaise / 100).toFixed(2),
    ]
      .map(esc)
      .join(","),
  );
  const t = s.totals;
  lines.push(
    [
      "TOTAL",
      "",
      t.opening,
      t.counted,
      t.purchased,
      t.sold,
      t.adjusted,
      t.closing,
      (t.closingValuePaise / 100).toFixed(2),
    ]
      .map(esc)
      .join(","),
  );
  return `Stock statement ${s.from} to ${s.to}\n${head.join(",")}\n${lines.join("\n")}\n`;
}

export const sbUi = {
  title: p("Daily stock book", "రోజువారీ స్టాక్ పుస్తకం"),
  intro: p(
    "For shops with handwritten bills. Count your shelf once, then add purchases and each day's sales slips. The app keeps the closing stock.",
    "చేతిరాత బిల్లుల షాపుల కోసం. షెల్ఫ్‌ను ఒకసారి లెక్కించండి, తర్వాత కొనుగోళ్లు, ప్రతి రోజు అమ్మకాల చీటీలు చేర్చండి. ముగింపు స్టాక్ యాప్ చూసుకుంటుంది.",
  ),
  formula: p(
    "Opening + Purchases − Sales = Closing",
    "ప్రారంభ స్టాక్ + కొనుగోళ్లు − అమ్మకాలు = ముగింపు స్టాక్",
  ),
  step1: p("1. Opening stock", "1. ప్రారంభ స్టాక్"),
  step1Hint: p(
    "Photograph each product once: name, batch, expiry, MRP, quantity",
    "ప్రతి ఉత్పత్తిని ఒకసారి ఫోటో తీయండి: పేరు, బ్యాచ్, గడువు, MRP, పరిమాణం",
  ),
  step2: p("2. Purchases", "2. కొనుగోళ్లు"),
  step2Hint: p(
    "Photograph each distributor bill and confirm the items",
    "ప్రతి డిస్ట్రిబ్యూటర్ బిల్లు ఫోటో తీసి వస్తువులు నిర్ధారించండి",
  ),
  step3: p("3. Today's sales", "3. ఈరోజు అమ్మకాలు"),
  step3Hint: p(
    "Photograph the handwritten sales slips and confirm the items",
    "చేతిరాత అమ్మకాల చీటీలు ఫోటో తీసి వస్తువులు నిర్ధారించండి",
  ),
  step4: p("4. Stock statement", "4. స్టాక్ స్టేట్‌మెంట్"),
  step4Hint: p(
    "Opening, purchases, sales and closing for each product",
    "ప్రతి ఉత్పత్తికి ప్రారంభ, కొనుగోళ్లు, అమ్మకాలు, ముగింపు",
  ),
  products: p("products counted", "ఉత్పత్తులు లెక్కించారు"),
  today: p("today", "ఈరోజు"),
  entries: p("entries", "నమోదులు"),
  waitingOne: p(
    "bill photographed but not confirmed — it is not in the stock yet",
    "బిల్లు ఫోటో తీశారు కానీ నిర్ధారించలేదు — ఇంకా స్టాక్‌లో లేదు",
  ),
  waiting: p(
    "bills photographed but not confirmed — they are not in the stock yet",
    "బిల్లులు ఫోటో తీశారు కానీ నిర్ధారించలేదు — ఇంకా స్టాక్‌లో లేవు",
  ),
  open: p("Open", "తెరవండి"),
  period: p("Period", "కాలం"),
  dayToday: p("Today", "ఈరోజు"),
  dayYesterday: p("Yesterday", "నిన్న"),
  dayMonth: p("This month", "ఈ నెల"),
  dayCustom: p("Choose dates", "తేదీలు ఎంచుకోండి"),
  from: p("From", "నుండి"),
  to: p("To", "వరకు"),
  badRange: p("Choose a valid From and To date.", "సరైన నుండి, వరకు తేదీలు ఎంచుకోండి."),
  product: p("Product", "ఉత్పత్తి"),
  opening: p("Opening", "ప్రారంభ"),
  counted: p("Counted", "లెక్కించినవి"),
  purchases: p("Purchases", "కొనుగోళ్లు"),
  sales: p("Sales", "అమ్మకాలు"),
  corrections: p("Corrections", "సవరణలు"),
  closing: p("Closing", "ముగింపు"),
  total: p("Total", "మొత్తం"),
  closingValue: p("Closing stock value at MRP", "MRP వద్ద ముగింపు స్టాక్ విలువ"),
  withoutMrp: p(
    "products have no MRP and are not in the value",
    "ఉత్పత్తులకు MRP లేదు, విలువలో లేవు",
  ),
  countedNote: p(
    "“Counted” = shelf count photographed during this period (opening stock still being entered).",
    "“లెక్కించినవి” = ఈ కాలంలో ఫోటో తీసిన షెల్ఫ్ లెక్క (ప్రారంభ స్టాక్ ఇంకా నమోదు అవుతోంది).",
  ),
  countedLater: p(
    "Counted after this period, so not shown:",
    "ఈ కాలం తర్వాత లెక్కించారు, కాబట్టి చూపలేదు:",
  ),
  check: p(
    "Check: stock below zero — a purchase or count may be missing.",
    "చూడండి: స్టాక్ సున్నా కంటే తక్కువ — కొనుగోలు లేదా లెక్క తప్పిపోయి ఉండవచ్చు.",
  ),
  empty: p(
    "No stock recorded yet. Start with step 1.",
    "ఇంకా స్టాక్ నమోదు కాలేదు. 1వ దశతో మొదలుపెట్టండి.",
  ),
  idle: p(
    "products with no stock and no change are hidden",
    "స్టాక్, మార్పు లేని ఉత్పత్తులు దాచబడ్డాయి",
  ),
  download: p("Download (Excel / CSV)", "డౌన్‌లోడ్ (Excel / CSV)"),
  print: p("Print", "ప్రింట్"),
  search: p("Find a product", "ఉత్పత్తిని వెతకండి"),
  notChemist: p("The stock book is for chemist shops.", "స్టాక్ పుస్తకం మెడికల్ షాపుల కోసం."),
  tooMany: p(
    "Too many records to show at once. Choose a shorter period.",
    "ఒకేసారి చూపడానికి చాలా రికార్డులు. చిన్న కాలం ఎంచుకోండి.",
  ),
  changed: p(
    "Records changed while loading. Please try again.",
    "లోడ్ అవుతున్నప్పుడు రికార్డులు మారాయి. మళ్ళీ ప్రయత్నించండి.",
  ),
};
