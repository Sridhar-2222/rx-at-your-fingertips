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
  | "/photo-pilot"
  | "/shelf-check"
  | "/photo-batch"
  | "/photo-check"
  | "/shop-poster"
  | "/my-records"
  | "/gst-books"
  | "/diet-plan"
  | "/patient-register"
  | "/commands"
  | "/gst-invoice"
  | "/gst-purchase";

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

// ---------- Doctor (workspace kind "clinic"), hospital, distributor (owner plan 8 Nov 2026: buttons only) ----------
// A button whose actions are all "Not built yet" is hidden (visibleReachAreas) until one of them works.
const DOCTOR: ReachArea[] = [
  {
    id: "doctor-profile",
    kind: "clinic",
    icon: "stethoscope",
    title: p("Profile", "ప్రొఫైల్"),
    intro: p("What patients see about you.", "మీ గురించి పేషెంట్లు చూసేది."),
    items: [
      go(
        "/doctors",
        p("My profile", "నా ప్రొఫైల్"),
        p("Timings, specialty and phone patients see", "పేషెంట్లు చూసే సమయాలు, స్పెషాలిటీ, ఫోన్"),
      ),
    ],
  },
  {
    id: "doctor-announce",
    kind: "clinic",
    icon: "megaphone",
    title: p("Announce", "ప్రకటన"),
    intro: p(
      "Tell patients about free OPD, camps and emergencies.",
      "ఉచిత OPD, క్యాంపులు, అత్యవసరాల గురించి పేషెంట్లకు చెప్పండి.",
    ),
    items: [
      go(
        "/announcements",
        p("New notice", "కొత్త ప్రకటన"),
        p(
          "Free OPD, camps, vaccination; emergencies need a tick",
          "ఉచిత OPD, క్యాంపులు, టీకాలు; అత్యవసరానికి టిక్ అవసరం",
        ),
      ),
    ],
  },
  {
    id: "doctor-videos",
    kind: "clinic",
    icon: "graduation-cap",
    title: p("Videos", "వీడియోలు"),
    intro: p("Short health videos for patients.", "పేషెంట్ల కోసం చిన్న ఆరోగ్య వీడియోలు."),
    items: [
      go(
        "/learn",
        p("Publish video", "వీడియో ప్రచురించండి"),
        p("Upload short approved health videos", "ఆమోదించిన చిన్న ఆరోగ్య వీడియోలు అప్‌లోడ్ చేయండి"),
      ),
    ],
  },
  {
    id: "doctor-referrals",
    kind: "clinic",
    icon: "hospital",
    title: p("Referrals", "రిఫరల్స్"),
    intro: p(
      "Hospitals and labs to refer patients to.",
      "పేషెంట్లను పంపడానికి ఆసుపత్రులు, ల్యాబ్‌లు.",
    ),
    items: [
      go(
        "/directory",
        p("Hospitals & labs", "ఆసుపత్రులు & ల్యాబ్‌లు"),
        p(
          "Hospitals, labs and emergency services by town",
          "పట్టణం వారీగా ఆసుపత్రులు, ల్యాబ్‌లు, అత్యవసర సేవలు",
        ),
      ),
    ],
  },
  {
    id: "doctor-patient-care",
    kind: "clinic",
    icon: "users",
    title: p("Patients", "పేషెంట్లు"),
    intro: p("Your consenting patients.", "అనుమతి ఇచ్చిన మీ పేషెంట్లు."),
    items: [
      go(
        "/commands",
        p("Team commands", "బృంద ఆదేశాలు"),
        p(
          "Your own Meta AI instructions, by voice or tap",
          "మీ స్వంత Meta AI సూచనలు, వాయిస్ లేదా నొక్కి",
        ),
      ),
      go(
        "/diet-plan",
        p("Diet plan for a patient", "పేషెంట్‌కి ఆహార ప్రణాళిక"),
        p("Draft with Meta AI, check, then share", "Meta AIతో తయారు చేసి, సరిచూసి, పంపండి"),
      ),
      go(
        "/patient-register",
        p("Patient register", "పేషెంట్ రిజిస్టర్"),
        p(
          "Save patients by voice or typing; diet charts",
          "వాయిస్ లేదా టైప్‌తో పేషెంట్ల నమోదు; ఆహార చార్ట్‌లు",
        ),
      ),
      soon(
        p("Follow-up & appointments", "ఫాలో-అప్ & అపాయింట్‌మెంట్లు"),
        p("Reminders and appointment messages", "గుర్తుచేతలు, అపాయింట్‌మెంట్ సందేశాలు"),
      ),
    ],
  },
  {
    id: "doctor-documents",
    kind: "clinic",
    icon: "folder",
    title: p("Documents", "పత్రాలు"),
    intro: p("Your papers kept safely.", "మీ పత్రాలు భద్రంగా."),
    items: [
      soon(
        p("Clinic documents", "క్లినిక్ పత్రాలు"),
        p(
          "Registration and licences with renewal reminders",
          "రిజిస్ట్రేషన్, లైసెన్సులు, రెన్యువల్ గుర్తుచేతలతో",
        ),
      ),
    ],
  },
];

