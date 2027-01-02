// Tech Book: the chemist's companion and exception layer (owner product decision, 31 Dec 2026).
// eVitalRx stays the transaction backbone (GST billing, sales, batch deduction, purchase CSV, accounting, statutory
// reports) for shops that use it. Tech Book only keeps papers, checks, shortages, expiry and non-moving stock.
//
// FUTURE eVitalRx INTEGRATION: build it ONLY after verified API / CSV specifications are supplied by the owner.
// Until then nothing here may claim a connection, invent an API, or show an import or reading result.
//
// Phase 1 keeps every record on this phone only (localStorage, key BOOK_KEY; originals in tech-book-files.ts): no table,
// no upload, no AI reading.
// Nothing is filled in by itself: every item, quantity, batch, expiry and price is typed by a person, and seeded
// examples carry demo: true and are shown with a "Demo" mark. Pure rules here; tests in tech-book.test.ts.
export type Pair = { te: string; en: string };
const p = (te: string, en: string): Pair => ({ te, en });

export const BOOK_KEY = "rxf-tech-book-v1";
export const MAX_ROWS = 300;
/** Batches expiring within this many days are listed under Expiry actions. */
export const EXPIRY_DAYS = 90;
/** Stock with no sale for this many days is listed under Non-moving value. */
export const IDLE_DAYS = 60;
export const IDLE_RETURN_DAYS = 90;

export const DOC_TYPES = ["purchase", "sale", "expense", "payment", "review"] as const;
export type DocType = (typeof DOC_TYPES)[number];
export const DOC_STATUSES = ["new", "confirm", "accepted", "mismatch", "return"] as const;
export type DocStatus = (typeof DOC_STATUSES)[number];
export type DocAction = "confirm" | "reject" | "later" | "return";
export const BATCH_ACTIONS = ["review", "return", "transfer", "checked"] as const;
export type BatchAction = (typeof BATCH_ACTIONS)[number];

export type BatchLine = { id: string; item: string; batch: string; expiry: string; qty: number; ratePaise: number | null };
export type TbDoc = {
  id: string; type: DocType; status: DocStatus; at: string; day: string;
  fileName: string; fileKind: "image" | "pdf" | "other" | "none"; thumb?: string; note: string; lines: BatchLine[]; demo?: true;
  /** The original photo or file is on this phone (tech-book-files.ts). Papers saved before 2 Jan 2027 have none. */
  kept?: true;
  /** Rupee amount typed by a person, in paise. Absent = not typed; never estimated. */
  amountPaise?: number;
};
export type Shortage = { id: string; item: string; qty: number; at: string; note: string; demo?: true };
export type Sale = { id: string; item: string; qty: number; batch: string; day: string; customer: string; credit: boolean; demo?: true };
export type Book = {
  v: 1; docs: TbDoc[]; shortages: Shortage[]; sales: Sale[];
  marks: Record<string, BatchAction>; seeded: boolean;
};
export const emptyBook = (): Book => ({ v: 1, docs: [], shortages: [], sales: [], marks: {}, seeded: false });

export const TYPE_NAME: Record<DocType, Pair> = {
  purchase: p("కొనుగోలు బిల్లు", "Purchase bill"),
  sale: p("అమ్మకం స్లిప్", "Sales slip"),
  expense: p("ఖర్చు", "Expense"),
  payment: p("చెల్లింపు", "Payment"),
  review: p("పరిశీలన కావాలి", "Needs review"),
};
export const STATUS_NAME: Record<DocStatus, Pair> = {
  new: p("కొత్తది", "New"),
  confirm: p("నిర్ధారణ కావాలి", "Needs confirmation"),
  accepted: p("అంగీకరించబడింది", "Accepted"),
  mismatch: p("తేడా ఉంది", "Mismatch"),
  return: p("రిటర్న్ డ్రాఫ్ట్", "Return draft"),
};
export const BATCH_ACTION_NAME: Record<BatchAction, Pair> = {
  review: p("పరిశీలించాలి", "Review"),
  return: p("రిటర్న్", "Return"),
  transfer: p("బదిలీ", "Transfer"),
  checked: p("చూశాను", "Mark checked"),
};

export const VIEWS = ["home", "upload", "check", "shortage", "expiry", "idle", "sales"] as const;
export type View = (typeof VIEWS)[number];
export const viewFrom = (x: unknown): View => (VIEWS as readonly string[]).includes(String(x)) ? (x as View) : "home";

