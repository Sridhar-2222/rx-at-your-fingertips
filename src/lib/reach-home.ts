// "Reach" dashboards: one simple home per role, with a few large Reach buttons.
// Each button opens its own benefit page (/reach/$area) listing what the person can do there.
// An item either opens a screen that already exists (to) or is marked "Not built yet" (no to),
// so the dashboard never claims a feature that is not there. Text is {en, te}, read via useLang().
import type { TaskPath } from "./role-home";
import { tasksFor, type HomeKind } from "./role-home";

type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

/** Screens a Reach item may open: the existing task screens plus the analytics page. */
export type ReachPath =
  | TaskPath
  | "/business-analytics"
  | "/stock-report"
  | "/announcements"
  | "/stock-book"
  | "/whatsapp-link"
  | "/accounts"
  | "/attendance"
  | "/daily-summary"
  | "/bulk-reminder"
  | "/biz";

export type ReachIcon =
  | "users"
  | "megaphone"
  | "building"
  | "wallet"
  | "store"
  | "boxes"
  | "truck"
  | "receipt"
  | "shopping-cart"
  | "arrow-left-right"
  | "folder"
  | "bar-chart"
  | "calculator"
  | "file-text"
  | "hospital"
  | "pill"
  | "heart-pulse"
  | "life-buoy"
  | "graduation-cap"
  | "clipboard"
  | "stethoscope"
  | "globe";

export type ReachItem = { title: T; hint: T; to?: ReachPath };
export type ReachArea = {
  id: string;
  kind: HomeKind;
  icon: ReachIcon;
  title: T;
  intro: T;
  items: ReachItem[];
};

const go = (to: ReachPath, title: T, hint: T): ReachItem => ({ to, title, hint });
const soon = (title: T, hint: T): ReachItem => ({ title, hint });

// ---------- Practicing doctor (workspace kind "clinic"): ONE button ----------
const DOCTOR: ReachArea[] = [
  {
    id: "doctor-patients",
    kind: "clinic",
    icon: "users",
    title: p("Reach Your Patients", "మీ పేషెంట్లను చేరండి"),
    intro: p(
      "Everything you share with patients, in one place. Patient messages need the patient's consent.",
      "పేషెంట్లతో మీరు పంచుకునేవన్నీ ఒకే చోట. పేషెంట్ సందేశాలకు పేషెంట్ అనుమతి అవసరం.",
    ),
    items: [
      go(
        "/customer-vault",
        p("Customer vault", "కస్టమర్ వాల్ట్"),
        p("Customers' files kept privately; search inside them", "కస్టమర్ ఫైళ్ళు ప్రైవేట్‌గా; వాటిలో వెతకండి"),
      ),
      go(
        "/doctors",
        p("My doctor profile", "నా డాక్టర్ ప్రొఫైల్"),
        p("Timings, specialty and phone patients see", "పేషెంట్లు చూసే సమయాలు, స్పెషాలిటీ, ఫోన్"),
      ),
      go(
        "/learn",
        p("Patient education clips", "పేషెంట్ విద్యా వీడియోలు"),
        p("Publish short approved health videos", "ఆమోదించిన చిన్న ఆరోగ్య వీడియోలు ప్రచురించండి"),
      ),
      go(
        "/directory",
        p("Hospital referrals", "ఆసుపత్రి రిఫరల్స్"),
        p(
          "Hospitals, labs and emergency services by town",
          "పట్టణం వారీగా ఆసుపత్రులు, ల్యాబ్‌లు, అత్యవసర సేవలు",
        ),
      ),
      soon(
        p("Patient directory", "పేషెంట్ డైరెక్టరీ"),
        p(
          "Your consenting patients and their contact",
          "అనుమతి ఇచ్చిన మీ పేషెంట్లు, వారి సంప్రదింపు",
        ),
      ),
      go(
        "/announcements",
        p("Free OPD announcements", "ఉచిత OPD ప్రకటనలు"),
        p("Dates, timings and place of free OPD", "ఉచిత OPD తేదీలు, సమయాలు, స్థలం"),
      ),
      go(
        "/announcements",
        p("Health camps & campaigns", "హెల్త్ క్యాంపులు & ప్రచారాలు"),
        p("Seasonal, vaccination and awareness drives", "సీజనల్, టీకా, అవగాహన కార్యక్రమాలు"),
      ),
      go(
        "/announcements",
        p("Emergency declarations", "అత్యవసర ప్రకటనలు"),
        p(
          "Dated, marked notices by authorised doctors only",
          "అధికారం ఉన్న డాక్టర్లు మాత్రమే, తేదీతో గుర్తించిన ప్రకటనలు",
        ),
      ),
      soon(
        p("Follow-up & appointments", "ఫాలో-అప్ & అపాయింట్‌మెంట్లు"),
        p("Reminders and appointment messages", "గుర్తుచేతలు, అపాయింట్‌మెంట్ సందేశాలు"),
      ),
      soon(
        p("WhatsApp to patients", "పేషెంట్లకు వాట్సాప్"),
        p(
          "Consent-based messages via WhatsApp Cloud API",
          "వాట్సాప్ క్లౌడ్ API ద్వారా అనుమతితో సందేశాలు",
        ),
      ),
    ],
  },
];

