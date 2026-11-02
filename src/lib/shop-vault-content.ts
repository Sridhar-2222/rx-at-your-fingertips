// Chemist patient vault (/shop-vault): fixed EN/TE text and small pure helpers (tested in shop-vault-content.test.ts).
type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export const vaultUi = {
  title: p("Patient vault", "రోగుల వాల్ట్"),
  intro: p(
    "Your shop's private store for patient files. Only your shop staff and that patient can open them.",
    "మీ షాప్ రోగుల ఫైళ్ళ ప్రైవేట్ నిల్వ. మీ షాప్ సిబ్బంది, ఆ రోగి మాత్రమే తెరవగలరు.",
  ),
  noChemist: p("You are not in a chemist shop yet.", "మీరు ఇంకా ఏ మెడికల్ షాప్‌లోనూ లేరు."),
  noPatients: p(
    "No patients have joined your shop yet. Share your shop code from Patient pre-orders.",
    "ఇంకా ఏ రోగీ మీ షాప్‌లో చేరలేదు. పేషెంట్ ప్రీ-ఆర్డర్ల నుండి షాప్ కోడ్ పంపండి.",
  ),
  search: p("Search name or phone", "పేరు లేదా ఫోన్ వెతకండి"),
  joined: p("Joined", "చేరింది"),
  left: p(
    "Left the shop — name hidden, no new files",
    "షాప్ వదిలారు — పేరు దాచబడింది, కొత్త ఫైళ్ళు లేవు",
  ),
  files: p("Files", "ఫైళ్ళు"),
  shared: p("Shared by patient", "రోగి పంచుకున్నవి"),
  seeShared: p(
    "Open shared files in Patient pre-orders",
    "పంచుకున్న ఫైళ్ళు పేషెంట్ ప్రీ-ఆర్డర్లలో తెరవండి",
  ),
  open: p("Open", "తెరవండి"),
  hide: p("Close", "మూసివేయండి"),
  noFiles: p("No files stored for this patient yet.", "ఈ రోగికి ఇంకా ఫైళ్ళు లేవు."),
  addTitle: p("Add a file", "ఫైల్ చేర్చండి"),
  fileName: p("What is it? (e.g. Sugar prescription)", "ఇది ఏమిటి? (ఉదా: షుగర్ ప్రిస్క్రిప్షన్)"),
  kind: p("Type", "రకం"),
  pick: p("Choose photo or PDF", "ఫోటో లేదా PDF ఎంచుకోండి"),
  save: p("Save to vault", "వాల్ట్‌లో భద్రపరచండి"),
  saving: p("Saving…", "భద్రపరుస్తోంది…"),
  saved: p("Saved.", "భద్రపరచబడింది."),
  remove: p("Remove", "తీసివేయండి"),
  confirmRemove: p("Remove this file from the vault?", "ఈ ఫైల్‌ను వాల్ట్ నుండి తీసివేయాలా?"),
  tooBig: p(
    "File is over 10 MB. Take a smaller photo.",
    "ఫైల్ 10 MB కంటే పెద్దది. చిన్న ఫోటో తీయండి.",
  ),
  badType: p(
    "Only photos (JPG, PNG, WEBP, HEIC) or PDF.",
    "ఫోటోలు (JPG, PNG, WEBP, HEIC) లేదా PDF మాత్రమే.",
  ),
  needName: p("Write what the file is.", "ఫైల్ ఏమిటో రాయండి."),
  failed: p(
    "Could not save. Check the internet and try again.",
    "భద్రపరచలేకపోయాం. ఇంటర్నెట్ చూసి మళ్ళీ ప్రయత్నించండి.",
  ),
  notJoined: p(
    "This patient has left your shop, so new files cannot be added.",
    "ఈ రోగి మీ షాప్ వదిలారు, కొత్త ఫైళ్ళు చేర్చలేరు.",
  ),
  openFailed: p("Could not open the file. Try again.", "ఫైల్ తెరవలేకపోయాం. మళ్ళీ ప్రయత్నించండి."),
};

export const KINDS = ["prescription", "bill", "report", "other"] as const;
export type VaultKind = (typeof KINDS)[number];
export const kindText: Record<VaultKind, T> = {
  prescription: p("Prescription", "ప్రిస్క్రిప్షన్"),
  bill: p("Bill", "బిల్లు"),
  report: p("Test report", "టెస్ట్ రిపోర్ట్"),
  other: p("Other", "ఇతర"),
};

export const MAX_BYTES = 10 * 1024 * 1024;
const TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heif",
};

/** Checks a picked file; returns the error text key or null. */
export function checkFile(f: { size: number; type: string }): "tooBig" | "badType" | null {
  if (!TYPES[f.type]) return "badType";
  if (f.size > MAX_BYTES) return "tooBig";
  return null;
}

/** Storage path <business>/<patient>/<random>.<ext>; the database checks the same folders. */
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
