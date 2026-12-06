import { documentUploadUi } from "./document-upload-content";
import { DOCUMENT_TYPES } from "./document-upload";
// Text and pure logic for shortage list, distributor stock import, patient health space and hospital directory.
type T = { en: string; te: string };

export const mUi = {
  // shortages
  shortTitle: { en: "Shortage list", te: "కొరత జాబితా" },
  shortIntro: { en: "Note what is running out. Send open items to a linked distributor as an order.", te: "అయిపోతున్న వాటిని నమోదు చేయండి. ఓపెన్ వస్తువులను లింక్ అయిన డిస్ట్రిబ్యూటర్‌కు ఆర్డర్‌గా పంపండి." },
  medicine: { en: "Medicine name", te: "మందు పేరు" },
  qty: { en: "Quantity", te: "పరిమాణం" },
  note: { en: "Note (optional)", te: "గమనిక (ఐచ్ఛికం)" },
  add: { en: "Add", te: "చేర్చండి" },
  open: { en: "Open", te: "ఓపెన్" },
  ordered: { en: "Ordered", te: "ఆర్డర్ చేశారు" },
  done: { en: "Received", te: "అందింది" },
  markDone: { en: "Mark received", te: "అందినట్లు గుర్తించండి" },
  sendOrder: { en: "Send open items as order", te: "ఓపెన్ వస్తువులను ఆర్డర్‌గా పంపండి" },
  pickDistributor: { en: "Linked distributor", te: "లింక్ అయిన డిస్ట్రిబ్యూటర్" },
  noLinks: { en: "No linked distributor yet. Link one on the Orders page.", te: "ఇంకా లింక్ అయిన డిస్ట్రిబ్యూటర్ లేరు. ఆర్డర్ల పేజీలో లింక్ చేయండి." },
  orderSent: { en: "Order request sent. These manual lines are not reserved until distributor confirmation. Track status and ledger on Orders.", te: "ఆర్డర్ అభ్యర్థన పంపబడింది. డిస్ట్రిబ్యూటర్ నిర్ధారించే వరకు ఈ చేతి వరుసలకు స్టాక్ కేటాయించబడదు. ఆర్డర్లలో స్థితి, లెడ్జర్ చూడండి." },
  empty: { en: "Nothing here yet.", te: "ఇక్కడ ఇంకా ఏమీ లేదు." },
  lookup: { en: "Find in distributor stock", te: "డిస్ట్రిబ్యూటర్ స్టాక్‌లో వెతకండి" },
  lookupHint: { en: "Only items your linked distributors chose to share appear. Stock is reported/app-tracked, not real-time or guaranteed. Off-app sales, transfers, damage, returns and other movements are not reflected until another import; confirm with the distributor.", te: "మీ లింక్ అయిన డిస్ట్రిబ్యూటర్లు పంచుకోవడానికి ఎంచుకున్న వస్తువులే కనిపిస్తాయి. స్టాక్ నివేదించినది/యాప్‌లో ట్రాక్ చేసినది మాత్రమే; ప్రత్యక్ష లేదా హామీ ఫీడ్ కాదు. యాప్ వెలుపల అమ్మకాలు, బదిలీలు, నష్టం, రిటర్నులు మరియు ఇతర కదలికలు తదుపరి దిగుమతి వరకు కనిపించవు; డిస్ట్రిబ్యూటర్‌తో నిర్ధారించుకోండి." },
  stockAvailable: { en: "Available", te: "అందుబాటులో ఉంది" },
  stockUnavailable: { en: "Out of stock", te: "స్టాక్ లేదు" },
  stockReportedQty: { en: "Reported available", te: "నివేదించిన అందుబాటు" },
  stockLastUploaded: { en: "Last uploaded", te: "చివరిసారి అప్‌లోడ్" },
  stockAppUpdated: { en: "App stock updated", te: "యాప్ స్టాక్ నవీకరణ" },
  manualOrderHint: { en: "These are manual request lines. No supplier stock is reserved; wait for distributor confirmation.", te: "ఇవి చేతి అభ్యర్థన వరుసలు. సరఫరాదారు స్టాక్ కేటాయించబడదు; డిస్ట్రిబ్యూటర్ నిర్ధారణ కోసం వేచి ఉండండి." },
  stockNoMatches: { en: "No shared stock matches this search.", te: "ఈ శోధనకు పంచుకున్న స్టాక్ సరిపోలలేదు." },
  saveFailed: { en: "Could not save. Check the values and try again.", te: "సేవ్ కాలేదు. విలువలు సరిచూసి మళ్ళీ ప్రయత్నించండి." },
  loadFailed: { en: "Could not load. Check your connection.", te: "లోడ్ కాలేదు. కనెక్షన్ చూడండి." },
  noShop: { en: "You are not a member of any chemist shop yet.", te: "మీరు ఇంకా ఏ కెమిస్ట్ షాప్‌లోనూ సభ్యులు కాదు." },
  // import
  impTitle: { en: "Stock file import", te: "స్టాక్ ఫైల్ దిగుమతి" },
  impIntro: { en: "Upload a CSV or Excel file. Match the columns and check the rows. Sharing stays off until you choose a visibility level for each linked chemist.", te: "CSV లేదా Excel ఫైల్ అప్‌లోడ్ చేసి, కాలమ్‌లు సరిపోల్చి వరుసలు తనిఖీ చేయండి. ప్రతి లింక్ అయిన కెమిస్టుకు చూపే స్థాయిని మీరు ఎంచుకునే వరకు పంచుకోవడం ఆఫ్‌లోనే ఉంటుంది." },
  template: { en: "Download template (CSV)", te: "టెంప్లేట్ డౌన్‌లోడ్ (CSV)" },
  chooseFile: { en: "Choose file", te: "ఫైల్ ఎంచుకోండి" },
  column: { en: "Column for", te: "దీనికి కాలమ్" },
  none: { en: "— none —", te: "— ఏదీ కాదు —" },
  rowsOk: { en: "rows ready", te: "వరుసలు సిద్ధం" },
  rowsBad: { en: "rows with problems (skipped)", te: "సమస్య ఉన్న వరుసలు (వదిలేశాం)" },
  merged: { en: "duplicates merged", te: "నకిలీలు కలిపాం" },
  publish: { en: "Publish stock", te: "స్టాక్ ప్రచురించండి" },
  published: { en: "Import saved. Sharing remains off until you choose visibility for each chemist.", te: "దిగుమతి సేవ్ అయింది. ప్రతి కెమిస్టుకు చూపే స్థాయిని ఎంచుకునే వరకు పంచుకోవడం ఆఫ్‌లోనే ఉంటుంది." },
  dupFile: { en: "This exact file was already imported.", te: "ఇదే ఫైల్ ఇంతకు ముందే దిగుమతి అయింది." },
  importHeld: { en: "This upload would reduce or remove stock already reserved for a confirmed order. Resolve or cancel the open order first.", te: "ఈ అప్‌లోడ్ నిర్ధారించిన ఆర్డర్‌కు కేటాయించిన స్టాక్‌ను తగ్గిస్తుంది లేదా తొలగిస్తుంది. ముందుగా ఓపెన్ ఆర్డర్‌ను పరిష్కరించండి లేదా రద్దు చేయండి." },
  notAdmin: { en: "Only the distributor's owner or admin can import stock.", te: "డిస్ట్రిబ్యూటర్ యజమాని లేదా అడ్మిన్ మాత్రమే దిగుమతి చేయగలరు." },
  noDist: { en: "You are not an owner/admin of any distributor.", te: "మీరు ఏ డిస్ట్రిబ్యూటర్‌కూ యజమాని/అడ్మిన్ కాదు." },
  history: { en: "Past imports", te: "గత దిగుమతులు" },
  snapshotTitle: { en: "Latest published snapshot", te: "తాజాగా ప్రచురించిన స్నాప్‌షాట్" },
  snapshotNone: { en: "No published stock snapshot yet.", te: "ఇంకా ప్రచురించిన స్టాక్ స్నాప్‌షాట్ లేదు." },
  snapshotFresh: { en: "Fresh report", te: "తాజా నివేదిక" },
  snapshotNeedsUpdate: { en: "Needs update", te: "నవీకరణ అవసరం" },
  snapshotStale: { en: "Stale report", te: "పాత నివేదిక" },
  snapshotReportedAt: { en: "Reported snapshot time", te: "నివేదించిన స్నాప్‌షాట్ సమయం" },
  snapshotWarning: { en: "Reported/app-tracked stock—not real-time or guaranteed. Off-app sales, transfers, damage, returns and other movements are not reflected until the next import.", te: "ఇది నివేదించిన/యాప్‌లో ట్రాక్ చేసిన స్టాక్ మాత్రమే; ప్రత్యక్ష లేదా హామీ ఉన్న ఫీడ్ కాదు. యాప్ వెలుపల అమ్మకాలు, బదిలీలు, నష్టం, రిటర్నులు మరియు ఇతర కదలికలు తదుపరి దిగుమతి వరకు కనిపించవు." },
  // patient
  myHealth: { en: "My health space", te: "నా ఆరోగ్య స్థలం" },
  myHealthIntro: { en: "Private to you. A shop can open a file only if you share it, and only for the time you choose.", te: "మీకు మాత్రమే. మీరు పంచుకున్న ఫైల్‌ను, మీరు ఎంచుకున్న సమయం వరకే షాప్ తెరవగలదు." },
  refills: { en: "Refill reminders", te: "రీఫిల్ రిమైండర్లు" },
  dose: { en: "Dose (optional)", te: "మోతాదు (ఐచ్ఛికం)" },
  everyDays: { en: "Refill every (days)", te: "ప్రతి ఎన్ని రోజులకు రీఫిల్" },
  lastRefill: { en: "Last refill", te: "చివరి రీఫిల్" },
  refilledToday: { en: "Refilled today", te: "ఈరోజు రీఫిల్ చేశాను" },
  dueIn: { en: "Due in {n} days", te: "{n} రోజుల్లో" },
  dueToday: { en: "Due today", te: "ఈరోజే" },
  overdue: { en: "Overdue by {n} days", te: "{n} రోజులు ఆలస్యం" },
  remove: { en: "Remove", te: "తీసివేయండి" },
  vault: { en: "Prescription & report Bharose Store", te: "ప్రిస్క్రిప్షన్ & రిపోర్ట్ భరోసే స్టోర్" },
  title: { en: "Title", te: "శీర్షిక" },
  kind: { en: "Type", te: "రకం" },
  prescription: { en: "Prescription", te: "ప్రిస్క్రిప్షన్" },
  report: { en: "Report", te: "రిపోర్ట్" },
  other: { en: "Other", te: "ఇతర" },
  date: { en: "Date", te: "తేదీ" },
  consent: { en: "I agree to store this file privately in my account. Only I can open or delete it.", te: "ఈ ఫైల్‌ను నా ఖాతాలో ప్రైవేట్‌గా ఉంచడానికి అంగీకరిస్తున్నాను. నేను మాత్రమే తెరవగలను లేదా తొలగించగలను." },
  upload: { en: "Upload", te: "అప్‌లోడ్" },
  view: { en: "View", te: "చూడండి" },
  delete: { en: "Delete", te: "తొలగించండి" },
  confirmDelete: { en: "Delete this file permanently?", te: "ఈ ఫైల్‌ను శాశ్వతంగా తొలగించాలా?" },
  fileBad: documentUploadUi.formats,
  needConsent: { en: "Tick the agreement box first.", te: "ముందు అంగీకార పెట్టె టిక్ చేయండి." },
  // directory
  dirTitle: { en: "Hospital directory", te: "ఆసుపత్రి డైరెక్టరీ" },
  dirIntro: { en: "Listings from a public Telangana list. Not yet checked by Rx Fingertip — call to confirm before you go.", te: "తెలంగాణ పబ్లిక్ జాబితా నుండి. Rx Fingertip ఇంకా తనిఖీ చేయలేదు — వెళ్ళే ముందు ఫోన్ చేసి నిర్ధారించుకోండి." },
  searchDir: { en: "Search name, town or specialty", te: "పేరు, ఊరు లేదా విభాగం వెతకండి" },
  district: { en: "District", te: "జిల్లా" },
  type: { en: "Type", te: "రకం" },
  all: { en: "All", te: "అన్నీ" },
  unverified: { en: "Not verified", te: "ధృవీకరించలేదు" },
  verified: { en: "Verified", te: "ధృవీకరించబడింది" },
  insurance: { en: "Insurance (as listed)", te: "బీమా (జాబితాలో ఉన్నట్లు)" },
  call: { en: "Call", te: "కాల్" },
  results: { en: "results", te: "ఫలితాలు" },
  showMore: { en: "Show more", te: "మరిన్ని చూపించు" },
  emergencyNote: { en: "In an emergency call 108 (ambulance) or 112.", te: "అత్యవసరంలో 108 (అంబులెన్స్) లేదా 112కి కాల్ చేయండి." },
} satisfies Record<string, T>;