/** The six entry points, in the owner's order. */
export const ENTRIES: { id: Exclude<View, "home">; icon: string; name: Pair }[] = [
  { id: "upload", icon: "📤", name: p("పత్రాలు అప్‌లోడ్", "Upload documents") },
  { id: "check", icon: "🧾", name: p("కొనుగోళ్లు చెక్", "Check purchases") },
  { id: "shortage", icon: "🙋", name: p("కౌంటర్ కొరత", "Record counter shortage") },
  { id: "expiry", icon: "⏳", name: p("గడువు చర్యలు", "Expiry actions") },
  { id: "idle", icon: "📦", name: p("కదలని స్టాక్ విలువ", "Non-moving value") },
  { id: "sales", icon: "✍️", name: p("అమ్మకం నమోదు", "Sales capture") },
];
/** Bottom bar: the five most used. Expiry and Non-moving open from Home. */
export const NAV: { id: View; icon: string; name: Pair }[] = [
  { id: "home", icon: "🏠", name: p("హోమ్", "Home") },
  { id: "upload", icon: "📤", name: p("అప్‌లోడ్", "Upload") },
  { id: "check", icon: "🧾", name: p("చెక్", "Check") },
  { id: "shortage", icon: "🙋", name: p("కొరత", "Shortage") },
  { id: "sales", icon: "✍️", name: p("అమ్మకం", "Sales") },
];

export type DayPart = "morning" | "afternoon" | "evening" | "night";
/** The everyday sequence shown on the first screen. */
export const DAY_STEPS: { id: DayPart; time: Pair; work: Pair; view: View }[] = [
  { id: "morning", time: p("ఉదయం", "Morning"), work: p("కొనుగోళ్లు", "Purchases"), view: "upload" },
  { id: "afternoon", time: p("మధ్యాహ్నం", "Afternoon"), work: p("అమ్మకాలు · కొరత", "Sales · shortages"), view: "shortage" },
  { id: "evening", time: p("సాయంత్రం", "Evening"), work: p("చెల్లింపులు", "Payments"), view: "upload" },
  { id: "night", time: p("రాత్రి", "Night"), work: p("సమీక్ష", "Review"), view: "check" },
];

