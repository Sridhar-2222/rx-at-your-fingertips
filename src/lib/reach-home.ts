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
  | "/biz"
  | "/photo-batch"
  | "/photo-check"
  | "/shop-poster";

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
  | "globe"
  | "user-cog";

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

// ---------- Chemist: TEN buttons (owner plan 8 Nov 2026: one page, buttons only, 2 × 5) ----------
// Short one-word buttons; each opens its actions. Hints are shown only on the Help page (/help).
const CHEMIST: ReachArea[] = [
  {
    id: "chemist-sell",
    kind: "chemist",
    icon: "receipt",
    title: p("Sell", "అమ్మకం"),
    intro: p("Make a bill for a customer.", "కస్టమర్‌కు బిల్లు చేయండి."),
    items: [
      go(
        "/sales-bill",
        p("Sales slip", "సేల్స్ స్లిప్"),
        p("Write a sale; stock goes down by itself", "అమ్మకం రాయండి; స్టాక్ దానంతట అదే తగ్గుతుంది"),
      ),
      go(
        "/patient-orders",
        p("Patient orders", "పేషెంట్ ఆర్డర్లు"),
        p(
          "Orders patients sent from phone or WhatsApp",
          "పేషెంట్లు ఫోన్ లేదా వాట్సాప్ నుండి పంపిన ఆర్డర్లు",
        ),
      ),
      soon(
        p("GST invoice", "GST ఇన్వాయిస్"),
        p("Invoice with CGST, SGST and IGST checks", "CGST, SGST, IGST తనిఖీలతో ఇన్వాయిస్"),
      ),
      soon(
        p("Print & share", "ప్రింట్ & షేర్"),
        p("Print or WhatsApp the bill", "బిల్లును ప్రింట్ లేదా వాట్సాప్ చేయండి"),
      ),
    ],
  },
  {
    id: "chemist-buy",
    kind: "chemist",
    icon: "shopping-cart",
    title: p("Buy", "కొనుగోలు"),
    intro: p(
      "Enter what you bought from distributors.",
      "డిస్ట్రిబ్యూటర్ల నుండి కొన్నది నమోదు చేయండి.",
    ),
    items: [
      go(
        "/purchase-invoice",
        p("Purchase bill", "కొనుగోలు బిల్లు"),
        p("Add a distributor bill to your stock", "డిస్ట్రిబ్యూటర్ బిల్లును స్టాక్‌లో చేర్చండి"),
      ),
      go(
        "/orders",
        p("Distributor bills", "డిస్ట్రిబ్యూటర్ బిల్లులు"),
        p("Bills sent to you and what is still due", "మీకు వచ్చిన బిల్లులు, ఇంకా బాకీ ఉన్నది"),
      ),
      go(
        "/orders",
        p("Returns", "రిటర్న్‌లు"),
        p(
          "Send items back to a distributor for credit",
          "క్రెడిట్ కోసం సరుకు డిస్ట్రిబ్యూటర్‌కు తిరిగి పంపండి",
        ),
      ),
      go(
        "/stock-moves",
        p("Purchases & sales", "కొనుగోళ్లు & అమ్మకాలు"),
        p("Every stock movement, day by day", "ప్రతి స్టాక్ కదలిక, రోజువారీగా"),
      ),
      soon(
        p("Bill photo reading", "బిల్లు ఫోటో చదవడం"),
        p(
          "A bill photo is read; you check it against the paper",
          "బిల్లు ఫోటో చదువుతుంది; మీరు కాగితంతో సరిచూస్తారు",
        ),
      ),
    ],
  },
  {
    id: "chemist-stock",
    kind: "chemist",
    icon: "boxes",
    title: p("Stock", "స్టాక్"),
    intro: p("See and correct what is on your shelves.", "మీ అరలలో ఉన్నది చూసి సరిచేయండి."),
    items: [
      go(
        "/stock-book",
        p("Stock book", "స్టాక్ బుక్"),
        p(
          "Opening, purchases, sales and closing",
          "ప్రారంభ నిల్వ, కొనుగోళ్లు, అమ్మకాలు, ముగింపు నిల్వ",
        ),
      ),
      go(
        "/shop-stock",
        p("Products", "ఉత్పత్తులు"),
        p(
          "Add or count the products in your shop",
          "మీ షాప్‌లో ఉత్పత్తులు చేర్చండి లేదా లెక్కించండి",
        ),
      ),
      go(
        "/photo-batch",
        p("Product photos", "ఉత్పత్తి ఫోటోలు"),
        p("Many product photos at once, read for you", "ఒకేసారి చాలా ఫోటోలు, మీ కోసం చదువుతుంది"),
      ),
      go(
        "/photo-check",
        p("Check & confirm", "తనిఖీ & నిర్ధారణ"),
        p("Confirm what was read from the photos", "ఫోటోల నుండి చదివినది నిర్ధారించండి"),
      ),
      go(
        "/stock-records",
        p("Expiry", "ఎక్స్‌పైరీ"),
        p("Items close to expiry and their value", "ఎక్స్‌పైరీకి దగ్గరగా ఉన్నవి, వాటి విలువ"),
      ),
      go(
        "/special-drugs",
        p("Special drugs", "ప్రత్యేక మందులు"),
        p("Register for scheduled medicines", "షెడ్యూల్డ్ మందుల రిజిస్టర్"),
      ),
    ],
  },
  {
    id: "chemist-order",
    kind: "chemist",
    icon: "truck",
    title: p("Order", "ఆర్డర్"),
    intro: p("Order from your distributors.", "మీ డిస్ట్రిబ్యూటర్ల నుండి ఆర్డర్ చేయండి."),
    items: [
      go("/shortages", p("Shortage list", "కొరత జాబితా"), p("What is running out", "అయిపోతున్నవి")),
      go(
        "/orders",
        p("Send & track orders", "ఆర్డర్ పంపండి & చూడండి"),
        p(
          "Order from distributors and see the status",
          "డిస్ట్రిబ్యూటర్ల నుండి ఆర్డర్ చేసి స్థితి చూడండి",
        ),
      ),
      soon(
        p("Stockist directory", "స్టాకిస్ట్ డైరెక్టరీ"),
        p("Find distributors near you", "మీ దగ్గర డిస్ట్రిబ్యూటర్లను కనుగొనండి"),
      ),
    ],
  },
  {
    id: "chemist-patients",
    kind: "chemist",
    icon: "users",
    title: p("Patients", "పేషెంట్లు"),
    intro: p("Serve and remind your patients.", "మీ పేషెంట్లకు సేవ చేయండి, గుర్తు చేయండి."),
    items: [
      go(
        "/rx-reading",
        p("Read prescription", "ప్రిస్క్రిప్షన్ చదవండి"),
        p(
          "Photo of a prescription; you confirm each line",
          "ప్రిస్క్రిప్షన్ ఫోటో; ప్రతి లైన్ మీరు నిర్ధారిస్తారు",
        ),
      ),
      go(
        "/patient-orders",
        p("Pre-orders", "ప్రీ-ఆర్డర్లు"),
        p(
          "Shop code, medicine lists, shared records",
          "షాప్ కోడ్, మందుల జాబితాలు, షేర్ చేసిన రికార్డులు",
        ),
      ),
      go(
        "/shop-poster",
        p("Join poster", "జాయిన్ పోస్టర్"),
        p("Patients join your shop by scanning", "పేషెంట్లు స్కాన్ చేసి మీ షాప్‌లో చేరతారు"),
      ),
      soon(
        p("Patient history", "పేషెంట్ చరిత్ర"),
        p("Past purchases of one patient", "ఒక పేషెంట్ గత కొనుగోళ్లు"),
      ),
    ],
  },
  {
    id: "chemist-money",
    kind: "chemist",
    icon: "wallet",
    title: p("Money", "డబ్బు"),
    intro: p("Today's money, accounts and dues.", "ఈరోజు డబ్బు, ఖాతాలు, బాకీలు."),
    items: [
      go(
        "/biz",
        p("Today & accounts", "ఈరోజు & ఖాతాలు"),
        p("Sales, expenses, cash and monthly summary", "అమ్మకాలు, ఖర్చులు, నగదు, నెలవారీ సారాంశం"),
      ),
      go(
        "/orders",
        p("Dues", "బాకీలు"),
        p("What you owe distributors", "డిస్ట్రిబ్యూటర్లకు మీరు ఇవ్వాల్సింది"),
      ),
      soon(
        p("Profit & GST", "లాభం & GST"),
        p(
          "Profit and loss, balance sheet, GST to pay",
          "లాభనష్టాలు, బ్యాలెన్స్ షీట్, చెల్లించాల్సిన GST",
        ),
      ),
    ],
  },
  {
    id: "chemist-reports",
    kind: "chemist",
    icon: "bar-chart",
    title: p("Reports", "రిపోర్టులు"),
    intro: p("Numbers for any period.", "ఏ కాలానికైనా లెక్కలు."),
    items: [
      go(
        "/stock-report",
        p("Stock report", "స్టాక్ రిపోర్ట్"),
        p("Purchases, sales and balance for any dates", "ఏ తేదీలకైనా కొనుగోళ్లు, అమ్మకాలు, నిల్వ"),
      ),
      go(
        "/stock-review",
        p("Stock check", "స్టాక్ తనిఖీ"),
        p("Where counts and records differ", "లెక్క, రికార్డు తేడా ఉన్న చోట్లు"),
      ),
      soon(
        p("Fast movers", "వేగంగా అమ్ముడయ్యేవి"),
        p("Medicines that sell fastest", "వేగంగా అమ్ముడయ్యే మందులు"),
      ),
      soon(p("Margin", "మార్జిన్"), p("Profit margin by medicine", "మందు వారీగా లాభ మార్జిన్")),
    ],
  },
  {
    id: "chemist-staff",
    kind: "chemist",
    icon: "user-cog",
    title: p("Staff", "సిబ్బంది"),
    intro: p("People who work in your shop.", "మీ షాప్‌లో పనిచేసేవారు."),
    items: [
      go(
        "/biz",
        p("Attendance & advances", "హాజరు & అడ్వాన్సులు"),
        p("Attendance, advances and salaries", "హాజరు, అడ్వాన్సులు, జీతాలు"),
      ),
    ],
  },
  {
    id: "chemist-documents",
    kind: "chemist",
    icon: "folder",
    title: p("Documents", "పత్రాలు"),
    intro: p("Papers kept safely.", "భద్రంగా ఉంచిన పత్రాలు."),
    items: [
      go(
        "/rx-reading",
        p("Prescriptions", "ప్రిస్క్రిప్షన్లు"),
        p("Prescriptions your shop stored", "మీ షాప్ దాచిన ప్రిస్క్రిప్షన్లు"),
      ),
      go(
        "/my-health",
        p("My health", "నా ఆరోగ్యం"),
        p("Your own private health records", "మీ సొంత ప్రైవేట్ ఆరోగ్య రికార్డులు"),
      ),
      soon(
        p("Shop documents", "షాప్ పత్రాలు"),
        p(
          "Licences and papers with renewal reminders",
          "లైసెన్సులు, పత్రాలు, రెన్యువల్ గుర్తుచేతలతో",
        ),
      ),
    ],
  },
  {
    id: "chemist-learn",
    kind: "chemist",
    icon: "graduation-cap",
    title: p("Learn", "నేర్చుకోండి"),
    intro: p("Doctors, videos and health alerts.", "డాక్టర్లు, వీడియోలు, ఆరోగ్య ప్రకటనలు."),
    items: [
      go(
        "/doctors",
        p("Doctors", "డాక్టర్లు"),
        p("Doctors and hospitals near you", "మీ దగ్గర డాక్టర్లు, ఆసుపత్రులు"),
      ),
      go(
        "/learn",
        p("Videos", "వీడియోలు"),
        p("Short learning videos", "చిన్న నేర్చుకునే వీడియోలు"),
      ),
      go(
        "/announcements",
        p("Health alerts", "ఆరోగ్య ప్రకటనలు"),
        p("Free OPD, camps and emergency notices", "ఉచిత OPD, క్యాంపులు, అత్యవసర ప్రకటనలు"),
      ),
    ],
  },
];