// ---------- Distributor stock import ----------
export const IMPORT_FIELDS = ["name", "batch", "expiry", "qty", "mrp", "rate", "gst"] as const;
export type ImportField = (typeof IMPORT_FIELDS)[number];
export const fieldLabel: Record<ImportField, T> = {
  name: { en: "Product name *", te: "ఉత్పత్తి పేరు *" },
  batch: { en: "Batch", te: "బ్యాచ్" },
  expiry: { en: "Expiry", te: "గడువు" },
  qty: { en: "Quantity *", te: "పరిమాణం *" },
  mrp: { en: "MRP", te: "MRP" },
  rate: { en: "Internal import rate (not shown in chemist stock search)", te: "అంతర్గత దిగుమతి రేటు (కెమిస్ట్ స్టాక్ శోధనలో చూపించదు)" },
  gst: { en: "GST %", te: "GST %" },
};
export const TEMPLATE_CSV = "Product Name,Batch,Expiry,Qty,MRP,Rate,GST\n";

const ALIASES: Record<ImportField, string[]> = {
  name: ["product name", "product", "item", "item name", "name", "medicine", "description"],
  batch: ["batch", "batch no", "batchno", "batch number"],
  expiry: ["expiry", "exp", "expiry date", "exp date", "exp.dt"],
  qty: ["qty", "quantity", "stock", "closing", "closing stock", "balance"],
  mrp: ["mrp", "m.r.p"],
  rate: ["rate", "ptr", "pts", "net rate", "price"],
  gst: ["gst", "gst%", "gst %", "tax", "tax%"],
};
export function guessMapping(headers: string[]): Partial<Record<ImportField, number>> {
  const norm = headers.map((h) => String(h ?? "").trim().toLowerCase());
  const out: Partial<Record<ImportField, number>> = {};
  for (const f of IMPORT_FIELDS) {
    const i = norm.findIndex((h, idx) => ALIASES[f].includes(h) && !Object.values(out).includes(idx));
    if (i >= 0) out[f] = i;
  }
  return out;
}