export const UI = {
  title: p("టెక్ బుక్", "Tech Book"),
  back: p("వెనుకకు", "Back"),
  demo: p("డెమో", "Demo"),
  phoneOnly: p("ఈ ఫోన్‌లో మాత్రమే సేవ్ అవుతుంది", "Saved on this phone only"),
  removeDemo: p("డెమో రికార్డులు తీసివేయండి", "Remove demo records"),
  saveFailed: p("సేవ్ కాలేదు. ఫోన్ నిల్వ నిండింది.", "Not saved. This phone's storage is full."),
  // eVitalRx card: status only. No connection exists.
  evTitle: p("eVitalRx కనెక్షన్", "eVitalRx connection"),
  evOff: p("కనెక్ట్ కాలేదు", "Not connected"),
  evImport: p("CSV ఇంపోర్ట్", "Import CSV"),
  evLater: p("తర్వాత కనెక్ట్ చేయండి", "Connect later"),
  evNeed: p("కనెక్షన్ అవసరం. ఏదీ ఇంపోర్ట్ కాలేదు.", "Connection required. Nothing was imported."),
  evLaterNote: p("కనెక్ట్ కాలేదు. బిల్లింగ్ eVitalRx లోనే కొనసాగుతుంది.", "Not connected. Billing continues in eVitalRx itself."),
  camera: p("కెమెరా", "Camera"),
  photo: p("ఫోటో", "Photo"),
  file: p("ఫైల్", "File"),
  docType: p("పత్రం రకం", "Document type"),
  note: p("గమనిక (ఐచ్ఛికం)", "Note (optional)"),
  save: p("సేవ్", "Save"),
  noPaper: p("కాగితం లేకుండా నమోదు", "Record without a paper"),
  amount: p("మొత్తం ₹", "Amount ₹"),
  amountOpt: p("మొత్తం ₹ (ఐచ్ఛికం)", "Amount ₹ (optional)"),
  badAmount: p("మొత్తం సరిగ్గా లేదు. ఉదా: 450 లేదా 450.50", "Check the amount. Example: 450 or 450.50"),
  noAmount: p("మొత్తం లేదు", "without an amount"),
  today: p("ఈ రోజు", "Today"),
  open: p("అసలు బిల్లు చూడండి", "Open original"),
  close: p("మూసివేయి", "Close"),
  gone: p("అసలు ఫైల్ ఈ ఫోన్‌లో లేదు", "The original is not on this phone"),
  sureRemove: p("శాశ్వతంగా తీసివేయాలా?", "Remove for good?"),
  full: p("300 పత్రాలు నిండాయి. పాతవి తీసివేయండి.", "300 documents reached. Remove old ones first."),
  saved: p("సేవ్ అయింది. చెక్ క్యూలో ఉంది.", "Saved. It is in the check queue."),
  change: p("వేరే ఫైల్", "Another file"),
  noPreview: p("ప్రివ్యూ లేదు", "No preview"),
  tooBig: p("ఫైల్ 20 MB కంటే పెద్దది.", "The file is larger than 20 MB."),
  recent: p("ఇటీవలి పత్రాలు", "Recent documents"),
  allDocs: p("అన్ని పత్రాలు", "All documents"),
  purchasesOnly: p("కొనుగోళ్లు", "Purchases"),
  all: p("అన్నీ", "All"),
  none: p("ఇంకా ఏమీ లేదు", "Nothing here yet"),
  confirm: p("నిర్ధారించు", "Confirm"),
  reject: p("తిరస్కరించు", "Reject"),
  later: p("తర్వాత చూడండి", "Check later"),
  returnDraft: p("రిటర్న్ డ్రాఫ్ట్", "Return draft"),
  pickType: p("ముందు రకం ఎంచుకోండి", "Choose the type first"),
  batches: p("బ్యాచ్‌లు", "Batches"),
  addBatch: p("బ్యాచ్ జోడించు", "Add batch"),
  item: p("వస్తువు", "Item"),
  qty: p("పరిమాణం", "Quantity"),
  batch: p("బ్యాచ్", "Batch"),
  expiry: p("గడువు", "Expiry"),
  rate: p("ధర ₹ (ఐచ్ఛికం)", "Rate ₹ (optional)"),
  when: p("తేదీ, సమయం", "Date and time"),
  custNote: p("కస్టమర్ గమనిక (ఐచ్ఛికం)", "Customer note (optional)"),
  notMinMax: p("కస్టమర్ అడిగినది. Min-Max స్టాక్ కొరత వేరు.", "What a customer asked for. Separate from Min-Max stock shortage."),
  add: p("నమోదు", "Record"),
  remove: p("తీసివేయి", "Remove"),
  need: p("వస్తువు, పరిమాణం (1 లేదా ఎక్కువ) కావాలి", "Item and quantity (1 or more) are needed"),
  expired: p("గడువు దాటింది", "Expired"),
  daysLeft: p("రోజులు మిగిలాయి", "days left"),
  fromPurchases: p("అంగీకరించిన కొనుగోలు బిల్లుల బ్యాచ్‌ల నుండి, 90 రోజుల లోపు", "From batches on accepted purchase bills, within 90 days"),
  idleRule: p("60 రోజులు అమ్మకం లేని స్టాక్ · 90 దాటితే రిటర్న్/బదిలీ", "No sale for 60 days · past 90, return or transfer"),
  daysNoSale: p("రోజులుగా అమ్మకం లేదు", "days without a sale"),
  noRate: p("ధర నమోదు కాలేదు", "rate not recorded"),
  bought: p("కొన్నది", "bought"),
  sold: p("అమ్మినది", "sold"),
  sugReview: p("పరిశీలించండి", "Review"),
  sugReturn: p("రిటర్న్ లేదా బదిలీ", "Return or transfer"),
  manual: p("మాన్యువల్ అమ్మకం నమోదు (ఫాల్‌బ్యాక్)", "Manual sales capture (fallback)"),
  notBilling: p("ఇది eVitalRx బిల్లింగ్ కాదు. బిల్ లేదు, స్టాక్ తగ్గదు.", "This is not eVitalRx billing. No bill is made and no stock is deducted."),
  saleDay: p("అమ్మిన తేదీ", "Sale date"),
  customer: p("కస్టమర్ (ఐచ్ఛికం)", "Customer (optional)"),
  credit: p("అప్పు", "Credit"),
  emergency: p("అత్యవసర వైద్యం: 108 కి కాల్ చేయండి.", "Medical emergency: call 108."),
} as const;