/** Old chemist Reach pages (before 8 Nov 2026) open their new button, so saved links keep working. */
export const LEGACY_REACH: Record<string, string> = {
  "chemist-patient": "chemist-patients",
  "chemist-stockist": "chemist-order",
  "chemist-shop-stock": "chemist-stock",
  "chemist-invoicing": "chemist-sell",
  "chemist-purchase": "chemist-buy",
  "chemist-transactions": "chemist-buy",
  "chemist-accounting": "chemist-money",
};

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
  const key = id && Object.hasOwn(LEGACY_REACH, id) ? LEGACY_REACH[id] : id;
  return ALL_REACH_AREAS.find((a) => a.id === key) ?? null;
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

/** Grid columns: 1 button = full width; 3, 6 or 9 buttons in three columns; any other count in two (2 × 5 for ten). */
export function reachColumns(count: number): 1 | 2 | 3 {
  return count <= 1 ? 1 : count % 3 === 0 ? 3 : 2;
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
  help: p("Help", "సహాయం"),
  helpTitle: p("What each button does", "ప్రతి బటన్ ఏమి చేస్తుంది"),
  notBuiltNote: p(
    "Items marked “Not built yet” are planned; they do not save or send anything today.",
    "“ఇంకా సిద్ధం కాలేదు” అని ఉన్నవి ప్రణాళికలో ఉన్నాయి; ఇవి ఈరోజు ఏదీ సేవ్ చేయవు, పంపవు.",
  ),
};