// ---------- Hospital: THREE buttons ----------
const HOSPITAL: ReachArea[] = [
  {
    id: "hospital-patients",
    kind: "hospital",
    icon: "users",
    title: p("Reach Your Patients", "మీ పేషెంట్లను చేరండి"),
    intro: p("Patient-facing services of your hospital.", "మీ ఆసుపత్రి పేషెంట్ సేవలు."),
    items: [
      go(
        "/customer-vault",
        p("Customer vault", "కస్టమర్ వాల్ట్"),
        p("Customers' files kept privately; search inside them", "కస్టమర్ ఫైళ్ళు ప్రైవేట్‌గా; వాటిలో వెతకండి"),
      ),
      go(
        "/doctors",
        p("Hospital profile", "ఆసుపత్రి ప్రొఫైల్"),
        p(
          "Specialties, 24×7 emergency, insurance desk",
          "స్పెషాలిటీలు, 24×7 అత్యవసరం, ఇన్సూరెన్స్ డెస్క్",
        ),
      ),
      go(
        "/learn",
        p("Patient education clips", "పేషెంట్ విద్యా వీడియోలు"),
        p("Publish short approved health videos", "ఆమోదించిన చిన్న ఆరోగ్య వీడియోలు ప్రచురించండి"),
      ),
      go(
        "/directory",
        p("Referral directory", "రిఫరల్ డైరెక్టరీ"),
        p("Hospitals, labs and emergency services", "ఆసుపత్రులు, ల్యాబ్‌లు, అత్యవసర సేవలు"),
      ),
      go(
        "/announcements",
        p("Announcements", "ప్రకటనలు"),
        p(
          "Free OPD, camps, vaccination and emergency notices",
          "ఉచిత OPD, క్యాంపులు, టీకాలు, అత్యవసర ప్రకటనలు",
        ),
      ),
      soon(
        p("Patient registration", "పేషెంట్ నమోదు"),
        p("Register new patients with consent", "అనుమతితో కొత్త పేషెంట్ల నమోదు"),
      ),
      soon(
        p("Appointments", "అపాయింట్‌మెంట్లు"),
        p("Book and confirm OPD visits", "OPD సందర్శనలు బుక్ చేసి నిర్ధారించండి"),
      ),
      soon(
        p("Admissions & discharge", "అడ్మిషన్ & డిశ్చార్జ్"),
        p("Admit, transfer and discharge summary", "అడ్మిట్, బదిలీ, డిశ్చార్జ్ సారాంశం"),
      ),
      soon(
        p("Records & follow-up", "రికార్డులు & ఫాలో-అప్"),
        p("Patient records and follow-up reminders", "పేషెంట్ రికార్డులు, ఫాలో-అప్ గుర్తుచేతలు"),
      ),
    ],
  },
  {
    id: "hospital-departments",
    kind: "hospital",
    icon: "building",
    title: p("Reach Your Departments", "మీ విభాగాలను చేరండి"),
    intro: p(
      "Each department will get its own page and staff permissions.",
      "ప్రతి విభాగానికి సొంత పేజీ, సిబ్బంది అనుమతులు ఉంటాయి.",
    ),
    items: [
      soon(
        p("OPD", "ఓపీడీ (OPD)"),
        p("Queue, consultations and prescriptions", "క్యూ, సంప్రదింపులు, ప్రిస్క్రిప్షన్లు"),
      ),
      soon(
        p("IPD / wards", "IPD / వార్డులు"),
        p("Beds, admissions and ward rounds", "బెడ్లు, అడ్మిషన్లు, వార్డు రౌండ్లు"),
      ),
      soon(
        p("Pharmacy", "ఫార్మసీ"),
        p("Hospital pharmacy stock and issues", "ఆసుపత్రి ఫార్మసీ స్టాక్, జారీ"),
      ),
      soon(
        p("Laboratory", "ల్యాబొరేటరీ"),
        p("Test orders and reports", "పరీక్ష ఆర్డర్లు, రిపోర్టులు"),
      ),
      soon(
        p("Radiology", "రేడియాలజీ"),
        p("Scan orders and reports", "స్కాన్ ఆర్డర్లు, రిపోర్టులు"),
      ),
      soon(
        p("Nursing", "నర్సింగ్"),
        p("Shifts, care notes and handovers", "షిఫ్టులు, సంరక్షణ నోట్లు, హ్యాండోవర్"),
      ),
    ],
  },
  {
    id: "hospital-accounts",
    kind: "hospital",
    icon: "wallet",
    title: p("Reach Your Accounts", "మీ ఖాతాలను చేరండి"),
    intro: p(
      "Upload your billing, collection and expense files to see reports.",
      "రిపోర్టుల కోసం మీ బిల్లింగ్, వసూళ్ళు, ఖర్చుల ఫైళ్ళు అప్‌లోడ్ చేయండి.",
    ),
    items: [
      go(
        "/business-analytics",
        p("Business reports", "వ్యాపార రిపోర్టులు"),
        p("Excel/CSV: income, expenses, profit, dues", "Excel/CSV: ఆదాయం, ఖర్చులు, లాభం, బాకీలు"),
      ),
      soon(
        p("Billing & collections", "బిల్లింగ్ & వసూళ్ళు"),
        p("Patient bills and receipts in the app", "యాప్‌లో పేషెంట్ బిల్లులు, రసీదులు"),
      ),
      soon(
        p("Supplier payments", "సరఫరాదారు చెల్లింపులు"),
        p("Pay and track supplier dues", "సరఫరాదారు బాకీలు చెల్లించి ట్రాక్ చేయండి"),
      ),
    ],
  },
];