export function parseCsv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = []; let cell = ""; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

const pad = (n: number) => String(n).padStart(2, "0");
const lastDay = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();
/** Accepts 2027-05-31, 31/05/2027, 31-05-27, 05/27, 05/2027, MAY-27, Date objects. Month-only means end of month. */
export function parseExpiry(v: unknown): string | null | "bad" {
  if (v === null || v === undefined || String(v).trim() === "") return null;
  if (v instanceof Date && !isNaN(v.getTime())) return `${v.getUTCFullYear()}-${pad(v.getUTCMonth() + 1)}-${pad(v.getUTCDate())}`;
  const s = String(v).trim().toUpperCase();
  const fy = (y: string) => (y.length === 2 ? 2000 + Number(y) : Number(y));
  let m: RegExpMatchArray | null = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  let y: number, mo: number, d: number;
  if (m) { y = +m[1]!; mo = +m[2]!; d = +m[3]!; }
  else if ((m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/))) { d = +m[1]!; mo = +m[2]!; y = fy(m[3]!); }
  else if ((m = s.match(/^(\d{1,2})[/.-](\d{2}|\d{4})$/))) { mo = +m[1]!; y = fy(m[2]!); d = lastDay(y, mo); }
  else if ((m = s.match(/^([A-Z]{3})[A-Z]*[\s/.-]?(\d{2}|\d{4})$/))) {
    mo = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"].indexOf(m[1]!) + 1; y = fy(m[2]!); d = mo ? lastDay(y, mo) : 0;
  } else return "bad";
  if (mo < 1 || mo > 12 || d < 1 || d > lastDay(y, mo) || y < 2000 || y > 2100) return "bad";
  return `${y}-${pad(mo)}-${pad(d)}`;
}

