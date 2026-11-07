// Signed-in home ("My pharmacy"): the main jobs for each kind of workspace, as big tiles.
// Only screens that already exist are listed, so a tile never points at something unfinished.
import { QR_JOIN_ENABLED } from "./launch-flags";

type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export type TaskPath =
  | "/customer-vault"
  | "/special-drugs"
  | "/shop-stock"
  | "/stock-moves"
  | "/stock-review"
  | "/purchase-invoice"
  | "/sales-bill"
  | "/stock-records"
  | "/shortages"
  | "/orders"
  | "/stock-import"
  | "/my-health"
  | "/directory"
  | "/doctors"
  | "/learn"
  | "/patient-orders"
  | "/rx-reading"
  | "/my-shops"
  | "/my-medicines";

export type Task = { to: TaskPath; title: T; hint: T };

const task = (to: TaskPath, title: T, hint: T): Task => ({ to, title, hint });

const T_ = {
  special: task("/special-drugs", p("Special-drug records", "ప్రత్యేక మందుల రికార్డులు"), p("Reconcile purchases with bills", "కొనుగోళ్లను బిల్లులతో సరిపోల్చండి")),
  patientOrders: task(
    "/patient-orders",
    p("Patient pre-orders", "రోగుల ప్రీ-ఆర్డర్లు"),
    QR_JOIN_ENABLED
      ? p(
          "Shop QR code, patients' medicine lists, shared prescriptions",
          "షాప్ QR కోడ్, రోగుల మందుల జాబితాలు, పంచుకున్న ప్రిస్క్రిప్షన్లు",
        )
      : p(
          "Shop code, patients' medicine lists, shared prescriptions",
          "షాప్ కోడ్, రోగుల మందుల జాబితాలు, పంచుకున్న ప్రిస్క్రిప్షన్లు",
        ),
  ),
  rx: task(
    "/rx-reading",
    p("Prescription reading", "ప్రిస్క్రిప్షన్ చదవడం"),
    p(
      "Store a prescription and confirm each line",
      "ప్రిస్క్రిప్షన్ ఉంచి ప్రతి వరుస నిర్ధారించండి",
    ),
  ),
  myShops: task(
    "/my-shops",
    p("My chemist shops", "నా మెడికల్ షాపులు"),
    QR_JOIN_ENABLED
      ? p(
          "Join a shop by QR code and send your medicine list",
          "QR కోడ్‌తో షాప్‌లో చేరి మందుల జాబితా పంపండి",
        )
      : p(
          "Join a shop with its code and send your medicine list",
          "షాప్ కోడ్‌తో షాప్‌లో చేరి మందుల జాబితా పంపండి",
        ),
  ),
  medCard: task(
    "/my-medicines",
    p("My medicines card", "నా మందుల కార్డు"),
    p("Show, print or share your medicines", "మీ మందులు చూపండి, ప్రింట్ చేయండి, పంచుకోండి"),
  ),
  stock: task(
    "/shop-stock",
    p("Product photos", "ఉత్పత్తి ఫోటోలు"),
    p("Front/back label photos, then product, batch, expiry, MRP", "ముందు/వెనుక లేబుల్ ఫోటోలు, తర్వాత ఉత్పత్తి, బ్యాచ్, గడువు, MRP"),
  ),
  purchaseBill: task(
    "/purchase-invoice",
    p("Purchase invoice", "కొనుగోలు ఇన్వాయిస్"),
    p("Bill photos, then supplier, invoice and items", "బిల్లు ఫోటోలు, తర్వాత సరఫరాదారు, ఇన్వాయిస్, వస్తువులు"),
  ),
  salesBill: task(
    "/sales-bill",
    p("Handwritten sales bill", "చేతిరాత అమ్మకాల బిల్లు"),
    p("Bill photos, then items and quantities sold", "బిల్లు ఫోటోలు, తర్వాత అమ్మిన వస్తువులు, పరిమాణాలు"),
  ),
  records: task(
    "/stock-records",
    p("Stock records & expiry", "స్టాక్ రికార్డులు & గడువు"),
    p("Find stock, expiry list, weekly shelf count", "స్టాక్ వెతకండి, గడువు జాబితా, వారపు షెల్ఫ్ లెక్క"),
  ),
  moves: task(
    "/stock-moves",
    p("Purchase & sales", "కొనుగోలు & అమ్మకాలు"),
    p(
      "Daily sales, purchase entry, closing stock",
      "రోజువారీ అమ్మకాలు, కొనుగోలు నమోదు, ముగింపు స్టాక్",
    ),
  ),
  review: task(
    "/stock-review",
    p("Stock review", "స్టాక్ సమీక్ష"),
    p("What to reorder, count, hold or re-photograph, and why", "ఏది తెప్పించాలి, లెక్కించాలి, ఆపాలి, మళ్ళీ ఫోటో తీయాలి — ఎందుకో కూడా"),
  ),
  short: task(
    "/shortages",
    p("Shortage list", "కొరత జాబితా"),
    p("Note what is short and order it", "తక్కువ ఉన్నవి నమోదు చేసి ఆర్డర్ చేయండి"),
  ),
  ordersChem: task(
    "/orders",
    p("Orders & bills", "ఆర్డర్లు & బిల్లులు"),
    p(
      "Order from your distributor, see bills and dues",
      "మీ డిస్ట్రిబ్యూటర్‌కు ఆర్డర్, బిల్లులు, బాకీ చూడండి",
    ),
  ),
  ordersDist: task(
    "/orders",
    p("Orders & bills", "ఆర్డర్లు & బిల్లులు"),
    p(
      "Confirm chemist orders, upload bills, record payments",
      "కెమిస్ట్ ఆర్డర్లు నిర్ధారించండి, బిల్లులు, చెల్లింపులు",
    ),
  ),
  import: task(
    "/stock-import",
    p("Upload stock file", "స్టాక్ ఫైల్ అప్‌లోడ్"),
    p(
      "Excel or CSV stock list for your chemists",
      "మీ కెమిస్టుల కోసం Excel లేదా CSV స్టాక్ జాబితా",
    ),
  ),
  health: task(
    "/my-health",
    p("My medicines", "నా మందులు"),
    p(
      "Refill reminders and your prescription files",
      "రీఫిల్ గుర్తుచేతలు, మీ ప్రిస్క్రిప్షన్ ఫైళ్ళు",
    ),
  ),
  customerVault: task(
    "/customer-vault",
    p("Customer vault", "కస్టమర్ వాల్ట్"),
    p(
      "Customers' prescriptions, bills, reports; searchable",
      "కస్టమర్ ప్రిస్క్రిప్షన్లు, బిల్లులు, రిపోర్టులు; వెతకవచ్చు",
    ),
  ),
  personal: task(
    "/my-health",
    p("My personal vault", "నా వ్యక్తిగత వాల్ట్"),
    p(
      "Your private files and medicine search",
      "పేరు/స్ట్రెంత్‌తో మందు వెతకండి; మీ స్వంత ప్రైవేట్ ఫైళ్ళు (షాప్ రికార్డులు కావు)",
    ),
  ),
  dir: task(
    "/directory",
    p("Hospital list", "ఆసుపత్రుల జాబితా"),
    p("Telangana hospitals by town", "పట్టణం వారీగా తెలంగాణ ఆసుపత్రులు"),
  ),
  docFind: task(
    "/doctors",
    p("Find a doctor", "డాక్టర్‌ను వెతకండి"),
    p(
      "Doctors and hospitals by specialty and town",
      "స్పెషాలిటీ, పట్టణం వారీగా డాక్టర్లు, ఆసుపత్రులు",
    ),
  ),
  docProfile: task(
    "/doctors",
    p("My doctor profile", "నా డాక్టర్ ప్రొఫైల్"),
    p(
      "Your timings, specialty and phone for patients",
      "పేషెంట్ల కోసం మీ సమయాలు, స్పెషాలిటీ, ఫోన్",
    ),
  ),
  hospProfile: task(
    "/doctors",
    p("Hospital profile", "ఆసుపత్రి ప్రొఫైల్"),
    p(
      "Specialties, 24×7 emergency, insurance desk",
      "స్పెషాలిటీలు, 24×7 అత్యవసరం, ఇన్సూరెన్స్ డెస్క్",
    ),
  ),
  learn: task(
    "/learn",
    p("Learning videos", "నేర్చుకునే వీడియోలు"),
    p("Short how-to clips in Telugu and English", "తెలుగు, ఇంగ్లీష్‌లో చిన్న వీడియోలు"),
  ),
};