// ---------- Distributor: TWO buttons ----------
const DISTRIBUTOR: ReachArea[] = [
  {
    id: "distributor-chemists",
    kind: "distributor",
    icon: "store",
    title: p("Reach Your Chemists", "మీ కెమిస్టులను చేరండి"),
    intro: p(
      "Your linked chemists, their orders, bills and dues.",
      "లింక్ అయిన మీ కెమిస్టులు, వారి ఆర్డర్లు, బిల్లులు, బాకీలు.",
    ),
    items: [
      go(
        "/customer-vault",
        p("Customer vault", "కస్టమర్ వాల్ట్"),
        p("Customers' files kept privately; search inside them", "కస్టమర్ ఫైళ్ళు ప్రైవేట్‌గా; వాటిలో వెతకండి"),
      ),
      go(
        "/orders",
        p("Orders received", "అందిన ఆర్డర్లు"),
        p("Confirm, price and bill chemist orders", "కెమిస్ట్ ఆర్డర్లు నిర్ధారించి, ధర, బిల్లు"),
      ),
      go(
        "/orders",
        p("Chemists & invitations", "కెమిస్టులు & ఆహ్వానాలు"),
        p("Linked chemists and invite codes", "లింక్ అయిన కెమిస్టులు, ఆహ్వాన కోడ్‌లు"),
      ),
      go(
        "/orders",
        p("Outstanding & payments", "బాకీలు & చెల్లింపులు"),
        p(
          "Chemist-wise ledger, payments, returns",
          "కెమిస్ట్ వారీ లెడ్జర్, చెల్లింపులు, రిటర్నులు",
        ),
      ),
      go(
        "/stock-import",
        p("Stock shown to chemists", "కెమిస్టులకు చూపే స్టాక్"),
        p("Choose what each chemist can see", "ప్రతి కెమిస్ట్ ఏమి చూడాలో ఎంచుకోండి"),
      ),
      go(
        "/business-analytics",
        p("Chemist-wise sales history", "కెమిస్ట్ వారీ అమ్మకాల చరిత్ర"),
        p("From your uploaded sales file", "మీరు అప్‌లోడ్ చేసిన అమ్మకాల ఫైల్ నుండి"),
      ),
      soon(
        p("Deliveries tracking", "డెలివరీ ట్రాకింగ్"),
        p("Dispatch and delivery status", "పంపిణీ, డెలివరీ స్థితి"),
      ),
    ],
  },
  {
    id: "distributor-inventory",
    kind: "distributor",
    icon: "boxes",
    title: p("Reach Your Inventory", "మీ ఇన్వెంటరీని చేరండి"),
    intro: p("Your stock files and business analytics.", "మీ స్టాక్ ఫైళ్ళు, వ్యాపార విశ్లేషణ."),
    items: [
      go(
        "/stock-import",
        p("Current stock upload", "ప్రస్తుత స్టాక్ అప్‌లోడ్"),
        p("Excel or CSV stock list, past imports", "Excel లేదా CSV స్టాక్ జాబితా, గత దిగుమతులు"),
      ),
      go(
        "/business-analytics",
        p("Business analytics", "వ్యాపార విశ్లేషణ"),
        p("3, 6, 12 months or custom: profit, movement", "3, 6, 12 నెలలు లేదా ఎంపిక: లాభం, కదలిక"),
      ),
      go(
        "/orders",
        p("Returns & adjustments", "రిటర్నులు & సర్దుబాట్లు"),
        p("Chemist returns and credit notes", "కెమిస్ట్ రిటర్నులు, క్రెడిట్ నోట్లు"),
      ),
      soon(
        p("Batch & expiry alerts", "బ్యాచ్ & గడువు హెచ్చరికలు"),
        p("Near-expiry stock by batch", "బ్యాచ్ వారీ గడువు దగ్గర స్టాక్"),
      ),
      go(
        "/learn",
        p("Learning videos", "నేర్చుకునే వీడియోలు"),
        p("Short how-to clips in Telugu and English", "తెలుగు, ఇంగ్లీష్‌లో చిన్న వీడియోలు"),
      ),
    ],
  },
];