export type ImportRow = { name: string; batch: string; expiry: string | null; qty: number; mrp: number | null; rate: number | null; gst: number | null };
export type RowProblem = { line: number; reason: "no_name" | "bad_qty" | "bad_expiry" | "bad_number" };
const num = (v: unknown): number | null | "bad" => {
  if (v === null || v === undefined || String(v).trim() === "") return null;
  const n = Number(String(v).replace(/[,₹\s]/g, ""));
  return Number.isFinite(n) && n >= 0 ? n : "bad";
};

/** Validate rows with a column mapping; merges duplicate name+batch rows by adding quantities. */
export function buildImport(rows: unknown[][], map: Partial<Record<ImportField, number>>, headerRow = true) {
  const ok = new Map<string, ImportRow>(); const problems: RowProblem[] = []; let merged = 0;
  const get = (r: unknown[], f: ImportField) => (map[f] === undefined ? null : r[map[f]!]);
  rows.slice(headerRow ? 1 : 0).forEach((r, i): void => {
    const line = i + (headerRow ? 2 : 1);
    const name = String(get(r, "name") ?? "").trim().slice(0, 200);
    if (!name) { problems.push({ line, reason: "no_name" }); return; }
    const qty = num(get(r, "qty"));
    if (qty === null || qty === "bad") { problems.push({ line, reason: "bad_qty" }); return; }
    const ex = parseExpiry(get(r, "expiry"));
    if (ex === "bad") { problems.push({ line, reason: "bad_expiry" }); return; }
    const mrp = num(get(r, "mrp")), rate = num(get(r, "rate")), gst = num(get(r, "gst"));
    if (mrp === "bad" || rate === "bad" || gst === "bad" || (gst !== null && gst > 28)) { problems.push({ line, reason: "bad_number" }); return; }
    const batch = String(get(r, "batch") ?? "").trim().slice(0, 60);
    const key = `${name.toLowerCase()}|${batch.toLowerCase()}`;
    const prev = ok.get(key);
    if (prev) { prev.qty += qty; merged++; return; }
    ok.set(key, { name, batch, expiry: ex, qty, mrp, rate, gst });
  });
  return { rows: [...ok.values()], problems, merged };
}