/** Workspace kinds created by create_my_workspace, plus "patient" for a personal account. */
export type HomeKind = "chemist" | "distributor" | "hospital" | "clinic" | "patient";

const TASKS: Record<HomeKind, Task[]> = {
  chemist: [T_.stock, T_.purchaseBill, T_.salesBill, T_.records, T_.review, T_.moves, T_.short, T_.ordersChem, T_.patientOrders, T_.customerVault, T_.rx, T_.personal, T_.learn, T_.special],
  distributor: [T_.ordersDist, T_.import, T_.customerVault, T_.personal, T_.learn],
  hospital: [T_.hospProfile, T_.dir, T_.customerVault, T_.personal, T_.learn],
  clinic: [T_.docProfile, T_.dir, T_.customerVault, T_.personal, T_.learn],
  patient: [T_.health, T_.myShops, T_.medCard, T_.docFind, T_.dir, T_.learn],
};

export function homeKind(kind: string | null | undefined): HomeKind | null {
  return kind && Object.hasOwn(TASKS, kind) ? (kind as HomeKind) : null;
}

/** Tasks for one workspace kind; unknown kinds get an empty list (no guessing). */
export function tasksFor(kind: string | null | undefined): Task[] {
  const k = homeKind(kind);
  return k ? TASKS[k] : [];
}