// ---------- Chemist: NINE buttons (3 × 3) ----------
const CHEMIST: ReachArea[] = [
  {
    id: "chemist-patient",
    kind: "chemist",
    icon: "users",
    title: p("Reach Patient", "పేషెంట్‌ను చేరండి"),
    intro: p(
      "Patients who joined your shop and their medicine lists.",
      "మీ షాప్‌లో చేరిన పేషెంట్లు, వారి మందుల జాబితాలు.",
    ),
    items: [
      go(
        "/patient-orders",
        p("Patient pre-orders", "రోగుల ప్రీ-ఆర్డర్లు"),
        p(
          "Shop code, medicine lists, shared prescriptions",
          "షాప్ కోడ్, మందుల జాబితాలు, పంచుకున్న ప్రిస్క్రిప్షన్లు",
        ),
      ),
      go(
        "/rx-reading",
        p("Prescription reading", "ప్రిస్క్రిప్షన్ చదవడం"),
        p(
          "Store a prescription and confirm each line",
          "ప్రిస్క్రిప్షన్ ఉంచి ప్రతి వరుస నిర్ధారించండి",
        ),
      ),
      go(
        "/doctors",
        p("Doctors & hospitals", "డాక్టర్లు & ఆసుపత్రులు"),
        p("Refer patients by specialty and town", "స్పెషాలిటీ, పట్టణం వారీగా రోగులను రిఫర్ చేయండి"),
      ),
      soon(
        p("Add new patient", "కొత్త రోగిని చేర్చండి"),
        p("Register a walk-in patient with consent", "అనుమతితో వచ్చిన రోగిని నమోదు చేయండి"),
      ),
      soon(
        p("Patient history", "రోగి చరిత్ర"),
        p(
          "Past purchases and prescriptions per patient",
          "ప్రతి రోగి గత కొనుగోళ్లు, ప్రిస్క్రిప్షన్లు",
        ),
      ),
      soon(
        p("Medicine reminders", "మందుల గుర్తుచేతలు"),
        p("Refill and dose reminders for patients", "రోగులకు రీఫిల్, మోతాదు గుర్తుచేతలు"),
      ),
      soon(
        p("Patient follow-up", "రోగి ఫాలో-అప్"),
        p("Follow up after a sale or prescription", "అమ్మకం లేదా ప్రిస్క్రిప్షన్ తర్వాత ఫాలో-అప్"),
      ),
      soon(
        p("WhatsApp to patients", "రోగులకు వాట్సాప్"),
        p(
          "Consent-based messages via WhatsApp Cloud API",
          "వాట్సాప్ క్లౌడ్ API ద్వారా అనుమతితో సందేశాలు",
        ),
      ),
      soon(
        p("Rx medicine matching", "ప్రిస్క్రిప్షన్ మందుల సరిపోలిక"),
        p(
          "Read medicine names and match with your stock",
          "మందుల పేర్లు చదివి మీ స్టాక్‌తో సరిపోల్చండి",
        ),
      ),
    ],
  },
  {
    id: "chemist-stockist",
    kind: "chemist",
    icon: "truck",
    title: p("Reach Stockist", "స్టాకిస్ట్‌ను చేరండి"),
    intro: p(
      "Order from your distributors and track what is short.",
      "మీ డిస్ట్రిబ్యూటర్ల నుండి ఆర్డర్, కొరత ట్రాక్.",
    ),
    items: [
      go(
        "/shortages",
        p("Shortage list", "కొరత జాబితా"),
        p("Note what is short and order it", "తక్కువ ఉన్నవి నమోదు చేసి ఆర్డర్ చేయండి"),
      ),
      go(
        "/orders",
        p("Orders to distributors", "డిస్ట్రిబ్యూటర్లకు ఆర్డర్లు"),
        p("Order, distributor stock, invitations", "ఆర్డర్, డిస్ట్రిబ్యూటర్ స్టాక్, ఆహ్వానాలు"),
      ),
      soon(
        p("Stockist directory", "స్టాకిస్టుల జాబితా"),
        p("Find and search stockists and distributors", "స్టాకిస్టులు, డిస్ట్రిబ్యూటర్లను వెతకండి"),
      ),
      soon(
        p("WhatsApp to stockists", "స్టాకిస్టులకు వాట్సాప్"),
        p("Send orders and messages on WhatsApp", "వాట్సాప్‌లో ఆర్డర్లు, సందేశాలు పంపండి"),
      ),
    ],
  },
  {
    id: "chemist-shop-stock",
    kind: "chemist",
    icon: "pill",
    title: p("Reach Stock in Your Shop", "మీ షాప్ స్టాక్‌ను చేరండి"),
    intro: p(
      "Photograph products and keep shelf stock right.",
      "ఉత్పత్తుల ఫోటోలు తీసి షెల్ఫ్ స్టాక్ సరిగ్గా ఉంచండి.",
    ),
    items: [
      go(
        "/stock-book",
        p("Daily stock book", "రోజువారీ స్టాక్ పుస్తకం"),
        p(
          "Opening + purchases − sales = closing stock",
          "ప్రారంభ + కొనుగోళ్లు − అమ్మకాలు = ముగింపు స్టాక్",
        ),
      ),
      go(
        "/shop-stock",
        p("Product photos", "ఉత్పత్తి ఫోటోలు"),
        p(
          "Label photos, then product, batch, expiry, MRP",
          "లేబుల్ ఫోటోలు, తర్వాత ఉత్పత్తి, బ్యాచ్, గడువు, MRP",
        ),
      ),
      go(
        "/stock-records",
        p("Stock records & expiry", "స్టాక్ రికార్డులు & గడువు"),
        p(
          "Find stock, expiry list, weekly shelf count",
          "స్టాక్ వెతకండి, గడువు జాబితా, వారపు షెల్ఫ్ లెక్క",
        ),
      ),
      go(
        "/special-drugs",
        p("Special-drug records", "ప్రత్యేక మందుల రికార్డులు"),
        p("Reconcile purchases with bills", "కొనుగోళ్లను బిల్లులతో సరిపోల్చండి"),
      ),
    ],
  },
  {
    id: "chemist-invoicing",
    kind: "chemist",
    icon: "receipt",
    title: p("Reach Invoicing", "ఇన్వాయిసింగ్‌ను చేరండి"),
    intro: p("Sales bills of your shop.", "మీ షాప్ అమ్మకాల బిల్లులు."),
    items: [
      go(
        "/sales-bill",
        p("Handwritten sales bill", "చేతిరాత అమ్మకాల బిల్లు"),
        p(
          "Bill photos, then items and quantities sold",
          "బిల్లు ఫోటోలు, తర్వాత అమ్మిన వస్తువులు, పరిమాణాలు",
        ),
      ),
      soon(
        p("GST sales invoice", "GST అమ్మకాల ఇన్వాయిస్"),
        p("Printed GST bill for customers", "కస్టమర్లకు ప్రింట్ చేసిన GST బిల్లు"),
      ),
      soon(
        p("Customer details", "కస్టమర్ వివరాలు"),
        p("Name and phone on the bill", "బిల్లుపై పేరు, ఫోన్"),
      ),
      soon(
        p("Print & share invoice", "ఇన్వాయిస్ ప్రింట్ & షేర్"),
        p("Print the bill or send it on WhatsApp", "బిల్లు ప్రింట్ చేయండి లేదా వాట్సాప్‌లో పంపండి"),
      ),
    ],
  },
  {
    id: "chemist-purchase",
    kind: "chemist",
    icon: "shopping-cart",
    title: p("Reach Purchase Data", "కొనుగోలు డేటాను చేరండి"),
    intro: p(
      "Distributor invoices and purchase entries.",
      "డిస్ట్రిబ్యూటర్ ఇన్వాయిసులు, కొనుగోలు నమోదులు.",
    ),
    items: [
      go(
        "/purchase-invoice",
        p("Purchase invoice", "కొనుగోలు ఇన్వాయిస్"),
        p(
          "Bill photos, then supplier, invoice and items",
          "బిల్లు ఫోటోలు, తర్వాత సరఫరాదారు, ఇన్వాయిస్, వస్తువులు",
        ),
      ),
      go(
        "/orders",
        p("Distributor bills", "డిస్ట్రిబ్యూటర్ బిల్లులు"),
        p("Bills received against your orders", "మీ ఆర్డర్లకు అందిన బిల్లులు"),
      ),
      go(
        "/orders",
        p("Returns to distributor", "డిస్ట్రిబ్యూటర్‌కు రిటర్నులు"),
        p(
          "Send near-expiry or damaged stock back for credit",
          "గడువు దగ్గర లేదా పాడైన స్టాక్‌ను క్రెడిట్ కోసం తిరిగి పంపండి",
        ),
      ),
    ],
  },
  {
    id: "chemist-transactions",
    kind: "chemist",
    icon: "arrow-left-right",
    title: p("Reach Transactions Data", "లావాదేవీల డేటాను చేరండి"),
    intro: p("Every purchase, sale and count in order.", "ప్రతి కొనుగోలు, అమ్మకం, లెక్క క్రమంగా."),
    items: [
      go(
        "/stock-moves",
        p("Purchase & sales", "కొనుగోలు & అమ్మకాలు"),
        p(
          "Daily sales, purchase entry, closing stock",
          "రోజువారీ అమ్మకాలు, కొనుగోలు నమోదు, ముగింపు స్టాక్",
        ),
      ),
    ],
  },
  {
    id: "chemist-documents",
    kind: "chemist",
    icon: "folder",
    title: p("Reach Your Documents", "మీ పత్రాలను చేరండి"),
    intro: p(
      "Prescriptions, your private files and how-to videos.",
      "ప్రిస్క్రిప్షన్లు, మీ ప్రైవేట్ ఫైళ్ళు, వీడియోలు.",
    ),
    items: [
      go(
        "/customer-vault",
        p("Customer vault", "కస్టమర్ వాల్ట్"),
        p("Customers' files kept privately; search inside them", "కస్టమర్ ఫైళ్ళు ప్రైవేట్‌గా; వాటిలో వెతకండి"),
      ),
      go(
        "/rx-reading",
        p("Stored prescriptions", "ఉంచిన ప్రిస్క్రిప్షన్లు"),
        p("Shop prescriptions and confirmed lines", "షాప్ ప్రిస్క్రిప్షన్లు, నిర్ధారించిన వరుసలు"),
      ),
      go(
        "/my-health",
        p("My personal vault", "నా వ్యక్తిగత వాల్ట్"),
        p(
          "Your own private files (not shop records)",
          "మీ స్వంత ప్రైవేట్ ఫైళ్ళు (షాప్ రికార్డులు కావు)",
        ),
      ),
      go(
        "/learn",
        p("Learning videos", "నేర్చుకునే వీడియోలు"),
        p("Short how-to clips in Telugu and English", "తెలుగు, ఇంగ్లీష్‌లో చిన్న వీడియోలు"),
      ),
      soon(
        p("Business documents", "వ్యాపార పత్రాలు"),
        p(
          "Licences, GST and supplier papers in one place",
          "లైసెన్సులు, GST, సరఫరాదారు పత్రాలు ఒకే చోట",
        ),
      ),
    ],
  },
  {
    id: "chemist-reports",
    kind: "chemist",
    icon: "bar-chart",
    title: p("Reach Stock Data & Reports", "స్టాక్ డేటా & రిపోర్టులను చేరండి"),
    intro: p(
      "What to reorder, what is expiring, and date-range totals.",
      "ఏది తెప్పించాలి, ఏది గడువు దగ్గర, తేదీల వారీ మొత్తాలు.",
    ),
    items: [
      go(
        "/stock-book",
        p("Daily stock book", "రోజువారీ స్టాక్ పుస్తకం"),
        p(
          "Opening + purchases − sales = closing stock",
          "ప్రారంభ + కొనుగోళ్లు − అమ్మకాలు = ముగింపు స్టాక్",
        ),
      ),
      go(
        "/stock-review",
        p("Stock review", "స్టాక్ సమీక్ష"),
        p(
          "Reorder, count, hold or re-photograph, and why",
          "ఏది తెప్పించాలి, లెక్కించాలి, ఆపాలి, మళ్ళీ ఫోటో — ఎందుకో",
        ),
      ),
      go(
        "/stock-report",
        p("Date-range report", "తేదీల వారీ రిపోర్ట్"),
        p("Purchases and sales between two dates", "రెండు తేదీల మధ్య కొనుగోళ్లు, అమ్మకాలు"),
      ),
      go(
        "/stock-records",
        p("Expiry list", "గడువు జాబితా"),
        p("Expired and near-expiry stock", "గడువు ముగిసిన, దగ్గర పడిన స్టాక్"),
      ),
      soon(
        p("Fast-moving medicines", "వేగంగా అమ్ముడయ్యే మందులు"),
        p("Top sellers by quantity", "పరిమాణం వారీగా ఎక్కువ అమ్ముడయ్యేవి"),
      ),
      soon(
        p("Profit & margin report", "లాభం & మార్జిన్ రిపోర్ట్"),
        p("Margin per product and per month", "ఉత్పత్తి, నెల వారీ మార్జిన్"),
      ),
      soon(
        p("Download reports", "రిపోర్టులు డౌన్‌లోడ్"),
        p("Save reports as Excel or PDF", "రిపోర్టులను Excel లేదా PDFగా సేవ్ చేయండి"),
      ),
    ],
  },
  {
    id: "chemist-accounting",
    kind: "chemist",
    icon: "calculator",
    title: p("Reach Accounting", "అకౌంటింగ్‌ను చేరండి"),
    intro: p("Shop accounts, staff and distributor dues.", "షాప్ ఖాతాలు, సిబ్బంది, డిస్ట్రిబ్యూటర్ బాకీలు."),
    items: [
      go(
        "/orders",
        p("Bills & dues ledger", "బిల్లులు & బాకీల లెడ్జర్"),
        p(
          "Billed, paid and outstanding per distributor",
          "డిస్ట్రిబ్యూటర్ వారీ బిల్లు, చెల్లింపు, బాకీ",
        ),
      ),
      go(
        "/biz",
        p("Business", "వ్యాపారం"),
        p("Accounts, bills, attendance, daily summary, reminders", "ఖాతాలు, బిల్లులు, హాజరు, రోజువారీ సారాంశం, రిమైండర్లు"),
      ),
    ],
  },
];