const HOSPITAL: ReachArea[] = [
  {
    id: "hospital-profile",
    kind: "hospital",
    icon: "building",
    title: p("Profile", "ప్రొఫైల్"),
    intro: p("What patients see about your hospital.", "మీ ఆసుపత్రి గురించి పేషెంట్లు చూసేది."),
    items: [
      go(
        "/doctors",
        p("Hospital profile", "ఆసుపత్రి ప్రొఫైల్"),
        p(
          "Specialties, 24×7 emergency, insurance desk",
          "స్పెషాలిటీలు, 24×7 అత్యవసరం, ఇన్సూరెన్స్ డెస్క్",
        ),
      ),
    ],
  },
  {
    id: "hospital-announce",
    kind: "hospital",
    icon: "megaphone",
    title: p("Announce", "ప్రకటన"),
    intro: p(
      "Free OPD, camps, vaccination and emergencies.",
      "ఉచిత OPD, క్యాంపులు, టీకాలు, అత్యవసరాలు.",
    ),
    items: [
      go(
        "/announcements",
        p("New notice", "కొత్త ప్రకటన"),
        p(
          "Free OPD, camps, vaccination; emergencies need a tick",
          "ఉచిత OPD, క్యాంపులు, టీకాలు; అత్యవసరానికి టిక్ అవసరం",
        ),
      ),
    ],
  },
  {
    id: "hospital-accounts",
    kind: "hospital",
    icon: "wallet",
    title: p("Accounts", "ఖాతాలు"),
    intro: p("Money in and out of your hospital.", "మీ ఆసుపత్రిలో వచ్చే, పోయే డబ్బు."),
    items: [
      go(
        "/business-analytics",
        p("Business reports", "వ్యాపార రిపోర్టులు"),
        p("Excel/CSV: income, expenses, profit, dues", "Excel/CSV: ఆదాయం, ఖర్చులు, లాభం, బాకీలు"),
      ),
      go(
        "/gst-books",
        p("Profit & GST", "లాభం & GST"),
        p(
          "Profit and loss, balance sheet, GST to pay",
          "లాభనష్టాలు, బ్యాలెన్స్ షీట్, చెల్లించాల్సిన GST",
        ),
      ),
      soon(
        p("Billing & collections", "బిల్లింగ్ & వసూళ్ళు"),
        p("Patient bills and receipts in the app", "యాప్‌లో పేషెంట్ బిల్లులు, రసీదులు"),
      ),
    ],
  },
  {
    id: "hospital-videos",
    kind: "hospital",
    icon: "graduation-cap",
    title: p("Videos", "వీడియోలు"),
    intro: p("Short health videos for patients.", "పేషెంట్ల కోసం చిన్న ఆరోగ్య వీడియోలు."),
    items: [
      go(
        "/learn",
        p("Publish video", "వీడియో ప్రచురించండి"),
        p("Upload short approved health videos", "ఆమోదించిన చిన్న ఆరోగ్య వీడియోలు అప్‌లోడ్ చేయండి"),
      ),
    ],
  },
  {
    id: "hospital-referrals",
    kind: "hospital",
    icon: "hospital",
    title: p("Referrals", "రిఫరల్స్"),
    intro: p("Other hospitals and labs.", "ఇతర ఆసుపత్రులు, ల్యాబ్‌లు."),
    items: [
      go(
        "/directory",
        p("Referral directory", "రిఫరల్ డైరెక్టరీ"),
        p("Hospitals, labs and emergency services", "ఆసుపత్రులు, ల్యాబ్‌లు, అత్యవసర సేవలు"),
      ),
    ],
  },
  {
    id: "hospital-patient-care",
    kind: "hospital",
    icon: "users",
    title: p("Patients", "పేషెంట్లు"),
    intro: p("Registration, appointments and admissions.", "నమోదు, అపాయింట్‌మెంట్లు, అడ్మిషన్లు."),
    items: [
      go(
        "/commands",
        p("Team commands", "బృంద ఆదేశాలు"),
        p(
          "Your own Meta AI instructions, by voice or tap",
          "మీ స్వంత Meta AI సూచనలు, వాయిస్ లేదా నొక్కి",
        ),
      ),
      go(
        "/diet-plan",
        p("Diet plan for a patient", "పేషెంట్‌కి ఆహార ప్రణాళిక"),
        p("Draft with Meta AI, check, then share", "Meta AIతో తయారు చేసి, సరిచూసి, పంపండి"),
      ),
      go(
        "/patient-register",
        p("Patient register", "పేషెంట్ రిజిస్టర్"),
        p(
          "Save patients by voice or typing; diet charts",
          "వాయిస్ లేదా టైప్‌తో పేషెంట్ల నమోదు; ఆహార చార్ట్‌లు",
        ),
      ),
      soon(
        p("Appointments", "అపాయింట్‌మెంట్లు"),
        p("Book and confirm OPD visits", "OPD సందర్శనలు బుక్ చేసి నిర్ధారించండి"),
      ),
      soon(
        p("Admissions & discharge", "అడ్మిషన్ & డిశ్చార్జ్"),
        p("Admit, transfer and discharge summary", "అడ్మిట్, బదిలీ, డిశ్చార్జ్ సారాంశం"),
      ),
    ],
  },
  {
    id: "hospital-departments",
    kind: "hospital",
    icon: "clipboard",
    title: p("Departments", "విభాగాలు"),
    intro: p(
      "Each department with its own page and staff.",
      "ప్రతి విభాగానికి సొంత పేజీ, సిబ్బంది.",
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
        p("Laboratory", "ల్యాబొరేటరీ"),
        p("Test orders and reports", "పరీక్ష ఆర్డర్లు, రిపోర్టులు"),
      ),
    ],
  },
];