export const problemText: Record<RowProblem["reason"], T> = {
  no_name: { en: "no product name", te: "ఉత్పత్తి పేరు లేదు" },
  bad_qty: { en: "quantity missing or wrong", te: "పరిమాణం లేదు లేదా తప్పు" },
  bad_expiry: { en: "expiry not understood", te: "గడువు అర్థం కాలేదు" },
  bad_number: { en: "MRP/rate/GST wrong", te: "MRP/రేటు/GST తప్పు" },
};

export async function sha256Hex(buf: ArrayBuffer): Promise<string> {
  const h = await crypto.subtle.digest("SHA-256", buf);
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// ---------- Patient ----------
export function refillDue(lastRefill: string, everyDays: number, today: string): number {
  const a = Date.parse(lastRefill + "T00:00:00Z"), b = Date.parse(today + "T00:00:00Z");
  return everyDays - Math.round((b - a) / 86400000);
}
export const VAULT_TYPES = [...DOCUMENT_TYPES, "image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];
export const VAULT_MAX = 10 * 1024 * 1024;
export const vaultFileOk = (f: { type: string; size: number }) => VAULT_TYPES.includes(f.type) && f.size > 0 && f.size <= VAULT_MAX;

// ---------- Directory ----------
export type DirRow = { id: number; hospital_name: string; city_or_mandal: string; district: string; contact_number: string | null; facility_type: string | null; approved_insurance: string | null; speciality: string | null; verification_status: string | null };
export const isVerified = (s: string | null) => (s ?? "").trim().toLowerCase() === "verified";
export function filterDirectory(rows: DirRow[], q: string, district: string, type: string): DirRow[] {
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return rows.filter((r) => {
    if (district && r.district !== district) return false;
    if (type && r.facility_type !== type) return false;
    const hay = `${r.hospital_name} ${r.city_or_mandal} ${r.district} ${r.speciality ?? ""} ${r.facility_type ?? ""}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}
export const telHref = (n: string | null) => {
  const d = (n ?? "").replace(/[^\d+]/g, "");
  return d.replace(/\D/g, "").length >= 6 ? `tel:${d}` : null;
};