// ---------- Patient: NINE buttons (3 × 3) ----------
const PATIENT: ReachArea[] = [
  {
    id: "patient-documents",
    kind: "patient",
    icon: "file-text",
    title: p("My Documents", "నా పత్రాలు"),
    intro: p(
      "Your private prescriptions and reports. Only you can see them.",
      "మీ ప్రైవేట్ ప్రిస్క్రిప్షన్లు, రిపోర్టులు. మీరు మాత్రమే చూడగలరు.",
    ),
    items: [
      go(
        "/my-health",
        p("My health vault", "నా ఆరోగ్య వాల్ట్"),
        p(
          "Upload, view and share for a few days",
          "అప్‌లోడ్ చేయండి, చూడండి, కొన్ని రోజులు పంచుకోండి",
        ),
      ),
      go(
        "/whatsapp-link",
        p("Use on WhatsApp", "వాట్సాప్‌లో వాడండి"),
        p(
          "Order and save prescriptions by WhatsApp message",
          "వాట్సాప్ సందేశంతో ఆర్డర్, ప్రిస్క్రిప్షన్ సేవ్",
        ),
      ),
    ],
  },
  {
    id: "patient-hospitals",
    kind: "patient",
    icon: "hospital",
    title: p("Hospitals", "ఆసుపత్రులు"),
    intro: p("Hospitals near you by town.", "పట్టణం వారీగా మీ దగ్గర ఆసుపత్రులు."),
    items: [
      go(
        "/directory",
        p("Hospital list", "ఆసుపత్రుల జాబితా"),
        p("Telangana hospitals by town", "పట్టణం వారీగా తెలంగాణ ఆసుపత్రులు"),
      ),
    ],
  },
  {
    id: "patient-chemists",
    kind: "patient",
    icon: "store",
    title: p("Chemists", "మెడికల్ షాపులు"),
    intro: p(
      "Join your chemist shop and send your medicine list.",
      "మీ మెడికల్ షాప్‌లో చేరి మందుల జాబితా పంపండి.",
    ),
    items: [
      go(
        "/my-shops",
        p("My chemist shops", "నా మెడికల్ షాపులు"),
        p("Join a shop with its code, send your list", "షాప్ కోడ్‌తో చేరి జాబితా పంపండి"),
      ),
      go(
        "/whatsapp-link",
        p("Use on WhatsApp", "వాట్సాప్‌లో వాడండి"),
        p(
          "Order and save prescriptions by WhatsApp message",
          "వాట్సాప్ సందేశంతో ఆర్డర్, ప్రిస్క్రిప్షన్ సేవ్",
        ),
      ),
    ],
  },
  {
    id: "patient-personal",
    kind: "patient",
    icon: "heart-pulse",
    title: p("Personal Health", "వ్యక్తిగత ఆరోగ్యం"),
    intro: p("Your readings, medicines and refills.", "మీ రీడింగ్‌లు, మందులు, రీఫిల్స్."),
    items: [
      go(
        "/my-health",
        p("Vital check & refills", "వైటల్ చెక్ & రీఫిల్స్"),
        p("BP, sugar, sleep and refill reminders", "BP, షుగర్, నిద్ర, రీఫిల్ గుర్తుచేతలు"),
      ),
      go(
        "/my-medicines",
        p("My medicines card", "నా మందుల కార్డు"),
        p("Show, print or share your medicines", "మీ మందులు చూపండి, ప్రింట్ చేయండి, పంచుకోండి"),
      ),
    ],
  },
  {
    id: "patient-support",
    kind: "patient",
    icon: "life-buoy",
    title: p("Health Support", "ఆరోగ్య సహాయం"),
    intro: p(
      "Labs, ambulance, blood banks and emergency numbers.",
      "ల్యాబ్‌లు, అంబులెన్స్, బ్లడ్ బ్యాంక్‌లు, అత్యవసర నంబర్లు.",
    ),
    items: [
      go(
        "/directory",
        p("Labs & emergency", "ల్యాబ్‌లు & అత్యవసరం"),
        p("Use the Labs and Emergency tabs", "ల్యాబ్‌లు, అత్యవసరం ట్యాబ్‌లు వాడండి"),
      ),
    ],
  },
  {
    id: "patient-education",
    kind: "patient",
    icon: "graduation-cap",
    title: p("Health Education", "ఆరోగ్య విద్య"),
    intro: p("Short videos from verified publishers.", "ధృవీకరించిన ప్రచురణకర్తల చిన్న వీడియోలు."),
    items: [
      go(
        "/learn",
        p("Learning videos", "నేర్చుకునే వీడియోలు"),
        p("Short clips in Telugu and English", "తెలుగు, ఇంగ్లీష్‌లో చిన్న వీడియోలు"),
      ),
    ],
  },
  {
    id: "patient-records",
    kind: "patient",
    icon: "clipboard",
    title: p("Health Records", "ఆరోగ్య రికార్డులు"),
    intro: p("Your saved records and medicine history.", "మీ సేవ్ చేసిన రికార్డులు, మందుల చరిత్ర."),
    items: [
      go(
        "/my-health",
        p("Saved records", "సేవ్ చేసిన రికార్డులు"),
        p("Prescriptions, reports and readings", "ప్రిస్క్రిప్షన్లు, రిపోర్టులు, రీడింగ్‌లు"),
      ),
      go(
        "/my-medicines",
        p("Medicine history", "మందుల చరిత్ర"),
        p("Your current medicines list", "మీ ప్రస్తుత మందుల జాబితా"),
      ),
    ],
  },
  {
    id: "patient-services",
    kind: "patient",
    icon: "stethoscope",
    title: p("Healthcare Services", "వైద్య సేవలు"),
    intro: p("Doctors and hospitals by specialty.", "స్పెషాలిటీ వారీగా డాక్టర్లు, ఆసుపత్రులు."),
    items: [
      go(
        "/doctors",
        p("Find a doctor", "డాక్టర్‌ను వెతకండి"),
        p(
          "Doctors and hospitals by specialty and town",
          "స్పెషాలిటీ, పట్టణం వారీగా డాక్టర్లు, ఆసుపత్రులు",
        ),
      ),
    ],
  },
  {
    id: "patient-globe",
    kind: "patient",
    icon: "globe",
    title: p("Health Globe", "హెల్త్ గ్లోబ్"),
    intro: p(
      "Trusted health news and alerts from your area and beyond.",
      "మీ ప్రాంతం, బయటి నుండి నమ్మదగిన ఆరోగ్య వార్తలు, హెచ్చరికలు.",
    ),
    items: [
      go(
        "/announcements",
        p("Health alerts near you", "మీ దగ్గర ఆరోగ్య హెచ్చరికలు"),
        p("Camps, free OPD and seasonal alerts", "క్యాంపులు, ఉచిత OPD, సీజనల్ హెచ్చరికలు"),
      ),
      soon(
        p("World health updates", "ప్రపంచ ఆరోగ్య వార్తలు"),
        p("Verified public-health updates", "ధృవీకరించిన ప్రజారోగ్య వార్తలు"),
      ),
    ],
  },
];