const DISTRIBUTOR: ReachArea[] = [
  {
    id: "distributor-orders",
    kind: "distributor",
    icon: "clipboard",
    title: p("Orders", "ఆర్డర్లు"),
    intro: p("Orders from your chemists.", "మీ కెమిస్టుల నుండి ఆర్డర్లు."),
    items: [
      go(
        "/orders",
        p("New orders", "కొత్త ఆర్డర్లు"),
        p(
          "Confirm quantities, set rates and bill",
          "పరిమాణాలు నిర్ధారించి, ధరలు పెట్టి బిల్లు చేయండి",
        ),
      ),
    ],
  },
  {
    id: "distributor-chemists",
    kind: "distributor",
    icon: "store",
    title: p("Chemists", "కెమిస్టులు"),
    intro: p("Chemists linked to you.", "మీతో లింక్ అయిన కెమిస్టులు."),
    items: [
      go(
        "/orders",
        p("My chemists & invites", "నా కెమిస్టులు & ఆహ్వానాలు"),
        p("Linked chemists and invite codes", "లింక్ అయిన కెమిస్టులు, ఆహ్వాన కోడ్‌లు"),
      ),
    ],
  },
  {
    id: "distributor-dues",
    kind: "distributor",
    icon: "wallet",
    title: p("Dues", "బాకీలు"),
    intro: p("Money to collect from chemists.", "కెమిస్టుల నుండి వసూలు చేయాల్సిన డబ్బు."),
    items: [
      go(
        "/orders",
        p("Outstanding & payments", "బాకీలు & చెల్లింపులు"),
        p(
          "Who owes what; record payments received",
          "ఎవరు ఎంత బాకీ; అందిన చెల్లింపులు నమోదు చేయండి",
        ),
      ),
    ],
  },
  {
    id: "distributor-stock",
    kind: "distributor",
    icon: "boxes",
    title: p("Stock", "స్టాక్"),
    intro: p("Stock your chemists can see.", "మీ కెమిస్టులు చూడగల స్టాక్."),
    items: [
      go(
        "/stock-import",
        p("Upload stock", "స్టాక్ అప్‌లోడ్"),
        p(
          "Excel or CSV from your billing software",
          "మీ బిల్లింగ్ సాఫ్ట్‌వేర్ నుండి Excel లేదా CSV",
        ),
      ),
      soon(
        p("Batch & expiry alerts", "బ్యాచ్ & ఎక్స్‌పైరీ హెచ్చరికలు"),
        p("Near-expiry batches in your stock", "మీ స్టాక్‌లో ఎక్స్‌పైరీకి దగ్గర బ్యాచ్‌లు"),
      ),
    ],
  },
  {
    id: "distributor-returns",
    kind: "distributor",
    icon: "arrow-left-right",
    title: p("Returns", "రిటర్న్‌లు"),
    intro: p("Returns sent by chemists.", "కెమిస్టులు పంపిన రిటర్న్‌లు."),
    items: [
      go(
        "/orders",
        p("Returns to decide", "నిర్ణయించాల్సిన రిటర్న్‌లు"),
        p("Accept with credit, or reject", "క్రెడిట్‌తో అంగీకరించండి, లేదా తిరస్కరించండి"),
      ),
    ],
  },
  {
    id: "distributor-reports",
    kind: "distributor",
    icon: "bar-chart",
    title: p("Reports", "రిపోర్టులు"),
    intro: p("Business numbers from your files.", "మీ ఫైళ్ల నుండి వ్యాపార లెక్కలు."),
    items: [
      go(
        "/commands",
        p("Team commands", "బృంద ఆదేశాలు"),
        p(
          "Your own Meta AI instructions, by voice or tap",
          "మీ స్వంత Meta AI సూచనలు, వాయిస్ లేదా నొక్కి",
        ),
      ),
      go(
        "/business-analytics",
        p("Business analytics", "వ్యాపార విశ్లేషణ"),
        p("Income, expenses and profit from your files", "మీ ఫైళ్ల నుండి ఆదాయం, ఖర్చులు, లాభం"),
      ),
    ],
  },
  {
    id: "distributor-accounts",
    kind: "distributor",
    icon: "calculator",
    title: p("Accounts", "ఖాతాలు"),
    intro: p("GST books for your business.", "మీ వ్యాపారానికి GST పుస్తకాలు."),
    items: [
      go(
        "/gst-books",
        p("Profit & GST", "లాభం & GST"),
        p(
          "Profit and loss, balance sheet, GST to pay",
          "లాభనష్టాలు, బ్యాలెన్స్ షీట్, చెల్లించాల్సిన GST",
        ),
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
    id: "distributor-learn",
    kind: "distributor",
    icon: "graduation-cap",
    title: p("Learn", "నేర్చుకోండి"),
    intro: p("Videos and health alerts.", "వీడియోలు, ఆరోగ్య ప్రకటనలు."),
    items: [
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

// ---------- Chemist: TEN buttons (owner plan 8 Nov 2026: one page, buttons only, 2 × 5) ----------
// Short one-word buttons; each opens its actions. Hints are shown only on the Help page (/help).
const CHEMIST: ReachArea[] = [
  {
    id: "chemist-sell",
    kind: "chemist",
    icon: "receipt",
    title: p("Sell", "అమ్మకం"),
    intro: p("Record a sales slip or make a GST invoice.", "అమ్మకాల స్లిప్ నమోదు చేయండి లేదా GST ఇన్వాయిస్ చేయండి."),
    items: [
      go(
        "/sales-bill",
        p("Sales slip", "సేల్స్ స్లిప్"),
        p("Photo → enter items → check total → confirm sale", "ఫోటో, వస్తువులు నమోదు, మొత్తం తనిఖీ, నిర్ధారణ తర్వాత స్టాక్ తగ్గుతుంది"),
      ),
      go(
        "/patient-orders",
        p("Patient orders", "పేషెంట్ ఆర్డర్లు"),
        p(
          "Orders patients sent from phone or WhatsApp",
          "పేషెంట్లు ఫోన్ లేదా వాట్సాప్ నుండి పంపిన ఆర్డర్లు",
        ),
      ),
      go(
        "/gst-invoice",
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
        "/gst-purchase",
        p("Purchase bill (GST)", "కొనుగోలు బిల్లు (GST)"),
        p("Supplier bill photo, read for you, into Profit & GST", "సరఫరాదారు బిల్లు ఫోటో, చదివి లాభం & GST లోకి"),
      ),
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
        "/photo-pilot",
        p("Quick photos", "త్వరిత ఫోటోలు"),
        p("Take photos only; reading happens by itself", "ఫోటోలు తీయండి చాలు; చదవడం దానంతట అదే"),
      ),
      go(
        "/shelf-check",
        p("Shelf check: 25 items", "షెల్ఫ్ తనిఖీ: 25"),
        p("25 random products counted against records weekly", "ప్రతి వారం 25 ఉత్పత్తులు లెక్కించి రికార్డులతో పోలిక"),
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
        "/patient-register",
        p("Patient register", "పేషెంట్ రిజిస్టర్"),
        p(
          "Save patients by voice or typing; diet charts",
          "వాయిస్ లేదా టైప్‌తో పేషెంట్ల నమోదు; ఆహార చార్ట్‌లు",
        ),
      ),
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
      go(
        "/gst-books",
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
        "/commands",
        p("Team commands", "బృంద ఆదేశాలు"),
        p(
          "Your own Meta AI instructions, by voice or tap",
          "మీ స్వంత Meta AI సూచనలు, వాయిస్ లేదా నొక్కి",
        ),
      ),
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
  "patient-documents": "patient-records",
  "patient-chemists": "patient-order",
  "patient-personal": "patient-health",
  "patient-support": "patient-emergency",
  "patient-education": "patient-news",
  "patient-services": "patient-doctors",
  "patient-globe": "patient-news",
  "doctor-patients": "doctor-profile",
  "hospital-patients": "hospital-profile",
  "distributor-inventory": "distributor-stock",
};

// ---------- Patient: EIGHT buttons (owner plan 8 Nov 2026: one page, buttons only, 2 × 4) ----------
const PATIENT: ReachArea[] = [
  {
    id: "patient-records",
    kind: "patient",
    icon: "folder",
    title: p("My Records", "నా రికార్డులు"),
    intro: p(
      "Your prescriptions and reports, private to you.",
      "మీ ప్రిస్క్రిప్షన్లు, రిపోర్టులు, మీకు మాత్రమే.",
    ),
    items: [
      go(
        "/my-records",
        p("Upload report", "రిపోర్ట్ అప్‌లోడ్ చేయండి"),
        p("Take a photo or choose a report from your phone", "ఫోటో తీయండి లేదా ఫోన్ నుండి రిపోర్ట్ ఎంచుకోండి"),
      ),
      go(
        "/my-records",
        p("Saved records", "సేవ్ చేసిన రికార్డులు"),
        p(
          "Photos and PDFs of prescriptions and reports",
          "ప్రిస్క్రిప్షన్లు, రిపోర్టుల ఫోటోలు మరియు PDFలు",
        ),
      ),
      go(
        "/whatsapp-link",
        p("On WhatsApp", "వాట్సాప్‌లో"),
        p("Send records and orders from WhatsApp", "వాట్సాప్ నుండి రికార్డులు, ఆర్డర్లు పంపండి"),
      ),
    ],
  },
  {
    id: "patient-medicines",
    kind: "patient",
    icon: "pill",
    title: p("Medicines", "మందులు"),
    intro: p("What you take and when to refill.", "మీరు వాడే మందులు, ఎప్పుడు తెచ్చుకోవాలి."),
    items: [
      go(
        "/my-medicines",
        p("My medicines", "నా మందులు"),
        p("Your medicine card", "మీ మందుల కార్డు"),
      ),
      go(
        "/my-records",
        p("Refill reminders", "రీఫిల్ గుర్తుచేతలు"),
        p("Know before a medicine runs out", "మందు అయిపోకముందే తెలుసుకోండి"),
      ),
    ],
  },
  {
    id: "patient-order",
    kind: "patient",
    icon: "shopping-cart",
    title: p("Order", "ఆర్డర్"),
    intro: p("Order medicines from your chemist.", "మీ కెమిస్ట్ నుండి మందులు ఆర్డర్ చేయండి."),
    items: [
      go(
        "/my-shops",
        p("My shops & orders", "నా షాపులు & ఆర్డర్లు"),
        p(
          "Send an order to a shop you joined, or join one",
          "మీరు చేరిన షాప్‌కు ఆర్డర్ పంపండి, లేదా షాప్‌లో చేరండి",
        ),
      ),
    ],
  },
  {
    id: "patient-doctors",
    kind: "patient",
    icon: "stethoscope",
    title: p("Doctors", "డాక్టర్లు"),
    intro: p("Find a doctor near you.", "మీ దగ్గర డాక్టర్‌ను కనుగొనండి."),
    items: [
      go(
        "/doctors",
        p("Find a doctor", "డాక్టర్‌ను వెతకండి"),
        p("Search by specialty or town", "స్పెషాలిటీ లేదా పట్టణం ద్వారా వెతకండి"),
      ),
    ],
  },
  {
    id: "patient-hospitals",
    kind: "patient",
    icon: "hospital",
    title: p("Hospitals & Labs", "ఆసుపత్రులు & ల్యాబ్‌లు"),
    intro: p("Hospitals, labs and blood banks.", "ఆసుపత్రులు, ల్యాబ్‌లు, బ్లడ్ బ్యాంకులు."),
    items: [
      go(
        "/directory",
        p("Hospitals & labs", "ఆసుపత్రులు & ల్యాబ్‌లు"),
        p("By town and district", "పట్టణం, జిల్లా వారీగా"),
      ),
    ],
  },
  {
    id: "patient-emergency",
    kind: "patient",
    icon: "life-buoy",
    title: p("Emergency", "అత్యవసరం"),
    intro: p("Help numbers and emergency services.", "సహాయ నంబర్లు, అత్యవసర సేవలు."),
    items: [
      go(
        "/directory",
        p("Emergency numbers", "అత్యవసర నంబర్లు"),
        p(
          "Ambulance 108, police 100, fire 101 and nearby services",
          "అంబులెన్స్ 108, పోలీస్ 100, ఫైర్ 101, దగ్గరలోని సేవలు",
        ),
      ),
    ],
  },
  {
    id: "patient-health",
    kind: "patient",
    icon: "heart-pulse",
    title: p("Health Check", "ఆరోగ్య పరీక్ష"),
    intro: p("Your BP, sugar and sleep.", "మీ BP, షుగర్, నిద్ర."),
    items: [
      go(
        "/my-records",
        p("Vital check", "వైటల్ చెక్"),
        p("Record BP, sugar or a device photo", "BP, షుగర్ లేదా పరికరం ఫోటో నమోదు చేయండి"),
      ),
      go(
        "/diet-plan",
        p("Diet plan", "ఆహార ప్రణాళిక"),
        p(
          "Food plan for a health condition, by Meta AI",
          "ఆరోగ్య సమస్యకు ఆహార ప్లాన్, Meta AI ద్వారా",
        ),
      ),
    ],
  },
  {
    id: "patient-news",
    kind: "patient",
    icon: "megaphone",
    title: p("Health News", "ఆరోగ్య వార్తలు"),
    intro: p("Camps, alerts and short videos.", "క్యాంపులు, ప్రకటనలు, చిన్న వీడియోలు."),
    items: [
      go(
        "/announcements",
        p("Alerts near you", "మీ దగ్గర ప్రకటనలు"),
        p(
          "Free OPD, camps, vaccination and emergencies",
          "ఉచిత OPD, క్యాంపులు, టీకాలు, అత్యవసరాలు",
        ),
      ),
      go("/learn", p("Videos", "వీడియోలు"), p("Short health videos", "చిన్న ఆరోగ్య వీడియోలు")),
      soon(
        p("World health updates", "ప్రపంచ ఆరోగ్య వార్తలు"),
        p("Health news from around the world", "ప్రపంచవ్యాప్తంగా ఆరోగ్య వార్తలు"),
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

/** The buttons shown: an area appears once at least one of its actions works (owner plan 8 Nov 2026). */
export function visibleReachAreas(kind: string | null | undefined): ReachArea[] {
  return reachAreasFor(kind).filter((a) => a.items.some((i) => i.to));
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
  return count <= 1 ? 1 : count === 3 ? 3 : 2;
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
  myRecords: p("My records", "నా రికార్డులు"),
  helpTitle: p("What each button does", "ప్రతి బటన్ ఏమి చేస్తుంది"),
  notBuiltNote: p(
    "Items marked “Not built yet” are planned; they do not save or send anything today.",
    "“ఇంకా సిద్ధం కాలేదు” అని ఉన్నవి ప్రణాళికలో ఉన్నాయి; ఇవి ఈరోజు ఏదీ సేవ్ చేయవు, పంపవు.",
  ),
};

