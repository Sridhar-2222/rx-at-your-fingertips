// Universal customer vault in Rx Fingertip (/customer-vault): every business kind keeps its customers' files
// privately. Built 7 Nov 2026 from the prepared chemist patient vault. Fixed EN/TE text and small pure helpers;
// smart filing (kind, date, title, search) comes from the business-neutral vault-core.ts with pharmacy word rules.
// Photos are read ON THE PHONE only (Tesseract); customer health files are never sent to a cloud reader.
import { cleanText, findDocDate, guessKind, suggestTitle, type KindRule } from "./vault-core";

type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

/** Business kinds that may keep a customer vault (the database allows the same four). */
export const VAULT_BUSINESS_KINDS = ["chemist", "distributor", "hospital", "clinic"] as const;

export const vaultUi = {
  title: p("Customer vault", "కస్టమర్ వాల్ట్"),
  intro: p(
    "Your business's private store for customer files: prescriptions, bills and reports. Only your staff and that customer can open them.",
    "మీ వ్యాపారం కస్టమర్ ఫైళ్ళ ప్రైవేట్ నిల్వ: ప్రిస్క్రిప్షన్లు, బిల్లులు, రిపోర్టులు. మీ సిబ్బంది, ఆ కస్టమర్ మాత్రమే తెరవగలరు.",
  ),
  noBusiness: p("You are not in a business yet.", "మీరు ఇంకా ఏ వ్యాపారంలోనూ లేరు."),
  noPatients: p(
    "No customers have joined yet. Give them your join code below; they join with their own consent.",
    "ఇంకా ఏ కస్టమర్ చేరలేదు. కింది జాయిన్ కోడ్ ఇవ్వండి; వారు తమ అనుమతితో చేరతారు.",
  ),
  codeTitle: p("Customer join code", "కస్టమర్ జాయిన్ కోడ్"),
  codeHelp: p(
    "Customers open this link (or type the code on the Join page) and agree, then you can keep their files here.",
    "కస్టమర్లు ఈ లింక్ తెరిచి (లేదా జాయిన్ పేజీలో కోడ్ టైప్ చేసి) అంగీకరిస్తే, వారి ఫైళ్ళు ఇక్కడ ఉంచవచ్చు.",
  ),
  showCode: p("Show join code", "జాయిన్ కోడ్ చూపించు"),
  codeOwnerOnly: p("Only the owner or an admin can show the join code.", "యజమాని లేదా అడ్మిన్ మాత్రమే జాయిన్ కోడ్ చూపించగలరు."),
  copy: p("Copy link", "లింక్ కాపీ చేయండి"),
  copied: p("Copied", "కాపీ అయింది"),
  search: p("Search name, phone, or words inside files", "పేరు, ఫోన్ లేదా ఫైళ్ళలోని పదాలు వెతకండి"),
  foundInFile: p("Found in a file", "ఫైల్‌లో దొరికింది"),
  joined: p("Joined", "చేరింది"),
  left: p("Left — name hidden, no new files", "వదిలారు — పేరు దాచబడింది, కొత్త ఫైళ్ళు లేవు"),
  files: p("Files", "ఫైళ్ళు"),
  shared: p("Shared by customer", "కస్టమర్ పంచుకున్నవి"),
  seeShared: p("Open shared files in Patient pre-orders", "పంచుకున్న ఫైళ్ళు పేషెంట్ ప్రీ-ఆర్డర్లలో తెరవండి"),
  open: p("Open", "తెరవండి"),
  hide: p("Close", "మూసివేయండి"),
  noFiles: p("No files stored for this customer yet.", "ఈ కస్టమర్‌కు ఇంకా ఫైళ్ళు లేవు."),
  addTitle: p("Add a file", "ఫైల్ చేర్చండి"),
  fileName: p("What is it? (e.g. Sugar prescription)", "ఇది ఏమిటి? (ఉదా: షుగర్ ప్రిస్క్రిప్షన్)"),
  kind: p("Type", "రకం"),
  docDate: p("Date on the paper", "కాగితంపై తేదీ"),
  pick: p("Choose photo or PDF", "ఫోటో లేదా PDF ఎంచుకోండి"),
  reading: p("Reading the photo on this phone…", "ఈ ఫోన్‌లోనే ఫోటో చదువుతోంది…"),
  readDone: p("Read on this phone: type, date and title filled where found. Check them before saving.", "ఈ ఫోన్‌లోనే చదివాం: దొరికిన చోట రకం, తేదీ, పేరు నింపాం. సేవ్ చేసే ముందు సరిచూడండి."),
  readNone: p("No clear text found. Fill in the details yourself.", "స్పష్టమైన అక్షరాలు దొరకలేదు. వివరాలు మీరే నింపండి."),
  readPrivacy: p("Photos are read on this phone only; nothing is sent to any AI service.", "ఫోటోలు ఈ ఫోన్‌లోనే చదవబడతాయి; ఏ AI సేవకూ పంపబడవు."),
  textFound: p("Text read from the photo (kept for search)", "ఫోటో నుండి చదివిన అక్షరాలు (వెతకడానికి ఉంచుతాం)"),
  save: p("Save to vault", "వాల్ట్‌లో భద్రపరచండి"),
  saving: p("Saving…", "భద్రపరుస్తోంది…"),
  saved: p("Saved.", "భద్రపరచబడింది."),
  remove: p("Remove", "తీసివేయండి"),
  confirmRemove: p("Remove this file from the vault?", "ఈ ఫైల్‌ను వాల్ట్ నుండి తీసివేయాలా?"),
  tooBig: p("File is over 10 MB. Take a smaller photo.", "ఫైల్ 10 MB కంటే పెద్దది. చిన్న ఫోటో తీయండి."),
  badType: p("Only photos (JPG, PNG, WEBP, HEIC) or PDF.", "ఫోటోలు (JPG, PNG, WEBP, HEIC) లేదా PDF మాత్రమే."),
  needName: p("Write what the file is.", "ఫైల్ ఏమిటో రాయండి."),
  failed: p("Could not save. Check the internet and try again.", "భద్రపరచలేకపోయాం. ఇంటర్నెట్ చూసి మళ్ళీ ప్రయత్నించండి."),
  notJoined: p("This customer has left, so new files cannot be added.", "ఈ కస్టమర్ వదిలారు, కొత్త ఫైళ్ళు చేర్చలేరు."),
  openFailed: p("Could not open the file. Try again.", "ఫైల్ తెరవలేకపోయాం. మళ్ళీ ప్రయత్నించండి."),
  myTitle: p("Files your shops and clinics keep for you", "మీ షాపులు, క్లినిక్‌లు మీ కోసం ఉంచిన ఫైళ్ళు"),
  myNone: p("No business has stored a file for you yet.", "ఇంకా ఏ వ్యాపారమూ మీ కోసం ఫైల్ ఉంచలేదు."),
};