const AREAS: Record<HomeKind, ReachArea[]> = {
  clinic: DOCTOR,
  hospital: HOSPITAL,
  distributor: DISTRIBUTOR,
  chemist: CHEMIST,
  patient: PATIENT,
};

export const ALL_REACH_AREAS: ReachArea[] = Object.values(AREAS).flat();

/** The Reach buttons for one role; unknown kinds get none (no guessing). */
export function reachAreasFor(kind: string | null | undefined): ReachArea[] {
  return kind && Object.hasOwn(AREAS, kind) ? AREAS[kind as HomeKind] : [];
}

export function reachArea(id: string | null | undefined): ReachArea | null {
  return ALL_REACH_AREAS.find((a) => a.id === id) ?? null;
}

/**
 * Task tiles of the old home that no Reach page opens. Business accounts reach their personal
 * vault (/my-health) from the Account section of the home instead, so it is not listed here.
 */
export function uncoveredTasks(kind: HomeKind): string[] {
  const reachable = new Set(reachAreasFor(kind).flatMap((a) => a.items.map((i) => i.to)));
  return tasksFor(kind)
    .map((task) => task.to)
    .filter((to) => !reachable.has(to) && !(to === "/my-health" && kind !== "patient"));
}

/** Grid columns: 1 button = full width, 2 = two columns, otherwise three columns (3×3 for nine). */
export function reachColumns(count: number): 1 | 2 | 3 {
  return count <= 1 ? 1 : count === 2 ? 2 : 3;
}

export const reachUi = {
  allTasks: p("All tasks (full list)", "అన్ని పనులు (పూర్తి జాబితా)"),
  notBuilt: p("Not built yet", "ఇంకా సిద్ధం కాలేదు"),
  open: p("Open", "తెరవండి"),
  notForYou: p(
    "This page is for a different kind of account. Go to your home to see your own Reach buttons.",
    "ఈ పేజీ వేరే రకం ఖాతా కోసం. మీ సొంత బటన్లు చూడటానికి మీ హోమ్‌కు వెళ్ళండి.",
  ),
  unknownPage: p("This page does not exist.", "ఈ పేజీ లేదు."),
  personalVault: p("My personal vault", "నా వ్యక్తిగత వాల్ట్"),
  notBuiltNote: p(
    "Items marked “Not built yet” are planned; they do not save or send anything today.",
    "“ఇంకా సిద్ధం కాలేదు” అని ఉన్నవి ప్రణాళికలో ఉన్నాయి; ఇవి ఈరోజు ఏదీ సేవ్ చేయవు, పంపవు.",
  ),
};