export const homeUi = {
  backHome: p("My home", "నా హోమ్"),
  goSetup: p("Go to My home", "నా హోమ్‌కు వెళ్ళండి"),
  whatToDo: p("What do you want to do?", "మీరు ఏమి చేయాలనుకుంటున్నారు?"),
  manage: p("Staff and details", "సిబ్బంది మరియు వివరాలు"),
  saveFailed: p(
    "Could not save. Check your internet and try again.",
    "సేవ్ కాలేదు. ఇంటర్నెట్ చూసి మళ్ళీ ప్రయత్నించండి.",
  ),
  saving: p("Saving…", "సేవ్ అవుతోంది…"),
  staffLoadFailed: p("Could not load the staff list.", "సిబ్బంది జాబితా లోడ్ కాలేదు."),
};

const HOME_TITLE: Record<HomeKind, T> = {
  chemist: p("My pharmacy", "నా ఫార్మసీ"),
  distributor: p("My distribution business", "నా డిస్ట్రిబ్యూషన్ వ్యాపారం"),
  hospital: p("My hospital", "నా ఆసుపత్రి"),
  clinic: p("My clinic", "నా క్లినిక్"),
  patient: p("My health home", "నా ఆరోగ్య హోమ్"),
};
const ACCOUNT_TO_KIND: Record<string, HomeKind> = {
  chemist: "chemist",
  distributor: "distributor",
  hospital: "hospital",
  doctor: "clinic",
  patient: "patient",
};

/** Heading for the signed-in home: by the first workspace kind, else by account type, else "My pharmacy". */
export function homeTitle(
  accountType: string | null | undefined,
  firstKind: string | null | undefined,
): T {
  const k =
    homeKind(firstKind) ??
    (accountType && Object.hasOwn(ACCOUNT_TO_KIND, accountType)
      ? ACCOUNT_TO_KIND[accountType]
      : null);
  return HOME_TITLE[k ?? "chemist"];
}