export const KINDS = ["prescription", "bill", "report", "other"] as const;
export type VaultKind = (typeof KINDS)[number];
export const kindText: Record<VaultKind, T> = {
  prescription: p("Prescription", "ప్రిస్క్రిప్షన్"),
  bill: p("Bill", "బిల్లు"),
  report: p("Test report", "టెస్ట్ రిపోర్ట్"),
  other: p("Other", "ఇతర"),
};
export const asKind = (k: string): VaultKind => ((KINDS as readonly string[]).includes(k) ? (k as VaultKind) : "other");

/** Pharmacy and clinic words for each kind (English, as printed). */
export const PHARMACY_RULES: readonly KindRule[] = [
  { kind: "report", words: [/\b(report|laborator|pathology|specimen|sample|reference range|normal range|haemoglobin|hemoglobin|platelet|wbc|rbc|glucose|tsh|creatinine|cholesterol|urine|serum|mg\/dl|uiu\/ml)\b/i] },
  { kind: "prescription", words: [/\b(rx|dr|doctor|m\.?b\.?b\.?s|tab|tabs|cap|caps|syp|syrup|inj|once daily|twice daily|od|bd|tds|bid|tid|hs|after food|before food|days?)\b/i] },
  { kind: "bill", words: [/\b(invoice|bill no|bill|cash memo|receipt|gstin|gst|cgst|sgst|amount|total|net payable|grand total|qty|mrp|rate)\b/i] },
];

export type Filing = { kind: VaultKind; docDate: string | null; title: string; text: string };
/** Suggestions from text read on the phone; the person checks them before saving. */
export function fileFromText(raw: string, lang: "en" | "te", today = new Date()): Filing {
  const text = cleanText(raw);
  const kind = asKind(guessKind(text, PHARMACY_RULES));
  const docDate = findDocDate(text, today);
  return { kind, docDate, title: suggestTitle(kindText[kind][lang], docDate), text };
}

export const MAX_BYTES = 10 * 1024 * 1024;
const TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heif",
};
/** Photos the phone can read (HEIC cannot be decoded in Chrome on Android; PDFs are stored without reading). */
export const readableOnPhone = (type: string) => /^image\/(jpeg|png|webp)$/.test(type);

/** Checks a picked file; returns the error text key or null. */
export function checkFile(f: { size: number; type: string }): "tooBig" | "badType" | null {
  if (!TYPES[f.type]) return "badType";
  if (f.size > MAX_BYTES) return "tooBig";
  return null;
}

/** Storage path <business>/<customer>/<random>.<ext>; the database checks the same folders. */
export function vaultPath(business: string, patient: string, type: string, rand: string): string {
  return `${business}/${patient}/${rand}.${TYPES[type] ?? "bin"}`;
}

/** Case-insensitive match on name or digits of phone. */
export function matchesPatient(q: string, name: string, phone: string | null): boolean {
  const s = q.trim().toLowerCase();
  if (!s) return true;
  const digits = s.replace(/\D/g, "");
  return name.toLowerCase().includes(s) || (!!digits && (phone ?? "").includes(digits));
}

/** The customer's join link for a code (the existing public /join page). */
export const joinLink = (origin: string, code: string) => `${origin}/join/${encodeURIComponent(code)}`;