// ---- dates (India time) ----
const IST_MS = 330 * 60 * 1000;
export const istDay = (d: Date) => new Date(d.getTime() + IST_MS).toISOString().slice(0, 10);
export const istHour = (d: Date) => new Date(d.getTime() + IST_MS).getUTCHours();
export const validDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + "T00:00:00Z")) && new Date(s + "T00:00:00Z").toISOString().slice(0, 10) === s;
/** Whole days from a to b (b later = positive). */
export const dayDiff = (a: string, b: string) => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400000);
export const addDays = (day: string, n: number) => new Date(Date.parse(day + "T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);
export const dayPart = (d: Date): DayPart => { const h = istHour(d); return h >= 5 && h < 12 ? "morning" : h >= 12 && h < 17 ? "afternoon" : h >= 17 && h < 20 ? "evening" : "night"; };
/** Value for an <input type="datetime-local"> in India time. */
export const istLocalInput = (d: Date) => new Date(d.getTime() + IST_MS).toISOString().slice(0, 16);
export const fromIstLocalInput = (s: string): string | null => { const t = Date.parse(s + ":00Z"); return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s) && !Number.isNaN(t) ? new Date(t - IST_MS).toISOString() : null; };

// ---- typed values ----
export const clean = (s: string, max = 80) => s.replace(/\s+/g, " ").trim().slice(0, max);
/** Whole number 1..100000, else null. Never guessed. */
export const qtyFrom = (s: string): number | null => { const t = s.trim(); if (!/^\d{1,6}$/.test(t)) return null; const n = Number(t); return n >= 1 && n <= 100000 ? n : null; };
/** "45", "45.5", "45.50" rupees to paise; empty or unclear = null. */
export const paiseFrom = (s: string): number | null => { const m = /^(\d{1,7})(?:\.(\d{1,2}))?$/.exec(s.trim()); return m ? Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0") || 0) : null; };
export const rupees = (paise: number) => "₹" + (paise / 100).toFixed(2);
const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9\u0C00-\u0C7F]+/g, "");

// ---- documents ----
export const fileKindOf = (type: string, name: string): TbDoc["fileKind"] =>
  type.startsWith("image/") ? "image" : type === "application/pdf" || /\.pdf$/i.test(name) ? "pdf" : "other";
/** A chosen type starts as New; "Needs review" starts as Needs confirmation. */
export const startStatus = (type: DocType): DocStatus => (type === "review" ? "confirm" : "new");
/** What an action does to a document. null = not allowed (the screen says why). */
export function nextStatus(doc: Pick<TbDoc, "type" | "status">, action: DocAction): DocStatus | null {
  if (action === "confirm") return doc.type === "review" ? null : "accepted";
  if (action === "reject") return "mismatch";
  if (action === "later") return "confirm";
  return doc.type === "purchase" ? "return" : null;
}
export const inPurchaseQueue = (d: TbDoc) => d.type === "purchase" || d.type === "review";
export const statusCounts = (docs: TbDoc[]) => {
  const c: Record<DocStatus, number> = { new: 0, confirm: 0, accepted: 0, mismatch: 0, return: 0 };
  for (const d of docs) c[d.status] += 1;
  return c;
};

// ---- money: payments and expenses, by the day they were recorded; rejected papers are left out ----
export type DayMoney = { paise: number; noAmount: number };
export function dayMoney(docs: TbDoc[], day: string): Record<"expense" | "payment", DayMoney> {
  const out = { expense: { paise: 0, noAmount: 0 }, payment: { paise: 0, noAmount: 0 } };
  for (const d of docs) {
    if ((d.type !== "expense" && d.type !== "payment") || d.day !== day || d.status === "mismatch") continue;
    if (d.amountPaise === undefined) out[d.type].noAmount += 1; else out[d.type].paise += d.amountPaise;
  }
  return out;
}

// ---- expiry: only batches a person typed on an ACCEPTED purchase bill ----
export type ExpiryRow = { line: BatchLine; docId: string; demo: boolean; daysLeft: number; mark: BatchAction | null };
export function nearExpiry(book: Book, today: string): ExpiryRow[] {
  const out: ExpiryRow[] = [];
  for (const d of book.docs) {
    if (d.type !== "purchase" || d.status !== "accepted") continue;
    for (const line of d.lines) {
      if (!validDay(line.expiry)) continue;
      const daysLeft = dayDiff(today, line.expiry);
      if (daysLeft <= EXPIRY_DAYS) out.push({ line, docId: d.id, demo: !!d.demo, daysLeft, mark: book.marks[line.id] ?? null });
    }
  }
  return out.sort((a, b) => a.daysLeft - b.daysLeft || a.line.item.localeCompare(b.line.item));
}

// ---- non-moving: bought − sold here, days since the last sale typed here (else since the bill) ----
export type IdleRow = { line: BatchLine; demo: boolean; bought: number; sold: number; left: number; days: number; valuePaise: number | null; suggest: "review" | "return" };
export function idleRows(book: Book, today: string): IdleRow[] {
  const out: IdleRow[] = [];
  for (const d of book.docs) {
    if (d.type !== "purchase" || d.status !== "accepted") continue;
    for (const line of d.lines) {
      const same = book.sales.filter((s) => key(s.item) === key(line.item));
      const sold = same.filter((s) => key(s.batch) === key(line.batch)).reduce((n, s) => n + s.qty, 0);
      const left = Math.max(0, line.qty - sold);
      if (left === 0) continue;
      const last = same.map((s) => s.day).filter(validDay).sort().pop() ?? d.day;
      const days = dayDiff(last, today);
      if (days < IDLE_DAYS) continue;
      out.push({ line, demo: !!d.demo, bought: line.qty, sold, left, days, valuePaise: line.ratePaise === null ? null : left * line.ratePaise, suggest: days >= IDLE_RETURN_DAYS ? "return" : "review" });
    }
  }
  return out.sort((a, b) => b.days - a.days);
}
/** Total of the rows that have a rate; rows without one are counted apart, never estimated. */
export const idleTotal = (rows: IdleRow[]) => ({
  paise: rows.reduce((n, r) => n + (r.valuePaise ?? 0), 0),
  noRate: rows.filter((r) => r.valuePaise === null).length,
});

// ---- demo records: fixed, generic names, every one marked demo ----
export function demoBook(now: Date): Pick<Book, "docs" | "shortages" | "sales"> {
  const today = istDay(now);
  const doc = (n: number, status: DocStatus, ago: number, lines: BatchLine[], type: DocType = "purchase"): TbDoc => ({
    id: `demo-doc-${n}`, type, status, at: new Date(now.getTime() - ago * 86400000).toISOString(), day: addDays(today, -ago),
    fileName: `demo-bill-${n}.jpg`, fileKind: "none", note: "", lines, demo: true,
  });
  const line = (n: number, item: string, exp: number, qty: number, ratePaise: number | null): BatchLine =>
    ({ id: `demo-line-${n}`, item, batch: `DEMO-${n}`, expiry: addDays(today, exp), qty, ratePaise });
  return {
    docs: [
      doc(1, "new", 0, []),
      doc(2, "confirm", 1, [], "review"),
      doc(3, "accepted", 100, [line(1, "Demo item A", 20, 10, 4500), line(2, "Demo item B", 75, 6, null)]),
      doc(4, "accepted", 70, [line(3, "Demo item C", 300, 12, 2000)]),
      doc(5, "mismatch", 3, []),
    ],
    shortages: [{ id: "demo-short-1", item: "Demo item D", qty: 2, at: now.toISOString(), note: "", demo: true }],
    sales: [{ id: "demo-sale-1", item: "Demo item A", qty: 2, batch: "DEMO-1", day: addDays(today, -95), customer: "", credit: false, demo: true }],
  };
}
export const withDemo = (book: Book, now: Date): Book => {
  if (book.seeded) return book;
  const d = demoBook(now);
  return { ...book, seeded: true, docs: [...d.docs, ...book.docs], shortages: [...d.shortages, ...book.shortages], sales: [...d.sales, ...book.sales] };
};
export const withoutDemo = (book: Book): Book => {
  const docs = book.docs.filter((d) => !d.demo);
  const lineIds = new Set(docs.flatMap((d) => d.lines.map((l) => l.id)));
  return { ...book, seeded: true, docs, shortages: book.shortages.filter((s) => !s.demo), sales: book.sales.filter((s) => !s.demo),
    marks: Object.fromEntries(Object.entries(book.marks).filter(([id]) => lineIds.has(id))) };
};
export const hasDemo = (book: Book) => book.docs.some((d) => d.demo) || book.shortages.some((s) => s.demo) || book.sales.some((s) => s.demo);

// ---- storage text ----
export function parseBook(text: string | null): Book {
  if (!text) return emptyBook();
  try {
    const x = JSON.parse(text) as Partial<Book> | null;
    if (!x || x.v !== 1 || !Array.isArray(x.docs) || !Array.isArray(x.shortages) || !Array.isArray(x.sales)) return emptyBook();
    return { v: 1, docs: x.docs, shortages: x.shortages, sales: x.sales, marks: x.marks && typeof x.marks === "object" ? x.marks : {}, seeded: x.seeded === true };
  } catch { return emptyBook(); }
}
